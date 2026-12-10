---
name: fold-origami-lettering
description: Turn a supplied hero title into folded-paper lettering and animate selected facets around real creases. Use for a custom origami wordmark, a single accent fold, or a paper title that travels with a 3D emblem.
---

# Fold Origami Lettering

![Cinder Flight in two lines of folded charcoal lettering with a red fold on the R](assets/wordmark.webp)

In Cinder Flight the title sits beneath a floating wax seal. The red fold of the **R** echoes the fan. The top of the **T** turns up like a wing. Those two decisions carry the motif even at small sizes.

## Construct the wordmark

1. Set the exact title and line breaks first. Sketch it as strips of equal paper stock folded around stems and crossbars. Mark each crease, visible front, reverse face and open counter. Choose one accent facet that helps identify a letter. For a different title, pick a structural joint in that title.
2. Trace only the paper faces into a shared artwork coordinate system. Cut the counter of a D or R as a hole, or build strips around it. Triangulate concave contours. Give ridge vertices a shallow lift and map each vertex back to the original artwork UV, including the Y flip for top-down artwork. The scene should show through each opening as the camera moves.
3. Preserve sharp changes in tone at the folds. A textured, unlit material can hold an approved illustration exactly. For dynamic panel lighting, split vertices at hard creases and use a rough dielectric paper material with faceted normals. Keep the charcoal face separable from the warm reverse. At night, lift the charcoal toward pale blue-gray while preserving the hue of the accent.
4. Project the emblem's corners each frame. Use the lowest projected corner to locate the title's top edge and center it on the projected width. As a starting point, use a gap of `max(6px, 1.2vh)` and a width near 1.13 times the seal's on a wide cover. Place the title after the lens blur and depth-test it against the scene when an object passes in front. Expose the full words in a semantic HTML heading and supply a static wordmark or text fallback.

## Animate a crease

The landing page moves the title with the cover-to-portrait camera and fades it as the seal leaves the frame. For a folding-letter variation, keep the stems stable and hinge one tip or reverse face. The [crease helper](assets/crease-hinge.mjs) inserts a pivot on the actual line through two rest-pose points. Distances from that line are preserved during the turn.

```js
import { creaseHinge } from './assets/crease-hinge.mjs';
const foldTip = creaseHinge(THREE, tipMesh, creaseStart, creaseEnd);
function pose(seconds, reducedMotion) {
  const phase = (seconds % 4.6) / 4.6;
  const lift = reducedMotion ? 0 : 0.5 - 0.5 * Math.cos(phase * 2 * Math.PI);
  foldTip(THREE.MathUtils.degToRad(4 + 22 * lift));
}
```

Place each moving panel in its rest-pose parent before making the hinge. Use endpoints expressed in that parent's coordinates. Nest a second flap under the first if the paper folds twice. Split the panels at a shared edge so both sides meet on the hinge. Keep one camera-transition progress value for the seal position and title opacity. Reverse from current progress on a quick return.

**Check at reading size.** Pause at rest, maximum turn and exactly one loop period. The crease endpoints should stay coincident at all three poses. Read both lines on a narrow screen in daylight and night. With reduced motion active, the complete title and its accent should still be visible.
