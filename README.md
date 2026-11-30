# Waybar Bridge

Bring your Waybar modules to the Omarchy 4 bar.

Omarchy 4 replaced Waybar with its own Quickshell bar. Waybar Bridge lets you
keep years of Waybar scripts and config: it reads `~/.config/waybar/config.jsonc`,
converts every module and places it on the Omarchy bar, with a backup and an undo.

![bar after conversion](samples/08-bar-zoomed.png)

*Shown above, tested in a Try Omarchy VM (Omarchy 4.0.4-8): a pomodoro script
(`custom/pomodoro`), a converted Waybar `clock` with format-alt, `cpu` (red at its
critical state), `memory` and `disk`, an updates script with format-icons, a static
label and a signal-driven counter, all running on the Omarchy bar.*

## What's in it

| Part | What it is |
|---|---|
| `Widget.qml` + `Bridge.js` | The `tb.waybar-bridge` bar widget (allowMultiple): a Waybar-compatible module runner |
| `bin/waybar-bridge` | The converter CLI: `scan`, `convert`, `list`, `remove`, `revert`, `export`, `signal`, `doctor` |
| `bin/wb-builtin` | Data source for Waybar's built-in modules (clock, cpu, memory, disk, temperature, battery, load, uptime, backlight, network, volume) |
| `examples/` | A sample Waybar config and two scripts to try it on |
| `tests/` | Node tests for the formatter and Python tests for the converter |

## Quick start

```bash
omarchy plugin add <git-url-of-this-repo> --enable     # or copy to ~/.config/omarchy/plugins/tb.waybar-bridge
WB=~/.config/omarchy/plugins/tb.waybar-bridge/bin/waybar-bridge
$WB scan               # see how each module converts
$WB convert --dry-run  # see the exact bar entries
$WB convert            # write them (backs up shell.json first)
$WB revert             # undo
```

Requires Omarchy 4.0.3 or later, plus Python 3 (shipped with Omarchy). See
[GUIDE.md](GUIDE.md) for every command, setting and use case.

## License

MIT, see [LICENSE](LICENSE).
