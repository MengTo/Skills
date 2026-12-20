# Prepare a review list

Run either command from this skill’s folder with Python 3.9 or later. The [script](../scripts/scene_audit.py) reads one file and prints Markdown to standard output. It uses only the standard library. Keep the result local when captions contain private details.

```sh
python3 scripts/scene_audit.py edit.json
python3 scripts/scene_audit.py captions.srt
```

**Captions only.** Use UTF-8 SRT with one time range per block. The report marks repeated lines of four or more words, recurring English attention cues, some numeric claims and overlapping subtitles. It cannot see cuts, listen to the voice, measure focus, detect a missing spoken line or check whether a claim is true. Review the leads in context. A phrase inside a quote may be a constraint, and two captions can overlap on purpose.

**Scene list.** Use JSON to check picture coverage and prepare decisions. Keep editorial notes in a separate copy of the map. A file containing only `window.cut=` followed by JSON and an optional semicolon also works. No JavaScript runs.

Each attention phrase gets one count per caption. Three captions using the same cue put all three in the review list. “Notice the gap” and “Press play and you’ll notice a delay” both count toward *notice*. “What did you see first?” can be a useful test. Play the moment and check whether the answer changes a decision before suggesting a cut.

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
- Optional `layers` describe raster sources at their largest displayed size. Measure the usable input `crop` and actual `display` area as pixel pairs. Keep fractional pixels when the camera moves. Supply `name` and the absolute frame `at` if known. The scene start is the default. An enlargement is a reason to look closer. Vector artwork rendered at final size needs no raster ratio.
- Optional `findings` are observations from a reviewer. Give the absolute frame `at`, `kind` (`confirmed`, `taste` or `check`), `issue`, `evidence`, `fix` and `protect`. For a check, describe the needed test in `fix`. Use `severity` of `block` for release blockers, `major` for substantive problems or `minor` for polish. Default is `major`.
- If the change extends past its first frame, give the optional exclusive end `until` in absolute frames. All scenes sharing any of those frames enter the same decision. A gap in the picture map puts the change on hold. Without `until`, only the frame at `at` is tested. Split a scene at a protection boundary or conservatively mark the entire scene locked.
- Use `"affects": [1, 3]` inside a finding when the change also touches scenes 1 and 3. The strictest status wins. A locked range stays protected. Unknown history stays on hold. Any existing scene requires approval. Pure checks stay open.
- Keep each scene’s findings in the same order while collecting decisions. IDs are the scene number and the finding’s position. Append new items. Record approvals separately against a version of the cut. Do not carry a decision onto an unrelated revision.

The scene map lists origin, picture in and out, the earliest and latest assigned caption times and any extra time needed across cuts. Keep those words intact. Listen before labeling a caption crossing a defect.

Clocks show elapsed time rounded to milliseconds. Frame numbers remain exact. The helper cannot tell if a shot is genuinely new, if the review covered every frame or if the user approved anything. Verify those separately.

## Check proposed cuts against speech and lesson links

Add these optional fields beside `scenes`. Use the original timeline. Each range includes `start` and excludes `end`. A link that opens on the first removed frame needs a new destination. One on the first surviving frame is outside the cut. Use the actual target frame for a jump link. A printed minute and second can round down.

```json
{
  "proposedCuts": [{"start": 90, "end": 162}],
  "lessonLinks": [
    {"name": "Chapter 2", "at": 90},
    {"name": "Exercise 3", "at": 162}
  ]
}
```

With the example above, the chapter lands inside the proposed cut. The edit starts inside the supplied caption at 60 fps. Listen to the complete sentence and decide separately where to join the sound. A caption boundary alone cannot establish a clean join. Check the whole line, including speech carried across a picture cut.

Test each proposal on its own. Alternative cuts can overlap. The table identifies earlier overlaps and includes the origin of each picture and crossed cue. It uses only the supplied markers and never opens links. Give markers short public labels. After an approved edit, rebuild all affected times, including the surviving links downstream. Play each destination and confirm the promised action is still there.

### When the dialogue cuts are different

Add an optional `dialogue` list to each picture cut. The intervals describe **omitted** voice samples on the same original frame clock, in order, without overlap. Omit the field when the sound edit is unknown. Use `[]` when testing a picture cut with the sound untouched. For several alternatives, list the same picture range once per alternative.

```json
{
  "proposedCuts": [
    {"start": 90, "end": 162, "dialogue": [{"start": 90, "end": 182}]}
  ],
  "presenter": {
    "canvas": [3840, 2160],
    "runs": [{"start": 165, "end": 240, "width": 768}]
  },
  "lessonLinks": [{"name": "Next exercise", "at": 162}]
}
```

The picture returns at frame 162. This voice preview would remove 17 frames of speech track under the visible presenter at frames 165 through 181. Closing each gap independently would place the voice 20 frames early at frame 182 of the source. Check the words at the exercise link. Preserve the face, voice and timing together.

For a paired proposal, use **Together** as the decision for the whole change. A row labeled **scope only** identifies the source material. It never authorizes a component. The decision includes all affected pictures and cues, even when the voice starts in an earlier scene, the presenter is off screen or two timing errors cancel out by the end. A missing presenter record leaves visibility unknown. An empty run list means the reviewer supplied no visible intervals. If no dialogue plan is supplied, the table covers picture only. Leave sound and timing changes open.

**Picture kept if cut to dialogue** is a second test. It lists the parts of a proposed picture omission that would return if the same listening cut were used for both tracks. For example, a menu runs from frame 30 through 59. A voice preview resumes at 49. That leaves 11 frames of the menu. Check those frames at speed. An identifying shot may be useful. An accidental flash needs a different boundary. The check requires at least one dialogue range.

The checker assumes each track closes its own gaps. A link inside a voice cut needs a listening check even if its picture stays. Review offsets at each return. Listen to the exported result with room tone and music. Never fix a mismatch by retiming lips.

## Check a prompt as it appears

Add these optional fields at the top of a local scene list. Keep private prompt records out of a shared report. The checker prints card numbers and times. Other fields such as captions and issue descriptions can still contain private text.

```json
{
  "promptRecords": {"P1": "Leave the hinge still. Turn the handle."},
  "promptCards": [
    {"at": 12, "full": 68, "until": 177, "credit": "excerpt", "record": "P1", "text": "Turn the handle."},
    {"at": 180, "full": 219, "until": 286, "credit": "example", "text": "Show me the other side."}
  ]
}
```

Use absolute frame numbers. `at` is the first appearance and `until` is the first absent frame. `full` is when the final word becomes readable. End the range when the wording stops being readable. If the card never completes, use `null`. If you have yet to check, omit `full`. Split interrupted holds. The helper lists every readable hold, reports missing timing and flags cards crossing picture changes or gaps. It omits the prompt text and private record IDs from this table. Check separately for sensitive content in supplied captions or notes. Check the hold by reading it at normal speed.

Use `original` for a whole request, `excerpt` for a continuous passage and `example` for a clearly labeled demonstration. An omitted credit goes to review. For quotes, supply the cited record ID. Checks ignore spacing and line breaks, preserving punctuation and case. Inspect omissions that could change the meaning, especially negation and amounts. An exact match still needs the correct project, input, tool and output. A mismatch alone cannot establish that someone invented a prompt.

## Presenter measurements

Measure time and size separately. If the brief calls for a presenter in 20% of the runtime and a window 18–22% wide, add a `presenter` object beside `scenes`. This fictional example fits the 540-frame edit above.

```json
{
  "canvas": [3840, 2160],
  "widthPercent": [18, 22],
  "runtimePercent": 20,
  "runs": [
    {"start": 0, "end": 60, "width": 960, "sourceWidth": 810},
    {"start": 60, "end": 108, "width": 768, "sourceWidth": 810}
  ]
}
```

The presenter appears for 108 frames, exactly 20% of the time. The first second still exceeds both the width limit and the native crop. `width` is the visible window in output pixels. Optional `sourceWidth` is the width of the usable image after cropping. Use `layers` to check both axes.

- Count the presenter in every layout, including split screens, full camera and insets. Voiceover alone adds no visible time. A live demo can run under the presenter. Count those seconds separately when checking hands-on time. Convert a planning list in seconds to the actual frame map before comparing it to the export.
- Include every visible interval as a constant-width run in absolute frames, with an exclusive end. Split an animation when the rendered width changes. Overlapping intervals count once toward runtime.
- Leave the percentage fields out when the brief has no target. Omit the entire object if measurements are unavailable. An empty list means you verified that the presenter never appears.
- The helper prints the measured share next to the brief and groups adjacent size warnings. Check for occlusion separately with the original shot at the same frame. Inspect the entrance, motion and exit. A smaller window can still cover the switch. A clean comparison must leave the speaker’s face, timing and performance untouched.
