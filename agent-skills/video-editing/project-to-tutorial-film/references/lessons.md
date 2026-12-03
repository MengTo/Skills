# Lessons

These come from one 31-minute, 4K, 60 fps tutorial film, "Saltmere" (public on YouTube). It tells how one three.js landing page was made with AI. The picture is HTML, drawn frame by frame and timed by the voice's own word times. It also holds the creator's AI twin on camera, real camera clips, Blender shots of a desk, captures of real pages, sound effects and music. It took nineteen cuts. Most of these lessons cost a round of work before they were written down.

**How to read a lesson.** **The rule.** What went wrong → why → the fix → how to check. Where the record holds no mistake or no cause, the line goes straight to the fix.

- Names in `code` ending in `.mjs` are this skill's own tools (`starter/tools/`). "By hand" means no tool checks it yet.
- "px" means pixels of the 1920 × 1080 stage. The film renders at 2×, so 1 px on the stage is 2 px at 4K.
- *Onset*: the moment a spoken word's sound starts. *Chunk*: one rendered MP4, one per scene. *Twin*: a lifelike avatar of the creator, driven by audio. *LUFS*: average loudness. *dBTP*: the loudest true peak. *DPR*: device pixels per page pixel.

## Contents

- [The twenty that cost the most when missed](#the-twenty-that-cost-the-most-when-missed)
- [1. History and facts](#1-history-and-facts)
- [2. Chapters and script](#2-chapters-and-script)
- [3. Voice](#3-voice)
- [4. Look and type](#4-look-and-type)
- [5. Layout and composition](#5-layout-and-composition)
- [6. Motion, zooms, transitions](#6-motion-zooms-transitions)
- [7. Typed prompts, code, agent windows](#7-typed-prompts-code-agent-windows)
- [8. Real captures and resolution](#8-real-captures-and-resolution)
- [9. Camera: the creator's twin and real footage](#9-camera-the-creators-twin-and-real-footage)
- [10. Blender](#10-blender)
- [11. Sound effects](#11-sound-effects)
- [12. Music and mix](#12-music-and-mix)
- [13. Render](#13-render)
- [14. Checks](#14-checks)
- [15. Delivery and YouTube](#15-delivery-and-youtube)
- [16. Several agents, one machine](#16-several-agents-one-machine)
- [17. Paid steps and permission](#17-paid-steps-and-permission)
- [What each round of notes changed](#what-each-round-of-notes-changed)
- [The last two cuts, step by step](#the-last-two-cuts-step-by-step)

## The twenty that cost the most when missed

- **Write sourced facts before the script.** The second script had 5 false claims and 12 nobody could back. (lesson 6)
- **Show real prompts and running demos, not slides about them.** The first cut leaned on headlines and cards. (lessons 53, 10)
- **Show nothing more than three times.** The hero picture came back about 35 times before anyone counted. (lesson 52)
- **Fix repeated openers in the text, before the voice.** "So" opened 72 sentences. Afterwards it is audio surgery. (lesson 16)
- **Transcribe every take against its words.** Names were read wrong, and one take said its text twice. (lesson 28)
- **Start on-screen words on the sound, not on the transcript.** Transcripts are 100 to 250 ms off. (lesson 31)
- **Put every cut on a whole frame.** 77 joins flashed one frame of the wrong scene. (lesson 60)
- **Never round a zoom.** Three decimals made slow pushes tick 4 px at a time. (lesson 61)
- **Draw nothing larger than its own pixels at 4K.** 136 uses in 85 scenes were enlarged, the worst 9.3×. (lesson 80)
- **Set the device scale on the browser session that captures.** If not, the film is drawn at 1080p and enlarged. (lesson 118)
- **Give the browser room for every tile.** Layers went missing for one frame in 35 scenes. (lesson 117)
- **Rebuild an app window as HTML. Never enlarge a recording of it.** It took two rounds of notes to get there. (lesson 72)
- **Count the camera's seconds on the drawn film.** Five cuts showed no camera and nobody noticed. (lesson 89)
- **Show one test, one still, one short stretch, and get a yes before the batch.** (lessons 152, 101, 138)
- **Change the source, never the face.** A retouch that judges scored higher was turned down at once. (lesson 95)
- **Put a sound only on something seen, and duck it under the voice.** (lessons 106, 108)
- **Check one scene of each kind on a rented GPU before the whole film.** The 3D icons flashed every other frame. (lesson 120)
- **Tag the colour inside the video stream.** If not, YouTube plays the film darker. (lesson 128)
- **Keep every source, script and mask on a list that every clean-up reads.** 32 GB of shots and masks once vanished. (lesson 148)
- **After any fix, run every check again on the file you deliver.** Sharper pictures made four frozen stretches. (lesson 132)

## 1. History and facts

**The film in numbers**

| What | Value |
|---|---|
| Length | 31:02.65 = 111,759 frames at 3840 × 2160, 60 fps |
| Shape | 14 chapters named as questions, 101 paragraphs, 163 scenes, 8 chapter files, about 5,000 spoken words |
| Timing phrases | 742, all found in the voice |
| Sound | −14.0 LUFS, true peak under −1.5 dBTP, 1,569 effect cues, 7 music sections |
| Speed of a 4K frame | about 30 ms with 4 browsers on a quiet, fast laptop; 103 to 122 ms on a busy one; about 51 ms on one RTX 4090 |
| Speed of a Blender 4K frame | 13 s on one RTX 4090 at 64 samples |

1. **Plan for fifteen review cuts, so that a small note costs a small render.** Each round of notes touched 1 to 163 scenes → notes only come from watching a real cut → one MP4 per scene, joined by copying the stream → check: `render.mjs --scene <id>`, then `mix.mjs --check` asks for nothing else.
2. **Ask every setup question in one message, before anything paid.** The camera look, the voice and the length each changed after work had started → defaults were assumed → ask for the project and its record, length, who is on camera and how much, voice, picture models, 3D shots, where renders run, the most you may spend → check: the answers top the notes file, in the creator's own words.
3. **Keep one running record of every note and every delivery.** A hand-over said no camera clips existed when ten were installed → the facts lived in chat → one line per event, newest last, and a status file per cut → check: someone new can carry on from those two files.
4. **Draw the scenes on an estimated clock before the real voice exists.** It saved a day → 2.45 words a second, 0.42 s after a sentence, 0.24 s after a comma, 0.6 s between paragraphs, 1 s between sections → check: `build.mjs` does this and prints "ESTIMATED clock" until the real words load.
5. **The project's own record is the raw material.** → every prompt with its time (263 here), the git log, the file sizes, the skills that were read → check: `scripts/history.mjs` writes them; every number and quote in the film has a line there.

## 2. Chapters and script

6. **Write the facts first, then the script, then have a second reader check every claim.** Of 107 claims in one draft, 65 were true, 25 needed new words, 12 had no source and 5 were false → it was written from memory → one line a claim: true, reworded, unsupported, false → check: only "true" lines reach the voice.
7. **Name chapters as questions, and give the film one takeaway sentence.** → "What did I build?", "How do you make the hero?"; every chapter serves the takeaway → check: each first paragraph answers its own title.
8. **The voice starts in the first second.** Another film on the same engine opened on 12 silent seconds → the finished result plays under the first words → check: first word before 1 s; `check.mjs` lists silences over 1.2 s.
9. **Stage the opening line word by word.** The first hook did not show each thing as it was named → a browser on "browser", a file icon on "one HTML file", a calendar on "four days", the pull-back to the desk on "in this video" → check: mute it; the objects still tell the sentence.
10. **Every prompt on screen is real, word for word, and useful to the viewer.** An answer to the agent, one name, was shown as a prompt → it had been picked because it was short → pick an instruction; cutting with "…" is fine, changing words is not → check: search for it in `prompts.md` from `history.mjs`.
11. **Teach the method, not the first attempt.** The first cut replayed the rough start → begin with concept pictures, pick the best, build it, leave early drafts out; a step staged again for clarity carries no date and is never called the original → check: no early build in `media.json`. In a game or an app the first version is often the best before and after: show it as that, not as the lesson.
12. **Give the heart of the project the most time, with the real prompt beside every effect you name.** The first cut only showed results → each effect's prompt is on screen while the voice says it → check: the hero chapter is the longest (4 of 31 minutes here); every named effect has a prompt.
13. **Explain a technical word the first time, with what it is good for.** An SVG appeared with no explanation → three short sentences (sharp at any size, light, right for logos) and a real comparison of file sizes → check: a beginner can say what it is.
14. **Add a few do-and-don't beats from words already in the voice.** → six beats of 4 to 8 s; both sides are real demos or prompts; the "don't" side dims to 45 %; no crosses, ticks or emoji → check: the tool really made the "don't" example.
15. **Use words a ten-year-old knows, said to a friend.** Early scripts read as generic → plain verbs, no poetic lines, 2 to 3 natural fillers every 30 s and no more → check: read it aloud; cut any line you would never say.
16. **Vary how sentences start, before the text is voiced.** "So" opened 72 sentences and came 100 times in 4,975 words → a step that wrote the spoken text joined sentences with it → about one a minute at most, never two paragraphs in a row; rotate "Okay", "Now", "As a result" or nothing → check: count the first word of every sentence in `script.md`.
17. **Give each paragraph a key and never rename it.** → scenes, takes and camera clips hang on it, so a new line changes one file and no scene code → check: `build.mjs` refuses a key used twice.
18. **Keep what the voice reads apart from what the screen shows.** "M C P" and "five point two" reached the screen → number words and split initials are for the voice only; digits and normal spelling on screen; several spoken words may share one caption word → check: search the scenes for spaced single letters and number words.
19. **Say only numbers you can point to.** A quoted price and the charged price differed → take it from the charge; give the creator's own figures as the creator's statement; invent no dashboards → check: each number is readable on its own source page.
20. **Cut in live clips only where each teaches something new, and introduce each with a spoken line.** They arrived with another room, another sound and no warning → 8 of 11 candidates used; cut 0.15 s before the first word and 0.25 s after the last, 10 ms fades, one gain each; none that names a company, an attendee or money → check: transcribe the first and last 3 s.
21. **Say nothing that expires, and credit anything reused.** A film is watched for years → no dates, no "% off", no "this week"; one sentence and a capture for each reused part → check: search the script for "today", "now", "this week"; list reused parts first.
22. **If there is a sponsor, use only what its public pages say, and keep the section removable.** A shorter version had to cut reads out of finished scenes, and a label lay over the next line → whole scenes for it, its labels on their own layers → check: the film plays with those scenes left out.
23. **Announce chapters and slow down.** Another film on the same engine moved too fast and had no visible structure → a card per chapter, one thing at a time, pictures held 3 s or more, new items 2 s or more apart, at most 3 on screen, about 1.5 s between chapters → check: measure holds and gaps in the scene data.
24. **Hands-on parts need a real run behind them.** Steps that were only described did not convince → run each step with an agent and replay its real prompt, reply and result, in the past tense; a tool named in the prompt must have made the result; say what to install first, and what to do when the first result is poor → check: each replayed line is in the run's log.

## 3. Voice

25. **Voice one paragraph at a time, two takes each.** 72 paragraphs took 157 takes; lines under about 10 s came out higher than the rest → join short lines; keep the clean take whose pitch sits with its neighbours → check: name them `KEY-1` and `KEY-2`, the one you keep first.
26. **Use a plain clone with no style tag, write run-on text for it, and never swap it once approved.** An excited read and an exaggerated one were turned down → commas and "and" between clauses, lower-case sentence starts, no "!" or "…", numbers as words → check: the creator hears one test line before the batch.
27. **Match the clone to a real recording: pauses, pitch, tone.** It paused 0.22 s against a real 0.48 s, swung 12 to 15 semitones against 4 to 10.5, and was 20 % brighter → pauses of 0.65 s after a question, 0.45 s after a sentence, 0.24 s after a comma; pitch swings × 0.7; an EQ taken from a real microphone and light compression → check: compare with speech the clone never learnt from, then ask.
28. **Transcribe every take against its text.** A name ending in "UI" was read "U1"; one 61.6 s take of 85 words said its text twice → spell it for the voice ("you-eye"), keep the first pass, keep a short list of same-sound words accepted by hand, rewrite a line the checker always mishears → check: `voice.mjs check`; flag takes 30 % longer than words ÷ 2.45.
29. **When one line changes, keep every later word where it was.** A 31.5 s take that replaced a 13.1 s one moved the rest of the film by 18.4 s → every later scene had to be drawn again → new first sound on the old first sound; the end pause absorbs the difference (0.25 to 1.1 s); shorten the opener if it does not fit; 10 ms cross-fades under −50 dBFS; changes that cannot fit go into one batch → check: every sample outside the edit matches the backup, by hand (`voice.mjs join` moves later words).
30. **Cut a word out of finished sound only where there is a real gap.** About a third of unwanted openers have no clean cut and need a new take → cut from 12 ms before its first hiss to the end of the quiet after it, at zero crossings, under −45 dBFS; give the time back as room tone at the paragraph's end → check: transcribe a 6 s window; three words each side survive.
31. **Start on-screen words on the sound's onset.** Titles came before or after their word → a transcriber is 100 to 250 ms off, at worst 640 ms early → read the onset from the waveform → check: `voice.mjs join` moves each word after a pause to its sound; text is readable within one frame of it.
32. **Noise cleaners can eat the last word of a sentence.** Another film on the same engine lost whole words while their captions stayed → compare raw and cleaned sound every 50 ms → check: flag raw above −48 dB with cleaned below −62 dB for 100 ms, by hand.

## 4. Look and type

33. **Take the film's look from the project itself.** A house style sat beside the page like an advert → its fonts, colours, glass, hairlines and heading motion, from its code → check: `look.mjs` writes a first `theme.css`; refine it by eye.
34. **Titles: a small light line over a big bold one, on a plane in perspective.** → weight 300 at 58 px over 650 at 172 px, tracking −0.012em and −0.045em, perspective 1500 px, about 9° off the lens at rest, one accent colour on the key words → check: never wider than 1632 px.
35. **Nothing under 28 px, except inside redrawn app windows.** People watch on phones → zoom an app window until its body text reads → check: `probe.mjs` SMALL stops you at 24 px (13 px in app copies); aim for 28.
36. **One glass style for every caption box, copied from a real card of the project.** One scene had several, some of them flat → radius 27 px, blur 8 px, a one-device-pixel gradient rim with two bright glints, near-white text → check: the real card beside the film's box; prove a film-wide change on the 3 to 5 hardest scenes first.
37. **Round every nested picture, and clip its content to the corner.** A thin square outline stood round a rounded window; another film on the same engine had wrong corners in many scenes → a zoom wrapper shared the window's class and drew its rim too → inner radius = outer radius minus the gap, `overflow: hidden`, no `::after` on wrappers → check: all four corners of one frame per scene type.
38. **Spoken numbers roll in and land on their word.** They just appeared, and once a "10" sat higher than its words → the digit's cell was 1.15em tall → each digit up from 3 below, 0.45 s, 40 ms apart, blur 6 to 0 px, a cell exactly one line tall → check: `F.tick` does this; the final value is there at the onset.
39. **No "example", "replayed" or "redrawn" captions.** They explain what the viewer can already see → delete them and the space they held; keep the content true → check: search the scenes for those words.
40. **Never draw a company's logo.** Early films had invented marks → the maker's own file, checked against a second source, or just the name → check: look inside page captures too.
41. **Put a bright page in a window over a near-black stage.** Bright pages filled the frame in another film on the same engine → window it or dim it; no violet ground; one accent colour with one job → check: `check.mjs` "bright" flags a glaring frame held over a second.
42. **Chapter cards move, and show something from the chapter.** Still cards with a title felt like slides → the chapter's own picture, nearly sharp (blur 1.5 px, brightness 0.82), pushing 1.0 to 1.1, a dark band only behind the type → check: `K.chapter` sets the chapter's own picture beside its title.
43. **Score 3D icons and close-up objects against a written rubric, and let the creator decide when to stop.** → an example for each score, two blind judges, the lower score counts → check: the creator said yes to the sheet.
44. **Bundle every font the film draws, with its licence.** 19 scenes used fonts only one machine has → they could not render anywhere else → web fonts in `engine/fonts/`; mark the app windows that need system fonts → check: ask the browser which font file drew each letter, by hand.

## 5. Layout and composition

45. **Keep 5 % of the frame clear on every side.** Windows and text stood against the edges → pictures and windows 96 px from the sides and 54 px from top and bottom; text 144 and 108; only footage, renders and the camera fill the frame → check: `probe.mjs` SAFE and MARGIN.
46. **Text goes beside a picture or under it, never across it, and no word is cut at an edge.** Early cuts had half a "2017" and headings without their top → move the crop until whole words are in or out → check: `probe.mjs` OVERLAP; text recognition on 4K stills for a line within 0.3 % of an edge, by hand.
47. **Show a design, a dialog or a page whole.** Cropped designs read as mistakes → fit it; a small dialog takes 55 to 60 % of the width with a 1.1× push at most; push in only for a detail the voice names → check: all four edges are visible at rest.
48. **If more than half the frame is an empty window, zoom to the content.** Ten seconds showed a grey, almost empty app → frame the text box and the last two or three rows → check: `probe.mjs` EMPTY catches a blank frame; look at window scenes yourself.
49. **At most two panes, and one full-frame demo at a time.** Two demos lay on top of each other → a hidden window's parts stayed visible → hide the old one first, 0.45 s of cross-fade at most; one well-framed capture beats three crops → check: look at the hand-over frames.
50. **Give each half its full half.** Footage sat beside a small, dim demo, and comparison pictures were tiny → the demo takes 54 % of the frame at the camera's height; a comparison is two whole windows about 800 px wide, the same subject at the same scale → check: `K.pair` and `K.dodont` are built this way.
51. **Seat every small label on an object, and keep live-footage labels quiet.** Labels floated in empty space, and a loud one sat on live footage → on the edge of a box or window; "more like a subtle status" → check: each touches or lines up with something, and none covers the demo.
52. **Show nothing more than three times, and make B-roll new every time.** 23 looks broke it; the hero came back about 35 times → count by content, not by file; repeat only what is the step → check: `check.mjs` "repeats" compares a still every 2 s; then look by eye.
53. **At least a quarter of the film is the real thing on screen; aim for three quarters.** The first cut was too much of a presentation → turn headlines and cards into a running demo with a small strip of text; under 3 minutes of presentation in 30 → check: add up seconds per kind, per chapter.
54. **Show what is named when it is named, and match the words, not just the mood.** A line about adding a section showed background art → the real section arriving; a new picture every 8 to 10 s inside a paragraph → check: `stills.mjs --every 2 --dpr 1 --cols 6`, read beside the script.
55. **No stray pointers, footers or second faces.** A pointer baked into captures spoiled 112 scenes of another film on the same engine → draw one only for a click; no site menus as filler; one talking face at a time → check: `capture.mjs` draws none unless asked; look at every still.
56. **A quoted post enters from its top, author first, in whole sentences.** Cards appeared half-way down → author and text for about 1.5 s, then the thing itself → check: first and last frame of each card.

## 6. Motion, zooms, transitions

57. **Smooth, with no skipped frames and no overlaps, comes before any effect.** Cards tilted at odd angles over a title → everything eases; no held frames; no half-built state; no overlap; one move at a time; moves end 0.3 s before the cut → check: a strip at 12 frames a second of every entrance, exit and move.
58. **Every frame is a pure function of the film's time.** → no timers, no CSS transitions, seeded random numbers → check: render one frame twice; they match.
59. **Cut by default. Soften only where the subject changes.** A soft join at every scene made the film feel slow → 216 of them became 23; a soft exit is 0.3 s, up 16 px, blur to 9 px → check: only scenes with `exit: true` soften.
60. **Every cut sits on a whole frame.** 77 joins flashed one frame of the wrong scene → boundaries were fractions of a frame and two scenes rounded differently → round once, in the engine, to the 60 fps grid → check: `check.mjs` "strays".
61. **Never round scale or position to three decimals.** A 1.00 to 1.03 push over 8.8 s held 16 sizes in 527 frames and snapped 3.84 px at 4K → three decimals are too few → five or six → check: every frame's transform changes and the largest jump is under 1.3 px, by hand.
62. **Text inside a slow zoom is painted once, at its largest size, and only moved.** It jittered 1.38 px → letters land on whole pixels at each new scale → its own layer, at most 4× → 0.065 px; leave pictures and one-time words unpinned, or they keep their first, small drawing → check: `F.zoom` does this; follow one letter on rendered frames.
63. **One camera move at a time, in one straight direction.** A zoom that changed direction on the way looked like a mistake → pan and zoom share one progress value; 1 to 2.8 s long; 0.1 s after the click that causes it; no change of direction within 4 s; keys only where the picture can really go, or the pan starts and stops at full speed → check: list reversals under 4 s apart, by hand.
64. **Use few easing curves, and bring things in at 92 to 97 % of their size, never from zero.** → in and out (0.23, 1, 0.32, 1), on-screen moves (0.77, 0, 0.175, 1), camera (0.65, 0, 0.35, 1), linear only for drift; exits 0.2 to 0.3 s, shorter than entrances; groups arrive unevenly and leave together → check: no plain "ease" in the code.
65. **Nothing sits half-shown, and words appear in reading order.** Labels waited with missing words, and a tag kept room for a date that had not come → a box fits what it holds now and appears when its words do; a word's time is never earlier than the one before it → check: flag a box shown over 0.6 s while part of its text is hidden, by hand.
66. **Fix clips that are not 60 fps by what is in them.** 24 fps on 60 holds frames 3, 2, 3, 2 times → constant motion: interpolate to 60; small changes: cross-fade neighbours; digits, slides, page swaps: hard cuts, because cross-fades double scrolling text and interpolation melts a switch → check: count held frames while the clip moves (1,389 became 7 in one case), by hand.
67. **Every still gets a slow push, and no clip is shown longer than its footage.** A held page read as a 5.1 s freeze; 12 clips of another film on the same engine held their last frame for up to 3 s → 0.2 to 1.2 % a second up to about 3 %, at or under its own pixels, or start at the limit and ease back at 0.6 %; re-cut a short clip, else slow it (never under half speed), else loop it → check: `probe.mjs` STILL on the page, `check.mjs` "frozen" on the file.
68. **A move ends with its content whole.** A slow pull carried a row of tabs across a window's top edge → start at 0.975× with the row inside, stop in an empty band → check: text against the edge at both ends.
69. **Motion blur: 4 samples over half of each 1/60 s, on moving frames only.** A blurred frame where the content changed left a ghost → no blur on those frames → check: the first frame after each cut.
70. **Generated pictures arrive through a fine scan, not a blurry one.** Big soft dots looked low-resolution → 5.5 px apart, radius 0.85 px, 0.7 s; title particles gather in 0.3 s and are crisp on the word → check: `F.scan`; crop at 100 %.
71. **Emphasis turns on a window are small.** → 8 to 14° around Y, 2 to 5° around X, perspective 1800 to 2400 px, depth blur up to 9 px outside a sharp band; enlarge with a flat zoom of 1.06 to 1.08 → check: `F.lens`; the sharp band reads.

## 7. Typed prompts, code, agent windows

72. **An app recorded inside a demo video is never sharp enough. Rebuild it as HTML.** It looked cropped and soft, and then like a web page and not the app → a 2560 × 1440 video was being enlarged → draw the window from measurements of one 2× still, at the app's own speed (press 0.08 s, release 0.16 s, dialogs 0.44 s); the still and its private text never appear → check: text edges at 1:1 on a 4K still.
73. **Show only prompts, tool lines, files and prices the record holds.** → neutral words where there is no record, no invented timings → check: each line against the run's log, by someone who did not build the scene.
74. **Show the whole window with even space round it, then zoom for the line that matters.** Whole windows were missing and text was small → push to the text box, out on send, then to the result → check: read it on a phone.
75. **Type like a person, and finish before the voice moves on.** Whole sentences appeared in half a second → 17 letters a second at most, uneven, longer stops at commas, a few small particles a letter; start on one word, end on another, send on the next pause → check: `F.type` holds the pace; the phrase you highlight is typed before it is spoken.
76. **Show prompt → result → prompt → result.** A log is not a demo → a visible change within a few seconds of each prompt; one zoomed moment each for what people ask about: the model, plugins, skills, subtasks → check: the gap between send and change.
77. **Hide private names, paths and files in every list and replay.** An early replay showed a home-folder path → a written list of what never appears; "…/" in the data; blurred dialogs → check: `history.mjs` blanks keys, e-mail addresses and home paths; text recognition over every app scene, by hand.
78. **An app's browser pane loads the page at the pane's real width.** → 504 or 1064 CSS px, not a crop of a wide page → check: the page's own layout breaks match the pane.
79. **Cards hold three rows at most, and rings never cover what they point at.** Four rows ran off the frame, rings ran through letters, and a timed card read "player· one action" → shorten the text; ring the whole card with an even 8 px gap (`F.ring`); a space belongs to the word before it → check: read every timed card as one sentence.

## 8. Real captures and resolution

80. **Nothing is drawn larger than its own pixels at 4K.** 136 uses in 85 scenes were enlarged, the worst 9.3× → drawn pixels ÷ true source pixels is 1.0 or less; write down every exception (a PNG going blocky was itself the lesson) → check: `probe.mjs` SOFT (it allows 1.05).
81. **Test real detail, not a file's size.** Every video had been cut to 3840 wide, which hid what was enlarged; a 4K recording at 1.4 to 2 Mbps was soft → true width is the smaller of the cut width and the source after cropping; 4 Mbps or more; shrink a frame to half and blow it up again, and compare the loss with a quarter: 0.45 to 0.6 is true 4K, 0.13 to 0.2 is stretched 1080p → check: every source clip, by hand; `media.mjs --list` shows widths.
82. **Record a page again at a higher device scale instead of zooming the old take.** → new width ≥ old width × the largest zoom, in steps of 0.25; keep one-pixel lines at the old take's width → check: `capture.mjs --dpr 3`, then `probe.mjs` SOFT.
83. **A browser caps any WebGL picture at 7680 × 4320, and leaves parts of a page undrawn above 4×.** The 3D object vanished; black bands; half a headline → let the canvas lower its own pixel ratio while text keeps the full scale; `--force-gpu-mem-available-mb=16384` → check: read each canvas's real size and look at the four corners, by hand.
84. **Keep every recorder, script and original take, and record on a clock you step.** Three takes and their recorder were gone; other takes could not be made again → they ran on the real clock and on random numbers → a virtual clock and a fixed seed; keep the voice timings a take was recorded on → check: `capture.mjs` does both; a take recorded twice matches.
85. **Enlarge generated stills only, with a faithful ×2, and compare.** Shrunk back, they differed by 1.4 to 5.3 of 255 → stop the push at 1.0 for overshoots up to 1.07×; enlarge a video only if it flickers no more than plain enlarging (1.19 against 1.28) → check: side by side, before wiring in.
86. **Let a 3D page finish drawing before each capture, and wait for pages with a limit.** Trees jittered in another film on the same engine; on rented Linux a load event never came → the page refines over several frames, and that browser has no H.264 → call its "refine all"; 60 s, then the page's own ready flag; pages with H.264 video on a Mac → check: change over two frames is near twice the change over one; near equal is noise.
87. **Read every second of a captured site before you use it.** Sale banners, sign-up boxes and faces get in, and scrolls ran too fast → decline cookies, hide banners, 15 to 30 s scrolls; use a site's own embed cards when it blocks robots; nothing from behind a sign-in; ask before downloading other people's videos → check: one frame a second, by eye and by text recognition.
88. **Record the running app when its look is the system's own glass.** Drawn glass looked flat in another film on the same engine → off-screen drawing cannot do it → the visible window at 4K60 → check: compare with the app.

## 9. Camera: the creator's twin and real footage

89. **Agree the camera's share early, and count it on the drawn film every cut.** Five cuts in a row showed no camera box → one page file deleted every camera key after loading → step the film every 0.25 s and count visible boxes; to add more, use clips you have for longer, then free corners, then new lines; real clips carry the proof, the twin covers short lines → check: `build.mjs` prints the planned share; count the drawn one by hand.
90. **One corner, one size, one look, never graded.** A box that moved between scenes drew the eye for no reason → 320 × 320 at (1456, 652), radius 22; in over 0.45 s, 18 px up from 96 % size; out over 0.35 s; no filter on it or above it → check: the engine's default; the same box on every sheet.
91. **Do not zoom on the face.** Tight crops felt too close → the clip's full height fills the box, sides cropped, face centred → check: head room and shoulders show; the engine crops this way.
92. **Train the twin on real footage, not on a generated still.** Twins made from stills did not look like the person → one continuous take of 2 to 3 minutes at 1080p, looking at the lens (a 7 s clip was refused, and joined-up scenes can be) → check: hide a real clip among the renders and judge blind; zoom the first frame for logos.
93. **Drive the camera with the film's own sound for that line.** → render from `voice/cam/<KEY>.wav` (`voice.mjs join` cuts it), drop the twin's sound, pad 0.3 s because clips come out 0.10 to 0.14 s short; the line's words must still match the script → check: correlation 0.9999 or more at 0 ms, the mouth within −134 to +67 ms, by hand.
94. **Ask for the calmest expression, and end the box before a big grin.** Calmer sound, prompts and re-rolls barely moved it → grins come from certain words → mouth width ÷ eye distance of 0.92 or more is a big grin; end on the last full word 0.45 s before it; a short smile with open eyes is fine → check: list grin times per clip, by hand.
95. **Never retouch, warp or re-animate the creator's face, generated or real.** Judges scored a retouch above real footage; the creator turned it down at once → change the source → check: no face-editing tool anywhere in the chain.
96. **Play a clip forward, once, at its own speed.** Frames rocked back and forth to fill pauses, and the face seemed to twitch → put the pauses into the sound first, then render → check: no repeated frames inside a pause.
97. **Show whole sentences of 5 to 30 s, and watch what the hands count.** A hand showed three fingers while the voice said one → frame tighter or end the box → check: read hands against the numbers in the line.
98. **Check that the corner is free for the whole span, every 0.25 s.** Mid-span stills missed text under the box in three scenes → keep clean stretches of 3 s or more, the square plus 20 px; if nothing is free, move the demo, not the camera (`cam: 'beside'`) → check: `probe.mjs --step 0.25` FACE for text; pictures by eye.
99. **Show a short reel of where new boxes land before you make the clips.** → 80 s with stand-ins, then one question; keep each scene's picture without the box, so a new clip is a composite and not a render → check: the yes names the reel; no "STAND-IN" tag in the final stills.

## 10. Blender

100. **Check the real desk and its light before you build.** A generic 16:10 monitor squeezed 16:9 pages by 11 %; warm stills were turned down for a night look → the room file had the wrong display → the right one, no logos; white balance 4800, exposure −0.1, 64 samples, no haze → check: photos beside the first still.
101. **Send one still of every shot before any sequence renders.** A pale square by a notebook was found mid-render, so every machine started again → one sheet, then the go-ahead → check: the yes names the sheet; every object seen close up.
102. **Delete painted shadows and flat decals when a real-time scene comes into Blender.** Grey squares lay under the keyboard and the mouse → a game scene brings contact-shadow cards, 257 here → remove them, then light for real; a small foreground flaw can go under a lens blur that grows towards the near edge → check: look straight down on the desk.
103. **Put the live page on the display frame by frame, and back up corners and masks like code.** A clean-up took the masks; frames came back from delivered videos, masks did not → the screen's four corners for every frame plus a mask of what stands in front; a black-screen plate is the lit frame × (1 − mask) → check: `K.desk` takes the corners as `quads`; edges line up on every frame.
104. **Render every shot at 4K60, and again wherever a changed object shows.** A first pass at 1080p30 had to be redone → one setting for all → check: one sheet of all shots; zoom each display and read it.
105. **Use real camera moves that start and end on the full page.** A desk shot that starts nowhere feels like stock footage → a 9 s shot whose first and last frames are exactly the page → check: no jump at either join; near things move faster than far ones.

## 11. Sound effects

106. **Put effects only on things seen on screen, one sound per event.** Effects on every movement were noise → times from the scene code (`F.sfx`), the sound's onset on the frame; two signs of one send within 0.4 s are one; none over live clips, on a cut, or after the last word → check: `sound.mjs --list`; each cue's frame shows its event.
107. **Typing sounds like a keyboard and is heard.** The first round was quiet, glassy ticks → real key sounds, 12 to 14 LU louder, about 11 a second, uneven, never two under 55 ms apart; after 1 s of a long line drop 4 dB and leave a fifth out → check: send one minute before the full mix.
108. **Duck effects under the voice.** Effects competed with the words → 9 dB down from 50 ms before a word to 175 ms after; gaps under 0.225 s stay down → check: `sound.mjs` does this; typing sits about 18 LU under the voice.
109. **Keep them short and few.** Long tails hung over the next line → keys and clicks under 120 ms, pops under 250 ms, whooshes 0.4 s at most and 4 s apart, hovers none, ticks one a second → check: one minute with the picture off still sounds calm.
110. **Replace sounds that read as computer-made.** In another film on the same engine, a synthesised swish, pop and blip scored 0.04 to 0.48 for realness → takes learnt from real recordings (paper, a card, a laptop key) score 0.80 to 0.99 → check: score each take by machine, then listen; do the same for any clip that brings its own sound.

## 12. Music and mix

111. **Plan music chapter by chapter.** One track under half an hour goes flat → 7 sections over 14 chapters (curious, gentle, wonder, focused, forward, reflective, uplifting); instrumental, quiet, steady takes of 60 to 300 s → check: one mood word a section, shown to the creator first; `music.json` holds it.
112. **Change section on a pause in the voice, and never loop in one.** A loop seam in a pause is heard → a 1.5 s equal-power fade on the quietest 1.2 s within 6 s of the planned word; a short take carries on from its own 45 s mark under talk, over 3 s → check: `sound.mjs` does both.
113. **Music sits 18 LU under the voice, and 4 dB lower while someone speaks.** → set every take to the same loudness first; 80 ms down, 600 ms back; 1.5 s in at the start, 3 s out at the end → check: measure both stems (−16.2 and −37.1 LUFS here).
114. **Judge effects against music in their own pitch range.** A plain level check called 856 of 1,603 moments too quiet → music and clicks live at different pitches → per band, the median was 31 dB above the music → check: per band, by hand.
115. **Mix to −14.0 LUFS, under −1.5 dBTP, in two linear passes.** An automatic mode made music jump 9 dB in a trailer → feed the first measurement into the second, aim at −2.0 so the AAC file lands under −1.5, add stems without "normalise" → check: `mix.mjs` does this; `check.mjs` measures the file.
116. **Prove the voice did not move, and hear every paragraph in the exported file.** An export of another film once lost the sound of 18 takes → 0 ms off at 14 points against the last cut; transcribe the finished file into a new folder, and any paragraph it misses on its own, because long files can loop → check: `check.mjs` "voice" compares the finished file with the voice track, paragraph by paragraph.

## 13. Render

117. **Give the browser room for every tile.** Layers dropped out for one frame in 35 scenes → a tilted, zoomed 4K window needs more tiles than the default allows → `--max-tiles-for-interest-area=4096 --force-gpu-mem-available-mb=16384 --default-tile-width=2048 --default-tile-height=2048` → check: set in `lib.mjs`; `check.mjs` "strays" reads none.
118. **Set the device scale on the session that captures.** Another film on the same engine was soft while its stills were crisp → a second debugging session resets the page to 1× and the capture enlarges it → set the metrics (scale 2) on the capturing session; inside a tilt enlarge with CSS `zoom`, not `scale` → check: `render.mjs` reads `devicePixelRatio` and stops if it is wrong.
119. **Wait for a frame to finish, and take odd ones again.** In another film on the same engine, single black and half-painted frames sat at chunk starts → the first frame was taken before its pictures had decoded → two warm-up frames; if a capture's size jumps over 6 %, take two more and keep the middle one → check: `render.mjs` does this and counts them; look at the first and last three frames of each chunk.
120. **Test one scene of each kind on a rented GPU before the whole film.** The 3D icons flashed: 90 alternating frames on one icon, none at home → one shared 3D canvas was copied into flat ones, and every other copy was empty → render those scenes at home → check: `check.mjs` on that one scene first.
121. **Choose the graphics path with a test page, and split scenes by font.** One path gave a black canopy and no light rays (picture match 0.81, against 0.92); missing fonts change line breaks → try `FILM_ANGLE=gl-egl`; scenes with system fonts stay home (19 of 103 here) → check: a known frame beside your own machine's; the render job stops on software drawing.
122. **Run few workers, set from the machine's real limits.** 8 were no faster than 4 on an 18-core laptop; a script asked for 75 on 13.6 cores; encoders opened 341 threads each → pages in one browser share a graphics process, and a container sees its whole host → one browser a worker, about 5.6 GB and 1.6 cores each, 8 threads an encoder, two heavy 3D recordings at a time → check: `pod/job-render.sh` counts memory; milliseconds a frame in the log.
123. **Encode every scene the same way, so it joins without encoding again.** In another film on the same engine, joined pieces left 0.35 ms gaps, 36 ms over a lesson → exact 60 fps time stamps; JPEG captures at quality 94, H.264 CRF 16, a key frame at each start → check: `mix.mjs --check` refuses gaps, mixed sizes and scenes whose time moved.
124. **Repair one bad frame without a render, and cut by frame count, not by time.** 2 to 8 frames of removed scenes flashed at each cut → copying by time lets late frames through → encode again only the 600-frame stretch that holds the fault, with the mean of its neighbours → check: flag a frame under 0.55× the brightness of both neighbours.
125. **Anything a scene plays is part of its cache key.** In another film on the same engine, re-recorded takes were ignored → only the data was in the key → data, engine, styles, scale and every source file → check: after a source changes, the list to draw is not empty; `render.mjs --fresh` remembers which pictures and clips each scene showed and draws it again when one was cut again.
126. **Never render a scene before its code is final.** One review cut carried an old 30 fps version of a shot → its data changed after the render began → checks, then render, then nobody touches those files → check: the code is older than the chunk.
127. **Keep every media key in one list, and stop the render when a picture is missing.** 39 folders that only the chapters knew were not rebuilt after a clean-up, so scenes fell back to the wrong clip → there were two lists → one `media.json` → check: `anchors.mjs` prints NO MEDIA; `render.mjs` fails by name.
128. **Tag the colour inside the stream, not only on the file.** In another film on the same engine, one frame measured 44 instead of 54 on YouTube → the transfer was tagged sRGB or unknown → BT.709 primaries, transfer and matrix, TV range; a wrong tag can be fixed without encoding again → check: `render.mjs` writes them; `check.mjs` reads them.
129. **Make long jobs resumable, and end each with a line that says so.** One crashed at frame 6,300 and lost its work; others died when their parent ended → finished scenes are skipped; run detached; give every probe an alarm → check: `render.mjs --fresh`, and `RENDER_DONE` in the log.
130. **Upload in 300 MB parts with checksums, and stop jobs from a script file.** Files of about 580 MB were refused; a typed kill pattern ended its own shell → the pattern matched its own command line → `pod/send.sh` sends the parts; the kill goes in a file → check: sizes both ways; the job is gone and your shell is not.

## 14. Checks

131. **Before a render, run the checks in this order.** → phrases and pictures, layout, contact sheet, chunks → check: `anchors.mjs` (0 problems), `probe.mjs --step 0.25` (0 issues), `stills.mjs --every 2`, then `mix.mjs --check`. Turn every layout note you get into a new `probe.mjs` rule.
132. **After fixing one kind of fault, run every check again.** Sharpness fixes made four freezes, cut a row of tabs and lost a close-up → a fix changes crops, speeds and media → the full list after each mix; one cut needed four → check: `check.mjs` on the file you deliver.
133. **Compare each changed scene's joins with the last approved cut.** It caught the lost close-up → flag a jump over 3 (of 255) that is also over 2.5× the old one at the same place → check: by hand.
134. **Read 2-second contact sheets yourself, then have two fresh watchers read stills 0.25 s apart of what changed.** → high, medium, low, with times; fix high and medium → check: every sheet was looked at, not only made.
135. **Hunt mistakes with screenshots, and let the creator choose.** A list of faults in words is slow to answer → group the findings, a boxed picture each → check: one page with every finding.
136. **Judges are new, blind, given the creator's notes as their rubric, and shown the built video.** Scores of 8 to 9 went out and the creator saw cropped text at once; a plan scored 32 of 42 and its built version 10 → an example for each score; any failed item caps a scene at 7; two judges, the lower counts; a builder scores about 1 high; measure margins, brightness and sharpness first → check: put an unchanged scene in each round and watch its score.
137. **A better number never replaces showing the creator.** A fix that passed its checks still looked wrong → send before and after, name every flaw you can see, say what was not checked → check: the answer comes before the batch.
138. **Send three short stretches of sound before mixing the film.** → 60 to 80 s each, as sound and as small videos; three rounds of notes took minutes instead of full mixes → check: the creator's "good" names the round.

## 15. Delivery and YouTube

139. **Hand over the 4K file after every big step, with its version in the name.** → compare it with the master byte for byte; keep the last approved master; 12 GB free for a render and a mix → check: identical; `check.mjs --phone` writes a small copy.
140. **Finish every check before you upload.** YouTube cannot swap a file → upload unlisted, set everything, reload, read it back, then make it public → check: title, promotion, AI label, chapters, end screens and dubbing, each read after a reload.
141. **The first two lines of a description are the ones people see.** The rest hides behind "more" → one sentence about the video, then the next most important link, no blank line between → check: under about 100 characters each.
142. **Take chapters from the paragraph starts of the final voice.** A 27 s insert moved everything after it → first at 0:00, at least three, each 10 s or longer → check: `voice/words.json`, then the published page.
143. **Cover words make people curious, and a cover is one whole picture with a natural face, real type and real logos.** Painted titles came out with a broken letter, twice → 2 to 4 big words; the picture without words, then type in HTML; three title and cover pairs, each with its own layout and hook → check: readable at phone size; zoom on every letter.
144. **Declare paid promotion, and say Yes to the AI label when a twin or a cloned voice says lines nobody recorded.** → real takes alone: No; mixed: ask → check: both read back after it is public.
145. **Make short cuts easy.** → scenes start on key frames, so a cut needs no new encode; for 9:16 keep words inside the middle 3:4 (y 240 to 1680 of 1920) → check: measure drawn frames.

## 16. Several agents, one machine

146. **One owner per file, a written brief each, and short tasks with a status file.** Helpers were stopped halfway through an edit and no copy of the good code existed → it was not in version control → a commit, or a copy named after the cut, before any change; chapters in their own files; changes to the shared engine are opt-in and merged → check: `build.mjs` and `anchors.mjs` run clean after each hand-in.
147. **Look at the machine before a heavy job, and take turns on the graphics card.** The load reached 650 and the disk hit zero twice; on a busy machine each frame took 3 to 4 times longer → load under 200, 12 GB free, one browser job at a time, one lock refreshed every minute; long renders go to a rented machine → check: both numbers in the log.
148. **Keep a list that every clean-up reads.** Shots, masks, recorders and a whole folder disappeared → the list names what stays, sources first → check: rebuild one scene from what is left.
149. **A hand-over has six parts.** → the goal, where things are, what is done, the rules, the next steps, the open questions → check: someone new can start with it.
150. **Keep working on what needs no decision.** Ten camera lines waited days for one answer while other work could go on → list what is blocked, do the rest → check: the status names both lists.

## 17. Paid steps and permission

151. **Price first, with a hard stop, then run on a typed yes.** → "about X, stop at Y", for that exact thing; a passed-on yes is not a yes; quote from measured speed (11 to 28 frames a second for this engine) plus half again for start-up, uploads and restarts → check: the yes is quoted in the record; ask again for a substitute.
152. **Test one, then make the batch.** A whole batch made before a yes is a batch made twice → one voice line, one clip, one shot → check: it was seen and approved.
153. **Delete a rented machine and read it back as gone.** → and give it a timer that stops it by itself → check: "not found".
154. **Ask before each download, upload, post and publish, and keep keys, ids and private briefs out of anything public.** → one exact yes for one thing → check: search the file before you share it.

## What each round of notes changed

| Cut | The note | What changed |
|---|---|---|
| v1 | Desk shots to zoom out to; numbers that tick in; a line that was not a prompt; the cards in the hero scene; a plainer verb; explain the SVG; more demos | Scenes became demos. Every prompt is real. Six rules for motion. Six do-and-don't beats. About a minute of desk shots. Eight live clips. The length could grow to 30 minutes |
| v3 | The wrong display; one look for the camera; fingers that did not match the line; show the work while introducing the maker; no captions about replays; too many sentences with "so"; nothing shown more than three times | Desk shots again, in a night look. One camera look in a square box. Captions gone. A repeat scan. Prompts typed with particles. Whole app windows |
| v4 to v4.2 | The makers' own watch: two demos stacked, floating labels, small windows, long holds, flickers, 15 and 24 fps stutter | One demo at a time. Labels seated on objects. 77 joins moved to whole frames |
| v4.3 | Typing too fast; a quieter live label; a dialog too close; better 3D icons | Typing at a person's pace. A small status line. The whole dialog. New icons |
| v4.4 | Pictures that do not match the words; wider views; smaller, sharper scan dots; squares on the desk; empty space in a tag; the wrong prompt quoted; digits too high; text that jitters in a zoom | v4.5: all of these, plus a hunt with a screenshot per fault |
| v4.6 | A thin outline on a window; one picture shown a third time; boxes that should be glass; subtler borders; add sound effects | v4.7: one glass style in all 162 scenes; effects after three rounds of listening |
| v4.8 | The approved camera clips were not on screen | v4.9: the clips are back on screen |
| v4.10 | Vary the openers; introduce the live clips | v4.11: 15 lines voiced again, 8 new intros, 27 s longer, 76 scenes drawn again |
| v4.11 | Short lines to camera, and no big grins | v4.12: boxes end before a grin |
| v4.12 | No zoom on the face | v4.13: full-height boxes, 22 scenes |
| v4.13 | Soft, tight pictures; more of the creator on camera | v4.14, below |
| v4.14 | 3D icons that flash; the agent window should look like the real app; music for each part | v4.15, below |

## The last two cuts, step by step

### v4.14: more camera, sharper pictures

| Step | What to do | What it found or gave here |
|---|---|---|
| 1. Find every enlarged picture | Step the film every 0.5 s in a headless browser. For each picture, divide its drawn 4K size by its true source size (`probe.mjs` SOFT) | 136 uses over 1.0× in 85 of 163 scenes |
| 2. Correct the source sizes | Read each original's real width after cropping. Run the detail test (lesson 81) and list bitrates | Four desk shots were false alarms |
| 3. Sort by cause, fix each kind its own way | Page takes: record again at a higher device scale. A starved screen recording: again at 4 Mbps or more, shown whole. Generated stills: a faithful ×2. Overshoots up to 1.07×: stop the push at 1.0. A crop that is too tight: widen it | 42 takes, 13 stills |
| 4. Find free room for the camera | Over a small copy of the film at 2 fps, measure edges, motion and brightness in the corner. Score each sentence. Look at six frames of each candidate with the box drawn on | 16 lines kept; in three paragraphs the window moved beside the box |
| 5. Draw all new boxes from one list | Key, start phrase, end phrase, in `camera.spans`, with the same place, fades and crop as the old ones | No scene code touched |
| 6. Show a placement reel, then ask one question | 80 s with stand-ins. One priced question for clips, enlarging and the rented GPU, each with a hard stop | One question instead of three |
| 7. Make the clips from the film's own sound | Four at a time. Check sound match, lip timing, the face inside the crop, grins | 16 clips |
| 8. Trim for grins, then for a free corner | Every 0.25 s, the square plus 20 px | Two spans dropped, eight trimmed. Camera share: 18.8 % → 27.4 % |
| 9. Record and render on one RTX 4090 | Test the graphics path on one page. Record three pages at a time, failures two at a time. Scenes with system fonts stay at home | 91 scenes, 57,630 frames in 49 minutes; 19 scenes at home in 26 |
| 10. Mix, then catch what the fixes broke | Freeze scan: four pushes had gone, so slow pulls and slides went in. Joins against the last cut: one close-up had lost its media key, so it was recorded again | The fourth mix shipped |
| 11. Read the final file | `check.mjs`, then the sheets | No freeze over 1.5 s, −14.0 LUFS, 111,759 frames |

### v4.15: music, flashing icons, an agent window, a freeze

| Step | What to do | What it found or gave here |
|---|---|---|
| 1. Find the flash | Count frames that jump away and back, icon by icon, against the last good cut | 90 alternating frames in one scene, 0 before |
| 2. Name the cause | One shared 3D canvas copied into flat canvases, on the rented GPU's driver | The same scenes rendered at home had none |
| 3. Render those scenes at home | Five icon scenes and the rebuilt window | 6 scenes, 4,140 frames, 15.5 minutes; 0 alternating frames after |
| 4. Rebuild the agent window as HTML | A recording of an app inside a browser gives way to the film's own copy of the desktop app: no browser frame, the right panel off, the source's words exactly | Real 4K text |
| 5. Time it to the voice | Type from one word to another. Send on the next pause. A skill line, a reply and a tool line each on their own word. Zoom in on the box while typing, out on send, in on the result | Every beat sits on a phrase |
| 6. Fix the freeze | The new close-up held still for 1.8 s. A push of 1.2 % a second, framed just under the title bar so no title is cut | One scene drawn again |
| 7. Plan the music | One mood word for each part of the film, shown before anything is made | 7 sections over 14 chapters |
| 8. Make long takes | Instrumental, quiet, steady, 60 to 300 s | 9 takes |
| 9. Build one music track | Each take to the same loudness. Changes on pauses (1.5 s). Short takes carry on from their own 45 s mark under talk (3 s). 18 LU under the voice, 4 dB lower under speech. 1.5 s in, 3 s out | `sound.mjs` does all of this from `music.json` |
| 10. Mix and prove nothing else moved | Stems summed without scaling, −14.0 LUFS, then the voice against the last cut | 0 ms apart at 14 points |
| 11. Listen for masked effects | Compare effects and music in their own pitch ranges | The median effect sat 31 dB above the music |
