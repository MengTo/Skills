#!/usr/bin/env python3
"""Read an edit plan without changing it. All times in seconds."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path


def numeric(x):
    return type(x) in (int, float) and math.isfinite(x)


def check(plan, folder, chapters=5):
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
    if not .45 <= totals["full"]/cursor <= .55:
        notes.append("Compare the full-screen share with the current brief.")
    if not .1 <= totals["framed"]/cursor <= .2:
        notes.append("Compare the presentation share with the current brief.")
    return totals, notes


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("plan", type=Path)
    ap.add_argument("--chapters", type=int, default=5)
    args = ap.parse_args()
    try:
        if args.chapters < 0:
            raise ValueError("Chapter count must be nonnegative.")
        data = json.loads(args.plan.read_text(encoding="utf-8-sig"))
        totals, notes = check(data, args.plan.parent, args.chapters)
    except (ValueError, OSError) as err:
        ap.error(str(err))
    print(f"{len(data['scenes'])} scenes · {data['duration']:g} seconds")
    for name, total in totals.most_common():
        print(f"{name} · {total:g}s · {total / data['duration']:.1%}")
    for note in notes:
        print(f"Review · {note}")


if __name__ == "__main__":
    main()
