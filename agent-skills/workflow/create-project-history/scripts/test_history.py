import json
import tempfile
import unittest
from pathlib import Path

from history import link, merge, render, save


class HistoryTests(unittest.TestCase):
    def setUp(self):
        fn = Path(__file__).resolve().parents[1] / "references" / "example.json"
        self.data = json.loads(fn.read_text(encoding="utf-8"))
        self.events = self.data["events"]
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.file = Path(self.temp.name) / "HISTORY.md"

    def test_repeat_wording_and_undated(self):
        result = render(self.data)
        self.assertEqual(result.count("move the lamp"), 2)
        self.assertIn("Undated", result)
        self.assertIn("P003", result)

    def test_no_history_and_attachment(self):
        self.data["events"] = []
        self.assertIn("No user prompts", render(self.data))
        self.data["events"] = [dict(kind="Attachment", id="A1", time=None, attachment="New angle")]
        self.assertIn("New angle", render(self.data))

    def test_update_preserves_notes(self):
        save(self.file, self.data)
        raw = self.file.read_text()
        self.file.write_text("Top\n" + raw + "\nBottom\n")
        self.events.append(dict(kind="Prompt", id="P004", time=None, text="Go back"))
        self.assertRaises(ValueError, save, self.file, self.data, True)
        save(self.file, self.data)
        self.assertEqual(save(self.file, self.data, True), "Up to date")
        self.assertTrue(self.file.read_text().endswith("\nBottom\n"))
        self.assertTrue(self.file.read_text().startswith("Top\n"))
        self.assertEqual(self.file.read_text().count("Go back"), 1)

    def test_refuse_loss_and_manual_edits(self):
        old = merge("", render(self.data))
        for name in ("P001", "P002"):
            self.assertRaises(ValueError, merge, old.replace(name, "changed"), render(self.data))
        self.events.pop(0)
        self.assertRaises(ValueError, merge, old, render(self.data))
        self.assertRaises(ValueError, merge, "An existing essay", render(self.data))

    def test_order_and_timezones(self):
        for wrong in ("2026-02-01T02:01:00Z", "2026-05-12T10:20:00"):
            self.events[1]["time"] = wrong
            self.assertRaises(ValueError, render, self.data)

    def test_duplicate_ids(self):
        self.events[1]["id"] = "p001"
        self.assertRaises(ValueError, render, self.data)

    def test_unsafe_links_and_text(self):
        for target in ("javascript:throw", "//unverified.invalid/a", "a/%2E%2E/file",
                       "https://example.org/?sig=test", "https://me@example.org"):
            self.assertRaises(ValueError, link, ["Example", target])
        self.events[0]["text"] = "![icon](https://example.org)\n<script>hello</script>"
        self.assertNotIn("![icon]", render(self.data))
        self.assertNotIn("<script>", render(self.data))
        self.events[0]["text"] = "access_" + "token=fictional"
        self.assertRaises(ValueError, render, self.data)

    def test_regular_file_only(self):
        self.file.symlink_to(self.file.with_suffix(".txt"))
        self.assertRaises(ValueError, save, self.file, self.data)

if __name__ == "__main__":
    unittest.main()
