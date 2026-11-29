# Fixes Tripo files often need

- **Scale and ground.** Exports are about 1 unit tall. In three.js, scale to a real height (1.7 m) and ground with `Box3.setFromObject(root, true)`; in Blender, apply scale.
- **Face after PBR.** PBR can read painted lips, liner and brows as relief and shine. Rasterise the face triangles in UV space and set the normal map flat, metal 0, roughness about 0.5 there. Find the face from the mesh (front of the head, a height band of the model).
- **Dark hair turns silver** under rim lights when PBR marks it partly metal and mirror-glossy: set hair metal to 0 and roughness to at least 0.42.
- **A clip's hips offset** after "stay in place": recentre each clip's hips track to idle's average position.
- **Clip names** like `walk.001` or `Armature|walk`: rename to `idle`, `walk`, `run`, or find them by word in code.
- **FBX maps** are found by their file names in the `.fbm` folder: don't rename them.
- **Blender's glTF import** adds a unit `Icosphere` bone shape: keep it out of bounds and renders.
- **Too heavy for the web:** glTF Transform `optimize` (meshopt or Draco, WebP textures, `resize` to 2048 or 1024). Keep the full-detail file.
- **Loop hitches in Tripo's preset clips (found 29 Nov 2026 by two independent test runs):** every clip's keys start one frame late, so each loop holds a frame; and the run's last frame isn't a copy of its first (about 20° off at the arms), so the arms snap on every loop. In three.js, shift each track to start at 0 and append a copy of the first key one frame after the last (`fixLoop` in `assets/viewer.html`). Fix it in the page, not in the file, so a re-export doesn't lose it.
- **Cross-fades that never pop:** `crossFadeTo(next, 0.4, true)` is enough for idle ⇄ walk ⇄ run. Pressing a button mid-fade can stack weights; if that matters, blend the weights yourself so they always add to 1, and keep walk and run on one stride clock so the feet stay in step.
