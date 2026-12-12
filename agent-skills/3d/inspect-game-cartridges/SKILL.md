---
name: inspect-game-cartridges
description: Build a collectible game cartridge in Three.js that lifts from a shelf, turns through 360 degrees and returns to its slot. Use for molded cases, gold finishes, printed labels and drag inspection.
---

# Inspect a game cartridge

![The gold finish under the window light in Room 07](references/cartridge.jpg)

Start with a case you can recognize from its edge. Give the back and connector as much attention as the label. A visitor will turn it over.

## Mold two halves

1. Draw a stepped outline in local XY. The tall Room 07 case measures 120 × 133 mm. The wide case measures 134 × 86 mm. Center each around its full silhouette, including the bottom connector.
2. Extrude two 6.7 mm shells, bevel the rims by about 0.7 mm and face their backs together. Sink a dark separator between them. Cut the grip into the silhouette and repeat rounded ribs across it.
3. Leave a channel between two lips at the foot. Set a dark board and evenly spaced contact pads inside. Check the underside almost edge-on. The pads should disappear behind the near lip.
4. Fit the front and back prints to separate recessed panels. Leave a hairline gap around the paper, align the artwork with its reading direction and use original or supplied art.

## Make reflections move

Give the gold coat a broad cool window, a thin amber strip and a dark wall to reflect. Keep these fixed as the case rotates. Start near 0.85 metalness and 0.30 roughness for a plated finish. Add fine roughness variation in physical units. Let worn corners expose duller material. Keep paper dielectric with a softer highlight. Rotate the case 15 degrees and check that the highlight crosses the grip and face while the ink stays put.

## Pick up and return

Use [inspect.mjs](scripts/inspect.mjs) with the real case, an inspection group and the viewer element. The helper assumes a centered case and uniformly scaled ancestors. Ease the group into view over about 0.4 seconds, then reverse the move before calling the returned cleanup function. A 31° vertical field of view works well. Fit the bounding sphere to the narrower screen dimension. Keep world-space room lighting out of the inspection pass.

Check a full turn, pointer cancellation, arrow keys, Home, Escape and a second pickup. Compare the parent and local matrix before and after. Leave no copy on the shelf.
