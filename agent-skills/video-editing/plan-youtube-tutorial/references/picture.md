# Picture, performance and timing

## Build the actual frame

Start from project footage, app captures, model viewers and the selected camera take. Inspect the creator’s examples. My own references are optional. For *What the Hands Remember* study the full-view browser, the depth of the title against its own scene, the transition into the real tool and the time spent letting a motion play. For Saltmere and Andon study the presenter’s placement, early browser demonstration and short chapter orientation. Use the relevant technique without bringing another project’s names, sponsor, props or statistics into the lesson.

- **Full screen** should occupy about half of the cut. Use the whole game or app, sharp at its intended scale. Keep the presenter on a quiet edge, moving sides at cuts if the controls move. Blur only the material behind a short annotation or title. Give the camera a soft shadow to separate it from the scene. Time a pointer, type entrance or depth change to what the presenter says. Check that the underlying task is still visible.
- **Framed presentation** can use 10–20% of the time. Reserve an inset screen with explanatory space and a camera for tasks that benefit from reading two things at once. Avoid adjacent copies. Relabeling the same window leaves the layout unchanged.
- **Other compositions** should have their own purpose. Use a direct reference comparison with matched scale, a browser beside a real input, a physical object against a defocused scene, a model viewer during a fitting, or a sound audition. No persistent progress rail. Use empty space for legibility. Keep the diagram of the task distinct from a fake interface.
- **Titles** get a black-and-white storyboard strip, ideally entrance, held title and handoff. Anchor movement to an object. In a 90-frame title at 60 fps, try 18 frames to arrive, 54 to read and 18 to exit. Speak the brief chapter name over its entrance. Keep longer explanations in the incoming demonstration. Use authentic artwork. Respect the user's image generation and editing rules. In my workflow I use Seedream 5.0 or 5.5 for new or changed images. Use only models the creator approves.
- **Resolution** is a property of the active source. Compare source and displayed crop dimensions, including the camera. Avoid enlarged thumbnails, stretched models, fuzzy controls, low-detail substitutes and zooms used to hide weak material. Check a sharp frame before, during and after every move. Label mockups, proposed exercises and reconstructions in the image. A UI still cannot prove animation, a successful generation or a purchase.

For an avatar workflow such as HeyGen Avatar 6, ask which approved look to use if none has been selected. Use the approved recording or its unaltered stills for the camera placeholder. Keep the face, mouth, expression and timing untouched. If the look is wrong, flag it and leave it out. Preserve the chosen narration. Compare an actual sample against an approved passage before committing to the long read. Check technical names, accent and lip sync again on the delivered audio and video. Do not claim these pass on a script.

## Check the clock

Keep a private JSON file beside the planning work. Use a positive `duration` in seconds and an ordered `scenes` array. Give each scene a unique `id`, numeric `start` and `end`, and `layout` of `full`, `framed` or a descriptive alternative. Add `chapter` (1–5) and `title_seconds` (1–2) to each chapter entrance only. Optional `image` is a local preview path relative to the JSON. Use a separate scene for a real layout change. When a title shares a shot, count that interval once.

Try the [30-minute example](example.json) with `python3 -B scripts/check_timing.py references/example.json`. It has five 1.5-second title entrances, 15 minutes full-screen and 4 minutes 30 seconds framed. Run `python3 scripts/check_timing.py path/to/plan.json` from the skill. The helper checks contiguous coverage, unique IDs, optional preview paths and chapter order. It reports seconds per layout and repeated framed layouts. It cannot evaluate visual quality or record work hours. If the user chooses a different format, use the relevant chapter count and percentages, then verify manually.

## Plan the production pass

For each scene reserve at least 60 minutes of active work. Example allocation for one scene follows.

- **00–10** Verify the exact prompt, raw input, intended result, spoken line and duration. Choose an unscaled source.
- **10–25** Rehearse and recapture the interaction. Test the failure and correction. Preserve an uninterrupted take.
- **25–40** Refine hierarchy, presenter clearance, materials, light, focus and the transition to the next shot.
- **40–50** Check narration, accent, sync, music level, ambient sound, silence and the action cue.
- **50–60+** Inspect playback, small-screen readability, seams, quality and accuracy. Correct and recheck. Keep evidence and actual active minutes per scene.

Capture and check final output when requested. Never mark a planned pass as completed. Use the user's approved rendering service and existing budget. Planning alone never authorizes an upload or purchase.
