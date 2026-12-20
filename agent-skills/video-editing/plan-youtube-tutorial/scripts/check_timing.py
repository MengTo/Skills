#!/usr/bin/env python3
"""Read an edit plan without changing it. All times in seconds."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path


def numeric(x):
    return type(x) in (int, float) and math.isfinite(x)


def coverage(rows):
    """These two measures can overlap one another and any layout."""
    visible = hands_on = 0
    for row in rows:
        duration = row["end"] - row["start"]
        if row["camera"] != "off":
            visible += duration
        if row["demo"]:
            hands_on += duration
    return visible, hands_on


SURFACES = ("chat", "plugins", "browser")


def codex_times(rows):
    """Count a visible app once even when two panes are on screen."""
    seconds = Counter()
    for row in rows:
        if "codex" not in row or row["codex"] not in (*SURFACES, None):
            raise ValueError(f"{row['id']} needs codex set to chat, plugins, browser or null.")
        if row["codex"] is not None:
            seconds[row["codex"]] += row["end"] - row["start"]
    return seconds


def tracks_codex(plan, required=False):
    if type(plan.get("codex_tutorial", False)) is not bool:
        raise ValueError("codex_tutorial must be true or false.")
    return required or plan.get("codex_tutorial", False) or any(
        "codex" in row for row in plan["scenes"]
    )


def check_opening(rows):
    first = next((r for r in rows if r.get("chapter") == 1), None)
    if not first or first["start"] != 180:
        raise ValueError("Chapter 1 must start at 03:00, including its title.")
    expected = ((60, ["hook", "demo", "workflow"]), (90, ["roadmap"]),
                (120, ["intro"]), (180, ["sponsor"]))
    start = 0
    for stop, wanted in expected:
        actual = []
        for row in rows:
            if start <= row["start"] < stop:
                if row["end"] > stop:
                    raise ValueError(f"Split {row['id']} at {stop}s.")
                segment = row.get("segment")
                if not actual or actual[-1] != segment:
                    actual.append(segment)
        if actual != wanted and not (stop == 180 and actual == ["fallback"]):
            raise ValueError(f"Opening {start}–{stop}s expects {wanted}, got {actual}.")
        start = stop


def check(plan, folder, chapters=5, standard_opening=True, require_codex=False):
    if not isinstance(plan, dict) or not numeric(plan.get("duration")) or plan["duration"] <= 0:
        raise ValueError("Expected a positive duration.")
    rows = plan.get("scenes")
    if not isinstance(rows, list) or not rows:
        raise ValueError("Missing scene list.")
    cursor, names, titles = 0, set(), []
    totals, notes, previous = Counter(), [], ""
    for i, row in enumerate(rows, 1):
        if not isinstance(row, dict):
            raise ValueError(f"Row {i} is not a scene.")
        uid, layout = row.get("id"), row.get("layout")
        if not isinstance(uid, str) or not uid.strip() or uid in names:
            raise ValueError(f"Missing or duplicate ID at row {i}.")
        names.add(uid)
        if not isinstance(layout, str) or not layout.strip():
            raise ValueError(f"{uid} needs a layout.")
        if row.get("camera") not in ("off", "overlay", "presenter"):
            raise ValueError(f"{uid} needs camera set to off, overlay or presenter.")
        if layout == "presenter" and row["camera"] != "presenter":
            raise ValueError(f"{uid} presenter layout needs the presenter camera.")
        if "demo" not in row or (row["demo"] is not None and
                                  (not isinstance(row["demo"], str) or not row["demo"].strip())):
            raise ValueError(f"{uid} needs demo set to a tool and action, or null.")
        a, b = row.get("start"), row.get("end")
        if not numeric(a) or not numeric(b) or a < 0 or b <= a:
            raise ValueError(f"{uid} needs a valid positive interval.")
        if abs(a - cursor) > 1e-6:
            raise ValueError(f"{uid} gap or overlap at {cursor:g}s.")
        if row.get("image") is not None:
            image = row["image"]
            if not isinstance(image, str) or not (folder / image).is_file():
                raise ValueError(f"{uid} missing local preview.")
        if "chapter" in row or "title_seconds" in row:
            title = row.get("title_seconds")
            if type(row.get("chapter")) is not int or not numeric(title) or not 1 <= title <= min(2, b-a):
                raise ValueError(f"{uid} needs a chapter number and a 1–2 second title.")
            titles.append(row["chapter"])
        if layout == previous == "framed":
            notes.append(f"{uid} repeats the preceding presentation.")
        previous, cursor = layout, b
        totals[layout] += b-a
    if abs(cursor-plan["duration"]) > 1e-6:
        raise ValueError("Last scene does not end at the planned duration.")
    if titles != list(range(1, chapters+1)):
        raise ValueError(f"Expected chapters 1 through {chapters}, found {titles}.")
    if standard_opening and chapters == 5:
        check_opening(rows)
    visible, hands_on = coverage(rows)
    for label, value, target in (("Full view", totals["full"], .5),
                                 ("Hands-on tool demos", hands_on, .5),
                                 ("Camera including overlays", visible, .25)):
        if abs(value - cursor * target) > 1e-6:
            notes.append(f"{label} runs {value:g}s. Target {cursor*target:g}s ({target:.0%}).")
    if tracks_codex(plan, require_codex):
        surfaces = codex_times(rows)
        seconds = sum(surfaces.values())
        if abs(seconds - cursor * .5) > 1e-6:
            notes.append(f"Codex UI runs {seconds:g}s. Target {cursor*.5:g}s (50%).")
        for surface in SURFACES:
            if not surfaces[surface]:
                notes.append(f"No visible Codex {surface} interval.")
    if not cursor * .1 - 1e-6 <= totals["framed"] <= cursor * .2 + 1e-6:
        notes.append("Keep framed presentations within 10–20% of runtime.")
    return totals, notes


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("plan", type=Path)
    ap.add_argument("--chapters", type=int, default=5)
    ap.add_argument("--codex", action="store_true", help="Require per-scene Codex visibility and check 50% UI time.")
    ap.add_argument("--strict", action="store_true", help="Fail if any mix target or layout needs review.")
    ap.add_argument("--custom-opening", action="store_true", help="Use only for a different opening schedule.")
    args = ap.parse_args()
    try:
        if args.chapters < 0:
            raise ValueError("Chapter count must be nonnegative.")
        data = json.loads(args.plan.read_text(encoding="utf-8-sig"))
        totals, notes = check(data, args.plan.parent, args.chapters, not args.custom_opening, args.codex)
    except (ValueError, OSError) as err:
        ap.error(str(err))
    print(f"{len(data['scenes'])} scenes · {data['duration']:g} seconds")
    for name, total in totals.most_common():
        print(f"{name} · {total:g}s · {total / data['duration']:.1%}")
    visible, hands_on = coverage(data["scenes"])
    for label, value in (("Camera including overlays", visible), ("Hands-on tool demos", hands_on)):
        print(f"{label} · {value:g}s · {value/data['duration']:.1%}")
    if tracks_codex(data, args.codex):
        parts = codex_times(data["scenes"])
        total = sum(parts.values())
        detail = ", ".join(f"{k} {parts[k]:g}s" for k in SURFACES)
        print(f"Codex UI · {total:g}s · {total/data['duration']:.1%} ({detail})")
    for note in notes:
        print(f"Review · {note}")
    if args.strict and notes:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
