# Prepare a review list

Run either command from this skill’s folder with Python 3.9 or later. The [script](../scripts/scene_audit.py) reads one file and prints Markdown to standard output. It uses only the standard library. Keep the result local when captions contain private details.

```sh
python3 scripts/scene_audit.py edit.json
python3 scripts/scene_audit.py captions.srt
```

**Captions only.** Use UTF-8 SRT with one time range per block. The report marks repeated lines of four or more words, recurring English attention cues, some numeric claims and overlapping subtitles. It cannot see cuts, listen to the voice, measure focus, detect a missing spoken line or check whether a claim is true. Review the leads in context. A phrase inside a quote may be a constraint, and two captions can overlap on purpose.

**Scene list.** Use JSON to check picture coverage and prepare decisions. Keep editorial notes in a separate copy of the map. A file containing only `window.cut=` followed by JSON and an optional semicolon also works. No JavaScript runs.

## Small example

This is a fictional edit. The instructor points at an obscured switch. The next scene has yet to be made.

```json
{
  "rate": 60,
  "frames": 540,
  "scenes": [
    {
      "number": 1,
      "origin": "existing",
      "start": 0,
      "end": 300,
      "cues": [{"begin": 1100, "finish": 2700, "text": "Turn on the shadow here."}],
      "layers": [{"name": "Inspector", "at": 78, "crop": [960, 540], "display": [1920, 1080]}],
      "findings": [
        {
          "at": 78,
          "kind": "confirmed",
          "severity": "major",
          "issue": "Viewers miss which switch changed.",
          "evidence": "The presenter covers the shadow switch during the click.",
          "fix": "Move the presenter to the empty left margin for the explanation.",
          "protect": "Keep the browser framing and the original performance."
        }
      ]
    },
    {"number": 2, "origin": "new", "start": 300, "end": 540}
  ]
}
```

The switch goes in the approval list at 00:00:01.300. The 2× enlargement goes in the inspection list. Check the actual crop before deciding what to do with it. Build scene 2 directly when creation was requested. Never use this sample as evidence about a real video.

## Fields

- `rate` is the constant timeline frame rate. Use a number or an exact string such as `"30000/1001"`. `frames` is the total frame count. For variable-rate material map presentation timestamps to the edit timeline first.
- Give each scene a distinct integer `number`, an inclusive `start` and an exclusive `end` in zero-based frames. List scenes in time order. Set `origin` from the starting cut to `existing`, `locked`, `new` or `unknown`. The default is `unknown`. Only a genuinely absent scene qualifies as new.
- Optional `cues` use absolute integer **milliseconds** for `begin` and `finish` plus the original `text`. Assign a line spanning a cut once. A line can continue over a cut without being clipped.
- Optional `layers` describe raster sources at their largest displayed size. Measure the usable input `crop` and actual `display` area as pixel pairs. Supply `name` and the absolute frame `at` if known. The scene start is the default. An enlargement is a reason to look closer. Vector artwork rendered at final size needs no raster ratio.
- Optional `findings` are observations from a reviewer. Give the absolute frame `at`, `kind` (`confirmed`, `taste` or `check`), `issue`, `evidence`, `fix` and `protect`. For a check, describe the needed test in `fix`. Use `severity` of `block` for release blockers, `major` for substantive problems or `minor` for polish. Default is `major`.
- Use `"affects": [1, 3]` inside a finding when the change also touches scenes 1 and 3. The strictest status wins. A locked range stays protected. Unknown history stays on hold. Any existing scene requires approval. Pure checks stay open.
- Keep each scene’s findings in the same order while collecting decisions. IDs are the scene number and the finding’s position. Append new items. Record approvals separately against a version of the cut. Do not carry a decision onto an unrelated revision.

The scene map lists origin, picture in and out, the earliest and latest assigned caption times and any extra time needed across cuts. Keep those words intact. Listen before labeling a caption crossing a defect.

Clocks show elapsed time rounded to milliseconds. Frame numbers remain exact. The helper cannot tell if a shot is genuinely new, if the review covered every frame or if the user approved anything. Verify those separately.
