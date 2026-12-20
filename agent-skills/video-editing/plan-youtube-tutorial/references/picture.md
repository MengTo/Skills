# Picture, performance and timing

## Build the actual frame

Start from project footage, app captures, model viewers and the selected camera take. Inspect the creator’s examples. My own references are optional. For *What the Hands Remember* study the full-view browser, the depth of the title against its own scene, the transition into the real tool and the time spent letting a motion play. For Saltmere and Andon study the presenter’s placement, early browser demonstration and short chapter orientation. Use the relevant technique without bringing another project’s names, sponsor, props or statistics into the lesson.

- **Full view** should occupy about half of the cut. Use the whole game or app, sharp at its intended scale. When the camera is scheduled, keep the presenter on a quiet edge, moving sides at cuts if the controls move. Blur only the material behind a short annotation or title. Give the camera a soft shadow to separate it from the scene. Time a pointer, type entrance or depth change to what the presenter says. Check that the underlying task is still visible.
- **Codex on Mac** uses the actual dark app, 95% of both picture dimensions. At 1920 × 1080 keep a 1824 × 1026 window centered, 48 px at each side and 27 px above and below. Retain the rounded window corners. Double the measurements for 4K. Keep the sidebar, composer, Plugins entry, integrated browser toolbar and focus states faithful to the recorded version. Record real interactions for the final cut. Label any proposed layout. Remove private information before showing it.
- **Framed presentation** can use 10–20% of the time. Reserve an inset screen with explanatory space and an optional camera for tasks that benefit from reading two things at once. Avoid adjacent copies. Relabeling the same window leaves the layout unchanged.
- **Other compositions** should have their own purpose. Use a direct reference comparison with matched scale, a browser beside a real input, a physical object against a defocused scene, a model viewer during a fitting, or a sound audition. No persistent progress rail. Leave breathing room around a control. Reflow the composition when a camera or annotation goes away. Never leave an unused column, rail or footer. Keep the diagram of the task distinct from a fake interface.
- **Breakdown previews** use one row of three real screens per section, including the opening and close. Choose a sequence that teaches something. For a spell, show the prompt, the first visible hit and the same effect on a new target. Use the full 16:9 scene compositions in color, with narrow, equal gaps. Keep useful camera insets and native controls visible. Give each panel a short label and the time of the planned shot. Follow the three thumbnails immediately with the first timed scene heading and its spoken lines. Finish the section’s script before starting the next set of notes. Keep individual frames accessible as text links in the recording plan. Check that the tutorial embeds only the thumbnail rows.
- **X posts and replies** should look exactly as they do on X. Open each permalink and capture the actual post in context. Keep the avatar, handle, text, date, media, verification and action row as shown. Exclude private sidebars and unrelated replies. Avoid custom quote cards or retyping a post. If the live count has changed, keep the original capture untouched and date any earlier figure separately. When the post is unavailable, link it and mark the capture as pending.
- **Titles** animate over the real incoming screen. Anchor movement to an object. In a 90-frame title at 60 fps, try 18 frames to arrive, 54 to read and 18 to exit. Speak the brief chapter name over its entrance. Keep longer explanations in the incoming demonstration. Use authentic artwork. Respect the user's image generation and editing rules. In my workflow I use Seedream 5.0 or 5.5 for new or changed images. Use only models the creator approves.
- **Resolution** is a property of the active source. Compare source and displayed crop dimensions, including the camera. Avoid enlarged thumbnails, stretched models, fuzzy controls, low-detail substitutes and zooms used to hide weak material. Check a sharp frame before, during and after every move. Label mockups, proposed exercises and reconstructions in the image. A UI still cannot prove animation, a successful generation or a purchase.

For an avatar workflow such as HeyGen Avatar 6, ask which approved look to use if none has been selected. Use the approved recording or its unaltered stills for the camera placeholder. Keep the face, mouth, expression and timing untouched. If the look is wrong, flag it and leave it out. Preserve the chosen narration. Compare an actual sample against an approved passage before committing to the long read. Check technical names, accent and lip sync again on the delivered audio and video. Do not claim these pass on a script.

## Check the clock

Use elapsed time across the entire cut, including the introduction and the quiet ending. Write all applicable measures in the breakdown and verify them against the picture.

| Measure | Target | 30 minutes | What qualifies |
|---|---:|---:|---|
| Codex UI in a Codex tutorial | 50% | 15:00 | The visible app shows a prompt, Plugins or the integrated browser. Exclude external browsers and presentation slides. |
| Hands-on in tools | 50% | 15:00 | Edit, prompt, inspect, audition or run a reproducible test in a named tool. |
| Full view | 50% | 15:00 | A single game or application is the working view. A 95% app window and a small overlay qualify. A comparison inside the app still counts as a comparison. |
| Camera visible | 25% | 7:30 | Every visible second of the presenter, including overlays, split screens and full camera. Voiceover alone counts as zero. |
| Framed presentation | 10–20% | 3:00–6:00 | A window on a designed backdrop with text or statistics beside it. Aim for 4:30. |

Give each interval one primary layout. Track Codex visibility, camera and demo time independently. A still showing a prior prompt can count as Codex time while earning zero demo time. A full-screen browser with a face inset for 10 seconds while you change a material contributes 10 seconds to all three measures, and 10 seconds to total runtime. If the face disappears after 3 seconds, split that interval at 3 seconds. Count a still containing the presenter as visible. Keep the preview for the remaining 7 seconds camera-free. A slide listing tools and a completed game montage both count as zero hands-on time.

Keep an ordered JSON edit list beside the planning work. Set `duration` in seconds. Each item in `scenes` needs a unique `id`, numeric `start` and `end`, a primary `layout` such as `full`, `framed`, `presenter`, `comparison` or `study`, plus the following independent fields.

- `camera` is `off`, `overlay` or `presenter`. The last two both count toward 25%. For a presenter beside a reference, choose the composition as the layout and set camera according to who leads.
- `demo` is the tool and an observable action in a short string, or JSON `null` when there is no hands-on action. A model name on its own does not qualify.
- For a Codex lesson set the top-level **codex_tutorial** flag to true and include **codex** on every scene. Use **chat**, **plugins**, **browser** or JSON **null** when the app is off screen. Pick the main surface once per interval even when chat and browser are both visible. Split when focus moves. For a different subject omit the flag and field entirely. The checker also recognizes a plan with explicit surface fields.
- Add `chapter` (1–5) and `title_seconds` (1–2) at chapter entrances. Optional `image` points to a local preview relative to the list. Use a fresh interval whenever the layout, camera or action changes. Count titles once, inside their incoming interval.

For the standard five-chapter cut, split the first three minutes at 01:00, 01:30, 02:00 and 03:00. Mark intervals with `segment` of `hook`, `demo`, `workflow` (in that order during the first minute), `roadmap` (60–90s), `intro` (90–120s), then either `sponsor` or `fallback` (120–180s). The opening demonstration can show a finished result. It only earns hands-on time if the separate `demo` field records an actual tool action. At 180s start chapter 1 with a voiced title. Keep all five title phrases in the read. When a different opening is specifically requested, pass `--custom-opening` and check the agreed times manually.

Try the [30-minute example](example.json) with `python3 -B scripts/check_timing.py references/example.json --codex --strict`. The helper checks time coverage, IDs, chapter order, preview paths and all applicable targets. The Codex option requires a complete record of the visible surfaces. Check those labels against the images yourself. Strict mode also fails on adjacent framed presentations. Check the actual images for placement and verify that each named interaction happens on screen. For custom targets read the reported seconds and compare them with the brief manually.

## Plan the production pass

For each scene reserve at least 60 minutes of active work. Example allocation for one scene follows.

- **00–10** Verify the exact prompt, raw input, intended result, spoken line and duration. Choose an unscaled source.
- **10–25** Rehearse and recapture the interaction. Test the failure and correction. Preserve an uninterrupted take.
- **25–40** Refine hierarchy, presenter clearance, materials, light, focus and the transition to the next shot.
- **40–50** Check narration, accent, sync, music level, ambient sound, silence and the action cue.
- **50–60+** Inspect playback, small-screen readability, seams, quality and accuracy. Correct and recheck. Keep evidence and actual active minutes per scene.

Capture and check final output when requested. Never mark a planned pass as completed. Use the user's approved rendering service and existing budget. Planning alone never authorizes an upload or purchase.
