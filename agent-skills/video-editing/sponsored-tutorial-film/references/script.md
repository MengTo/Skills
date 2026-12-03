# Facts, plan, script and the sponsor's wording

## 1. The facts file (`00-facts-<app>.md`)

Read-only research before any script line. Andon's took 40 minutes on 26 Nov and runs to 49 KB. Its sections are the
template:

1. What the app is.
2. The app and the home, part by part.
3. Devices and "reverse engineering": only what really works at his home (the HomePod mini's volume both ways, over
   pyatv). Everything else is labelled simulated.
4. Repo state, tests and checks (106 tests, the required check, the branch rule exactly as it is).
5. Skills used.
6. **His prompts, word for word**, each with its date and source. Every prompt shown on screen comes from here. Trim
   it if you must, but never change it.
7. Timeline (October build, November rounds).
8. Techniques worth teaching. Andon had 15: one contract file between app and engine; one engine, two hosts; device
   adapters behind one protocol, state never assumed; documented API first; concept images before code; edit directly
   in the 3D scene; a scorecard and two blind judges, the lower score counts; parallel agents with file ownership;
   time of day as named stops; render on demand; refined frames for soft shadows; devices as procedural models;
   a robot that navigates the scene; QA hooks and before/after pictures; a hand-off file as the next session's prompt.
9. Existing video and picture material.
10. Old plans and brand traces that must not appear (Andon was started for another brand's video; none of it is
    shown).
11. Names to keep out (other people's products, posts, references).
12. Open questions and contradictions (with his public post, for example).

**Put the biggest gap first.** Andon's: every Claude Code transcript of the October build was gone, so his prompts
survive only as quotes in the project's docs and memory, plus notes on a Fil canvas. Say it up front, so nobody
invents a prompt.

## 2. The plan

`01-plan-<app>.md`: his answers word for word, then the takeaway. Andon's: "You can point an agent at the devices in
your home and build a real Mac app around them. And once the app is in a GitHub repo, the whole team can change it
from a browser with Base Code, while you still review and merge everything that ships." Then the chapters as questions
with minutes and what is on screen, then the composition:

- **Demo, not presentation.** The real app, real agent windows, real sponsor and GitHub screens, about 70 % of the
  runtime. A prompt or a number is a strip over a running demo, never alone on a plate.
- **Camera**: his twin in a rounded box at the bottom right, 10 to 20 % of the film, full frame for the first seconds
  of "My name is …" and the close.
- **Blender shots** of his room with the app on the desk display: the hook pull-back, chapter openings, the close.
- **Websites** as scrolling browser windows with their address.
- **Presentation** (chapter titles, strips, the end card) under three minutes.
- **Each chapter teaches one thing** and ends on something the viewer can do.

Then "What must be true before recording" (sponsor access, a real teammate, the repo cleaned with a protected main
and one required check, real devices) and "What I can't promise yet".

## 3. The script format

```markdown
# <App> × <Product> · script vN (date)
<words, minutes, what changed in this version, what was settled with him>

---

## 0 · What did I build? (0:00)
*On screen: the home live, full frame, from the first frame. …*

**H1** This is Andon. It's a Mac app for my home, and the home is right here in 3D, running live. …

**H4 [CAM]** Building an app with AI is the easy part now. …

## Checked against your brief
- Says "<the required line>" (SP1, GH4). …
```

- One paragraph per voice take. `[CAM]` marks a line said on camera: whole sentences, 5 to 30 s.
- Keys are short and stable (H1, SP1, ME, MAP, C1 … C6, D3, GH1 … GH4, T3, HM1 …, MA1 …, RD1 …, G1 …, B1 … B8,
  V1 … V6, F1 … F3, E1). Scene ids follow the chapter letter and key (`d-gh2`, `k-v4`). A new paragraph gets a new key.
  Never renumber.
- Each section's italic *On screen* line says what the picture is. The layouts and storyboard draw it.
- The last section, **Checked against your brief**, lists where the required line is said and that each banned claim
  is absent. It is part of what the sponsor approves.
- `voice/build_voice.py` and `film/tools/script.mjs` both read this file. Keep the `## N · Title (m:ss)` and
  `**KEY**` shapes exact.

## 4. The versions, and what each changed

| Version | Date | What it was |
|---|---|---|
| v1 | 26 Nov | About 1,900 words, 11 to 12 minutes. A new landing page as the subject, then the team part. Brackets to fill. Superseded the same day by "Yes, go with Andon" |
| v2 | 27 Nov | Andon: about 3,400 words, 20:00 of voice. His October prompts in quotes. Lines in [brackets] not true yet (the device, every number, the teammate, what Base Code shows) |
| v2.1 | 27 Nov | His note "more hands-on, step by step, with clear transitions": a **Try it** take ending every step (three numbered things), a **transition** take ending every chapter, a step number on every action in the sponsor block (1 Connect the repo … 9 Merge). Old text kept as `script-v2-andon.before-hands-on.md` |
| v2.2 | 27 Nov evening | The team's new scene became **dinner**, because Movie already existed in the app and asking for it would have been false. Old text kept as `…before-dinner.md`. Filled later with measured numbers (35 lights, 106 tests). This is the text sent to the sponsor for approval (`wix/script-for-wix.md`, 92 paragraphs) |
| (drafts 1 to 6) | 29 Nov to 1 Dec | The film ran on v2.2. There was no v3 to v6 script; the film's drafts carried the numbers |
| v7 | 1 Dec | Meng's notes on draft 6 (items 1 to 11, below): 21 new paragraphs, 8 rewrites, one cut, two moved up. +935 words, 20:38 to 26:12. Voiced in the same voice for no extra cost |
| v8 | 2 Dec | His notes on draft 7 (`script-v8-notes.md`, draft in `script-v8-draft.md`, his "Yes, voice them"): five paragraphs rewritten from real records. C4 his real first prompt of 13 Oct; C6 [CAM] how he really works; GH1 the Plugins page, the GitHub plugin, his skills, Mac, web or iPhone; T4 commit and push again, then the ways on and building in public; T7 his skills library. Two takes each (C6 twice, to fix one word). +254 words, 26:12.6 to 27:33.9 |
| v9 | draft, 2 Dec | After the real Base Code session (`script-v9-draft.md`): he typed the teammate's requests from his own account, so the product shows him as the author. Nine lines are rewritten: they say who typed what ("I type it in just as they wrote it"), and the change "from a phone", which never happened, becomes "at phone size". Needs his OK and the sponsor's yes before it is voiced |

**v8, in detail** (each scene rebuilt from real records only):

- **C4**, the first prompt: his real prompt of 13 Oct, pasted in the whole Claude Code window (excerpted with "…"),
  each line he names outlined on his word (a Mac app, the 3D view, the 3D room as the centerpiece, the menu bar panel,
  the presets), and what it made that day beside it. Its reference post was someone else's, so its link is cut to
  `x.com/…`: the facts file keeps other people's posts out.
- **C6 [CAM]**, how he works: his real ask ("make everything 8 out of 10 in terms of quality and realism"), the
  coordinator and helper models, a strong reference, the dream-loop skill **credited to its author's repo** ("the dream
  loop skill", not "my": the first take said "my" and was voiced again), the real target picture and the round's
  screenshot side by side.
- **GH1**: Plugins in the sidebar, the GitHub plugin searched and installed, his skills and his public skills repo,
  then Mac and web shown as the file writes that made them (file and line of the one engine page both load), the
  browser opening on the home.
- **T4**, an interlude: "yes, commit and push" again, the ways on (the team on the same repo, open source, a demo), his
  real post on X captured from X's own embed, and the trailer and post requests typed beside real takes, with nothing
  shown as made.
- **T7**: his skills library with its real star count, its folders, and one real SKILL.md as "save it as a skill".

**v7, in detail** (`film/script-v7-additions.md` is the full plan, with every new line's scene, timing and source):

- After the steps card: "Oh, and there's more": the skills promise and what a skill is (c-more). The Claude Code look
  (models, helpers, queue, microphone) moved up from 10:41 to 2:18, so the viewer meets Claude Code in minute 2.
- Step 01: the image models and model hubs (Seedream 5.0, 5.0 Pro, 5.5 for transparent PNGs; GPT Image and Nano Banana
  with no version; fal and Flora), his inspiration list (mesh3d.gallery, threeui.com, Mobbin, Collect UI,
  recent.design, Awwwards), and a 65-second hands-on minute: connect GitHub with the GitHub plugin, paste the first
  prompt, the first build in Claude Code's browser, "yes, commit and push", the repo, why GitHub ("a bit like version
  history in Figma"), Base Code touched for the first time ("I'll show you that … in step five").
- Step 02: three.js vs Blender vs other engines, Blender skills, the dream loop and /goal as a Claude Code hands-on,
  one commit per round and going back in history.
- Step 03: Swift as his pick for Apple platforms, built around the same 3D, one codebase on GitHub; the taste and UI
  skills he uses; branches.
- Step 04: the ways in to a device (the maker's API, Apple's tools, REA, an open-source project, which is how pyatv
  fits), a pull request and its check.
- Step 05: GitHub setup hands-on (the check, protected main), his public skills repo and sharing, the sponsor's own
  one-line promise read from its page, "pull the latest" after the merge, the offer's credits.
- The two lines that held an unmeasured "[N]" were rewritten to be true with no number.
- No camera line changed, so no new camera clips were needed. (v8 changed C6, a camera line: it needed a new twin
  clip, $1.35.)
- Claude Code on screen in the first 10 minutes went from 31 s (5 %, first window at 9:00) to 99 s (16.5 %, first window
  at 1:57), and to about 175 s (29 %) once the scenes that typed his prompts into a film-made bar were restaged in the
  Claude Code window with the browser pane beside it.

## 5. Writing rules (his, with dates in `direction.md`)

- **Grade-five words, friend to friend.** Plain verbs, no poetic lines, a few of his fillers. At most about one "so"
  a minute; rotate with "Now", "Okay", "As a result", or nothing.
- **Result first, voice in the first second.** The hook shows the app live from frame 1 and says what is real. The
  sponsor's product appears within the first 20 to 30 seconds as the second half of the story ("Then I'll show you the
  part nobody shows").
- **Chapters as questions.** Each teaches one thing and ends on something to do.
- **Try it** at the end of each step: three numbered things, each with a proof thumbnail of the shot that showed it.
- **Transitions**: "That's step one. You have pictures you like, a first build, and a repo on GitHub. Next, we make the
  home worth looking at."
- **Tips on camera**: one per step, one sentence of advice plus why ("My tip here is to ask for proof…").
- **Every prompt is real**, from the facts file, word for word. Where the real first prompt is lost, say so. Never
  write a plain stand-in that could not have produced what is on screen. His 1 Dec note: "I'm pretty sure this prompt
  is not going to give you the result that we see here."
- **Every number is measured**, or the line is rewritten without it. A visible `[N]` is allowed only in a draft.
- **Names spelled for the voice**, numerals for the screen: the voice tool replaces `three.js` → "three J S",
  `Base44` → "Base forty-four", `5.2` → "five point two", `REA` → "R E A", `Awwwards` → "Awards". Check odd ones by
  ear: "fal" came out as "Fall".
- **Truth about the stack**: Swift + WebKit, no Metal in the code. The model names as he used them ("I built the first
  version in October with Opus 5.5. Now I lead with Fable 5.2, and it hands the long jobs to Opus 5.5 at extra high").
- **"They" or the name** for anyone whose pronouns aren't stated.

## 6. The sponsor's wording

- **Say the required line**, in the voice and on screen. Andon: "the change comes back as a pull request" (SP1, GH4,
  and on every pull-request beat).
- **Never make the banned claims.** For Andon these were of five kinds: that anyone can open a pull request; any
  security or privacy claim about the code; that the sponsor hosts the app; that it replaces developers or means no
  engineers or no code; and any "migration" or "rebuild" framing. Write them as a checklist in the plan and tick them
  in "Checked against your brief".
- **Only the claims the brief allows.** A brief can list the claims a creator may make; every sponsor sentence, said
  or on screen, is one of them, or a plain description of what the real session showed (his words on draft 9: "make
  sure everything follow their brief"). Each new sponsor sentence gets a citation to the brief in the additions file.
  The sponsor's brand promise is read from its own page, in its own words (WHY: "Open your codebase to the whole team.
  No local setup, and no handoff. Engineering stays in control of what ships.").
- **Show only the real repo rules.** Andon's main required the test check. A pull request was not required and admins
  could bypass. So nothing says or shows more than that ("106 tests as the gate", never "nobody can bypass").
- **Show only what the product and GitHub really do.** GitHub won't let an owner approve their own pull request:
  never show Approve pressed. Show his review comment, the product's update, the green check and the merge. Andon's
  V4 still says "Approve. Merge." (an open question for him: keep the words over a picture of the merge only, or
  re-voice the line).
- **New or changed sponsor lines need the sponsor's yes before the cut.** Note them in the script header.
- **The sponsor's public demo is not your app.** Its frames showed another company's app and template fields. Use them
  only for the product's own interface, cropped, with a quiet source line, and only until your own capture exists.

## 7. The sponsor block, as steps

Andon's Base Code block (chapters j and k, about 3:50) is nine numbered steps with the step number on screen:

| Step | Who | Line |
|---|---|---|
| 1 Connect the repo | Meng | "I connect the repo once." |
| 2 Read the permissions | Meng | "It shows exactly which repo Base Code can work in." |
| 3 The request | the teammate | "Add a dinner scene…" |
| 4 The branch and the preview | Base Code | "Main isn't touched." |
| 5 The fix | the teammate | "The table light is too bright. Make it softer." |
| 6 From a phone | the teammate | "Same thing." |
| 7 The pull requests | GitHub | "They came back as pull requests." |
| 8 Review | Meng | "Use the same warm white as the evening scene." |
| 9 Merge | Meng | "And there it is in the app." |

Then a five-step recap (D10: connect the repo, a teammate describes the change, they check the live preview, the pull
request arrives, I review and merge) and, after the merge, "pull the latest" in Claude Code.

**This block needs real material.** Through draft 9 Andon's block was carried by the sponsor's public docs, blog and
FAQ captures, labelled diagrams and an older pull request, and it scored 3 to 5 (round 6: j 5.0, k 4.56). On 2 Dec the
flow was run for real on his account, in the teammate's words (`workflow.md` §9):

1. The request typed in the product's composer, word for word from B2.
2. The product named the session, read the repo, built and checked the change in its own browser, and made a branch.
   Its live preview never showed the 3D home in that session; the write-up says so.
3. The fix line, word for word from B5, and the product's reply.
4. The product opened a real pull request with its own drafted title and description.
5. His review comment, word for word from V3, on GitHub (a comment: he can't approve his own pull request).
6. The product's update commit, the required test check passing, the merge.

Each commit shows him as the author with the product's bot as co-author. The scene for the request now really exists
in the app. Then the block is drawn from those screens (`engine.md` §6), and the script lines that don't match what
happened are rewritten (v9 draft). Still missing for Andon, listed rather than drawn: the second change "from a phone",
a photo of the teammate (with their OK).

**For the next video: run the real session before the script is final**, with the sponsor's access or his own
account, and write the block from the session write-up.

## 8. Hands-on segments (v7 on)

One per step, front-loaded: the Claude Code window with the real prompt typed in it, the result beside it (the
built-in browser pane for web, the Mac app window for a Mac app, the iOS Simulator for an iOS app), then the commit and
push, then where the team comes in.

| Step | Scenes | Prompt shown (real) | Result beside it | Push or team beat |
|---|---|---|---|---|
| intro | c-more, c-r1, c-r2 | (the skills page, model menu, helpers, queue, mic) | — | — |
| 01 | d-gh1 to d-gh4 | the first prompt; "Yes, commit and push" | browser pane: the first 3D build | first push, the repo, why GitHub, Base Code |
| 02 | e-dl1, e-dl2, e-hc1 | the dream-loop skill call; "/goal … 9 out of 10"; "yes, commit and push"; "I think the car looks better before." | car and robot rounds side by side; GitHub commits | one commit per round, going back |
| 03 | f-ma1b, f-ma3, f-ma5, f-br1 | his three notes on feel | the Mac app window | a branch |
| 04 | h-rd1 to h-rd3, h-pr1 | the device prompt | the device, the terminal | a pull request and its check |
| 05 | i-g2, i-gs1, i-g3, k-kcc | the check; "pull the latest" | GitHub settings; the app after the merge | protected main; the team's change |

His 1 Dec rule on the result pane: "what I don't want you to do is to say, 'I'll create a Mac app,' and then it opens
the browser. That makes no sense." Show Mac, web and iOS as three ways the same prompt can go ("we can do it for Mac,
we can do it for web, we can do it for iOS. This is how it's going to look. This is the prompt. It has to mention
3D"). Show where the plugins are: the Plugins page, search, the GitHub plugin, the skills, and his own skills repo.

## 9. Interludes between steps (his notes of 1 Dec; T4 and T7 voiced in v8)

A short break after each step's "done" card, 20 to 40 seconds, each on one habit:

- **Commit and push** when a stage is good: "when I'm happy with the result or stage that I'm in, I commit and push it
  to the GitHub repo again."
- **Then the doors open**: work with a team through the sponsor's product, open-source it, or make a demo.
- **Build in public on X**: ask the agent for a 30 to 60 second product trailer "with smooth camera motion", put it in
  Downloads to review, then a post for X, Threads and LinkedIn (his most recent posts are the pattern).
- **Share the skills**: turn what worked into skills and put them in his public skills repo (about 8,000 stars), and
  link it in the post.
- **The sponsor's product as the team step**, dropped in lightly wherever the brief asks it to be taught.

## 10. How he really works (the "make it unique" beat; his 1 Dec words, voiced as C6 in v8)

- A coordinator model leads (Fable 5.2 at medium), and helpers on Opus 5.5 at extra high do the long jobs.
- A really strong reference: his inspiration post, a Seedream 5.0 Pro concept, or an app like Apple's Home app.
- The dream loop skill (someone else's: say "the", and credit its author's repo on screen): a target image (Seedream
  5.5 or 5.0 Pro), build, screenshot, a fresh judge, fix, loop, so it's self-verified.
- A score: "I asked for a score of 8 out of 10".
- A goal, and three to six hours of work: "I set the goal and I ask it to work for three to six hours."

"Super visual" was the line in v7 (C5, C6). His note: "I don't really usually say 'super visual,' or it doesn't make a
big difference." The v8 line is the list above.
