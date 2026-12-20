#!/usr/bin/env python3
"""Screen a scene list or SRT for review. Read one local file and print Markdown."""

import argparse
from collections import Counter, defaultdict
from fractions import Fraction
from html import escape
import json
import math
from pathlib import Path
import re

ROUTES = {
    "locked": "Protected · leave intact",
    "unknown": "Establish scene history · hold changes",
    "existing": "Existing scenes · awaiting approval",
    "new": "New work · correct during the requested build",
}
SEVERITIES = ("block", "major", "minor")
SRT_CLOCK = r"(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})"
TIMING = re.compile(SRT_CLOCK + r"\s*-->\s*" + SRT_CLOCK)
POINTER = re.compile(
    r"(?:^|[.!?,]\s+)(?:(?:now|so|and|but|i mean|can you|do you|you['’]ll)\s+)*"
    r"(watch|notice|see|look|follow|right here|right there|as you can see)\b", re.I)
# A short prompt can come after a clause or inside an attention question.
IN_LINE = re.compile(
    r"\b(?:you['’]ll|you will)\s+(notice)\b"
    r"|\bwhat (?:do|did|can) you (see|notice) first\b", re.I)
COUNT = (r"(?:\d[\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|"
         r"thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|"
         r"twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)")
CLAIM = re.compile(r"(?<!\w)(?:[$€£]\s?\d|" + COUNT + r"\s?(?:%|×|x\b|"
                   r"(?:credits?|hours?|days?|years?|times?|dollars?|users?|minutes?|percent)\b))", re.I)


def require(test, where):
    if not test:
        raise ValueError(where)


def integer(value, where):
    require(type(value) is int and value >= 0, f"{where} must be a nonnegative integer")
    return value


def rows(value, where):
    require(isinstance(value, list) and all(isinstance(x, dict) for x in value),
            f"{where} must be a list of objects")
    return value


def clean(value):
    # Keep line breaks, table delimiters and inline HTML out of report fields.
    line = " ".join(str(value).split())
    return re.sub(r"([\\|\[\]*_~`])", r"\\\1", escape(line, quote=False))


def label(value, where):
    require(isinstance(value, str) and value.strip(), f"{where} needs text")
    return clean(value)


def stamp(ms):
    minutes, tail = divmod(round(ms), 60000)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02}:{minutes:02}:{tail // 1000:02}.{tail % 1000:03}"


def captions(text):
    def millis(t):
        h, m, s, u = map(int, t)
        return ((h * 60 + m) * 60 + s) * 1000 + u
    cues = []
    for i, block in enumerate(re.split(r"\n[ \t]*\n+", text.strip()), 1):
        lines = block.splitlines()
        if lines and lines[0].strip().isdigit():
            lines.pop(0)
        match = TIMING.fullmatch(lines[0].strip()) if lines else None
        require(match and len(lines) > 1, f"Invalid SRT cue {i}")
        fields = match.groups()
        cues.append(dict(begin=millis(fields[:4]), finish=millis(fields[4:]),
                         text=" ".join(lines[1:])))
    end = max(x["finish"] for x in cues)
    return {"rate": 1000, "frames": end,
            "scenes": [dict(number=1, start=0, end=end, cues=cues)]}


def unique_keys(pairs):
    obj = {}
    for k, v in pairs:
        require(k not in obj, f"Repeated JSON key {k!r}")
        obj[k] = v
    return obj


def load(path):
    text = path.read_text(encoding="utf-8-sig").strip()
    if path.suffix.lower() == ".srt":
        return captions(text), True
    if text.startswith("window.cut="):
        text = text[len("window.cut="):].strip().rstrip(";")
    return json.loads(text, object_pairs_hook=unique_keys), False


def route(states):
    # The most restrictive affected scene controls the proposal.
    return next(key for key in ROUTES if key in states)


def dimensions(pair, where, *, fractional=False):
    require(isinstance(pair, list) and len(pair) == 2, f"{where} needs [width, height]")
    for x in pair:
        if fractional:
            require(type(x) in (int, float) and 0 < x and math.isfinite(x), f"Invalid size at {where}")
        else:
            require(integer(x, where) > 0, f"Zero dimension at {where}")
    return pair


def union(spans):
    merged = []
    for a, b in sorted(spans):
        if merged and a <= merged[-1][1]:
            merged[-1][1] = max(b, merged[-1][1])
        else:
            merged.append([a, b])
    return merged


def presenter(spec, frames, clock, limits, leads):
    """Measure supplied visible intervals. Don't infer presence from narration."""
    require(isinstance(spec, dict), "presenter needs an object")
    canvas, _ = dimensions(spec.get("canvas"), "presenter canvas")

    def percent(value, where):
        require(type(value) in (int, float) and 0 <= value <= 100, f"Invalid {where}")
        return Fraction(str(value))

    band = spec.get("widthPercent")
    if "widthPercent" in spec:
        require(isinstance(band, list) and len(band) == 2, "widthPercent needs [minimum, maximum]")
        lo, hi = [percent(x, "widthPercent") for x in band]
        require(0 < lo <= hi, "Invalid widthPercent range")

    spans, flags = [], defaultdict(list)
    for r in rows(spec.get("runs"), "presenter runs"):
        a, b, w = (integer(r.get(k), "presenter " + k) for k in ("start", "end", "width"))
        require(a < b <= frames and 0 < w <= canvas, "Invalid presenter range or width")
        spans.append((a, b))
        pct = Fraction(w * 100, canvas)
        if band and not lo <= pct <= hi:
            side = "below" if pct < lo else "above"
            flags[f"Width {side} {band[0]}–{band[1]}% of the frame"].append((a, b))
        if "sourceWidth" in r:
            sw = integer(r["sourceWidth"], "presenter sourceWidth")
            require(sw, "Zero sourceWidth")
            if w > sw:
                flags["Presenter enlarged beyond the usable crop"].append((a, b))

    active = sum(b - a for a, b in union(spans))
    subtitle = (f"Presenter visible · {active} of {frames} frames · {stamp(clock(active))} · "
                f"{100*active/frames:.3f}% of runtime")
    if "runtimePercent" in spec:
        target = percent(spec["runtimePercent"], "runtimePercent")
        subtitle += f" · brief {float(target):g}% of runtime"
    if spans:
        widths = [x["width"] for x in spec["runs"]]
        subtitle += (f". Width · {min(widths)}–{max(widths)} px on a {canvas} px canvas "
                     f"({min(widths)*100/canvas:.2f}–{max(widths)*100/canvas:.2f}%).")
    for note, ranges in flags.items():
        for a, b in union(ranges):
            who = ", ".join(f"S{n}" for n, (x, y) in limits.items() if x < b and a < y)
            leads.append((clock(a), who or "Unmapped", "Presenter", f"{note} · f{a}–{b-1} · "
                          f"{b-a} frames. Compare the full action with a clean view."))
    return subtitle


def check_cards(cards, records, frames, clock, limits, leads):
    """Compare supplied wording locally. Never reproduce the card or its source in the report."""
    require(isinstance(records, dict), "promptRecords needs an object")
    for key, text in records.items():
        require(isinstance(key, str) and key.strip() and isinstance(text, str) and text.strip(),
                "Prompt records need nonempty string IDs and text")
    holds = []
    for i, card in enumerate(rows(cards, "promptCards"), 1):
        ref = f"Card {i}"
        a, b = [integer(card.get(k), ref + " " + k) for k in ("at", "until")]
        require(a < b <= frames, "Invalid range for " + ref)
        affected = [n for n, (x, y) in limits.items() if x < b and a < y]
        who = ", ".join(f"S{n}" for n in affected) or "Unmapped"
        issues = []
        text = card.get("text")
        require(isinstance(text, str) and text.strip(), ref + " needs text")
        label = card.get("credit", "unlabeled")
        require(label in ("original", "excerpt", "example", "unlabeled"),
                "Unknown credit for " + ref)
        if label in ("original", "excerpt"):
            key = card.get("record")
            require(key is None or isinstance(key, str), "Bad record ID for " + ref)
            if key not in records:
                issues.append("Cited request unavailable. Verify before attribution.")
            else:
                # Ignore wrapping. Preserve case, spelling, signs, punctuation and tool versions.
                given = " ".join(text.split())
                source = " ".join(records[key].split())
                if label == "original" and given != source:
                    issues.append("Original wording differs. Check the request or label the example.")
                if label == "excerpt" and not re.search(r"(?<!\w)" + re.escape(given) + r"(?!\w)", source):
                    issues.append("Excerpt is not continuous in the cited request.")
        elif label == "unlabeled":
            issues.append("Identify the original request, excerpt or teaching example.")
        tail = ""
        first, duration = "Check", "Unknown"
        if "full" not in card:
            issues.append("Check when the last word appears.")
        elif card["full"] is None:
            first, duration = "Never", "0 frames"
            issues.append("Complete wording never appears.")
        else:
            full = integer(card["full"], ref + " full")
            require(a <= full < b, "Invalid complete-text frame for " + ref)
            tail = f" Full wording at f{full} for {b-full} frames ({float(clock(b-full))/1000:.3f}s)."
            first = f"f{full} · {stamp(clock(full))}"
            duration = f"{b-full} frames · {float(clock(b-full))/1000:.3f}s"
        holds.append((a, i, f"| {ref} | {who} | {label} | f{a}–{b-1} | {first} | {duration} |"))
        if len(affected) > 1:
            issues.append("Check legibility across the picture change.")
        if sum(min(b, limits[n][1]) - max(a, limits[n][0]) for n in affected) < b - a:
            issues.append("Check time outside mapped scenes.")
        if issues:
            note = f"{ref} · f{a}–{b-1}. " + " ".join(issues) + tail
            leads.append((clock(a), who, "Prompt wording", note))
    return [row for _, _, row in sorted(holds)]


def affected_span(at, stop, limits, origins, related=()):
    """Use the strictest affected origin, including gaps and overlapping pictures."""
    group = list(dict.fromkeys(related))
    covered, gap = at, False
    for n, (lo, hi) in limits.items():
        if lo < stop and at < hi:
            if n not in group:
                group.append(n)
            gap |= lo > covered
            covered = max(covered, hi)
    gap |= covered < stop
    states = [origins[n] for n in group]
    return group, gap, route(states + (["unknown"] if gap else []))


def check_cuts(data, frames, clock, limits, origins, cues):
    """Keep picture proposals separate from optional listening edits on the original clock."""
    links, tests, spans, sound = [], [], [], []
    for i, ref in enumerate(rows(data.get("lessonLinks", []), "lessonLinks"), 1):
        at = integer(ref.get("at"), f"Link {i} at")
        require(at < frames, f"Link {i} outside the movie")
        links.append((at, label(ref.get("name"), f"Link {i} name")))
    links.sort()

    def span(item, name):
        a = integer(item.get("start"), name + " start")
        b = integer(item.get("end"), name + " end")
        require(a < b <= frames, f"Bad frame range for {name}")
        return a, b

    def scope(start, end):
        left, right = clock(start), clock(end)
        owners = [s for a, b, s, _ in cues if a < right and left < b]
        group, gap, target = affected_span(start, end, limits, origins, owners)
        # Group only consecutive scene IDs in timeline order.
        runs = []
        for n in sorted(group, key=lambda n: (limits[n][0], n)):
            if runs and n == runs[-1][-1] + 1:
                runs[-1].append(n)
            else:
                runs.append([n])
        names = [f"S{r[0]}–S{r[-1]}" if len(r) > 3 else ", ".join(f"S{x}" for x in r)
                 for r in runs]
        return ", ".join(names + (["unmapped"] if gap else [])), target

    def inspect(start, end):
        edges = []
        left, right = clock(start), clock(end)
        for begin, finish, scene, _ in cues:
            for tag, t in (("Start", left), ("Return", right)):
                if begin < t < finish:
                    edges.append(f"{tag} inside S{scene} cue {stamp(begin)}–{stamp(finish)}")
        who, target = scope(start, end)
        hits = [f"{name} at f{f}" for f, name in links if start <= f < end]
        return (who, target, " · ".join(edges) or ("No cue spans either edge" if cues else "No captions supplied"),
                " · ".join(hits) or ("None inside" if links else "No links supplied"))

    shown = union((r["start"], r["end"]) for r in data.get("presenter", {}).get("runs", []))

    def frame_range(x, y):
        return f"f{x}–{y-1} ({y-x} frames)" if y-x > 1 else f"f{x} (1 frame)"

    def on_camera(start, end, prefix=""):
        notes = []
        for a, b in shown:
            if a >= end or start >= b:
                continue
            x, y = max(start, a), min(end, b)
            notes.append(prefix + "Presenter " + frame_range(x, y))
            if a < start:
                notes.append(f"{start-a} visible before")
            if b > end:
                notes.append(f"{b-end} visible after")
        return " · ".join(notes)

    for i, cut in enumerate(rows(data.get("proposedCuts", []), "proposedCuts"), 1):
        start, end = span(cut, f"cut {i}")
        who, target, edges, hits = inspect(start, end)
        other = [f"#{j}" for j, (lo, hi) in enumerate(spans, 1) if start < hi and lo < end]
        spans.append((start, end))
        overlap = " · overlaps " + ", ".join(other) if other else ""
        view = on_camera(start, end)
        if view:
            edges += " · " + view
        paired = "dialogue" in cut

        def component(gate):
            if paired:
                return f"{ROUTES[gate].split(' · ')[0]} · scope only · see Together {i}"
            return ROUTES[gate] + " · picture only, sound unreported"

        tests.append(f"| #{i} · f{start}–{end-1} · {stamp(clock(start))}–{stamp(clock(end))}{overlap} "
                     f"| {who} · {component(target)} | {edges} | {hits} |")
        if "dialogue" not in cut:
            continue
        parts = rows(cut["dialogue"], f"Cut {i} dialogue")
        regions = [span(p, f"cut {i} dialogue {j}") for j, p in enumerate(parts, 1)]
        # Merge touching removals so a split in the input creates no artificial cut.
        require(all(b <= c for (_, b), (c, _) in zip(regions, regions[1:])),
                f"Cut {i} dialogue must be ordered without overlap")
        regions = union(regions)
        states = [target]
        for j, (a, b) in enumerate(regions, 1):
            group, gate, detail, markers = inspect(a, b)
            states.append(gate)
            sound.append(f"| D{i}.{j} · f{a}–{b-1} · {stamp(clock(a))}–{stamp(clock(b))} "
                         f"| {group} · {component(gate)} | {detail} | {markers} |")
        delta = sum(b-a for a, b in regions) - (end-start)
        check, remaining = [], []
        if "presenter" not in data:
            check.append("Presenter times unknown")
        # Equal totals can hide a shifted passage between two removals. Include
        # *all* pictures and cue owners, even before the speaker enters the frame.
        points = sorted({start, end, frames} | {p for r in regions for p in r})
        for a, b in zip(points, points[1:]):
            picture = start <= a < end
            dialogue = any(x <= a < y for x, y in regions)
            # A voice cut can put a rejected shot back on screen for a few frames
            # if its boundaries are later applied to both tracks.
            if picture and not dialogue and regions:
                remaining.append(frame_range(a, b))
            if picture != dialogue:
                visible = on_camera(a, b, "Picture only · " if picture else "Dialogue only · ")
                if visible:
                    check.append(visible)
            if picture or dialogue:
                continue
            offset = sum(y-x for x, y in regions if y <= a) - (end-start if end <= a else 0)
            if not offset:
                continue
            owners, guard = scope(a, b)
            states.append(guard)
            check.append(f"Check sync · {owners} · f{a}–{b-1}")
            at = next((max(a, u) for u, v in shown if u < b and a < v), None)
            side = "early" if offset > 0 else "late"
            where = f" at presenter f{at}" if at is not None else ""
            check.append(f"Direct join · voice {abs(offset)} frames {side}{where}")
        difference = f"Dialogue minus picture · {delta:+d} frames"
        if remaining:
            difference += " · Picture kept if cut to dialogue · " + ", ".join(remaining)
        sound.append(f"| Together {i} | {ROUTES[route(states)]} | {difference} | "
                     f"{' · '.join(check) or 'No split detected in supplied presenter ranges'} |")
    return tests, sound


def audit(data, srt=False):
    require(isinstance(data, dict), "Expected a JSON object")
    rate = Fraction(str(data.get("rate")))
    require(0 < rate <= 10000, "Invalid rate")
    frames = integer(data.get("frames"), "frames")
    scenes = rows(data.get("scenes"), "scenes")
    require(scenes and frames, "Empty timeline")
    def clock(frame):
        return Fraction(frame * 1000, 1) / rate

    origins, limits = {}, {}
    cues, leads, decisions, evidence = [], [], defaultdict(list), []
    last, edge = 0, 0
    layers = 0
    windows = defaultdict(list)

    for s in scenes:
        n = integer(s.get("number"), "scene number")
        require(n not in origins, f"Duplicate scene {n}")
        a = integer(s.get("start"), f"Scene {n} start")
        b = integer(s.get("end"), f"Scene {n} end")
        require(a < b <= frames, f"Bad frame range in scene {n}")
        require(a >= last, f"Out-of-order scene {n}")
        last = a
        if a != edge:
            leads.append((clock(min(a, edge)), f"S{n}", "Picture map",
                          f"{abs(a-edge)} frame {'gap' if a > edge else 'overlap'}. Check the cut or transition."))
        edge = max(edge, b)
        origins[n] = s.get("origin", "unknown")
        require(isinstance(origins[n], str) and origins[n] in ROUTES, f"Unknown origin in scene {n}")
        limits[n] = (a, b)
        for c in rows(s.get("cues", []), f"Scene {n} cues"):
            p, q = (integer(c.get(k), f"Scene {n} cue {k}") for k in ("begin", "finish"))
            require(p < q, f"Bad cue range in scene {n}")
            label(c.get("text"), f"Scene {n} cue")
            cues.append((p, q, n, c["text"]))
            windows[n].append((p, q))
        for layer in rows(s.get("layers", []), f"Scene {n} layers"):
            name = label(layer.get("name"), f"Scene {n} layer name")
            w, h = dimensions(layer.get("crop"), f"S{n} crop", fractional=True)
            x, y = dimensions(layer.get("display"), f"S{n} display", fractional=True)
            at = integer(layer.get("at", a), f"S{n} layer at")
            require(a <= at < b, f"Layer outside scene {n}")
            layers += 1
            if x > w or y > h:
                leads.append((clock(at), f"S{n}", "Raster enlargement",
                              f"{name} · {w}×{h} to {x}×{y} · {x/w:.3f}× width, {y/h:.3f}× height. Check native detail."))
    cards = data.get("promptCards", [])
    holds = check_cards(cards, data.get("promptRecords", {}), frames, clock, limits, leads)
    if edge < frames:
        leads.append((clock(edge), "End", "Picture map", f"{frames-edge} unmapped frames."))

    for n, s in zip(origins, scenes):
        for i, item in enumerate(rows(s.get("findings", []), f"S{n} findings"), 1):
            ref = f"S{n}.{i}"
            kind = item.get("kind")
            require(kind in ("confirmed", "taste", "check"), f"Unknown finding kind at {ref}")
            level = item.get("severity", "major")
            require(level in SEVERITIES, f"Unknown severity at {ref}")
            at = integer(item.get("at"), f"{ref} at")
            a, b = limits[n]
            require(a <= at < b, f"Finding outside scene at {ref}")
            affected = item.get("affects", [])
            require(isinstance(affected, list), f"{ref} affects needs scene numbers")
            group = list(dict.fromkeys([n] + [integer(x, f"{ref} affects") for x in affected]))
            require(all(x in origins for x in group), f"Unmapped related scene at {ref}")
            # An insert or transition can touch protected material even when labeled new.
            stop = integer(item.get("until", at + 1), f"{ref} until")
            require(at < stop <= frames, f"Invalid finding span at {ref}")
            group, unmapped, target = affected_span(at, stop, limits, origins, group)
            where = ", ".join(f"S{x} {stamp(clock(limits[x][0]))}–{stamp(clock(limits[x][1]))}" for x in group)
            if unmapped:
                where += ", unassigned frames"
            moment = f"f{at}" if stop == at + 1 else f"f{at}–{stop-1} · through {stamp(clock(stop-1))}"
            issue, proof, fix, protect = [label(item.get(k), f"{ref} {k}")
                                          for k in ("issue", "evidence", "fix", "protect")]
            line = (f"| {ref} · {level} · {kind} | {stamp(clock(at))} · {moment} · {where} | "
                    f"{issue} · {proof} | {fix} | {protect} |")
            queue = evidence if kind == "check" else decisions[target]
            queue.append((SEVERITIES.index(level), at, line))

    phrases, pointers = {}, defaultdict(list)
    longest = 0
    for p, q, n, raw in sorted(cues, key=lambda c: c[0]):
        who = "Cue" if srt else f"S{n}"
        a, b = map(clock, limits[n])
        if p < longest:
            leads.append((p, who, "Captions", f"Overlaps earlier text by {min(q, longest)-p} ms. Check readability."))
        longest = max(q, longest)
        if q > clock(frames) or p >= b or q <= a:
            leads.append((p, who, "Timing", f"Check assigned scene and end {stamp(q)}."))
        norm = " ".join(re.findall(r"\w+", raw.casefold()))
        sample = clean(raw if len(raw) <= 135 else raw[:132] + "…")
        if len(norm.split()) >= 4:
            if norm in phrases:
                leads.append((p, who, "Repeated line", f"Also at {stamp(phrases[norm])} · {sample}"))
            else:
                phrases[norm] = p
        hits = POINTER.findall(raw)
        hits.extend(a or b for a, b in IN_LINE.findall(raw))
        for hit in dict.fromkeys(k.casefold() for k in hits):
            pointers[hit].append((p, who, sample))
        if CLAIM.search(raw):
            leads.append((p, who, "Check source", sample))
    for word, instances in pointers.items():
        if len(instances) >= 3:
            for p, who, sample in instances:
                leads.append((p, who, "Repeated cue · " + clean(word), sample))

    result = ["# Scene review", ""]
    if srt:
        result.append("Captions only. Scene boundaries, picture, voice and full duration are unknown.")
    else:
        result.append(f"{len(scenes)} scenes · {frames} frames at {rate} fps · {stamp(clock(frames))} · "
                      f"{layers} raster measurements")
        if cards:
            noun = "prompt" if len(cards) == 1 else "prompts"
            result.append(f"{len(cards)} on-screen {noun} · verify the action, source and reading time.")
        counts = Counter(origins.values())
        result.append(" · ".join(f"{counts[k]} {k}" for k in ROUTES))
        if "presenter" in data:
            result.append(presenter(data["presenter"], frames, clock, limits, leads))
    result.extend([f"{len(cues)} captions · {sum(map(len, decisions.values()))} submitted findings · "
                   f"{len(evidence)} submitted checks · {len(leads)} inspection leads", "",
                   "No media inspected or changed. No approval recorded. Empty sections do not establish a pass."])
    sections = [(ROUTES[k], decisions[k]) for k in ROUTES] + [("Needs evidence · verify first", evidence)]
    for title, group in sections:
        if group:
            result.extend(["", "## " + title, "",
                           "| ID · severity · basis | Moment · affected ranges | Issue and evidence | Proposed action | Protect |",
                           "| --- | --- | --- | --- | --- |"])
            result.extend(row[-1] for row in sorted(group))
    cuts, sound = check_cuts(data, frames, clock, limits, origins, cues)
    if cuts:
        result.extend(["", "## Proposed omissions · verify before deciding", "",
                       "Evaluate each proposal separately. With dialogue, use Together for the decision. The last frame number is included. The end time is the first frame outside the cut, or the end of the timeline. "
                       "Check the sound separately and retime surviving links after approval.", "",
                       "| Picture | Affected scenes and cue owners | Caption edges and presenter | Links inside the cut |",
                       "| --- | --- | --- | --- |", *cuts])
    if sound:
        result.extend(["", "## Dialogue checks · keep the performance in sync", "",
                       "D1.1 is the first sound cut for picture proposal 1. Together includes every shifted picture and cue. Use the strictest "
                       "affected scene. A positive difference removes more sound than picture. "
                       "Direct joins assume each track closes its own gaps. Picture kept shows what would survive from the proposed "
                       "picture omission if the editor used the sound boundaries for both tracks. Check every return.", "",
                       "| Sound on original clock | Affected scenes and cue owners | Caption edges or difference | Links or presenter at risk |",
                       "| --- | --- | --- | --- |", *sound])
    if holds:
        result.extend(["", "## On-screen prompts · check the full wording at playback speed", "",
                       "Credit is the supplied label. Frame ranges include the last visible frame.", "",
                       "| Card | Scene | Credit | Visible | Complete from | Readable hold |",
                       "| --- | --- | --- | --- | --- | --- |", *holds])
    if leads:
        result.extend(["", "## Inspection leads · check before proposing edits", "",
                       "| Time | Source | Check | Observation |", "| --- | --- | --- | --- |"])
        result.extend(f"| {stamp(p)} | {who} | {kind} | {note} |" for p, who, kind, note in sorted(leads))
    if not srt:
        result.extend(["", "## Scene map · verify picture and sound", "",
                       "Cue windows span the first to last assigned text. Preserve complete lines across picture cuts. "
                       "An empty window does not establish silence.", "",
                       "| Scene | Origin | Picture in–out | Cues · window | Crosses picture boundary |",
                       "| --- | --- | --- | --- | --- |"])
        for n, (start, end) in limits.items():
            a, b = clock(start), clock(end)
            span, over = "No cues listed", []
            if windows[n]:
                p, q = min(x for x, _ in windows[n]), max(y for _, y in windows[n])
                span = f"{len(windows[n])} · {stamp(p)}–{stamp(q)}"
                if p < a:
                    over.append(f"{round(a-p) or 'under 1'} ms before")
                if q > b:
                    over.append(f"{round(q-b) or 'under 1'} ms after")
            result.append(f"| S{n} | {origins[n]} | {stamp(a)}–{stamp(b)} | {span} | {', '.join(over) or '—'} |")
    return "\n".join(result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, help="Scene JSON or UTF-8 SRT file")
    args = parser.parse_args()
    try:
        print(audit(*load(args.path)))
    except (OSError, ValueError, TypeError, ZeroDivisionError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
