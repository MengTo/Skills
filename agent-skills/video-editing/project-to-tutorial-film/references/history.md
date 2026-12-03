# 1 · Read the project's history

The film is only as good as its record. Spend an hour here: it decides the chapters, and it is what makes the film true.

## Run it

```bash
node "$S/scripts/history.mjs" ../project [../its-assets] --out facts [--prompts thread.jsonl,notes.md] [--since 2026-09-01]
```

It reads without changing anything: the git log, every prompt typed to Claude Code and Codex in that folder (worktrees, archived threads and folders that moved too), pictures, video, sound, 3D files and their sizes, the code and what it is made with, notes and skills. It writes `facts/00-facts.md`, `prompts.md` (all of them, numbered, word for word), `assets.json` with contact sheets, and `commits.tsv`.

**Read its last lines before anything else.** It says when the prompts start later than the commits, or when days have commits and no prompts. Then look for the rest:

- `--threads 01a2b3,01a2b4` adds Codex threads that worked on it from another folder. Section 8 of the facts suggests them.
- `--match "word"` keeps only the prompts with that word from threads that also worked on other things.
- `--names "Client,Old Title"` lists every place a name that must never be readable is found.
- An earlier repo or folder: run it again on that one, with another `--out`.

Then **read**: the facts file, all of `prompts.md`, every contact sheet, the readme, the skills and the notes it lists, and the three largest code files. Open the project and use it for ten minutes. Write down the moment you liked best: that is the hook.

## The facts file

Keep the sections it made and fill section 9 by hand. Every line ends with its source (`prompts.md 118`, `commit a1b2c3d`, `src/boss.js:210`, `seen running, 4 Dec`).

- **What it is**, in one sentence a friend would say, and who it is for.
- **The takeaway**: one sentence the whole film proves. ("A page like this is not one prompt. It is pictures first, one hero object, then short notes one layer at a time.")
- **The real steps, in order.** Read the prompts by day and name what each stretch was about. Four to six steps. Not the steps you would recommend: the ones that happened, with the wandering cut out.
- **Prompts worth teaching**: 30 to 60, each with the change it made (the commit after it, a before and after picture). Prefer short ones. "Two words moved the camera" teaches more than a page of text.
- **What went wrong**, at least three, with the fix. These are the best minutes of the film.
- **Techniques** with the file and line that shows each.
- **Numbers**: days, prompts, commits, size. Only what the record shows. "About 250" is fine when the count is 263.
- **Keep out**: references it was modelled on, clients, people, unreleased work. Search the project for each name and note where it is readable (inside pictures too).
- **Questions for the creator.** Send them in one message.

## When part of the history is missing

| Missing | Do |
|---|---|
| No prompts | Ask for the thread (export it, or the folder it ran in) and pass it with `--prompts`. Until you have it nothing in the film is called a prompt. Teach from commits, notes and the result, and use the code and before/after scenes instead |
| Prompts exist but not for the early days | Say so in the film's own way: start the story where the record starts. Never invent the first prompt |
| No git | Use file dates, exports, old versions in Downloads, published versions, screenshots. Say "over a few weeks", not a number |
| No early versions to show | Rebuild one by reverting in a copy, and label it in the facts file as rebuilt. On screen it is shown as "before" only if the code really was that |
| No pictures of the process | Make them now from the finished thing (concept pictures of its own sections). Tell it as "this is how I do it", never "this is the first one I made" |
| The thing no longer runs | Run the newest commit that does in a copy. If nothing runs, the film is about the recordings that exist: say so early |
| Someone else's assets in it | List them with their licences. Credit on screen when you show them; leave out what you may not show |
| Costs | Take them from the transactions page, not a quote. Leave them out if you cannot check |

## Check the facts before the script

A second reader (a fresh agent is fine) takes the script's claims one by one and marks each true, reworded, unsupported or false against the facts file. On Saltmere's second script that found 5 false and 12 unsupported claims out of 107, before any voice was made. Do it again after every rewrite.

## Privacy

`history.mjs` blanks keys, tokens, e-mail addresses and the home folder. It cannot know what is private to the creator. Before a prompt, a file list, a terminal or a sidebar goes on screen, read it and ask: names, money, health, other clients, unreleased products, addresses? Nothing from the facts folder is published with the film.
