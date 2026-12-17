"""Offline integration tests using the two installed editing skills."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


class DraftChecks(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.work = Path(folder.name)

    def invoke(self, command, *args, ok=True, **env):
        result = subprocess.run(
            [sys.executable, "-B", Path(__file__).with_name("check_drafts.py"), command,
             self.work, *args], env={**os.environ, **env}, text=True, capture_output=True)
        self.assertEqual(result.returncode == 0, ok, result.stdout + result.stderr)
        return result.stdout + result.stderr

    def test_missing_editor(self):
        for key in ("UNSLOP_DIR", "NO_AI_SLOP_DIR"):
            message = self.invoke("prepare", "--format", "x", ok=False, **{key: str(self.work)})
            self.assertIn("Missing", message)

    def test_voice_checks_cover_the_whole_draft_and_preserve_sources(self):
        self.invoke("prepare", "--format", "x")
        opening = "You can turn a sketch into a character that walks."
        cases = {
            "clean": ("I love this tool.", opening),
            "body": (opening, opening + "\n\nI love how the knees bend."),
            "variant": (opening, "i really LOVE this animation."),
            "boundary": (opening, "AI love stories can have surprising endings."),
            "quote": ('A viewer wrote “I love this walk.”', 'A viewer wrote “I love this walk.”'),
            "new_quote": (opening, '“I love the result.”'),
        }
        for key, (source, draft) in cases.items():
            (self.work / f"{key}.source.txt").write_text(source)
            (self.work / f"{key}.draft.txt").write_text(draft)
        self.invoke("scan", ok=False)
        report = json.loads((self.work / "report.json").read_text())
        self.assertEqual(len(report["questions"]["Meng’s voice"]), 3)
        for key, result in report["results"].items():
            blocked = any("I love" in issue for issue in result["blockers"])
            self.assertEqual(blocked, key in {"body", "variant", "new_quote"}, key)
        self.assertIn("I love", report["results"]["quote"]["review_words"])

    def test_checks_each_option_and_invalidates_old_reviews(self):
        self.invoke("prepare", "--format", "x")
        good = "I used version 4.5 to animate the rain on the window."
        for name in ("a", "b"):
            (self.work / (name + ".source.txt")).write_text(good)
            (self.work / (name + ".draft.txt")).write_text(good)
        draft = self.work / "b.draft.txt"
        draft.write_text("This is a game changer for anyone who wants to animate rain.")
        self.invoke("scan", ok=False)
        report = json.loads((self.work / "report.json").read_text())
        clean, bad = (report["results"][key] for key in ("a", "b"))
        self.assertFalse(clean["blockers"])
        self.assertIn("preservation", bad["blockers"])
        self.assertIn("game changer", bad["review_words"])
        self.assertIn("copy_gate", clean["voice"])
        self.assertEqual(clean["final"]["structure"]["genre"], "social")
        self.assertIn("silhouette", clean["final"])
        self.assertIn("readability", clean["final"])
        draft.write_text(good)
        self.invoke("scan")
        self.assertIn("incomplete", self.invoke("verify", ok=False))

        # Simulate the editor's responses only in this isolated synthetic fixture.
        review = self.work / "review.json"
        sample = json.loads(review.read_text())
        for row in sample["drafts"].values():
            row["context"] = "pass"
            row["rubric"] = dict.fromkeys(row["rubric"], 4)
            for answers in row["answers"].values():
                answers[:] = ["pass"] * len(answers)
        def verify(ok):
            review.write_text(json.dumps(sample))
            return self.invoke("verify", ok=ok)

        second = sample["drafts"]["b"]
        second["answers"]["Words to cut"][0] = "fail"
        self.assertIn("Words to cut", verify(False))
        second["answers"]["Words to cut"][0] = "pass"
        second["rubric"]["Directness"] = 3
        self.assertIn("rubric", verify(False))
        second["rubric"]["Directness"] = 4
        voice = second["answers"]["Meng’s voice"]
        voice[:] = ["n/a", "n/a", "n/a"]
        self.assertIn("Meng’s voice", verify(False))
        voice[:] = ["pass", "fail", "n/a"]
        self.assertIn("Meng’s voice", verify(False))
        voice[:] = ["pass", "pass", "fail"]
        self.assertIn("Meng’s voice", verify(False))
        voice[:] = ["pass", "n/a", "n/a"]
        self.assertIn("2 draft(s)", verify(True))
        draft.write_text(good + " A last-minute change.")
        self.assertIn("Files changed", verify(False))
        (self.work / "b.source.txt").write_text("A different baseline.")
        self.assertIn("Originals changed", self.invoke("scan", ok=False))


if __name__ == "__main__":
    unittest.main()
