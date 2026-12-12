---
name: build-readable-3d-books
description: Build an interactive bookshelf in a 3D scene. Use when a visitor should be able to lift a physical book, read illustrated spreads, turn leaves, switch volumes and return it to the shelf.
---

# Build readable 3D books

Start with one book, two genuinely different spreads and a fixed shelf slot. Finish a complete pickup, turn and return before adding the rest of the library.

## Make a binding that can open

Give each binding a spine, two cover boards, endpapers and two page blocks. Put each board’s pivot at its hinge. Store the closed book’s parent and local transform. Pull it along the shelf normal until the boards clear their neighbours, then carry it toward the lens. When changing parents, preserve its world transform for that frame. Reverse the motion on close and restore the saved shelf slot exactly.

Model one flexible turning leaf with subdivisions across its width. Pin its inner edge along the gutter, curl the free edge forward and give the reverse its own printed face. During a forward turn, keep the old left and new right pages underneath. Print the old right on the leaf’s front and the new left on its back. Reverse those roles when turning backward. Adjust page-block thickness as the bookmark advances.

## Print only the spread being read

Give each volume and entry a stable ID. Pair each left-page picture with the actual right-page topic. Bake each spread to a high-resolution sRGB print texture after fonts and its artwork are available. A missing picture can offer retry while the current spread stays readable. Shelf geometry and spine art belong to the room’s arrival assets. Fetch the book index on open, then fetch and decode the selected spread's artwork. Release superseded print textures when the turn finishes.

Track the displayed and requested spread separately. Advance toward the requested index when a turn completes. Give each volume selection a revision so a slow image from an earlier selection cannot repaint a different book. Save the accepted bookmark per volume.

## Check it in hand

Look for mirrored type, a crease that slides away from the spine and light leaking through the reverse side. Frame the full spread on desktop and let a narrow viewport enlarge one page. Provide named previous, next, close and volume controls, arrow keys and Escape. Give reduced-motion users the same final pose and page. Test a rapid double turn, a volume switch during an image fetch, and closing halfway through a turn. On return, the same book should be back in its slot with its bookmark intact.

## Try the Room 07 page turn

![A printed spread held open against the defocused room](references/books.jpg)

Use [turnLeaf](scripts/turn-leaf.mjs) on a Three.js PlaneGeometry with 40 horizontal segments. Put the origin at the spine. Advance the turn from 0 to 1 over about 650 ms. The function integrates the direction of each strip so the paper keeps its width through the bend. For the reverse, run the same path backwards. Give the reverse print its own UVs so its type reads correctly.

Separate the spread being read from the spread requested in the contents menu. Increment a selection number before starting each fetch. If a slower request finishes after a newer one, discard its result. Evict failed promises from the cache so reopening the book can retry. Test a rapid volume change mid-load, closing during a turn and reopening the original book.
