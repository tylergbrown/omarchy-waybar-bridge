# python3 -m unittest discover -s tests
import importlib.machinery, importlib.util, json, os, pathlib, tempfile, unittest
HERE = pathlib.Path(__file__).resolve().parent.parent
loader = importlib.machinery.SourceFileLoader("wb", str(HERE / "bin" / "waybar-bridge"))
spec = importlib.util.spec_from_loader("wb", loader); wb = importlib.util.module_from_spec(spec); loader.exec_module(wb)

class T(unittest.TestCase):
    def test_jsonc(self):
        s = '{ // c\n "a": "x//y", /* b */ "b": [1,2,], }'
        self.assertEqual(json.loads(wb.strip_jsonc(s)), {"a": "x//y", "b": [1, 2]})
    def test_example_plan(self):
        bar = wb.load_bar(HERE / "examples" / "config.jsonc", 0)
        rows = {r["waybar"]: r for r in wb.plan(bar)}
        self.assertEqual(rows["tray"]["entry"]["id"], "omarchy.tray")
        self.assertIn("cpu", rows)  # group flattened
        clk = rows["clock"]["entry"]
        self.assertIn("'%a %H:%M'", clk["command"]); self.assertEqual(clk["format"], "󰥔 {}")
        self.assertEqual(clk["formatAlt"], "{alt_text}")
        pom = rows["custom/pomodoro"]["entry"]
        self.assertIn("waybar-bridge signal 8", pom["onClick"]); self.assertEqual(pom["signal"], 8)
        self.assertNotIn("exec", pom)  # 'exec' would hand the entry to the built-in command module
    def test_interval_defaults(self):
        e, how, _ = wb.convert_module("custom/x", {"exec": "x"})
        self.assertEqual(e["interval"], -1)
        e, how, _ = wb.convert_module("custom/x", {"exec": "x", "interval": "once"})
        self.assertEqual(e["interval"], 0)
    def test_native(self):
        e, how, _ = wb.convert_module("clock", {}, native=True)
        self.assertEqual((e["id"], how), ("omarchy.clock", "native"))
    def test_unsupported(self):
        e, how, _ = wb.convert_module("cava", {})
        self.assertIsNone(e); self.assertEqual(how, "unsupported")
    def test_signal_rewrite(self):
        self.assertIn("signal 3", wb.rewrite_signals("foo; pkill -SIGRTMIN+3 waybar"))

if __name__ == "__main__":
    unittest.main()
