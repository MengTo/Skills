import tempfile
import unittest
from pathlib import Path
from check_timing import check, coverage, codex_times


class EditTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.shots = [
            dict(id="a", start=0, end=50, layout="full", chapter=1, title_seconds=1.5, camera="off", demo="Codex · Run the scene"),
            dict(id="b", start=50, end=65, layout="framed", camera="off", demo=None),
            dict(id="c", start=65, end=90, layout="comparison", camera="overlay", demo=None),
            dict(id="d", start=90, end=100, layout="study", camera="off", demo=None),
        ]
        self.plan = dict(duration=100, scenes=self.shots)

    def test_time_not_slide_count(self):
        totals, notes = check(self.plan, self.root, 1)
        self.assertEqual(totals["full"], 50)
        self.assertEqual(totals["framed"], 15)
        self.assertFalse(notes)

    def test_overlay_counts_and_screen_time_does_not_assume_demo(self):
        self.shots[0]["demo"] = None
        self.shots[3]["camera"] = "presenter"
        totals, notes = check(self.plan, self.root, 1)
        self.assertEqual(coverage(self.shots), (35, 0))
        self.assertEqual(sum(totals.values()), 100)
        self.assertEqual(len(notes), 2)
        self.assertTrue(any("overlays" in s for s in notes))
        self.assertTrue(any("tool demos" in s for s in notes))

    def test_simultaneous_demo_and_inset(self):
        self.shots[0]["camera"] = "overlay"
        self.assertEqual(coverage(self.shots), (75, 50))
        totals, notes = check(self.plan, self.root, 1)
        self.assertEqual(len(notes), 1)
        self.assertEqual(sum(totals.values()), 100)

    def test_missing_and_invalid_attributes(self):
        for field, value in (("camera", None), ("camera", True), ("demo", True), ("demo", "   ")):
            with self.subTest(field=field, value=value):
                saved = self.shots[1].pop(field)
                self.assertRaises(ValueError, check, self.plan, self.root, 1)
                self.shots[1][field] = value
                self.assertRaises(ValueError, check, self.plan, self.root, 1)
                self.shots[1][field] = saved

    def test_presentation_limits_are_inclusive(self):
        for end, ok in ((59, False), (60, True), (70, True), (71, False)):
            self.shots[1]["end"] = self.shots[2]["start"] = end
            notes = check(self.plan, self.root, 1)[1]
            self.assertEqual(any("10–20%" in s for s in notes), not ok)

    def standard_plan(self):
        import json
        path = Path(__file__).resolve().parents[1] / "references" / "example.json"
        return json.loads(path.read_text(encoding="utf-8"))

    def test_both_confirmed_and_unconfirmed_partner_minute(self):
        data = self.standard_plan()
        for item in data["scenes"]:
            if item.get("segment") == "fallback":
                item["segment"] = "sponsor"
        self.assertFalse(check(data, self.root)[1])
        next(item for item in data["scenes"] if item.get("segment") == "sponsor")["segment"] = "fallback"
        self.assertRaises(ValueError, check, data, self.root)

    def test_first_minute_and_roadmap_order(self):
        data = self.standard_plan()
        data["scenes"][0]["segment"] = "intro"
        self.assertRaises(ValueError, check, data, self.root)
        self.assertFalse(check(data, self.root, standard_opening=False)[1])

    def test_boundary_and_chapter_one_time(self):
        for boundary in (60, 90, 120, 180):
            data = self.standard_plan()
            rows = data["scenes"]
            i = next(i for i, r in enumerate(rows) if r["start"] == boundary)
            rows[i-1]["end"] = rows[i]["start"] = boundary + 1
            self.assertRaises(ValueError, check, data, self.root)

    def test_example_matches_30_minute_plan(self):
        import json
        path = Path(__file__).resolve().parents[1] / "references" / "example.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        totals, notes = check(data, path.parent)
        self.assertEqual(coverage(data["scenes"]), (450, 900))
        self.assertEqual((totals["full"], totals["framed"]), (900, 270))
        self.assertFalse(notes)

    def test_codex_coverage_independent_of_demo_and_primary_layout(self):
        data = self.standard_plan()
        rows = data["scenes"]
        self.assertEqual(sum(codex_times(rows).values()), 900)
        self.assertTrue(any(row["codex"] and row["demo"] is None for row in rows))
        self.assertTrue(any(row["demo"] and row["codex"] is None for row in rows))
        item = next(row for row in rows if row["codex"] == "chat")
        item["codex"] = None
        self.assertEqual(coverage(rows), (450, 900))
        notes = check(data, self.root)[1]
        self.assertEqual(len(notes), 1)
        self.assertIn("Codex UI", notes[0])

    def test_require_codex_surface_on_every_shot(self):
        data = self.standard_plan()
        data.pop("codex_tutorial")
        row = data["scenes"][0]
        del row["codex"]
        self.assertRaisesRegex(ValueError, "needs codex", check, data, self.root)
        for value in ("external", "", True, ["chat", "browser"]):
            with self.subTest(value=value):
                row["codex"] = value
                self.assertRaisesRegex(ValueError, "needs codex", check, data, self.root)

    def test_codex_flag_detects_absent_coverage(self):
        self.assertFalse(check(self.plan, self.root, 1)[1])
        with self.assertRaisesRegex(ValueError, "needs codex"):
            check(self.plan, self.root, 1, require_codex=True)
        self.plan["codex_tutorial"] = True
        self.assertRaisesRegex(ValueError, "needs codex", check, self.plan, self.root, 1)
        self.plan["codex_tutorial"] = "false"
        self.assertRaisesRegex(ValueError, "must be true or false", check, self.plan, self.root, 1)

    def test_codex_plugins_cannot_be_replaced_with_chat(self):
        data = self.standard_plan()
        for row in data["scenes"]:
            if row["codex"] == "plugins":
                row["codex"] = "chat"
        self.assertEqual(sum(codex_times(data["scenes"]).values()), 900)
        self.assertTrue(any("plugins" in n for n in check(data, self.root)[1]))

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
