# Offline history formatter

Use Python 3.9 or newer. The formatter reads one reviewed JSON file and writes one selected Markdown file. It uses the standard library and never collects the history itself. Start with [the fictional sample](example.json). Run these from the skill folder with the output pointed at a fresh local draft.

```sh
python3 -B scripts/history.py references/example.json --output example-history.md
python3 -B scripts/history.py references/example.json --check example-history.md
python3 -B -m unittest discover -s scripts
```

For a real project, keep the input manifest somewhere private outside public version control. Only use reviewed, sanitized records. Pass its path and the project’s `HISTORY.md` path in place of the examples. Open the result before sharing it. The sensitivity check is a reminder, never a guarantee.

## Manifest

- `project` is the display name. `coverage` explains the range, sources, missing periods and redactions on one line.
- `sections` is an ordered list. Give each section a `title` and an `items` list. Each item has a `name`, `status`, `detail` and optional `sources`. Use sections for milestones, tools, skills, credits, dependencies, open questions or other project-specific material.
- `events` is a chronological list. Give each entry a stable `id` beginning with a letter, an ISO `time` with timezone or null, a `kind` and the original `text`. Supported kinds are Prompt, Correction, Goal, Decision, Attachment and Model prompt. An attachment-only entry needs an `attachment` description. Use optional `note` for verified context and `sources` for corroboration. Repeated words can belong to different events. Keep both. Use one display timezone.
- A `sources` list contains pairs of label and URL. Use a project-relative link or public HTTPS URL. Encode spaces and parentheses. This helper does not fetch sources. Verify that each one resolves and supports the claim.
- Leave `events` empty if no prompts survived. Explain the gap. Unknown time and missing assets are valid. Do not insert sample events into a real history.

## Preserve earlier work

The formatter owns one marked region. It preserves surrounding notes and refuses to overwrite unmarked files, manual edits inside the region, missing earlier IDs or reordered events. It validates input and uses a temporary file in the selected folder before replacing the Markdown. When adding recovered earlier prompts, use fresh IDs without renumbering later events. Review a diff before accepting changes to existing wording, attachments or credits. If a document already has hand-written history, use another output path and reconcile the two manually. Keep the original intact until verified.
