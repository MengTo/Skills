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
    def test_attributes_only_the_supplied_request_and_keeps_text_private(self):
        data = example()
        data["promptRecords"] = {"private-ref": "Remove the 2.1× crop.\nKeep both feet."}
        good = dict(at=1, full=4, until=30, text="Remove the 2.1× crop. Keep both feet.",
                    credit="original", record="private-ref")
        data["promptCards"] = [
            good, dict(good, text="Keep both feet.", credit="excerpt"),
            dict(good, text="Hold both shoes.", credit="example"),
            dict(good, text="Remove the 21× crop. Keep both feet."),
            dict(good, text="Remove the crop.", credit="excerpt"),
            dict(good, record="missing"),
            dict(good, text="eep both feet.", credit="excerpt"),
        ]
        snapshot = deepcopy(data)
        report = qa.audit(data)
        self.assertEqual(snapshot, data)
        self.assertIn("7 on-screen prompts", report)
        self.assertEqual(report.count("| Prompt wording |"), 4)
        self.assertEqual(report.count("26 frames · 0.868s"), 7)
        self.assertIn("| Card 3 | S1 | example | f1–29 | f4", report)
        self.assertIn("Original wording differs", report)
        self.assertIn("Cited request unavailable", report)
        for value in ("feet", "21×", "shoes", "private-ref", "missing"):
            self.assertNotIn(value, report)

    def test_unlabeled_card_renders_past_the_cut(self):
        data = example()
        data["promptCards"] = [dict(at=10, full=33, until=45, text="Example"),
                               dict(at=30, full=None, until=60, text="Partial", credit="example"),
                               dict(at=60, until=90, text="Unknown", credit="example")]
        report = qa.audit(data)
        self.assertIn("| S1, S2 | Prompt wording | Card 1", report)
        self.assertIn("Identify the original request", report)
        self.assertIn("Full wording at f33 for 12 frames (0.400s)", report)
        self.assertIn("| S2 | Prompt wording | Card 2", report)
        self.assertIn("Complete wording never appears", report)
        self.assertIn("| Never | 0 frames |", report)
        self.assertIn("| Check | Unknown |", report)
        self.assertIn("Check when the last word appears", report)
        self.assertNotIn("awaiting approval", report)

    def test_invalid_prompt_inputs(self):
        d = dict(at=4, full=7, until=15, text="Sample")
        for bad in (dict(full=15), dict(at=8), dict(until=91), dict(text=" "),
                    dict(text=23), dict(credit="wrong"), dict(record={}, credit="original"),
                    dict(credit=[]), dict(full=False), dict(full=2)):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                qa.audit(dict(example(), promptCards=[dict(d, **bad)]))
        for wrong in ([], {"": "Sample"}, {"p": 3}):
            with self.assertRaises(ValueError):
                qa.audit(dict(example(), promptRecords=wrong))

    def test_fractional_source_sizes(self):
        data = example()
        layer = dict(at=1, crop=[474.55, 249.6331], display=[3840, 2020], name="Control")
        data["scenes"][0]["layers"] = [layer]
        self.assertIn("8.092× width", qa.audit(data))
        for bad in (True, "31.5", 0.0, float("nan"), float("inf"), -4):
            layer["crop"][0] = bad
            with self.assertRaises(ValueError):
                qa.audit(data)

    def test_presenter_does_not_double_count_dissolves(self):
        data = example()
        data["presenter"] = {
            "canvas": [3840, 2160], "widthPercent": [18, 22], "runtimePercent": 20,
            "runs": [
                dict(start=25, end=36, width=960, sourceWidth=810),
                dict(start=36, end=40, width=900, sourceWidth=810),
                dict(start=22, end=32, width=768, sourceWidth=810),
            ],
        }
        snapshot = deepcopy(data)
        out = qa.audit(data)
        self.assertIn("18 of 90 frames · 00:00:00.601 · 20.000% of runtime", out)
        self.assertIn("Width · 768–960 px", out)
        self.assertIn("S1, S2 | Presenter | Width above 18–22%", out)
        self.assertEqual(out.count("f25–39 · 15 frames"), 2)
        self.assertNotIn(qa.ROUTES["new"], out)
        self.assertEqual(data, snapshot)

    def test_presenter_union_and_warning_lengths(self):
        # Independent frame-by-frame check against unsorted spans and nested overlays.
        import random
        import re
        rng = random.Random(60)
        for _ in range(60):
            data = example()
            runs = []
            expected = {key: set() for key in ("visible", "above", "below", "enlarged")}
            for _ in range(rng.randrange(1, 22)):
                a, b = sorted(rng.sample(range(91), 2))
                w = rng.choice([170, 180, 200, 220, 230])
                runs.append(dict(start=a, end=b, width=w, sourceWidth=210))
                expected["visible"].update(range(a, b))
                if w < 180 or w > 220:
                    expected["below" if w < 180 else "above"].update(range(a, b))
                if w > 210:
                    expected["enlarged"].update(range(a, b))
            data["presenter"] = dict(canvas=[1000, 600], runs=runs, widthPercent=[18, 22])
            report = qa.audit(data)
            self.assertIn(f"{len(expected['visible'])} of 90 frames", report)
            for key in ("above", "below", "enlarged"):
                actual = []
                for row in report.splitlines():
                    if " | Presenter | " in row and key in row:
                        a, b = map(int, re.search(r" · f(\d+)–(\d+) · ", row).groups())
                        actual.extend(range(a, b+1))
                self.assertEqual(actual, sorted(expected[key]))

    def test_presenter_edges_and_missing_data(self):
        data = example()
        self.assertNotIn("Presenter visible", qa.audit(data))
        data["presenter"] = {"canvas": [1000, 600], "runs": []}
        self.assertIn("0 of 90 frames", qa.audit(data))
        spec = data["presenter"]
        spec["widthPercent"] = [18, 22]
        spec["runs"] = [dict(start=i, end=i+1, width=w, sourceWidth=220)
                        for i, w in enumerate((180, 220, 179, 221))]
        out = qa.audit(data)
        self.assertIn("below 18–22% of the frame · f2–2", out)
        self.assertIn("above 18–22% of the frame · f3–3", out)
        self.assertEqual(out.count(" | Presenter | "), 3)
        for change in (dict(canvas=[0, 10]), dict(widthPercent=[0, 10]),
                       dict(widthPercent=[22, 18]), dict(widthPercent=None),
                       dict(runtimePercent=True), dict(runtimePercent=101),
                       dict(runs=None), dict(runs=[dict(start=3, end=3, width=20)]),
                       dict(runs=[dict(start=1, end=5, width=20, sourceWidth=0)]),
                       dict(runs=[dict(start=1, end=91, width=20)])):
            with self.subTest(change=change), self.assertRaises(ValueError):
                qa.audit(dict(data, presenter=dict(spec, **change)))

    def test_shared_frame_or_span_keeps_strictest_status(self):
        data = example()
        first, mid, last = data["scenes"]
        first.update(origin="new", findings=[dict(finding(), at=10, until=61),
                                              dict(finding(), at=5, until=30)])
        mid.update(origin="existing", end=65)
        last.update(origin="locked")
        out = qa.audit(data)
        self.assertIn("S1.1", section(out, qa.ROUTES["locked"]))
        self.assertIn("S1.2", section(out, qa.ROUTES["new"]))
        last.update(origin="new", findings=[dict(finding(), at=62)])
        self.assertIn("S3.1", section(qa.audit(data), qa.ROUTES["existing"]))
        for stop in (9, 10, 91, 20.5):
            with self.subTest(stop=stop), self.assertRaises(ValueError):
                first["findings"][0]["until"] = stop
                qa.audit(data)

    def test_missing_history_during_insert(self):
        data = example()
        first, mid, last = data["scenes"]
        for scene in (first, mid, last):
            scene.update(origin="new")
        first.update(end=26, findings=[dict(finding(), at=24, until=80)])
        out = qa.audit(data)
        self.assertIn("unassigned frames", section(out, qa.ROUTES["unknown"]))
        self.assertNotIn(qa.ROUTES["new"], out)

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

    def test_attention_phrases_inside_sentences_are_only_leads(self):
        data = example()
        lines = [
            "Notice the arrow.",
            "Press play and you’ll notice a delay.",
            "Do you notice the gap?",
            "See the switch?",
            "Wait. What did you see first?",
            "Now see how the door closes.",
        ]
        data["scenes"][0]["cues"] = [
            dict(begin=120*i, finish=120*i+112, text=text)
            for i, text in enumerate(lines)
        ]
        out = qa.audit(data)
        self.assertEqual(out.count("Repeated cue · notice"), 3)
        self.assertEqual(out.count("Repeated cue · see"), 3)
        self.assertIn("0 submitted findings · 0 submitted checks · 6 inspection leads", out)
        self.assertIn("No approval recorded", out)

    def test_one_caption_counts_once_and_plain_speech_does_not_trigger(self):
        data = example()
        lines = [
            "You'll notice the lamp. Notice the door as well.",
            "You will notice where it lands.",
            "I didn't notice until I played it back.",
            "My first job was drawing notices.",
            "I see how it works.",
        ]
        data["scenes"][0]["cues"] = [
            dict(begin=110*i, finish=110*i+90, text=text)
            for i, text in enumerate(lines)
        ]
        self.assertNotIn("Repeated cue", qa.audit(data))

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

    def test_cuts_half_open_and_audio_not_an_approval(self):
        data = example()
        data["rate"] = 60
        data["scenes"][0].update(origin="existing", cues=[dict(begin=150, finish=500, text="hold")])
        data["proposedCuts"] = [dict(start=9, end=30), dict(start=12, end=21)]
        data["lessonLinks"] = [dict(name="At start", at=9), dict(name="Return", at=30),
                               dict(name="Exercise | <3>", at=20)]
        out = qa.audit(data)
        first, second = [line for line in out.splitlines() if line.startswith("| #")]
        self.assertIn("f9–29", first)
        self.assertIn("At start at f9", first)
        self.assertNotIn("At start at f9", second)
        self.assertNotIn("Return at f30", out)
        self.assertIn("Exercise \\| &lt;3&gt;", first)
        self.assertIn("No cue spans either edge", first)
        self.assertIn("Start inside S1 cue", second)
        self.assertIn("Return inside S1 cue", second)
        self.assertIn("overlaps #1", second)
        self.assertIn("0 submitted findings", out)
        self.assertIn("No approval recorded", out)

    def test_cut_preserves_crossing_voice_and_holes(self):
        data = example()
        data["scenes"][0].update(origin="locked", cues=[dict(begin=980, finish=1001, text="hold")])
        data["scenes"][1].update(origin="new", end=55)
        data["scenes"][2].update(origin="existing")
        data["proposedCuts"] = [dict(start=29, end=31), dict(start=30, end=55),
                                dict(start=55, end=60), dict(start=57, end=66)]
        lines = [s for s in qa.audit(data).splitlines() if s.startswith("| #")]
        self.assertIn("Protected", lines[0])
        self.assertIn("New work", lines[1])  # At 30000/1001 fps frame 30 is exactly 1001 ms.
        self.assertIn("unmapped", lines[2])
        self.assertIn("hold changes", lines[3])
        data["scenes"][0]["cues"][0]["finish"] = 1002
        lines = [s for s in qa.audit(data).splitlines() if s.startswith("| #")]
        self.assertIn("Protected", lines[1])
        self.assertIn("inside S1", lines[1])

    def test_cut_alternatives_and_independent_links(self):
        data = example()
        data["proposedCuts"] = [dict(start=30, end=60), dict(start=0, end=30), dict(start=60, end=90)]
        out = qa.audit(data)
        self.assertNotIn("overlaps #", out)
        self.assertIn("No captions supplied", out)
        self.assertIn("No links supplied", out)
        before = qa.audit(example())
        self.assertNotIn("Proposed omissions", before)
        self.assertEqual(qa.audit(dict(example(), proposedCuts=[], lessonLinks=[])), before)

    def test_bad_cut_or_link(self):
        for key, obj in (("proposedCuts", [dict(start=2, end=2)]), ("proposedCuts", {}),
                         ("proposedCuts", [dict(start=True, end=4)]),
                         ("proposedCuts", [dict(start=0, end=91)]), ("lessonLinks", [{"at": 5}]),
                         ("lessonLinks", [dict(at=90, name="End")]),
                         ("lessonLinks", [dict(at=0.2, name="Cut")])):
            with self.subTest(field=key, value=obj), self.assertRaises(ValueError):
                qa.audit(dict(example(), **{key: obj}))

    def test_dialogue_beyond_picture_keeps_gate_and_performance(self):
        data = example()
        for s in data["scenes"]:
            s.update(origin="new")
        data["scenes"][1]["origin"] = "locked"
        data["presenter"] = dict(canvas=[100, 80], runs=[
            dict(start=30, end=37, width=20), dict(start=35, end=42, width=25),
            dict(start=42, end=60, width=20)])
        data["proposedCuts"] = [dict(start=11, end=30, dialogue=[dict(start=11, end=45)])]
        data["lessonLinks"] = [dict(at=30, name="First pose")]
        out = qa.audit(data)
        picture, sound, pair = [x for x in out.splitlines() if x.startswith(("| #", "| D1.", "| Together"))]
        self.assertIn("New work", picture)
        self.assertNotIn("First pose", picture)
        self.assertIn("First pose at f30", sound)
        self.assertIn("Protected", pair)
        self.assertIn("Dialogue only · Presenter f30–44 (15 frames)", pair)
        self.assertIn("15 visible after", pair)
        self.assertIn("15 frames early at presenter f45", pair)
        self.assertIn("No approval recorded", out)

    def test_picture_follows_voice_can_bring_back_a_rejected_shot(self):
        data = example()
        data["proposedCuts"] = [
            dict(start=30, end=60, dialogue=[dict(start=15, end=49)]),
            dict(start=30, end=60, dialogue=[dict(start=31, end=51), dict(start=55, end=60)]),
            dict(start=30, end=60, dialogue=[dict(start=15, end=37), dict(start=37, end=60)]),
            dict(start=30, end=60, dialogue=[]),
        ]
        pairs = [s for s in qa.audit(data).splitlines() if s.startswith("| Together ")]
        self.assertIn("Picture kept if cut to dialogue · f49–59 (11 frames)", pairs[0])
        self.assertIn("Picture kept if cut to dialogue · f30 (1 frame), f51–54 (4 frames)", pairs[1])
        for row in pairs[2:]:
            self.assertNotIn("Picture kept", row)

    def test_matching_duration_can_still_split_the_take(self):
        data = example()
        data["presenter"] = dict(canvas=[100, 80], runs=[dict(start=10, end=80, width=20)])
        data["proposedCuts"] = [dict(start=40, end=60, dialogue=[
            dict(start=0, end=5), dict(start=5, end=10), dict(start=50, end=60)])]
        out = qa.audit(data)
        self.assertIn("D1.1 · f0–9", out)
        self.assertIn("D1.2 · f50–59", out)
        self.assertIn("Dialogue minus picture · +0 frames", out)
        self.assertIn("10 frames early at presenter f10", out)
        self.assertIn("Picture only · Presenter f40–49 (10 frames)", out)
        self.assertNotIn("early at presenter f60", out)
        self.assertNotIn("late at presenter f60", out)

    def test_picture_only_and_unspecified_audio_are_distinct(self):
        data = example()
        data["proposedCuts"] = [dict(start=30, end=60)]
        self.assertNotIn("## Dialogue checks", qa.audit(data))
        data["proposedCuts"][0]["dialogue"] = []
        self.assertIn("Presenter times unknown", qa.audit(data))
        data["presenter"] = dict(canvas=[100, 80], runs=[dict(start=60, end=90, width=20)])
        self.assertIn("30 frames late at presenter f60", qa.audit(data))
        data["proposedCuts"][0]["dialogue"] = [dict(start=30, end=60)]
        self.assertIn("No split detected", qa.audit(data))

    def test_fully_omitted_cue_owner_and_invalid_dialogue(self):
        data = example()
        data["scenes"][0].update(origin="locked", cues=[dict(begin=1150, finish=1400, text="Voice")])
        data["scenes"][1].update(origin="new")
        data["proposedCuts"] = [dict(start=60, end=90, dialogue=[dict(start=30, end=60)])]
        lines = qa.audit(data).splitlines()
        self.assertIn("S1, S2 · Protected", next(x for x in lines if x.startswith("| D1.1")))
        self.assertIn("Protected", next(x for x in lines if x.startswith("| Together")))
        for malformed in [None, 1, {}, [dict(start=False, end=30)], [dict(start=7, end=7)],
                          [dict(start=0, end=91)], [dict(start=0, end=40), dict(start=10, end=40)],
                          [dict(start=34, end=40), dict(start=30, end=31)]]:
            with self.subTest(malformed=malformed), self.assertRaises(ValueError):
                data["proposedCuts"][0]["dialogue"] = malformed
                qa.audit(data)

    def test_a_later_performance_can_block_a_new_scene_cut(self):
        data = example()
        for s in data["scenes"]:
            s.update(origin="new")
        data["scenes"][2]["origin"] = "locked"
        data["presenter"] = dict(canvas=[100, 80], runs=[dict(start=61, end=62, width=18)])
        data["proposedCuts"] = [dict(start=1, end=6, dialogue=[dict(start=5, end=18)])]
        out = qa.audit(data)
        together = next(line for line in out.splitlines() if line.startswith("| Together 1 |"))
        self.assertIn("Protected", together)
        self.assertIn("Check sync · S1, S2, S3", together)
        self.assertIn("8 frames early at presenter f61", together)
        data["proposedCuts"][0]["dialogue"] = [dict(start=5, end=10)]
        adjusted = qa.audit(data)
        self.assertIn("Together 1 | New work", adjusted)
        self.assertNotIn("Check sync", adjusted)

    def test_voice_leading_the_protected_picture_prevents_misrouting(self):
        for tracks in [None, [], [dict(start=23, end=27, width=15)]]:
            data = dict(rate=10, frames=40, scenes=[
                dict(number=1, start=0, end=30, origin="new"),
                dict(number=2, start=30, end=40, origin="locked",
                     cues=[dict(begin=2300, finish=3400, text="Return")])],
                proposedCuts=[dict(start=4, end=9, dialogue=[])])
            if tracks is not None:
                data["presenter"] = dict(canvas=[100, 90], runs=tracks)
            out = qa.audit(data)
            self.assertIn("Together 1 | Protected", out)
            self.assertIn("Check sync · S1, S2 · f9–39", out)
            self.assertIn("voice 5 frames late", out)
            self.assertEqual("Presenter times unknown" in out, tracks is None)
            # The offset now ends before the locked picture. Only its leading audio crosses it.
            data["proposedCuts"][0]["dialogue"] = [dict(start=25, end=30)]
            self.assertIn("Together 1 | Protected", qa.audit(data))
            data["proposedCuts"][0]["dialogue"] = [dict(start=19, end=24)]
            data["scenes"][1]["cues"][0]["begin"] = 1950
            self.assertIn("Together 1 | Protected", qa.audit(data))

    def test_equal_totals_cannot_hide_a_protected_voiceover(self):
        for tracks in [None, []]:
            data = dict(rate=10, frames=40, scenes=[
                dict(number=1, start=0, end=10, origin="new"),
                dict(number=2, start=10, end=30, origin="locked",
                     cues=[dict(begin=1400, finish=2200, text="Voiceover")]),
                dict(number=3, start=30, end=40, origin="new")],
                proposedCuts=[dict(start=4, end=9, dialogue=[dict(start=32, end=37)])])
            if tracks is not None:
                data["presenter"] = dict(canvas=[100, 90], runs=tracks)
            out = qa.audit(data)
            together = next(line for line in out.splitlines() if line.startswith("| Together"))
            self.assertIn("Protected", together)
            self.assertIn("voice 5 frames late", together)
            self.assertIn("+0 frames", together)
            self.assertIn("Check sync · S1, S2, S3 · f9–31", together)
            # A component cannot grant the opposite instruction.
            for line in out.splitlines():
                if line.startswith(("| #1", "| D1.")):
                    self.assertIn("scope only · see Together 1", line)
                    self.assertNotIn("correct during", line)

    def test_sync_window_carries_other_owners_even_when_all_its_pictures_are_new(self):
        data = dict(rate=10, frames=40, scenes=[
            dict(number=1, start=0, end=30, origin="new"),
            dict(number=2, start=30, end=40, origin="existing",
                 cues=[dict(begin=1500, finish=1900, text="Aside")])],
            proposedCuts=[dict(start=4, end=9, dialogue=[dict(start=20, end=25)])])
        self.assertIn("Together 1 | Existing scenes · awaiting approval", qa.audit(data))
        data["scenes"][1]["origin"] = "locked"
        self.assertIn("Together 1 | Protected", qa.audit(data))
        data["scenes"][1]["cues"][0].update(begin=2500, finish=3000)
        self.assertIn("Together 1 | New work", qa.audit(data))
        data["scenes"][0]["end"] = 12
        self.assertIn("Together 1 | Establish scene history", qa.audit(data))
        del data["proposedCuts"][0]["dialogue"]
        self.assertIn("picture only, sound unreported", qa.audit(data))
