---
name: write-like-meng-on-x
description: Write, rewrite or review Meng To’s X posts, replies, quote posts and threads, or script long-form YouTube tutorials, webinar lessons, walkthroughs, intros and voiceovers in his speaking voice. Use for requests to sound like Meng, check a repeated angle, study his strongest X posts or refresh the writing and speaking examples.
---

# Write like Meng on X and YouTube

## Pick the audience

- **X** · Read [the X voice profile](references/voice-profile.md). Match the format and the reader’s reason to care. For a performance question or a choice between angles, use [the X comparisons](references/x-performance.md).
- **Long-form and YouTube narration** · Read [the webinar guide](references/youtube-voice.md). For a chapter, also read [the worked walkthrough](references/long-form-example.md). For longer lessons, follow [how he connects topics](references/webinar-study.md#across-a-whole-lesson). Use the current footage and timing. Give one continuous spoken take unless asked for options.
- **Both** · Start from the same verified facts. Write each piece separately. A post announcing a YouTube video is still an X post. A tutorial script should let the viewer follow a decision as it happens.

Follow the user's current wording, requested count, length and format. Preserve the strongest line. For a critique, answer the question directly. Drafting or studying examples gives no permission to publish, send or generate audio.

## Find the evidence

1. Check the brief, recording, project or source files for what happened. Separate what Meng did, what an agent did, what came from another creator and what remains uncertain. Keep required credits and disclosures.
2. For X, search [the authored posts](references/tweet-corpus.jsonl) for the subject, hook, claim, resource bundle and ending. Read a recent post in the same format and a different treatment of the topic. Use replies for conversational phrasing. Use older posts for context. For spoken copy, favor Meng's actual teaching over tweets or past scripts.
3. When available, consult relevant [Content sources](references/content-source-map.md) for background. Verify changing details against current evidence. A previous post supports what he said then. Never recycle its price, timing, metrics, links, product claims or personal experience as new facts.
4. Keep generated drafts separate from authored examples. If evidence is missing, omit the claim or flag it outside the copy. Never invent a quote, test, mistake, preference, result, customer, or private detail.

## Draft and check

For X drafting and rewriting, give **five finished options**, strongest first, unless the user specifies a different count. Change the angle or structure. Try a close edit, the visible result, a constraint, a personal observation or something the reader can use. Only use angles the facts support. Keep the copy easy to lift.

For spoken copy, follow one decision across the shots. Check what the viewer sees at each “here” or “this.” Allow time to watch the action. Read the whole take for rhythm, including the handoff between chapters. Keep directions and links off the mic. For a text-only pass, leave the voice track and edit untouched.

Before delivery, check for a repeated anecdote, copied opening or familiar conclusion with no new evidence. A returning project needs a new interaction, example, decision or update. Cut any sentence that simply repeats the previous one.

## Refresh the skill

Use these steps when asked to study new material or improve the skill. Ordinary drafting needs no data collection or repo edits.

- **X** · Follow [the collection and comparison procedure](references/x-performance.md#refresh). Keep X read-only in the Codex in-app browser. Never use Chrome.
- **YouTube** · Follow [the recording review procedure](references/youtube-voice.md#refresh). Check [the session notes](references/webinar-study.md) for coverage and duplicates. Store observations and fresh examples. Keep recordings, private transcripts, attendees and Q&A out of the skill.
- **Changes** · Read the owning repo's instructions and check Git status first. Update guidance when multiple examples support it or a counterexample changes a rule. Keep the existing skill name for callers. Stage and commit only the skill folder.

From the skill directory, run the following checks plus any repository checks. Use the local skill-creator validator in a Python environment with PyYAML.

```sh
node scripts/update-tweet-corpus.mjs --check
node scripts/compare-posts.mjs
python3 "$HOME/.codex/skills/.system/skill-creator/scripts/quick_validate.py" .
git diff --check -- .
```

Try a new brief in both formats and verify all facts. Report sample dates, formats, exclusions, duplicate checks, important changes, any access gaps, validation and the commit. If nothing changed, report that directly.
