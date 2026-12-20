"""Run from the skill directory with python3 -B -m unittest discover -s scripts."""

from copy import deepcopy
from itertools import product
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import scene_audit as qa


def example():
    return {
        "rate": "30000/1001", "frames": 90,
        "scenes": [
            {"number": n + 1, "start": n*30, "end": (n+1)*30}
            for n in range(3)
        ],
    }


def finding():
    return dict(at=65, issue="Coverage", evidence="Above the switch", fix="Move",
                kind="taste", protect="Timing")


def section(markdown, name):
    return markdown.partition("## " + name + "\n")[2].split("\n## ", 1)[0]


class TestSceneAudit(unittest.TestCase):
    def test_shared_change_respects_each_affected_scene(self):
        priority = ["locked", "unknown", "existing", "new"]
        for states in product(priority, repeat=3):
            with self.subTest(states=states):
                data = example()
                for s, state in zip(data["scenes"], states):
                    if state != "unknown":
                        s["origin"] = state
                s["findings"] = [dict(finding(), affects=[2, 1])]
                report = qa.audit(data)
                self.assertEqual(report.count("S3.1"), 1)
                expected = next(x for x in priority if x in states)
                self.assertIn("S3.1", section(report, qa.ROUTES[expected]))

    def test_unrelated_lock_and_open_check(self):
        data = example()
        data["scenes"][0]["origin"] = "locked"
        data["scenes"][2].update(origin="new", findings=[finding(), dict(finding(), kind="check")])
        snapshot = deepcopy(data)
        out = qa.audit(data)
        new = section(out, qa.ROUTES["new"])
        self.assertIn("S3.1", new)
        self.assertNotIn("S3.2", new)
        self.assertIn("S3.2", out)
        self.assertEqual(data, snapshot)

    def test_crop_and_rational_timing(self):
        data = example()
        data["scenes"][1]["layers"] = [
            dict(name="Browser", crop=[960, 1080], display=[1920, 1080]),
            dict(name="Untouched", crop=[3840, 2160], display=[1920, 1080]),
        ]
        data["scenes"][1]["cues"] = [dict(begin=1500, finish=2300, text="Across a cut.")]
        out = qa.audit(data)
        self.assertIn("00:00:01.001", out)
        self.assertIn("00:00:03.003", out)
        self.assertIn("2.000× width, 1.000× height", out)
        self.assertNotIn("Untouched", out)
        self.assertNotIn("Across a cut.", out)
        self.assertIn("298 ms after", out)
        self.assertIn("00:00:01.500–00:00:02.300", out)
        self.assertNotIn("| S2 | Timing |", out)
        self.assertNotIn(qa.ROUTES["existing"], out)

    def test_captions_and_untrusted_input(self):
        text = ("1\n00:00:00,000 --> 00:00:02,000\nSeven days | <go> [plan](x)\n\n"
                "2\n00:00:01,975 --> 00:00:04,500\nSeven days | <go> [plan](x)")
        with TemporaryDirectory() as folder:
            p = Path(folder) / "captions.srt"
            p.write_bytes(text.replace("\n", "\r\n").encode("utf-8-sig"))
            out = qa.audit(*qa.load(p))
            self.assertEqual(len(list(Path(folder).iterdir())), 1)
            self.assertIn("25 ms", out)
            self.assertIn("Also at 00:00:00.000", out)
            self.assertIn(r"\| &lt;go&gt; \[plan\]", out)
            self.assertNotIn("<go>", out)
            self.assertNotIn(qa.ROUTES["existing"], out)
            for bad in ('window.cut={};alert(1)', '{"origin":"existing","origin":"new"}'):
                p = Path(folder) / "list.js"
                p.write_text(bad)
                with self.assertRaises(ValueError):
                    qa.load(p)

    def test_transition_and_uncovered_frames_are_reported(self):
        data = example()
        data["scenes"][1]["start"] = 25
        data["scenes"][2]["start"] = 64
        out = qa.audit(data)
        self.assertIn("5 frame overlap", out)
        self.assertIn("4 frame gap", out)
        self.assertNotIn(qa.ROUTES["existing"], out)

    def test_incomplete_or_unsafe_ranges(self):
        for patch in (dict(start=29), dict(end=91), dict(number=2), dict(origin="draft"),
                      dict(findings=[dict(finding(), at=90)]),
                      dict(findings=[dict(finding(), affects=[4])]),
                      dict(layers=[dict(name="Zero", crop=[0, 2], display=[4, 3])])):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                data = example()
                data["scenes"][2].update(patch)
                qa.audit(data)
