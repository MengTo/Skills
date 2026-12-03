# The worked example: Saltmere

A 31:02 tutorial about a 3D landing page for a made-up coastal observatory, made with AI in four days. The page: [threeui.com/saltmere](https://threeui.com/saltmere). The film: "I Built This 3D Landing Page With AI in 4 Days (Every Prompt)" on the DesignCode YouTube channel, December 2026.

**The takeaway it proves:** a page like this is not one prompt. It is pictures first, one hero object done properly, then short notes one layer at a time, and one tool that lets the agent make its own pictures and video.

| | |
|---|---|
| Record used | one thread of 263 prompts, the git log, the page's code, the concept pictures, four skills made from it |
| Shape | 14 chapters, 101 paragraphs, 163 scenes in 8 files, about 5,000 words |
| What fills the frame | the real page or design pictures full frame 25 % · the page in a window with the real prompt typed under it 21 % · agent windows 21 % · other real pages 13 % · 3D desk shots 7 % · type only under 3 % |
| The person | 27 % of the film, one square, bottom right |
| Pace | median scene 7.8 s in the first half, 12 s in the second; a new picture about every 4 to 6 s |
| Making it | facts and script in a day, first full cut the same day, 19 cuts over nine days |

## Its chapters

| Time | Question | Shown first |
|---|---|---|
| 0:00 | What did I build? | the page loading, live; it turns out to be a browser window; the paper umbrella breaks into particles |
| 0:48 | The sponsor | its own site, then used in the agent, then connected in 30 seconds |
| 1:22 | Who am I? | a camera over a wall of real sites, templates and posts |
| 1:54 | What are the four steps? | Concepts → Hero → Layers → Media, each with its own moving example |
| 2:21 | How do you start a page? | the agent returning concept pictures, one batch at a time |
| 6:56 | How do you make the hero? | the hero close; each effect with the prompt that made it |
| 10:55 | What makes it look designed? | the page's own type and colour changing live |
| 12:56 | How do you steer the agent? | short notes typed over the page, one at a time |
| 16:46 | How do the sections come alive? | from a desk, into the display, into the page |
| 18:12 | How do you make it move? | one heading's timing, drawn as bars |
| 20:20 | Can the agent make the media? | a real run replayed: prompt, price, three pictures, a video, the section live |
| 25:06 | How do you keep what works? | the skill files, on GitHub |
| 28:22 | What did it take? | a calendar, a thread, a counter, an hourglass |
| 30:15 | How do you start today? | four actions, four pictures, one link |

## Prompts worth reusing

**Concept pictures before code** (an image model, 2K, 16:9, with the project's best still as the reference). The skeleton, then one paragraph for the section:

> Design a finished desktop website section as a native, edge-to-edge 16:9 UI artboard. This is the [hero / next] section for [name], the [what it is] in the attached reference. Treat the reference as the source for art direction only. [What is in the section, left to right, with every word of copy in quotes.] Copy is important: typeset it cleanly and spell every word exactly as given. No device mockup, browser chrome, cursor, presentation frame, extra text, other company names or logos.

For a game: "Design one finished frame of gameplay as seen by the player, 16:9, with its interface…" and the same two last sentences.

**A run worth filming** (the agent makes media and builds with it):

> Add one new section to [file], right before [place]. Call it "[name]". Use the [media tool] for the media: 1. Make 3 stills, 16:9, in this page's look: […], no people, no text. 2. Pick the best one and make a 5-second loop from it. Check the price before each run and stay under [cap] in total. Download the files into ./media. Then build the section in the page's own type, spacing and cards. Don't rewrite anything else. When you're done, tell me what you made, what it cost and where the files are.

**Short notes that changed the page** (as they were typed): "The diagonal lines should be 45 degrees angle instead." · "The border should be using, water gradients instead." · "Smaller dots and also 3D dots scans, across the 3D at the beginning." · "across the page"

## What its creator asked for, cut after cut

More demos and fewer slides. The page's own style, not a house style. Smooth before anything else. Nothing shown more than three times. Real margins. Nothing low-resolution. A face that is never zoomed or retouched.
