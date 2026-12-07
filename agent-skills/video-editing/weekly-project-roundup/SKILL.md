---
name: weekly-project-roundup
description: Turn four projects from the past week into a single social post and a 2×2 demo video. Use the original launch posts to write URL-first descriptions and assemble existing recordings into a 4K60 grid, or capture a missing demo.
---

# Weekly project roundup

One video, four projects, one post. The reader should be able to match each link to a tile, see what the project does, and find the open-source skills to try it. [Watch the example grid](https://github.com/MengTo/Skills/blob/main/assets/landing-page-skills.gif)

## Choose the four

Use the creator’s four picks when supplied. Otherwise, check the creator’s launch posts and release dates for the requested week and pick four distinct projects with working demos. If fewer than four qualify, ask for the remaining picks or a wider date range. Use a neutral opener such as “Four landing pages and the open-source skills behind them” when the selected projects span several weeks.

For each project, keep the **public demo URL, original launch post, master video and chosen start time** together. Read what the creator actually said. Pull out one experiment, how it was built, and what the viewer can see or do. Build notes can supply a verified model setting or duration. Distinguish prototype time, agent hours and calendar days. Check the live demo URL before using it.

## Make the four-tile video

1. **Reuse the launch recordings.** Match the attachment on the creator’s own post to its original upload in the media library or local exports. Use the asset ID when available, then check the runtime and opening scene. X may serve a lower-resolution playback copy even when the original upload was 4K60.
2. **Choose one action per tile.** Find an 11-second stretch in each master where the project is recognizable immediately and an interaction happens early. Start each clip at its own time and play at normal speed. A good Folvra cut catches the ink appearing on the painted hand. For Cloud Pass, choose a bend in the road where the foreground moves faster than the distant castle.
3. **Capture only missing footage when the task calls for it.** Open the live project, settle the pointer and let assets load. Start on the finished scene, make one deliberate interaction and hold on its result. Record landscape at native 4K60 when available. Inspect the file’s actual rate. A 30 fps recording still contains only 30 motion samples per second after conversion.
4. **Use reading order.** Top left, top right, bottom left, bottom right correspond to the four URLs in the caption. Fit each complete frame into its tile. For this series, the master is a silent 3840×2160 H.264 MP4 at 60 fps with four 1920×1080 tiles and no overlaid titles.

Run the [grid builder](scripts/make_grid.py) from the skill folder with Python 3 and FFmpeg 8 or later, including ffprobe. Each offset is in seconds. This example uses the in-points from the four-project edition.

```sh
python3 scripts/make_grid.py exuvia.mp4 folvra.mp4 saltmere.mp4 cloud-pass.mp4 \
  --starts 5.75 2 7.8 10 --output weekly-grid.mp4
```

The builder checks the source rates, preserves framing, and verifies the decoded frame count and timestamps. It defaults to 11 seconds and 60 fps. If the best available footage runs at 30 fps and a lower-rate edition is appropriate, use `--fps 30` and label the export accordingly. When a 60 fps master is required, recover the higher-rate source or flag the missing tile. For a capture with another aspect ratio, preview the fitted tile at phone size before accepting the margins.

## Write one post

- Open with the projects. “Four landing pages and the open-source skills behind them” gets straight to the work.
- Start each entry with its **live demo URL**. In one or two sentences, name the experiment and connect a technique to its visible result. “Transparent PNG layers reveal the ink drawing when you hover” teaches more than “an illustrated page.” Include the project name in the description when the URL doesn’t make it clear.
- Credit the model and effort setting once when documented. Add build time beside the project it belongs to. Include only details the launch post, working demo or build notes support.
- After the fourth entry, write **“Here are all the skills.”** followed by one link to the public skills collection. Source tweets and individual skill links belong in the working notes.
- Keep each platform’s version to one post. Check the final character and link counts in the composer. The five URLs already fill Fil’s Threads link allowance, and it also counts the library name “Three.js” as a web address. Use “Three” or omit the library name in that version. Shorten the descriptions as needed and check the account’s long-post eligibility on X.

### Worked caption

```text
Four landing pages and their open-source skills.

https://threeui.com/exuvia — A 3D robot built with GPT-6.2 Astra on Extra High scans the UI.

https://threeui.com/folvra — Seedream PNG layers reveal ink on hover.

https://threeui.com/saltmere — 3D instruments and terrain maps. Prototype in 30 min, about 20 agent hours over 4 days.

https://threeui.com/cloud-pass — An endless motorcycle ride with parallax and a fisheye lens.

Here are all the skills. https://github.com/MengTo/Skills
```

When there’s room, spend the extra sentence on the interaction. In the Three.js scene for Cloud Pass, scrolling widens the fisheye lens while the rider stays the same size. In Exuvia, rain beads on the glass buttons and drips off their edges.

### Check the draft

Play the opening, middle and last second of the export. Match each tile to its source, test all five links, and choose a cover frame where all four projects read clearly. Attach the same MP4 and cover to each requested draft, including any independently edited platform variant. Reopen the saved draft and check playback, tile order, runtime and single-post count. Leave publication and scheduling to the creator’s request.

[Original launch posts and demos](REFERENCES.md)
