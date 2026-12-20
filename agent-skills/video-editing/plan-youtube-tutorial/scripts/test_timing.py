import tempfile
import unittest
from pathlib import Path
from check_timing import check


class EditTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.shots = [
            dict(id="a", start=0, end=50, layout="full", chapter=1, title_seconds=1.5),
            dict(id="b", start=50, end=65, layout="framed"),
            dict(id="c", start=65, end=100, layout="comparison"),
        ]
        self.plan = dict(duration=100, scenes=self.shots)

    def test_time_not_slide_count(self):
        totals, notes = check(self.plan, self.root, 1)
        self.assertEqual(totals["full"], 50)
        self.assertEqual(totals["framed"], 15)
        self.assertFalse(notes)

    def test_gap_overlap_or_repeated_id(self):
        for field, value in (("start", 51), ("start", 49), ("id", "a")):
            with self.subTest(field=field, value=value):
                old = self.shots[1][field]
                self.shots[1][field] = value
                self.assertRaises(ValueError, check, self.plan, self.root, 1)
                self.shots[1][field] = old

    def test_short_title_or_missing_chapter(self):
        self.assertRaises(ValueError, check, self.plan, self.root, 2)
        self.shots[0]["title_seconds"] = .5
        self.assertRaises(ValueError, check, self.plan, self.root, 1)

    def test_missing_image(self):
        self.shots[2]["image"] = "missing.jpg"
        self.assertRaises(ValueError, check, self.plan, self.root, 1)

    def test_repeated_presentations(self):
        self.shots[2]["layout"] = "framed"
        self.assertTrue(any("repeats" in s for s in check(self.plan, self.root, 1)[1]))


if __name__ == "__main__":
    unittest.main()
