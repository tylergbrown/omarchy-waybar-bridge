import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "Bridge.js" as Bridge
import "Defaults.js" as Defaults

// Waybar Bridge bar widget. One instance per converted Waybar module.
// Settings live inline on the bar.layout entry (see GUIDE.md). Note: the
// key is "command", not "exec": an entry with "exec" is claimed by the
// bar's built-in custom command module instead of this plugin.
WidgetButton {
  id: root

  property string moduleName: ""
  property var settings: ({})
  property var output: ({ text: "" })
  property bool showAlt: false
  property bool gateOpen: true
  property string lastError: ""

  function setting(name, fallback) {
    var v = settings ? settings[name] : undefined
    if (v === undefined || v === null) v = Defaults.values[name]
    return v === undefined || v === null ? fallback : v
  }

  readonly property string cmd: String(setting("command", ""))
  readonly property int intervalSec: Number(setting("interval", 5))
  readonly property bool continuous: intervalSec < 0 || setting("continuous", false) === true
  readonly property string execIf: String(setting("execIf", ""))
  readonly property int signalNo: Number(setting("signal", 0))
  readonly property string stateDir: {
    var base = Quickshell.env("XDG_RUNTIME_DIR")
    if (!base) base = Quickshell.env("HOME") + "/.cache"
    return base + "/waybar-bridge"
  }
  readonly property var effective: {
    var o = {}
    for (var k in Defaults.values) o[k] = Defaults.values[k]
    for (var j in settings) if (settings[j] !== undefined && settings[j] !== null) o[j] = settings[j]
    return o
  }
  readonly property var view: Bridge.render(output, effective, showAlt)

  text: gateOpen ? view.text : ""
  tooltipText: view.tooltip !== "" ? view.tooltip : String(setting("name", ""))
  active: view.active
  keepSpace: setting("hideEmpty", true) === false
  horizontalMargin: Number(setting("horizontalMargin", 7.5))
  fontSize: Number(setting("fontSize", Style.font.body))

  function update(raw) {
    output = Bridge.parseOutput(raw, String(setting("returnType", "")))
  }

  function refresh() {
    if (!cmd || continuous) return
    if (execIf !== "") { if (!gateProc.running) gateProc.running = true; return }
    if (!pollProc.running) pollProc.running = true
  }

  function act(key) {
    var c = String(setting(key, ""))
    if (!c) return false
    if (bar && bar.run) bar.run(c)
    // Waybar re-runs the module after a click; do the same.
    refreshSoon.restart()
    return true
  }

  onPressed: function(button) {
    if (button === Qt.RightButton) act("onRightClick")
    else if (button === Qt.MiddleButton) act("onMiddleClick")
    else if (!act("onClick") && setting("formatAlt", "") !== "") showAlt = !showAlt
  }
  onWheelMoved: function(delta) {
    if (delta > 0) act("onScrollUp")
    else if (delta < 0) act("onScrollDown")
  }

  onCmdChanged: { output = { text: "" }; refreshSoon.restart() }

  Process {
    id: pollProc
    command: ["bash", "-lc", root.cmd]
    stdout: StdioCollector {
      waitForEnd: true
      onStreamFinished: root.update(text)
    }
  }

  Process {
    id: gateProc
    command: ["bash", "-lc", root.execIf]
    onExited: function(code) {
      root.gateOpen = code === 0
      if (root.gateOpen && !pollProc.running) pollProc.running = true
    }
  }

  // interval: -1 (or continuous: true): long-running script, one line per update.
  Process {
    id: streamProc
    running: root.continuous && root.cmd !== ""
    command: ["setpriv", "--pdeathsig", "TERM", "bash", "-lc", root.cmd]
    stdout: SplitParser { onRead: function(line) { root.update(line) } }
    onExited: if (root.continuous) restartStream.restart()
  }
  Timer { id: restartStream; interval: Math.max(1, Number(root.setting("restartInterval", 5))) * 1000; onTriggered: streamProc.running = root.continuous && root.cmd !== "" }

  // "alignInterval": true (set for converted clocks) fires on whole interval
  // boundaries, so a 60 s clock flips with the minute like Waybar's does.
  readonly property bool aligned: setting("alignInterval", false) === true
  function nextDelay() {
    var ms = Math.max(1, intervalSec) * 1000
    return aligned ? ms - (Date.now() % ms) + 50 : ms
  }
  Timer {
    id: poll
    interval: root.nextDelay()
    running: root.cmd !== "" && !root.continuous && root.intervalSec > 0
    repeat: true
    triggeredOnStart: true
    onTriggered: { root.refresh(); if (root.aligned) interval = root.nextDelay() }
  }
  Timer { id: refreshSoon; interval: 150; onTriggered: root.refresh() }
  Component.onCompleted: if (intervalSec === 0) refreshSoon.restart()

  // Waybar "signal": `waybar-bridge signal N` touches $XDG_RUNTIME_DIR/waybar-bridge/signal-N.
  FileView {
    path: root.signalNo > 0 ? root.stateDir + "/signal-" + root.signalNo : ""
    watchChanges: true
    printErrors: false
    onFileChanged: { reload(); root.refresh() }
  }
}
