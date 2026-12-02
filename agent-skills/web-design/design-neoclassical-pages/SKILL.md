---
name: design-neoclassical-pages
description: Translate painted and engraved references into responsive neoclassical landing pages with paper surfaces, editorial type and working HTML controls.
---

# Neoclassical UI

Start with the story of the page. A studio ledger can borrow the space, type and thin rules of a printed account book. Choose a motif that explains the work, such as a ferry for a handoff or a harbor for a studio's incoming receipts. Reserve high contrast and fine detail for the subject and for the numbers readers need to compare.

## Translate the composition into code

In the art reference, mark the headline baseline, the silhouette, the horizon and the empty space around them. Rebuild the layout in HTML and CSS. Export the setting as one background and separate the foreground objects when they need parallax. Render the headline, figures, labels and actions as actual text and controls. This makes the same spread work at a second width and lets readers select a figure or operate a tab.

## Work at three type sizes

Use an oversized, tightly spaced sans heading for the chapter, a book serif for the short editorial line and small, tracked labels for account metadata. Set figures in tabular numerals. Check the longest heading on a narrow phone before choosing its minimum size. A warm ground around #efe2c8 and dark ink around #2c241b give the typography room. For a fine frame, start with a single translucent sepia rule and a second, lighter partial stroke. Look at the painting at normal reading size before strengthening either.

## Compose a live product spread

Let the horizon and subject carry one side of the image. Place the interface over a quiet area on the other side, using a solid enough surface that every account figure remains readable. Use native buttons and visible keyboard focus. Below the width where the panel covers the subject, let it join the normal flow. Check the arrangement at 320px, at desktop width and with increased text size.

Open [the harbor ledger](demo/index.html). Change the quarter and compare the label, date and balance. The responsive example uses a single harbor plate, fine sepia rules, real buttons and selectable text.

![Preview of Neoclassical UI](demo/preview.jpg)
