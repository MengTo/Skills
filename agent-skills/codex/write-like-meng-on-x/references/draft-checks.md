# Full draft checks

Run this workflow yourself before handing over text in chat, saving final copy in Fil or creating a voiceover. Keep the review local. Never send a draft to another model or publish it for checking. Follow the user's requested output format.

## Prepare once per batch

Use Python 3.10+ and the complete [Unslop](https://github.com/theclaymethod/unslop) and [No AI Slop](https://github.com/petergyang/no-ai-slop) skills. The runner checks sibling skill folders, then `~/.codex/skills` and `~/.agents/skills`. Set `UNSLOP_DIR` and `NO_AI_SLOP_DIR` to override those locations. Use the installed files, including Unslop's scripts and evaluation fixtures. Resolve missing dependencies before claiming success.

From this skill's directory, create a private temporary directory outside the repo. Keep its path across calls.

```sh
work=$(mktemp -d)
python3 scripts/check_drafts.py prepare "$work" --format x
```

- **Read the instructions.** At the two paths printed by the runner, open both `SKILL.md` files and No AI Slop's `eval.md`. In Unslop read `references/core-contract.md`, `references/commands/mimic.md`, `references/mimic.md`, `references/rubric.md` and `presets/crisp-human.md`. For edits also follow `references/commands/rewrite.md`. Read Meng's generated `card.md` and the relevant situation sheet. Keep his explicit preferences and current instructions.
- **X.** The runner builds a temporary profile and card from Meng's originals and his own quote text. Replies and other creators' viral examples stay out. Consult the topic research and Meng's strongest relevant posts as usual.
- **Narration.** Use a separate directory and `--format narration`. Use the private Unslop card and profile at `~/.unslop/voice/meng-narration`. To build one for this run, pass `--samples /path/to/approved-teaching` with clean, same-genre `.txt` or `.md` samples of Meng speaking. Follow Unslop's teach guidance. Exclude audience speech, sponsor reads and generated scripts. Never use tweets as a spoken profile. Keep private materials outside this repository.

## Check every candidate

1. Read the source in full. Identify the point, the facts and three to five voice traits to preserve. Save the original as `01.source.txt`. For new writing, save the first complete draft before the editing pass. Verify the initial claims independently against the brief and media. Keep this baseline unchanged through every retry.
2. Write the proposed final text in `01.draft.txt`. Give each option a separate pair, including alternatives destined for Fil. For a hook or line change, test it in the full post when available. Include links, credits and hashtags. For threads, check each post and the assembled thread. For scripts, check the complete take and read across transitions.
3. Run the scan. Add `--strict` for legal, medical, security or scientific material. Read `report.json` and the actual source and draft side by side.

```sh
python3 scripts/check_drafts.py scan "$work"
```

### Unslop

Review the source constraints, both sets of phrase, structure, silhouette and readability results, preservation, diff, voice score and available sample overlap. Use local structure repair suggestions where relevant. Resolve blockers and inspect every warning, especially large changes and any shift in meaning, attribution, negation, numbers, links or certainty. Protect legitimate quotations and technical terms. A high voice score cannot excuse a failed check. Under 150 words the voice score is tentative. If a short piece has too few paragraphs for a silhouette score, review its shape by reading it aloud. Never pad copy for a metric.

### No AI Slop

Read the entire draft against the installed skill and **every question** in its current `eval.md`. Check the flagged words in context. Review the whole piece even if the script found nothing. Only change confirmed problems. Keep strong sentences intact. For an edit, include a short **What changed** note outside the copy unless the user wants copy only. For fresh options and spoken scripts, keep review notes private.

### Voice review

Review the three questions under **Meng’s voice** in `report.json` for every candidate, including Fil suggestions.

1. Replace “I love” and similar praise with what the tool does or the detail the viewer can check. The scanner blocks the phrase in new prose. Check any flagged quotation against the source and keep it only when it is a genuine verbatim quote.
2. For a demo, read just the first line. Can someone picture the surprising thing they could do? Check the supporting detail against the material.
3. For a [comparison or cost](voice-profile.md#comparisons-and-cost), check the versions, what each price buys and how the settings affect the result. Keep the evidence in your research notes.

## Verify before delivery

Complete `review.json` for each candidate yourself. Set `context` to `pass` or `fail` for the Unslop review. Enter each rubric score from 1 to 5. At least 32/40 is required. Enter `pass` or `fail` for each No AI Slop and Meng’s voice item in order. Use `n/a` only for inapplicable detect, change-note, demo or comparison questions. Never auto-fill passing grades. The script checks completion and file identity. You make the editorial decisions.

```sh
python3 scripts/check_drafts.py verify "$work"
```

Any failure or subsequent edit requires a fresh scan and both editorial reviews. A scan resets previous answers. Keep the original source fixed, update the draft, and repeat until verification succeeds. Match the delivered text to the checked files. Remove temporary drafts, reports and samples after verification.

**Audit only.** Use Unslop's `references/commands/cleanup.md` report-only path and No AI Slop's detect mode. Run the report scanners, read the full checklist and quote each affected span with the category, severity, reason and suggested fix. Separate confirmed issues from judgment calls. Leave the original intact and omit scores and guesses about authorship.
