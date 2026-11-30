# Waybar Bridge: function guide

Version 0.1.0, plugin id `tb.waybar-bridge`. It was tested on Omarchy 4.0.4-8 (stable) in a
Try Omarchy VM with software emulation. It has not been tested on real hardware or on the edge channel.

Set this once to make the commands shorter:

```bash
WB=~/.config/omarchy/plugins/tb.waybar-bridge/bin/waybar-bridge
```

---

## 1. `waybar-bridge scan`

**What it does:** Reads your Waybar config and prints every module, how it converts, which
Omarchy bar section it goes to, and anything that won't carry over. It changes nothing.

- `--config FILE` points at a different config. The defaults it tries are `~/.config/waybar/config.jsonc`,
  then `config`, then `config.json`. JSONC comments, trailing commas and `include` files are handled.
- `--bar N` picks the bar when your config is an array of bars.
- `--native` prefers Omarchy's own widgets for clock, network, audio and battery.
- `--center auto|center|centerBegin|centerEnd` sets where `modules-center` goes. With `auto`, modules go to
  `centerEnd` on bars that have it. On 4.0.x bars, they go after the clock in `center`.

The `how` column can say:
- `bridge`: runs under Waybar Bridge.
- `native`: maps to an Omarchy widget. Workspaces, tray, window title, keyboard layout,
  mpris, bluetooth, idle_inhibitor and privacy always map this way.
- `unsupported`: not converted yet, for example `cava`, `wlr/taskbar` or `image`.
- `group`: a group's modules are converted one by one.

**Use cases**
- You're upgrading from Omarchy 3.x and want to know what survives before touching anything.
- You're auditing a dotfiles repo with several bars (`--bar 1`, `--bar 2`).
- You're deciding between keeping your Waybar look (default) and Omarchy's panels (`--native`).

## 2. `waybar-bridge convert`

**What it does:** Writes the converted modules into `~/.config/omarchy/shell.json` and reloads the bar.
It first copies the old file to `~/.config/omarchy/waybar-bridge/backups/shell-<time>.json`. You can safely
run it again: it replaces its own earlier entries for the same modules instead of duplicating them. An
Omarchy widget that is already on the bar isn't added twice.

- `--dry-run` prints the exact JSON entries and writes nothing.
- `--only cpu,custom/vpn` converts just those modules.
- `--yes` skips the confirmation (for scripts and agents).
- It also takes `--config`, `--bar`, `--native` and `--center`, as `scan` does.

**What gets converted**
| Waybar key | Bridge setting |
|---|---|
| `exec`, `exec-if`, `interval` (`"once"` becomes 0; a missing interval runs continuously, like Waybar), `restart-interval` | `command`, `execIf`, `interval`, `restartInterval` |
| `return-type: json` | `returnType` |
| `format`, `format-alt`, `format-<state>`, `format-<alt>`, `format-icons` (a list by percentage, or an object by alt, class or state) | `format`, `formatAlt`, `formats`, `formatIcons` |
| `states` (`warning: 70`, `critical: 90`) | `states`. The widget turns the urgent color at warning or critical |
| `tooltip`, `tooltip-format`, `max-length`, `hide-empty-text` | `tooltip`, `tooltipFormat`, `maxLength`, `hideEmpty` |
| `on-click`, `on-click-right`, `on-click-middle`, `on-scroll-up`, `on-scroll-down` | `onClick`, `onRightClick`, `onMiddleClick`, `onScrollUp`, `onScrollDown` |
| `signal` and `pkill -RTMIN+N waybar` inside click commands | `signal`. The pkill is rewritten to `waybar-bridge signal N` |
| Clock `{:%a %H:%M}`, `format-alt` and `timezone` | Run through `wb-builtin clock` and aligned to the minute |

**What doesn't carry over** (and `scan` says so): Pango markup (it's stripped to plain text), the clock's
`{calendar}` tooltip (Omarchy's own clock has a calendar panel), and `rotate`, `justify`, `min-length`,
`menu` and `actions`.

**Use cases**
- Migrate a whole Omarchy 3.x Waybar setup in one command, and keep the backup.
- Bring over only your irreplaceable scripts: `--only custom/vpn,custom/pomodoro`.
- Try a friend's Waybar config: `--config ~/Downloads/their-config.jsonc --dry-run`.

## 3. `waybar-bridge list`

**What it does:** Shows every Waybar Bridge entry on the bar, with its section and index, interval and command.

**Use cases:** Check what's running, find a module's position before `omarchy bar move`, or spot a
1-second poll that's wasting battery.

## 4. `waybar-bridge remove <names…> | --all`

**What it does:** Takes bridge entries off the bar (with a backup) and leaves everything else alone.

**Use cases:** Drop a module you replaced with a native widget, or clear all bridge modules before
switching to a full-bar plugin.

## 5. `waybar-bridge revert`

**What it does:** Restores `shell.json` from the newest backup and reloads the bar. Run it again to step
further back.

**Use cases:** A one-command undo after a conversion you don't like, or a safe path for anyone trying it
for the first time.

## 6. `waybar-bridge export <module> --prefix you [--out DIR] [--author NAME]`

**What it does:** Turns one Waybar module into its **own standalone Omarchy plugin repo**. The repo has a
manifest (`<prefix>.<module>`), the widget, the module's settings baked into `Defaults.js`, a README and the MIT
license, all in a fresh git commit. It passes `omarchy plugin validate`. The `omarchy.` prefix is refused
because it is reserved.

**Use cases**
- Publish a script that others love (a pomodoro, a VPN or crypto ticker) as a one-click Omarchy plugin.
- Hand a teammate a single widget without your whole Waybar config.
- Pin a module's settings so bar edits can't drift them. Any key set on the bar entry still wins.

## 7. `waybar-bridge signal <N>`

**What it does:** Makes every module with `"signal": N` re-run right away, instead of waiting for its
interval. It's the replacement for `pkill -RTMIN+N waybar`.

**Use cases:** Refresh a volume or mic module from a keybind, refresh a VPN module after `wg-quick up`,
or update a counter only when something changes (`interval: "once"` plus a signal costs nothing at idle).

## 8. `waybar-bridge doctor`

**What it does:** Checks that the plugin files are present, that it's installed under
`~/.config/omarchy/plugins/`, that the helper runs, that `omarchy-shell` answers and that it has
discovered the plugin, and which Waybar config it will use.

**Use cases:** The first thing to run when a module doesn't show, and a quick check for bug reports.

## 9. The bar widget (`tb.waybar-bridge`)

**What it does:** One instance per module (`allowMultiple: true`). It runs `command` through `bash -lc`.
It reads plain text (line 1 is the text, line 2 the tooltip, line 3 the class) or Waybar JSON (`text`,
`tooltip`, `class`, `alt`, `percentage`, plus any extra keys, which work as `{placeholders}`).

Modes:
- `interval > 0` polls every N seconds.
- `interval: 0` runs once.
- `interval: -1` (continuous) keeps the script running and treats each output line as an update.

Clicks:
- A left click runs `onClick`. If there's no `onClick`, it toggles `formatAlt`.
- Right click, middle click and scroll run their own commands.
- After any click, the module re-runs, as Waybar does.

The classes `active`, `critical`, `urgent` and `warning` (or `activeClasses`) use the theme's urgent color.
Extra settings are `fontSize`, `horizontalMargin` and `alignInterval`.

You can also add one by hand without the converter (this path was not tested in the VM for 0.1.0; the converter path was):
```bash
omarchy plugin enable tb.waybar-bridge
omarchy bar set tb.waybar-bridge command '~/bin/vpn-status'
```
Note: the setting is `command`, **not** `exec`. A bar entry with an `exec` key is taken over by Omarchy's
built-in custom-command module.

**Use cases:** Any script you'd have put in Waybar: VPN state, pomodoro, pending updates, crypto price,
on-call status, mic mute, keyboard battery, build status.

## 10. `wb-builtin <module>`

**What it does:** It's the data source for Waybar's built-in modules. It prints Waybar JSON with the same
placeholder names Waybar uses:

| Module | Placeholders |
|---|---|
| `cpu` | `{usage}`, `{load}` |
| `memory` | `{}` (percent), `{used}`, `{total}`, `{avail}`, `{swapPercentage}` |
| `disk [path]` | `{percentage_used}`, `{percentage_free}`, `{used}`, `{free}`, `{total}`, `{path}` |
| `temperature [zone or hwmon]` | `{temperatureC}`, `{temperatureF}` |
| `battery [BAT0]` | `{capacity}`, `{status}`, alt = status |
| `load` | `{load1}`, `{load5}`, `{load15}` |
| `uptime` | `{days}`, `{hours}`, `{minutes}` |
| `backlight` | `{percent}` |
| `network [iface]` | `{ifname}`, `{ipaddr}`, `{essid}`, alt = wifi, ethernet or disconnected |
| `volume` | `{volume}`, alt = muted (uses wpctl) |
| `clock [strftime] [--alt fmt] [--tz Zone]` | `{}`, `{alt_text}` |

**Use cases:** Use it in your own scripts or in Omarchy's inline `type: command` modules too, for example
`wb-builtin disk /home`.

---

## Known limits (0.1.0)
- **Code updates need a shell restart.** Saving `Widget.qml` hot-reloads, but changes to `Bridge.js` only
  load after `omarchy-restart-shell`. This was seen in testing.
- **Narrow screens get crowded.** The Omarchy bar doesn't stop sections from overlapping. On a 1280 px screen,
  a busy center plus a long right side touched (see `samples/06-…`). Use `--only` or move modules.
- **Volume is polled** every 2 s and network every 30 s. For live panels, use `--native` (Omarchy's audio and
  network widgets).
- **Not supported yet:** `cava`, `wlr/taskbar`, `image`, `systemd-failed-units` and Pango markup.
- **TCG test only.** This was verified in a software-emulated VM, so it says nothing about timing on real
  hardware such as AMD HX 370, or about suspend and resume.

## Testing
```bash
node tests/bridge.test.js
python3 -m unittest discover -s tests
omarchy plugin validate .
```
