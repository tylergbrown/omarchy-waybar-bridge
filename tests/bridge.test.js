// node tests/bridge.test.js
const fs = require("fs"), path = require("path"), assert = require("assert")
const src = fs.readFileSync(path.join(__dirname, "..", "Bridge.js"), "utf8").replace(/^\.pragma library\s*/, "")
const module_ = { exports: {} }
new Function("module", src)(module_)
const B = module_.exports
let n = 0
function t(name, fn) { fn(); n++; console.log("ok -", name) }

t("plain text, tooltip, class lines", () => {
  const d = B.parseOutput("hi\ntip\nactive\n", "")
  assert.deepStrictEqual(d, { text: "hi", tooltip: "tip", class: "active" })
})
t("json output uses last line", () => {
  const d = B.parseOutput('noise\n{"text":"5","alt":"work","percentage":40}', "json")
  assert.strictEqual(d.text, "5"); assert.strictEqual(d.alt, "work")
})
t("format {} {icon} with alt-keyed icons", () => {
  const r = B.render({ text: "12:00", alt: "work" }, { format: "{icon} {}", formatIcons: { work: "W", idle: "I" } })
  assert.strictEqual(r.text, "W 12:00")
})
t("percentage icon list", () => {
  assert.strictEqual(B.pickIcon(["a", "b", "c"], { percentage: 0 }), "a")
  assert.strictEqual(B.pickIcon(["a", "b", "c"], { percentage: 50 }), "b")
  assert.strictEqual(B.pickIcon(["a", "b", "c"], { percentage: 100 }), "c")
})
t("states -> critical -> active + format-<state>", () => {
  const r = B.render({ text: "95", usage: 95, percentage: 95 }, { format: "{usage}%", states: { warning: 70, critical: 90 }, formats: { critical: "!! {usage}%" } })
  assert.strictEqual(r.state, "critical"); assert.strictEqual(r.active, true); assert.strictEqual(r.text, "!! 95%")
})
t("named keys and missing keys", () => {
  assert.strictEqual(B.formatString("{used}/{total} {nope}", { used: 1.5, total: 8 }), "1.5/8 ")
})
t("alt format toggled", () => {
  const r = B.render({ text: "12:00", alt_text: "2026-11-30" }, { format: "{}", formatAlt: "{alt_text}" }, true)
  assert.strictEqual(r.text, "2026-11-30")
})
t("markup stripped and max length", () => {
  const r = B.render({ text: "<b>abcdefghij</b>" }, { format: "{}", maxLength: 5 })
  assert.strictEqual(r.text, "abcd…")
})
t("empty output hides", () => {
  assert.strictEqual(B.render({ text: "" }, { format: "{}" }).text, "")
})
t("tooltip format and tooltip:false", () => {
  assert.strictEqual(B.render({ text: "3" }, { tooltipFormat: "{text} updates" }).tooltip, "3 updates")
  assert.strictEqual(B.render({ text: "3", tooltip: "x" }, { tooltip: false }).tooltip, "")
})
t("array-like icon lists (as QML delivers them)", () => {
  const like = { 0: "a", 1: "b", 2: "c", length: 3 }
  assert.strictEqual(B.pickIcon(like, { percentage: 100 }), "c")
})
console.log(`${n} passed`)
