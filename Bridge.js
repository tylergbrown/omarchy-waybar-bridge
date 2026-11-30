.pragma library
// Waybar Bridge: pure helpers shared by Widget.qml and the Node tests.
// Mirrors Waybar's custom-module semantics closely enough that existing
// scripts and format strings keep working unchanged.

// QML hands JSON arrays from shell.json over as array-like objects for which
// Array.isArray() is false; normalise them before use.
function asArray(v) {
  if (Array.isArray(v)) return v
  if (v && typeof v === "object" && typeof v.length === "number") return Array.prototype.slice.call(v)
  return null
}

function parseOutput(raw, returnType) {
  var text = String(raw === undefined || raw === null ? "" : raw).replace(/\s+$/, "")
  if (!text) return { text: "" }
  var lines = text.split("\n")
  var last = lines[lines.length - 1].trim()
  if (returnType === "json" || (last.charAt(0) === "{" && last.charAt(last.length - 1) === "}")) {
    try {
      var obj = JSON.parse(last)
      if (obj && typeof obj === "object") {
        if (obj.text === undefined || obj.text === null) obj.text = ""
        obj.text = String(obj.text)
        return obj
      }
    } catch (e) {
      if (returnType === "json") return { text: last }
    }
  }
  // Waybar plain output: line 1 text, line 2 tooltip, line 3 class.
  var out = { text: lines[0] }
  if (lines.length > 1 && lines[1] !== "") out.tooltip = lines[1]
  if (lines.length > 2 && lines[2] !== "") out["class"] = lines[2]
  return out
}

function classList(data) {
  var c = data ? data["class"] : undefined
  if (c === undefined || c === null || c === "") return []
  var arr = asArray(c)
  if (arr) return arr.map(String)
  return String(c).split(/\s+/).filter(function(x) { return x !== "" })
}

// Waybar "states": { "warning": 70, "critical": 90 } -> highest matched name.
function stateFor(percentage, states) {
  if (percentage === undefined || percentage === null || !states || typeof states !== "object") return ""
  var p = Number(percentage)
  if (isNaN(p)) return ""
  var best = "", bestVal = -Infinity
  for (var k in states) {
    var v = Number(states[k])
    if (!isNaN(v) && p >= v && v > bestVal) { best = k; bestVal = v }
  }
  return best
}

function pickIcon(icons, data, state) {
  if (icons === undefined || icons === null) return ""
  if (typeof icons === "string") return icons
  var list = asArray(icons)
  if (list) {
    icons = list
    if (icons.length === 0) return ""
    var p = Number(data && data.percentage)
    if (isNaN(p)) return String(icons[icons.length - 1])
    p = Math.max(0, Math.min(100, p))
    var idx = Math.min(icons.length - 1, Math.floor(p * icons.length / 100))
    if (p === 100) idx = icons.length - 1
    return String(icons[idx])
  }
  if (typeof icons === "object") {
    var keys = []
    if (data && data.alt !== undefined) keys.push(String(data.alt))
    keys = keys.concat(classList(data))
    if (state) keys.push(state)
    keys.push("default")
    for (var i = 0; i < keys.length; i++) {
      var hit = icons[keys[i]]
      if (hit === undefined) continue
      if (asArray(hit)) return pickIcon(asArray(hit), data, state)
      return String(hit)
    }
  }
  return ""
}

// Replace {}, {text}, {icon}, {key} and {key:fmt} (fmt ignored except width/precision).
function formatString(fmt, data, icon) {
  if (fmt === undefined || fmt === null) fmt = "{}"
  fmt = String(fmt)
  return fmt.replace(/\{([A-Za-z0-9_\-]*)(:[^}]*)?\}/g, function(m, key, spec) {
    var v
    if (key === "" || key === "text") v = data && data.text !== undefined ? data.text : ""
    else if (key === "icon") v = icon || ""
    else if (data && data[key] !== undefined && data[key] !== null) v = data[key]
    else return ""
    if (spec && typeof v === "number") {
      var prec = /\.(\d+)/.exec(spec)
      if (prec) v = v.toFixed(Number(prec[1]))
      else v = Math.round(v)
    }
    var s = String(v)
    if (spec) {
      var w = /^:>?(\d+)/.exec(spec)
      if (w) while (s.length < Number(w[1])) s = " " + s
    }
    return s
  })
}

function clampLength(s, maxLength) {
  var n = Number(maxLength || 0)
  if (n > 0 && s.length > n) return s.slice(0, Math.max(1, n - 1)) + "…"
  return s
}

// Full render: returns { text, tooltip, active, state, classes }.
function render(data, settings, showAlt) {
  settings = settings || {}
  data = data || { text: "" }
  var state = stateFor(data.percentage, settings.states)
  var icon = pickIcon(settings.formatIcons, data, state)
  var fmt = showAlt && settings.formatAlt ? settings.formatAlt : settings.format
  // Waybar per-state / per-alt formats: format-<state>, format-<alt>.
  var fmts = settings.formats || {}
  if (!showAlt) {
    if (state && fmts[state] !== undefined) fmt = fmts[state]
    else if (data.alt !== undefined && fmts[String(data.alt)] !== undefined) fmt = fmts[String(data.alt)]
  }
  var text = data.text === "" && (fmt === undefined || fmt === "{}" || fmt === "{text}") ? "" : formatString(fmt, data, icon)
  text = clampLength(text.replace(/<[^>]+>/g, ""), settings.maxLength)
  var tooltip = ""
  if (settings.tooltip !== false) {
    if (settings.tooltipFormat) tooltip = formatString(settings.tooltipFormat, data, icon)
    else if (data.tooltip !== undefined) tooltip = String(data.tooltip)
    else if (settings.tooltipText) tooltip = String(settings.tooltipText)
    tooltip = tooltip.replace(/<[^>]+>/g, "")
  }
  var classes = classList(data)
  if (state) classes.push(state)
  var hot = asArray(settings.activeClasses) || ["active", "critical", "urgent", "warning"]
  var active = classes.some(function(c) { return hot.indexOf(c) !== -1 })
  return { text: text, tooltip: tooltip, active: active, state: state, classes: classes }
}

if (typeof module !== "undefined") module.exports = { asArray: asArray, parseOutput: parseOutput, classList: classList, stateFor: stateFor, pickIcon: pickIcon, formatString: formatString, clampLength: clampLength, render: render }
