# Choosing an X angle

Use performance to choose a relevant example. Use Meng's own words to learn the voice. A low-reach reply can still be the best guide for answering someone.

## What stood out on December 15, 2026

The [snapshot](x-2026-12-15.csv) covers 23 originals and 11 quote posts dated Nov 15–Dec 15. It comes from the first 50 distinct @MengTo posts in that window found in X Latest with replies filtered out. Sixteen carried the paid partnership label and were set aside. The other 34 may still have commercial context. Fifteen recent replies were collected separately for language only. X search may omit posts.

Use views for exposure, reposts for sharing and bookmarks per 1,000 views for saving relative to exposure. Median views were 43,137. The median post had 11.9 bookmarks per 1,000 views (11.2 for originals, 16.1 for quotes). Rates below are per post. The counts reflect the collection date.

| Post | Format | Views | Bookmarks | Per 1,000 | Look at |
| --- | --- | ---: | ---: | ---: | --- |
| [Cloud Pass](https://x.com/MengTo/status/2125995984400654658) | Quote | 290,449 | 4,927 | 17.0 | One memorable result, then parallax and fisheye. The demo, skills and inspiration have distinct roles. |
| [Saltmere](https://x.com/MengTo/status/2125125308991090749) | Original | 203,147 | 1,610 | 7.9 | Personal verdict after five days, followed by the extra steering it took. |
| [UI skills](https://x.com/MengTo/status/2122984275566076395) | Quote | 111,810 | 4,355 | 39.0 | A personal shortlist with a job for each tool. |
| [Inspiration sites](https://x.com/MengTo/status/2121981638473294033) | Original | 41,651 | 1,431 | 34.4 | Each line tells you what you'll find there. |
| [3D Mac app](https://x.com/MengTo/status/2130548559766593564) | Quote | 63,407 | 1,959 | 30.9 | Duration and outcome, then tools and the full video with downloads. |
| [Motion skills](https://x.com/MengTo/status/2124195058408980677) | Original | 47,650 | 1,408 | 29.5 | Narrow use case, numbered links and short descriptions. |
| [31-minute tutorial](https://x.com/MengTo/status/2128485987714244793) | Quote | 26,200 | 610 | 23.3 | The quoted work carries the visual. One line can be enough. |
| [19-minute tutorial](https://x.com/MengTo/status/2124762348556787848) | Quote | 30,224 | 486 | 16.1 | The lesson and one link. A useful baseline for the other tutorials. |

**For a reveal**, study the motorcycle post first. It led this sample in views, likes, reposts and total bookmarks. A compelling result can fit into a sentence. Mention the technique the viewer is likely to wonder about. Saltmere shows why exposure alone tells you little about the fraction of views that turn into saves.

**For something people can keep**, all three numbered resource lists were among the top four by bookmark rate. The 27-minute tutorial took the other spot. Try a specific use case and a short reason beside each link. Avoid turning an unrelated demo into a directory.

**For a tutorial announcement**, compare the three quote posts together. Their rates ranged from 16.1 to 30.9. Pick the one-line approach when the quote already shows the project. Add named tools or downloads when they give the reader something extra. Never infer that a certain duration, wording or number of links caused the outcome.

These comparisons include posts of different ages, topics and media, including fresh posts still accumulating views. Excluding Dec 13–15 UTC leaves 31 posts and the same top four by bookmark rate. Views needn't represent unique people. No watch time, clicks or sales were measured.

## Refresh

1. In one signed-in Codex browser tab, inspect [Meng's profile](https://x.com/MengTo) and [Latest](https://x.com/search?q=from%3AMengTo&src=typed_query&f=live). Read only. Do not interact with posts or change account state. If blocked, report the gap and continue from verified material. Never infer missing posts from search snippets.
2. Aim for 20–50 unseen examples when available. Take a recent window before ranking. Collect originals and quotes separately from replies. Include ordinary performers, deduplicate reposts and skip other authors, restricted posts and pinned repeats. Separate labeled partnerships from the comparison. Record dates and exclusions. Backfill older posts separately if needed.
3. Open each selected status. Expand text, verify authorship, resolve shortened links and exclude quote cards. Save a temporary JSON array of records with string `id`, canonical `url`, UTC `createdAt`, `format` (original, quote or reply) and `text`. Use the status timestamp or derive UTC from the status ID and check the displayed date. Never store IDs as JavaScript numbers. Report and skip incomplete posts. Verify changed text before replacing a truncated record.
4. For performance, record exact public counts in a separate dated CSV using the snapshot header. Use one row per measured original or quote. Treat unavailable or rounded counts as missing and omit that row from rate comparisons. Keep paid, private and reply data out. Capture an observation date and use one snapshot per comparison.
5. From the skill directory, preview and verify the receipt before writing. Keep the actual batch and any raw collection notes outside the skill.

```sh
node scripts/update-tweet-corpus.mjs --input "$BATCH" --dry-run
node scripts/update-tweet-corpus.mjs --input "$BATCH"
node scripts/update-tweet-corpus.mjs --check
node scripts/compare-posts.mjs "$SNAPSHOT"
```

6. Compare the median, leaders and ordinary examples within format, subject and age where possible. Review openings, first person, paragraphs, lists, proof, caveats and endings. Look for a counterexample. Refresh the dated snapshot, script default and guidance together when adding new evidence. Never train on generated options or treat a high count as proof of a writing rule.
