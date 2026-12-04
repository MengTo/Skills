# Meng's notes and direction, and what came of them

In his words where we have them, dated, with what changed because of each. Newest notes win. When a new note
contradicts an old rule, the old rule is updated here and in `SKILL.md`.

## Standing rules he set (carry into every film)

| Rule | His words | Since |
|---|---|---|
| Show it in Downloads | "Every time you have a big update, just update the video in Downloads so I can review it." | 29 Nov |
| Heavy renders off his Mac | "Make sure you're using RunPod. So my computer is not going nuts." | 29 Nov |
| The bar | "get the full video done and every scene to a score of 9 out of 10 and all blender scenes finished" (/goal); "review, fix and finish the whole video properly!" | 1 Dec |
| Retina | "no low-res images!", "always retina resolution!", "review all low-res non-retina images!!" | 30 Nov |
| Animation | "do animations properly!! review all animations and low-res!!", "make sure you detect those issues!" | 30 Nov |
| Spend | "You have my permission to create the new voices and, whatever generations" (renders still need "render" with the price) | 1 Dec |
| His twin | Avatar 6 only; "DO NOT USE LivePortrait"; "I need this to be as realistic as possible" | 27 Nov, 28 Nov, 1 Dec |
| Demos, not presentations | at least 25 % real UI; "never clip designs … It needs to fill" (from an earlier film) | 22 Nov |
| Voice first | start speaking in the first second, no silent cold open (from the Astra film) | 19 Nov |
| Script voice | grade five, talking to a friend, a few fillers, vary the "so" | 21 to 25 Nov |
| Be concise | short answers, answer first | 4 Nov |
| Highlights | "come on, please review all highlights and do them properly!!", "make every highlight an even, equal gap on all four sides … one gap value everywhere" | 2 Dec |
| UI at 4K | "ui should be in 4k" | 2 Dec |
| No running captions | "we don't need captions for everything i say right?" | 2 Dec |
| Sound | "you're supposed to use earshot skill" (the skill's rules, not only its recordings) | 1 to 2 Dec |
| The brief | "make sure everything follow their brief" (only the claims it allows) | 2 Dec |
| The sponsor's product | "[the product] as an HTML demo of the real app, as accurately as possible", from the real session on his account | 2 Dec |
| Stop line | stop at the weekly usage limit he names (95 % for this film), with a hand-over | 1 Dec |

## 26 Nov: the plan

- "Yes, go with [the app]." (the smart-home app from his 15 Oct post)
- "The video should be about 20 minutes."
- "At least five minutes of that will be reserved to just talking about how we do source code, to talk about GitHub,
  reverse engineer anything, team working with [the product], team pull requests. We have to explain that well. Like five
  to 10 minutes about that."
- "The rest is building the Mac app and building the 3D models, and using Fable 5.2."
- "Similar composition as the Saltmere tutorial video, with the Blender scenes, the hooks, the cameras, the
  presentation, the UI, the websites, the inspirations. Pretty much everything."
- "What prompts did we use? What are the skills that we use to get real insights into how we do it."
- "But first we're going to decide what we're going to be teaching." "Come up with a script first and ask if it's
  okay."

**Came of it**: the facts file before the script; script v1 then v2 on this film; the Saltmere film read scene by scene as
a blueprint; five steps plus a 5-minute sponsor block (later 7 with the device chapter).

## 27 Nov: the look and the hands-on script

- "More hands-on, step by step, with clear transitions." **Came of it**: v2.1, a Try it take ending every step, a
  transition take ending every chapter, a step number on every sponsor-block action.
- The step rail: he picked layout **A** (top right, every frame from step one). "[the app]'s palette." "Allow amber" (the
  app's lantern amber for the one highlighted word).
- The voice: "Yes, closer" for `web3` (the Webinar 13 clone with EQ and compressor); "Sounds like me" for `web2`.
- **Came of it**: 85 layout frames on the app's palette with the rail; v2.2 the same evening made the team's scene
  "dinner" (Movie already existed).

## 28 to 29 Nov: dinner, the first draft, Downloads

- He confirmed "dinner" as the teammate's change.
- "Every time you have a big update, just update the video in Downloads so I can review it." **Came of it**: the 4K
  story reel, then every draft overwritten in Downloads.
- The plan PDF went to the sponsor (he sent it) with the first draft promised by 1 Dec.
- Camera: concept C (a Seedream still of him in a late-afternoon room) picked for a test.

## 30 Nov, morning: the camera share and the animation upgrade

- "use that heygen cam for 10% of the video for now at min the intro/conclusion and some key places." **Came of it**:
  12 camera lines in `film.config.json`, no box for a line without its clip.
- After the first two minutes: "We're going to need better animation. Logo references and all that stuff. Anything you
  can think of to improve the animations? some 3d overlays, animation overlays, cool b-rolls, real logos overlays,
  text animations, ui animations, etc. get to 9 out of 10 for all." **Came of it**: `UPGRADE-BRIEF.md` and the rubric:
  real logo chips on the word, word-by-word type on the voice, click rings and values changing on real captures,
  windows landing in perspective, the drawn branch graph and check, b-roll cutaways. Then blind judging round 1.
- He picked RunPod over the Mac for renders.

## 30 Nov, evening: watching draft 3 (the retina round)

- "the trees are jittering!", "why is this low-res?", "no low-res images!", "always retina resolution!", "review all
  low-res non-retina images!!", "let's change the purple bg. change to dark color or black. doesn't look good.", "need
  to show the actual UI of cloning/github/etc", "flashing bg??", "do animations properly!! review all animations and
  low-res!!", "make sure you detect those issues!".
- On the desk stills: "render this. use a diff lighting that fits [the app]", "warmer tones", "all should be animated
  blender scenes".
- **Came of it**: `RETINA-BRIEF.md`; `sharp.mjs` (52 of 76 sources were enlarged; later 0 of 141) and `flicker.mjs`;
  the eleven app clips re-rendered at 3840 × 2160 with every frame converged; nine real GitHub captures at
  3374 × 2254 from his signed-in browser; warm near-black plates everywhere; the five warm Blender desk moves
  ($15.04); bursts at 0.1 s to watch motion as motion.

## 1 Dec, morning: notes on draft 6 (and script v7)

- On captions: "Sometimes the texts are not following the order… we should always have the correct order", "Make sure
  that this is consistent across all the similar texts." **Came of it**: every caption, label, typed line and list row
  reveals in reading order, on its spoken word, proven by a whole-film scan (0 out of order).
- On bubbles: growing bubbles keep their right outline, "no masking on the outline". **Came of it**: bubbles are real
  boxes growing to their real width, the rim whole on every frame.
- No flashing text (e-hm6c's chase lights removed: 709 frame reversals to 0).
- Every step gets a hands-on Claude Code segment with the result beside it; more Claude Code in the first 10 minutes;
  GitHub and the product from step 01.
- His items 1 to 11: image models and model hubs; three.js vs Blender vs others; Swift for Apple platforms; the ways
  in to a device; his public skills repo and sharing; the skills promise (a skill per kind: design, motion, 3D, video,
  reverse engineering, sound, APIs, taste); dream loop and /goal; hands-on segments; GitHub from step 01; the two [N]
  lines made true without a number; his inspiration list and the taste skills.
- **Came of it**: script v7 (21 new paragraphs, 8 rewrites, 20:38 to 26:12), voiced the same day for no extra cost;
  the 21 new scenes built and every prompt bar restaged as Claude Code plus a browser.

## 1 Dec: his camera

- "I need this to be as realistic as possible." Then "Push T12 further first." Then "R3B, one pass." Then on the
  bubble: "don't zoom on the camera corner. just use fill aspect". Then "Yes, re-run both" (H4 and MA6).
- **Came of it**: three blind look rounds with his real footage hidden among them; his real room with no matte; a
  hands-and-glances motion prompt; the 16 lines on R3B (`camera-and-blender.md`).

## 1 Dec: his note at 0:27 of draft 7

- The Claude Code window should be whole, with real prompts in context, no leftover bubbles. **Came of it**: every
  Claude Code scene shows the whole window. a-h2c types his real 14 Oct robot note.

## 1 Dec, night: notes on draft 7 (`script-v8-notes.md`)

### Picture polish (handled by a highlights-and-pills fix round)

- d-c2b (3:41): the composer's third chip cut to "Screensl"; the card mostly empty above its composer.
- d-c2c (3:57): the amber highlight runs past its window's left edge. "Some of these frames, like these highlights, are
  either clipped or drawn wrongly or not perfectly … find all of them and fix the ones that are misaligned or
  clipped."
- d-c2m (4:15), the model pills: "The logo here is misaligned and too, too big. It needs to be centered vertically and
  also a bit smaller so that there's enough spacing around it. And the text."
- d-c3b (5:01): "The line, the vertical line is too close to the text."
- d-t3 (7:02): "Issue with text animation here in the bubble."
- Chapter e (8:38): "Issue with the selection, the highlight. I don't know why it's highlighting the TV." (it should
  frame the AC card's wind-direction controls)
- e-hm5 (about 9:10 to 9:25): "Issue with text animation." (his robot note drawn over an agent row)
- **Came of it** (2 Dec): a film-wide audit of every ring, callout, outline, highlight frame and chip at 0.25 s steps
  and a look at all 302 targets; one logo-pill standard in all four kits; frames pulled inside the windows that clip
  them (fixes in 26 scenes); browser outlines mapped through the window as drawn; the bubble glass leading its words in
  all three kits (113 bubbles); every rule beside a list 28 px clear; e-hm3's frame exactly round the two
  wind-direction controls. Before and after stills of his three examples for him. Later that day his draft 9 notes asked
  for more (below).

### Stray frames (handled by a stray-frames session)

- "Sometimes you have these stray frames that appear suddenly out of nowhere … Find them, tell me where they are.
  Give me a little clip of each, about two seconds … Then let's fix them."
- **Came of it** (2 Dec): `tools/strays.mjs` scans every frame of a render (FLASH, DOUBLE, EDGE, RED). Two code strays
  fixed (a 3 % zoom snap at the start of all 28 full-frame scenes; one frame of the old page in h-rd2b). Several red
  blocks and a backdrop flash were the pod GPU's glitches, which need a re-render, and 23 chunks of draft 8 with a
  swapping backdrop were re-rendered at lower concurrency.

### Sound (handled by a sound session)

- d-gh1 (about 6:12): "We have some sound effects issues, like this one … kind of off, kind of synthetic." "make sure
  to redo all the sound effects using Earshot skill."
- **Came of it**: v8 (every sound an earshot recording), then on his draft 9 notes v9 by the skill's rules
  (`sound.md`).

### The hands-on first build, chapter d (script v8, voiced 2 Dec)

- On d-c4, the first prompt ("Build a polished Mac lighting app…"): "I'm pretty sure my first prompt is not that. I'm
  pretty sure this prompt is not going to give you the result that we see here. I think it's important for the prompt
  to mention a little bit more about the 3D part. You can also mention … the tweet that is used as an inspiration
  (https://x.com/MengTo/status/2110747334888083690) … or include an inspiration created in Seedream 5.0, or something
  like the Apple Home app."
- On GH1, the browser opening after "I paste the first prompt": "This should be for a Mac app … ask Claude Code to
  build the app as a Mac app. Then we need to talk about the app icon, setting up the app, and pushing it to GitHub.
  But the browser itself should be more like a simulator … if it's an iOS app, then we should show the iOS simulator
  inside Claude Code." Then: "in this case, you're showing a website, so maybe it's fine too … tell them: we can do it
  for Mac, we can do it for web, we can do it for iOS. This is how it's going to look. This is the prompt. It has to
  mention 3D." And: "what I don't want you to do is to say, 'I'll create a Mac app,' and then it opens the browser.
  That makes no sense."
- On d-c5 and d-c5b, making it unique: "use the DreamLoop skill from the GitHub repo. Use a score … ask it to work
  until a score of 9 out of 10, or 8 out of 10, and also set a goal to build this until it's perfect. Self-verify until
  it's perfect."
- On d-c6, "'super visual' did more": "I don't think this is quite accurate in the way that I work. I don't really
  usually say 'super visual,' or it doesn't make a big difference. Mostly it's when I use the model … extra high or
  Fable 5.2 medium as a coordinator. … I show a really strong reference. I use DreamLoop to make it super realistic …
  creating a loop with a target image, using Seedream 5.5, 5.0 Pro … it's self-verified … And then I also set a score
  and I asked for a score of 8 out of 10." "And I set the goal and I ask it to work for three to six hours." (Two words
  were unclear in his dictation, the coordinator model's name and "the ___ file". The v8 draft he approved names the
  coordinator as Fable 5.2 at medium.)
- On GH1's Plugins page: "show a little where the plugins are, in the top right, top left. You click on it, it goes to
  the plugin, you search for it. You find the GitHub plugin, for example, and you can search for the skills. You can
  also mention that this is my repo of skills. These are the skills that I use."

### Interludes between steps (script v8, voiced 2 Dec as T4 and T7)

- After e-t4's "step 2 done": "when I'm happy with the result or stage that I'm in, I commit and push it to the GitHub
  repo again. And then here, at any point, I can work with a team with [the product] in GitHub, or I can open source it or
  create a demo … one thing that I like to do a lot is to share on Twitter, to build in public … [ask for] about 30 to
  40 seconds [or] 60 seconds … make it look like a short product trailer with smooth camera motion … put it in my
  downloads folder so I can review it. And then create a social post for X, Threads, and LinkedIn, and create the
  skills and share the skills on my GitHub. Link that in my post."
- "You can find that workflow pretty much in my most recent tweet. You can use any of my recent tweets as an example
  … in between steps, sort of take a little break and talk about … sharing stuff on Twitter, building in public,
  committing to GitHub and working with a team … some other step we can talk about sharing the skills on GitHub and
  open source skills, or building a library of skills in your personal GitHub, like mine, which has about 8,000 stars."
- "in between the steps, we can definitely talk a little bit more and just drop notes that we can use [the product] to
  collaborate and to work, based on whatever the brief of the sponsor is asking us to do and teach."

### This skill

- "create a skill for everything, the whole video workflow that we use to create this … the whole styling, the whole
  scenes and composition of the video, and all the notes that I have done, the direction, and the results. And also
  reference the other skills that I use in video-editing skills. push to my github"
- 3 Dec: "did you create a skill for the entire workflow from start to finish for this one? And if so, please update
  it with the latest polish and changes to the workflow." **Came of it**: this version (drafts 8 and 9, round 6, the
  highlight rule and its tool, labels, the earshot rules, the real sponsor session and the drawn product, strict
  renders and the strays scan).

## 2 Dec: draft 8, script v8, the sound redo

- "Yes, voice them" for the v8 lines (`script-v8-draft.md`). **Came of it**: C4, C6, GH1, T4 and T7 voiced and the five
  scenes rebuilt from real records only; the film 27:33.9; C6's new twin clip.
- On the sound redo (v8, every sound an earshot recording): "did you fix the sound??", "the soundfx. you're supposed to
  use earshot skill". **Came of it**: v9 by the skill's own rules, 32 sounds and the room (`sound.md`).
- Draft 8's stray frames: **came of it** `strays.mjs --scan` for every render before its mix, `--strict` renders, and
  the code causes fixed (`engine.md` §3).

## 2 Dec: notes on draft 9

- Highlights: "come on, please review all highlights and do them properly!!"; at 0:41 "still not highlighted
  properly, be consistent with spacing"; "make every highlight an even, equal gap on all four sides … one gap value
  everywhere"; at 6:19 the ring below and left of Plugins with the pointer over it; at 6:22 the search field's outline
  larger than the field and off it. A click ring "shown only during the click". **Came of it**: the highlight rule
  (`styling.md` §6) in every kit, drawn as an inset shadow inside the target's own parent; `tools/highlights.mjs`
  (every highlight measured; exit 0 = clean; picture targets read with Apple Vision from 3 Dec).
- At 0:28: "ui should be in 4k". **Came of it**: UI captured at 2 to 4×, drawn UI painted at the render's scale.
- At 6:39: "we don't need captions for everything i say right?" **Came of it**: no running captions anywhere; labels of
  1 to 4 words naming what is on screen.
- "make sure everything follow their brief". **Came of it**: every sponsor sentence checked against the brief's
  allowed claims; the sponsor's demo repo named as what it is, never as his.
- "[the product] as an HTML demo of the real app, as accurately as possible". He OK'd running the real flow on his own
  account; the teammate would not type the requests, so they were typed from his account in the teammate's words ("you
  do it for him"). **Came of it**: the real session (request, fix, pull request, his review, the update, the check,
  the merge), written down and captured; `bc-app.js`; the v9 lines that say who typed what.
- **Came of it, overall**: fix round 6 by three helpers (chapter e and chapters f–h checked clean; a–d and i–l edited,
  checks unfinished), stopped at his 95 % weekly limit with a hand-over.

## Open with him at the time of writing (3 Dec)

- Finish fix round 6 (a–d checks, i–l and the drawn product scenes), then draft 10 on his "render" (about $2.50 to
  $3), the strays scan, the mix and blind round 7.
- Script v9's lines (who typed the teammate's requests, "at phone size") need his OK, then the sponsor's yes, then the
  voice and a new twin clip for the one camera line among them.
- V4 says "Approve. Merge." but he can't approve his own pull request: keep the words over the merge, or re-voice?
- Missing real material: footage of the real HomePod mini, a photo of the teammate (with their OK), a Seedream 5.5
  transparent PNG, a /goal row and a record of the three to six hours, a native iPhone build, a take of a lamp dragged
  and dimmed, the macOS menu bar with the app's icon, a few tool logos, the speaker's card going offline, his 16 Oct
  screen recording of the crawling shadows.
- The new sponsor lines and the 27-minute length need the sponsor's yes before release.
- Delete old drafts from Downloads once the new one is verified?
- Pronunciation: "fal" heard as "Fall".
