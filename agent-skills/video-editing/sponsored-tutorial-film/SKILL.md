---
name: sponsored-tutorial-film
description: Make a long-form sponsored YouTube tutorial (20 to 30 minutes, 4K60) the way Meng To made "Andon x Base Code" (Base44's Base Code, video 1 of 3, Nov to Dec 2026). The film is HTML drawn from one clock, his cloned voice's word times. It shows the real app, real captures, an exact Claude Code window typing his real prompts beside the result, and the sponsor's product run for real on his account, then drawn in HTML from its real screens, with his HeyGen Avatar 6 twin in a bubble, Blender b-roll and a few real sounds (earshot). It renders on RunPod with a strict capture and a stray-frame scan and is judged blind toward 9/10 a scene. Covers the brief and the claims it allows, facts file, plan, script and sponsor wording, voice and word re-timing, the F3 engine and helper kits, the highlight rule and its audit tool, labels instead of running captions, camera, Blender, sound, every check, RunPod renders, the mix, review drafts, blind judging and fix rounds, styling and composition, and every note Meng gave. Use when Meng asks for "the next Base Code video", "video 2" or "video 3", "a tutorial like Andon", "the Andon workflow", "a sponsored tutorial", or any stage of one (script, voice, scenes, highlights, the sponsor's product demo, camera, Claude Code segments, sound, render, judges, a fix round or a review draft). For Saltmere's own record use saltmere-video-workflow. For a 4 to 5 minute making-of use making-of-film. For shorts use long-video-to-short or html-reel.
---

# Sponsored tutorial film: the Andon x Base Code workflow

A 27-minute sponsored YouTube tutorial with no camera crew and no screen recording session. Every frame is HTML
drawn from one clock: the word times of Meng's cloned voice. The subject was his own Mac app **Andon**, a 3D smart-home
app with a live three.js house, built with Claude Code in October 2026. The sponsor block teaches **Base Code**:
Base44's cloud environment where a team changes a GitHub repo in plain words and the change comes back as a pull
request. On screen you see the real app, real captures of GitHub and the sponsor's pages, an exact HTML copy of the
Claude Code desktop window typing his real prompts with the result beside it, Base Code drawn in HTML from its real
screens after the whole flow was run for real on his repo (a request, a fix, a pull request, his review, the merge),
his HeyGen Avatar 6 twin in a camera bubble on about 10 % of the lines, warm Blender shots of his room and the 3D house,
and a few real sounds over a quiet room. It is rendered at 3840 × 2160, 60 fps on a rented RTX 4090. Six blind AI
judges scored it after every draft, against a 9/10 target for every scene.

It is built on the Saltmere tutorial's engine and method (`saltmere-video-workflow`, `making-of-film`). This skill is
what changed and what was learned on the second film. Use it as the recipe for videos 2 and 3 for this sponsor, and
for any long sponsored tutorial.

**Record.** Project folder `facet-studio/qa/base44-campaign/` (his private repo). The film is `film/`. Every path
below is relative to that folder unless it says otherwise. The commit log of `qa/base44-campaign/` is the step-by-step
history: each commit message holds the numbers. `CONTINUE-PROMPT-*.md` files are the hand-overs. His notes on a draft
sit in `script-v8-notes.md` and in the code comments that fixed them ("fix6 (Meng on draft 9 …)").

## Ask these first, in one message

Ask before any paid run, script or render. Give Andon's answer as the default. Write his answers, in his words, at the
top of the plan. If an answer changes a step below, the answer wins.

1. **Sponsor and brief.** The line that must be said, the claims the brief allows (its list of claims a creator may
   make: the film makes only those), the claims that must never be made, the link, the offer, the paid-promotion
   label, the dates, the length the agreement names, and whether the script needs the sponsor's written yes before
   production. Andon: one required line ("the change comes back as a pull request"), a list of banned claims, script
   approval first, about 20 minutes asked for and 27:34 delivered (agree a new length with the sponsor before
   release). Read the brief with `sponsorship-campaign-board`. Never quote the brief or the fee anywhere public.
2. **The project.** Which app, where its record is (repo, git log, prompts, memory, threads, canvases), and what is
   missing. Andon's October Claude Code transcripts were gone, so prompts came from docs and memory. Ask for the names
   to keep out.
3. **What it teaches.** The one takeaway, the steps (Andon: 01 Pictures, 02 The 3D home, 03 The Mac app, 04 A real
   device, 05 The repo and the team), and the sponsor block's share. He asked for "five to 10 minutes" on source code,
   GitHub and team work.
4. **Length and chapters.** Chapters named as questions. "About 20 minutes" grew to 26:12 with his notes on draft 6,
   then 27:34 with his notes on draft 7.
5. **Voice.** Which clone and recipe. Andon: ElevenLabs instant clone "Meng Webinar 13", recipe `web3`. Use three
   samples first if the voice is new.
6. **Camera.** His twin's look, the lines it says (about 10 % of the film) and the bubble (square, bottom right, fill
   aspect).
7. **Real material only the sponsor or he can give.** Sponsor access; his OK to run the sponsor's real flow on his own
   account (Andon: a request, a fix, the pull request, his review and the merge, all real, on 2 Dec); who types the
   teammate's words (typed from his account, the product shows him as the author, so the script must say so); a real
   teammate; logos; signed-in captures; footage of real devices. List what is missing now. Until the real session
   existed, Andon's Base Code scenes scored 3 to 5.
8. **Blender.** Desk moves of his room and shots of the 3D house, priced first.
9. **Renders.** RunPod, never his Mac (his rule). About $2 to $3 a full 4K60 draft. Every render needs his typed
   "render".
10. **Spend and stop line.** Caps per tool, what goes ahead and what needs a typed yes, and the weekly usage limit to
    stop at (Andon: 95 %, with a heartbeat task that stops sessions there).
11. **The bar.** Andon: "get the full video done and every scene to a score of 9 out of 10" (his /goal). A scene's
    score is its lowest rubric item.

## The chain

```
brief (its allowed claims) ─► campaign board ─► facts file ─► plan (his yes) ─► layouts + storyboard + story reel
  ─► script v1…v2.2 ─► sponsor's yes on the script ─► voice (2 takes a paragraph, checked, joined) ─► word re-timing
  ─► the sponsor's real flow on his account (written down, captured, recorded) ─► F3 film: 12 chapter files, helper
  kits, Claude Code and the sponsor's product drawn in HTML, real captures (4K) ─► twin camera ─► Blender shots
  ─► anchors · probe · sharp · highlights · stills ─► earshot sound ─► RunPod 4K60 render (--strict) ─► strays scan ·
  frame grid ─► mix ─► freeze · flicker · silence ─► 1080p30 copy ─► Downloads + one line to him ─► blind judges (6)
  ─► fix round (helpers own chapter groups) ─► his notes ─► script v7 / v8 ─► next draft … ─► his "done" ─► YouTube package
```

| Stage | Owner skill | Reference here |
|---|---|---|
| Brief, canvas, dates, angle | `sponsorship-campaign-board`, `creator-sponsorship-deal-flow` | `references/workflow.md` §1 |
| Facts, plan, layouts, script, sponsor wording | this skill | `references/script.md` |
| Voice, word times | `elevenlabs-tts`, `meng-digital-twin` (voice) | `references/voice.md` |
| Film engine, Claude Code copy, media | `making-of-film`, `html-demo` (the idea) | `references/engine.md` |
| The sponsor's product: the real session, then drawn in HTML | this skill, `html-demo` (the idea) | `references/script.md` §7, `references/engine.md` §6 |
| Look, composition, highlights, labels | this skill | `references/styling.md`, `references/scenes.md` |
| Twin camera | `meng-digital-twin`, `create-ai-avatar` | `references/camera-and-blender.md` |
| Blender room and house | `my-room-blender` | `references/camera-and-blender.md` |
| Sound | `earshot` (the skill's rules, not only its recordings) | `references/sound.md` |
| Checks, RunPod, mix, delivery | `compress-video` (small copies) | `references/checks-and-render.md` |
| Blind judges, fix rounds | `workflow-score-to-target`, `iterate-until-verified` | `references/judging.md` |
| His notes and what came of them | this skill | `references/direction.md` |
| Release, short, posts | `youtube-video-release`, `long-video-to-short`, `html-reel`, `short-release` | `references/other-skills.md` |

## The film's shape (draft 9, 27:34.4, 122 scenes, 112 paragraphs, 4,600 words)

| Time | Chapter (a question) | File | What it teaches |
|---|---|---|---|
| 0:00 | What did I build? | `ch-a.js` | The app live from the first frame, the real speaker, a teammate's pull request. His voice in the first second |
| 0:56 | What is Base Code? | `ch-b.js` | The sponsor read: what it is, the offer, "I'll come back to it in step five" |
| 1:24 | Who am I, and what are the steps? | `ch-c.js` | Who he is, the five steps, the skills promise, Claude Code itself (models, helpers, queue, mic) |
| 2:50 | Step one: how do you start an app like this? | `ch-d.js` | Pictures before code, image models, his inspiration list, his real first prompt in the whole Claude Code window, how he really works, the Plugins page and the GitHub plugin, the first build, "commit and push", why GitHub, Base Code first touched |
| 7:45 | Step two: how do you build a home in 3D? | `ch-e.js` | three.js vs Blender, short notes one layer at a time, time of day, scorecards, dream loop and /goal, one commit per round; then commit and push again, the ways on (the team, open source, a demo), building in public |
| 13:41 | Step three: how does it become a Mac app? | `ch-f.js` | Swift around the same 3D, the menu bar, the taste skills, CONTRACT.md between agents, a branch |
| 16:52 | How do I run it? | `ch-g.js` | NEXT-SESSION.md, a new session from a hand-off, skills read by name |
| 17:48 | Step four: can it control a real device? | `ch-h.js` | Ways in to a device, the HomePod over pyatv, a pull request and its check, saving what worked as a skill |
| 20:43 | Step five: where does the code live? | `ch-i.js` | Commits, the protected main and its required check, his public skills repo, why the team needs it |
| 22:41 | How does the team change it? | `ch-j.js` | Base Code step by step from the real session: connect, permissions, the request, the branch and the preview, the fix |
| 24:59 | Who decides what ships? | `ch-k.js` | The real pull request, his review comment, the update, the green check, the merge, "pull the latest" |
| 26:29 | Where does it fit, and how do you start? | `ch-l.js` | Claude Code beside Base Code, try-its, the offer, the end card |

Every scene with its time, what is on screen and its round-5 and round-6 scores: `references/scenes.md`.

## Workflow

1. **Board and brief.** Make the partner canvas, deadlines and START HERE with `sponsorship-campaign-board`. Pull out
   the required line, the claims the brief allows and the banned claims into the plan. They become the script's last
   section, "Checked against your brief". Every sponsor sentence, said or on screen, is one of the allowed claims
   ("make sure everything follow their brief").
2. **Facts file** `00-facts-<app>.md`, read-only research with a source on every claim. Put the biggest gap first.
   Andon's file has 12 sections: what it is, the parts, the devices, the repo and tests, the skills, his prompts word
   for word, the timeline, techniques worth teaching, existing material, brand traces, names to keep out, and open
   questions (`references/script.md` §1).
3. **Plan** `01-plan-<app>.md`: his answers in his words, the one takeaway, chapters as questions with minutes, the
   composition, what must be true before recording, and the order of work with a stop for his yes at each arrow.
4. **Layouts and storyboard** before any film code. Andon had 85 layout frames (1920 × 1080 HTML and PNG) in the last
   film's chrome with the app's palette, plus 92 black-and-white storyboard panels and a 4K story reel with a
   placeholder voice. These went into the plan PDF sent to the sponsor for approval (29 pages: the plan, then every
   script line with its frame). Each layout frame is the design target for its scene.
5. **Script** in his voice: one `**KEY**` or `**KEY [CAM]**` paragraph per voice take. It needs the sponsor's yes
   before voicing. His later notes come in as additions files (`film/script-v7-additions.md`), each new sponsor line
   cited to the brief. A line the real material can't make true is rewritten, never drawn (`references/script.md`).
6. **Voice**: `voice/build_voice.py web3` makes two takes a paragraph, keeps the lower median pitch, checks the words
   with whisper and joins `film/voice/voice.wav`, `words.js` and `segments.json`. Then
   `voice/realign_words.py --write` re-times every word on the voice itself. A re-voiced camera line needs a new twin
   clip (`references/voice.md`).
7. **Film**: the F3 engine (`film/film.html`, `film-core.js`, `ch-a.js` … `ch-l.js`). Every scene is a pure function
   of time, timed by phrases (`A('phrase', nth)`), never by bare seconds. Unbuilt scenes hold with `HOLD()` (hold.js).
   Helpers own chapter groups: ADN `a–e`, K `f–h`, BK `i–l`. No running captions: only short labels naming what is on
   screen (`references/engine.md`, `references/styling.md`).
8. **Captures**: app clips at 3840 × 2160 60 fps with every frame converged, rendered on the pod. UI captured at 2 to
   4× device scale so it is retina-sharp at 4K. GitHub pages captured signed in, in Dia, at 3374 × 2254. The sponsor's
   public pages carry a quiet source line. Logos come from `film/logos/`. Media goes in only through
   `tools/add_media.py` and `tools/media.mjs`.
9. **The sponsor's product, for real.** With his OK, run the real flow in the real product on his own account, in the
   words of the person the script names. Write the session down step by step as it runs
   (`captures/<product>/<session>.md`), capture every screen at 2× and record the window with DreamCut. Let it open a
   real pull request, review it for real, let it update, wait for the green check, merge. Then draw the product in HTML
   from those screens (`film/bc-app.js`, as `cc-app.js` draws Claude Code) with an on-screen credit: "<Product>, drawn
   in HTML from its real screens". What never happened is listed as missing, not drawn (`references/script.md` §7,
   `references/engine.md` §6).
10. **Camera**: the twin look Meng picked (R3B), one HeyGen Avatar 6 Turbo clip per camera line from the film's own
    audio. Frames go in `fx/cam/<KEY>/` with a `cam.json`, then `node tools/cam.mjs --write`
    (`references/camera-and-blender.md`).
11. **Blender**: five warm desk moves and the house's times of day, rendered on RunPod, placed as b-roll.
12. **Sound**: the `earshot` skill itself. Most moments get none: his prompts sent and pointer presses that change
    something, a real room tone under everything, silence rather than a stand-in. `sfx/rebuild.sh --test` builds the
    stem from the clock, `sfx/tools/review.py` is earshot's review of it (`references/sound.md`).
13. **Checks before a render**: `anchors` 0 misses, `probe` 0 issues per chapter, `sharp --max 1.05` 0 uses,
    `highlights.mjs` exit 0 per chapter with its 4K crops looked at, every chapter's stills read, the test mix at
    -14 LUFS. Run every tool one at a time under the shared lock with `nice` (`references/checks-and-render.md`).
14. **Render** on RunPod after his "render" and a stated price: upload in 300 MB parts, the unpack and GL probe test,
    then `job-d9-40-film.sh` (`--strict --tiles`, chapter by chapter, then every chunk scanned for strays). A scanner
    that fails never triggers a re-render: scan on the Mac. Download by size, verify the frame grid, delete the pod.
15. **Mix and export checks**: `tools/mix.mjs --all --sfx`, then freeze, flicker (each flag looked at at full frame
    rate) and silencedetect. Make the 1080p30 copy.
16. **Deliver**: overwrite `~/Downloads/<Film> - draft N (4K60).mp4` and `(1080p30).mp4`, then tell him in a line or
    two what changed and what nobody watched or heard.
17. **Judge**: six blind judges, two per part, on the 1080p copy, with only the video, `judge/RUBRIC.md` and
    `judge/scenes.tsv`. Merge each scene's lower score. Then a fix round: one helper per chapter group reads both
    reports and fixes every defect. Repeat (`references/judging.md`).
18. **His notes win.** Write them down dated, in his words, with where each is handled (`script-v8-notes.md` is the
    pattern). New script lines become the next version, voiced in the same voice and retimed.
19. **After his "done"**: Studio as Private, the package, the short and the posts, each on its own yes
    (`references/other-skills.md`).

## The rules that cost the most when missed

- **Real material only.** Real app, real captures, real prompts word for word, real logos, real repo facts. Where
  material is missing, say exactly what is missing. Never fake a pull request, a teammate, a scene or a number. A
  product shown working was really run (his account, his OK), written down, then drawn from its real screens with a
  credit. Blender is b-roll only, never the proof of a claim.
- **Say it, show it, on the word.** The thing the voice names is on screen and doing what the words say, within about
  0.15 s of the heard word. Every label names what the picture really is.
- **Retina only, UI in 4K.** Nothing is drawn above 1.05× its own pixels at 4K (`tools/sharp.mjs`). UI is captured at
  2 to 4× device scale; drawn UI is painted at the render's scale. Text is 28 px or larger at 1080p. Plates are warm
  near-black, never purple or blue.
- **Labels, not running captions.** Never a caption of his sentence. Only 1 to 4 word labels that name what is on
  screen, each on its spoken word, in spoken order. Growing bubbles keep their whole outline, the glass ahead of the
  words. No flashing text.
- **One highlight rule.** One even 8 px gap at 1080p on all four sides of the target, corners the target's radius + 8,
  a 2.5 px line drawn as an inset box-shadow, measured from the target's own box and drawn inside the target's own
  transformed parent, never clipped, never on text. A click ring on the pointer's tip for 0.3 s. `tools/highlights.mjs`
  exits 0 and every 4K crop is looked at (`references/styling.md` §6).
- **The whole Claude Code window with real prompts in context**, and a hands-on Claude Code segment in every step
  with the result beside it. If the prompt says "Mac app", the result is a Mac app, never a browser.
- **No hold over 1 s, no half-empty frame, nothing across a picture, no stray frames.** Look at every flag at full
  frame rate. Coarse strips missed real flashing.
- **Sponsor wording.** Say the required line. Make only the claims the brief allows and none of the banned ones. Show
  only what the product and GitHub really do: an owner can't approve their own pull request, so never show Approve
  pressed (show the comment, the update, the green check and the merge). New sponsor lines need the sponsor's yes
  before the cut.
- **Sound: real or none.** Use the `earshot` skill's rules, not only its recordings: a sound only where a viewer
  should notice something without looking, and only that thing's own sound.
- **His likeness.** HeyGen Avatar 6 only, never V or IV. Never LivePortrait, never face warping, never re-animate his
  real footage. Stills of him come from Seedream 5.0 Pro. Nothing over his face in the bubble, and no grade on it.
- **Spend, renders, stop line.** State the price first and wait for his typed yes ("render" for a render). Heavy
  renders run on RunPod. Delete pods when idle and touch only your own. Stop at the weekly usage limit he names.
- **Never send, post, sign, schedule or publish.** He does. Never message the sponsor.
- **After every big step, overwrite the review video in Downloads** and tell him what changed.

## Results

| Round | What was judged | Scores (two judges a part) | At 9 |
|---|---|---|---|
| 1 | draft 2, after the animation upgrade (30 Nov) | a–e 6.2 · f–h 6.1 / 6.2 · i–l 5.1 / 5.1 | 0 |
| 2 | draft 3 (30 Nov) | 6.1 to 7.3 | 0 |
| 3 | draft 5, with the Blender desk moves (30 Nov) | a–e 6.98 / 6.44 · f–h 6.77 / 7.15 · i–l 6.6 / 7.08 | 0 |
| 4 | draft 6 (1 Dec) | a–e 7.0 / 7.14 · f–h 7.10 / 6.77 · i–l 6.91 / 6.78 | 0 (38 of 204 at 8+) |
| pre | v7 script, before draft 7, from 0.5 s stills | a–d 7.21 / 7.04 · e–f 7.46 / 7.19 · g–l 6.96 / 6.66 | 0 |
| pre 2 | v7 after a fix round, 3,193 stills | a–d 6.74 / 6.62 · e–f 7.00 / 7.22 · g–l 6.14 / 6.51 | 0 |
| 5 | draft 7, 26:12 (1 Dec) | a–d 6.91 / 6.65 · e–f 6.65 / 6.62 · g–l 7.24 / 6.65 | 1 (i-g1, one judge) |
| 6 | draft 9, 27:34 (2 Dec) | a–d 7.41 / 7.12 · e–g 7.20 / 7.10 · h–l 5.87 / 5.90 | 0 from both, 4 from one (a-h1b, a-h2b, d-c1, d-t3) |

What held the scores down, in order: missing real material (no Base Code session, Dinner scene or teammate pull
request existed; j-b3, j-b5, k-v2, k-v4 scored 3 to 5), holds over 1 s, half-empty frames, UI type at 10 to 20 px, and
beats a fraction of a second off the heard word. In round 6 the judges' means for chapters a to g rose to 7.1 to 7.4,
while the sponsor block fell (each scene's lower score: j 5.0, k 4.56): Base Code was never shown working, an older
pull request stood in for its own, and the requests were drawn cards. That is why the real session was run on his
account the same day. What lifted them: real captures at their own pixels, the whole Claude Code window, beats on the
heard word (`ADN.on`), proof thumbnails on try-it lists, and moving clips in place of stills. His notes on draft 9 were
on what the judges' scores barely weighed: every highlight's spacing, running captions, the sound.

## Numbers from Andon

| What | Value |
|---|---|
| Length | 27:34.4 in draft 9 (1654.35 s, 99,261 frames at 60 fps). Draft 7 26:12.6, draft 6 20:37.9 |
| Script | v2.2: 92 paragraphs, about 3,400 words. v7: 112 paragraphs, 4,346 words. v8: 112 paragraphs, 4,600 words (five rewritten from real records). His pace 2.86 words a second |
| Voice | v7 added 29 takes and 9,683 characters, inside the plan. v8 re-voiced five paragraphs, two takes each |
| Stage | 1920 × 1080 at 2× = 3840 × 2160, 60 fps, BT.709, safe area 144 / 108 px |
| Render | RTX 4090 pod about $0.89 an hour. Draft 7 2 h 34 min, about $2.30. Draft 8 1 h 45 min, $1.93, plus $1.13 to re-render 23 glitched chunks. 42 to 54 ms a 4K frame |
| Camera | 12 lines on screen (about 10 %), 16 clips made. Look rounds and clips about $36; v8's new camera clip $1.35 |
| Blender | five desk moves, 4,356 frames on six pods, $15.04. House shots planned at about $22 (cap $30) |
| Sound | v9: 32 real sounds (22 prompts sent, 10 clicks) over a room tone at -55 dBFS. v7 had 200, v8 225. Mix -14.0 LUFS, -2.0 dBTP |
| Checks | anchors 0 misses (1,012 phrases in draft 7). sharp 0 of 141 sources above 1.05×. probe 0 issues. highlights.mjs exit 0 per finished chapter. strays scan CLEAN on 122 chunks, frame grid exact (draft 9) |
| Drafts | 1 to 9 in seven days (26 Nov to 2 Dec), review copies in ~/Downloads each time; draft 10 waits on fix round 6 |

## Verify before you report

- [ ] Every word and number on screen and in the voice is in the facts file, a real capture or the real session's
      write-up. Every prompt is his. No keep-out name is readable. Every label names what the picture really is.
- [ ] The sponsor's required line is said and shown. Every sponsor claim is one the brief allows; no banned claim, in
      voice or on screen. The drawn product carries its credit line. No Approve pressed on his own pull request.
- [ ] `anchors` 0 misses. `probe` 0 issues in every chapter. `sharp --max 1.05` 0 uses. `highlights.mjs` exit 0, and
      its 4K crops looked at at 1080p scale. `incomplete` clean on the scenes you touched.
- [ ] Stills read for each chapter: no half-empty frame, no text over a picture, no running captions, labels in
      order, bubbles whole, logos centred and not oversized, nothing of a hidden window showing.
- [ ] Rendered file: 3840 × 2160, 60 fps, BT.709, length equal to the voice plus its tail. Strays scan CLEAN, frame
      grid exact. Freeze none over 1 s. Each flicker, strays and backdrop flag looked at frame by frame.
- [ ] Sound: -14.0 LUFS ±0.3, true peak at or below -1.5 dBTP, no silence over 1 s at -45 dB, every sound read real by
      earshot and within 40 ms of its moment.
- [ ] Pod deleted, real cost reported. Old render chunks cleared once the new mix is checked.
- [ ] Review files overwritten in ~/Downloads, with one line to him on what changed and what was not watched or heard.
- [ ] Commits contain only your own files (your own hunks where another session shares a file). No media, contract,
      brief, capture of a private page or pod token.

## Files (in `qa/base44-campaign/`)

| Path | What |
|---|---|
| `00-facts-andon.md`, `00-saltmere-film-blueprint.md` | the facts file; the last film read scene by scene as a blueprint |
| `01-plan-andon.md`, `02-where-we-are-and-base-code-plan.md` | the plan; the sponsor block planned moment by moment |
| `script-v1.md`, `script-v2-andon.md`, `wix/script-for-wix.md`, `script-v7-andon.md`, `script-v8-andon.md` | the scripts (v8 voiced) |
| `script-v8-notes.md`, `script-v8-draft.md`, `script-v9-draft.md` | his notes on draft 7 and who handles each; the v8 lines for his OK; the lines rewritten after the real session |
| `CONTINUE-PROMPT-2026-11-28.md` … `-12-02.md` | the hand-overs (rules, state, open questions) |
| `captures/<product>/` | the real sponsor session: every screen at 2×, the window take, and `dinner-session.md` (the session written down). Never committed |
| `layouts/` (`NN-kind-take.html/.png`, `tools/frames.json`, `storyboard.html`) | 85 layout frames, 92 storyboard panels |
| `voice/` (`build_voice.py`, `voice_line.sh`, `realign_words.py`, `align/`, `logs/`) | the voice |
| `film/film.html`, `film-core.js`, `hold.js`, `cc-app.js`, `bc-app.js`, `ch-a.js` … `ch-l.js`, `andon.css` | the film (`bc-app.js`: Base Code and GitHub's pull request page drawn in HTML) |
| `film/film.config.json`, `media.json`, `cams.js`, `blender-shots.js`, `audio-cues.json` | config and generated lists |
| `film/CONTRACT.md`, `ANDON-BRIEF.md`, `UPGRADE-BRIEF.md`, `FIX-BRIEF.md`, `RETINA-BRIEF.md`, `CC-APP.md`, `script-v7-additions.md` | the engine contract and every brief |
| `film/tools/` | script, segments, anchors, probe, sharp, highlights, textbox (Apple Vision text lines), stills, incomplete, freeze, flicker, strays, render, mix, media, add_media, cam, cues, blender-shots |
| `film/pod/` | the RunPod kit: boot, p.sh, upload, jobs (`job-d9-40-film.sh`), get; `scratch-tools/` (`verify9.py` frame grid, `flick-sheet.py`, `chunk-scan.py`, a chapter-by-chapter fetch watcher) |
| `film/judge/` | `RUBRIC.md`, `scenes.tsv`, every round's reports, `round6-merged.tsv` (each scene's lower score) |
| `sfx/` | the sound kit (`rebuild.sh`, `tools/earshot-spec.json`, `make-earshot.py`, `plan.py`, `build-stem.py`, `testmix.py`, `review.py`, `cues.md`) |
| `avatar-concepts/` | the camera look rounds (scorecards, ledger) |
| `blender-desk-warm/`, `blender/` | desk moves; house shots (never commit `blender/`: 4.2 GB) |

## References

- `references/workflow.md`: the runbook, stage by stage, with every command.
- `references/script.md`: facts file, plan, layouts, script versions v1 to v8 (and the v9 draft), writing rules, the
  sponsor's wording and allowed claims, the sponsor block from a real session, hands-on segments, try-its,
  transitions, interludes.
- `references/voice.md`: the voice recipe, the build, re-voicing a line, word re-timing.
- `references/engine.md`: the F3 engine, the clock, scenes and the rules that keep frames steady, chapter files and
  helper kits, the Claude Code copy, the sponsor's product drawn in HTML, media, hold.js, working with helpers.
- `references/styling.md`: the look and every composition rule, labels, the highlight rule, with scene examples, good
  and bad.
- `references/scenes.md`: all 122 scenes with their times, what is on screen and their round-5 and round-6 scores.
- `references/camera-and-blender.md`: the twin camera recipe and look rounds; desk moves and house shots.
- `references/sound.md`: the earshot rules, the sound kit, the room, mix targets.
- `references/checks-and-render.md`: every check and what it caught (highlights, strays, frame grid); the RunPod kit;
  mix; review copy; delivery.
- `references/judging.md`: the rubric, the judging method, every round, the fix-round pattern.
- `references/direction.md`: every note Meng gave, dated, in his words, and what came of it.
- `references/other-skills.md`: the other video skills and when to use each.
