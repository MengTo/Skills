---
name: image-to-rigged-character
description: Turn a character's front (and back) view into a textured, rigged, animated 3D model that plays idle, walk and run in three.js. Covers choosing the route (Tripo Studio's H3.5 Preview for the most detail, Smart Mesh for clean quads, or Tripo 3.1 and Meshy through an API or Fil's MCP when an agent must do it alone), the settings and prices, auto-rigging with a Mixamo-style skeleton, preset animations exported in place, the fixes Tripo's files need, and a three.js viewer with GLTFLoader, AnimationMixer and cross-fades between clips, plus side-by-side checks of triangles, quads, maps and file size. Use whenever someone wants to rig or animate a generated character, turn a character sheet or concept into a game-ready model, compare "generated model vs Smart Mesh", get a walking or running character into three.js, or asks about Tripo, H3.5, Smart Mesh, auto-rig, Mixamo clips or AnimationMixer, even if they don't name a tool.
---

# Image to rigged character

![The same character three ways: H3.5 as generated, H3.5 rebuilt into quads, and Smart Mesh, with their triangle counts, maps and file sizes](assets/wren-generated-vs-smart-mesh.jpg)

The picture decides most of the result. Start from a clean front view (A-pose, flat light, plain grey ground, face clear) and ideally a back view in the same pose. If you don't have one, make it first (the `character-turnaround-sheet` skill), because a 3D run costs several times a picture and copies every flaw.

The path: **pick the route → generate → (retopology) → rig → animate → export in place → check → three.js**.

## 1. Pick the route

| Route | Use it when | Mesh | Where | Cost (Nov 2026) |
|---|---|---|---|---|
| **H3.5 Preview** ("HD Model") | It must look like the picture: face, folds, small details | Triangles, up to 5M; one big mesh | Tripo Studio only (no API yet) | 30 base; 60 with Ultra mesh, 4K PBR, Remove Lighting |
| **Smart Mesh** (P2.0) | It must animate well, stay light, or be edited by an artist | Clean quads with face loops, 500 to 25,000 quads; 4 variations at different counts | Tripo Studio, and Tripo's API (`P2-20260801`, `quad=true`) | 100 for 4 variations, untextured; texture +20 |
| **H3.5 + Retopology** | You want H3.5's look on a lighter mesh | Quads up to 50,000 (Smart Mesh off) | Tripo Studio | +10 |
| **Tripo 3.1 / Meshy 7.1 via API or Fil** | An agent has to do it end to end, no browser | Triangles; Fil rigs a lighter copy (about 150k) | Tripo API, Fil MCP (`tripo-3.1`, `meshy-7.1`, `tripo-animate`, `meshy-rig`, `meshy-animate`) | Fil: Tripo 3.1 rigged and animated up to 122; Meshy 60 + rig 10 + animate 28 |

Price every step before it runs and say the price; Tripo Studio, Higgsfield and other paid services need the user's own yes. A paid account's sign-in is the user's: never sign in for them.

## 2. Tripo Studio, step by step

Read `references/tripo-studio.md` before driving Studio from a browser pane (file upload without an upload tool, viewer traps, where the GLB lands). In short:

1. **Generate › HD Model**, AI model **H3.5 Preview**. Use the multi-view tab: Front and Back (Left and Right optional). Turn on Ultra mesh, 4K PBR texture and **Remove Lighting** (it strips the light that's still in the picture). Set Privacy to the most private option the plan offers.
2. **Generate › Smart Mesh**, model P2.0, 4 variations, same pictures. It comes back as grey quads (colour 0, roughness 0.9, no normal map); **Texture** is a separate click.
3. Optional: **Retopology** on the H3.5 model, quads, Smart Mesh off, 50,000.
4. **Rig**: Humanoid, skeleton **Mixamo** (65 bones with fingers) unless the target engine wants UE5, Unity, VRM or ActorCore. 20 credits.
5. **Animate**: pick preset clips (free): idle, walk, run. Each applied clip shows up in Export.
6. **Export**: GLB for the web (FBX for Blender, Unity or Unreal), clips ticked, **"Animation stay in Place"** on.

Traps that cost money or time:
- **Studio rigs humanoids up to 100,000 triangles** (Tripo's rigging post). H3.5 comes back with millions (Wren: 4,839,306), so rig its retopology, not the raw model. Retopology replaces the model in the same asset; History › an older version › "Save as a new model" (free) gets the raw one back as its own asset.
- Any texture step after rigging **drops the applied clips** (the rig stays). Texture first, then rig and animate.
- **Check the clip count in Export** (the "Number of Animations" picker) before exporting: a preset click can silently not take (Wren's walk didn't on the H3.5 copy the first time).
- **Smart Mesh overshoots its targets** by about 15% (asked 5k/10k/18k/25k, got 5,806 / 11,726 / 20,328 / 28,679 quads) and its texture is colour only (metal 0, roughness 0.9, no normal map). The H3.5 retopology kept its PBR maps.
- **Downloads:** an export can arrive as `tripo_convert_<id>.glb`, under the name you typed, or as a hidden temp file `.<id>.com.anthropic.claudefordesktop.<x>` in ~/Downloads (sometimes with an empty 0-byte `tripo_convert_*.glb` beside it). Check the glTF header's length equals the file size, then copy it out under a real name.
- Texture › Upscale repainted a character's eyes and lips badly: don't run it on a face.
- PBR can read painted lips, liner and brows as relief and shine, and mark dark hair as metal. Check the face up close; flatten the maps over the face if needed (`references/fixes.md`).
- "Stay in Place" can freeze one clip's hips at an offset, so the character jumps when the clip changes. Check each clip's hips against idle's.

## 3. API or Fil route (no browser)

- **Tripo API**: `POST /v3/generation/image-to-model` (H3.1) or the P2 model; `POST /animations/rig-check`, then `POST /v3/animations/rig` with `spec: "mixamo"` and the v3.0 rig model; then `POST /v3/animations/retarget` with `animations: ["preset:idle", "preset:walk", "preset:run"]`, `animate_in_place: true`, `out_format: "glb"`. A retarget given several motions has been seen to bake only the last one into its GLB, so retarget one clip per call and merge the clips into one GLB afterwards (glTF Transform, or Blender).
- **Fil MCP**: `generate` with `kind: "3d"`, `model: "tripo-3.1"`, `rigging: "animate"`, the front view wired in, `max_credits: 0` first for the price. Fil chains generate, rig check, rig and up to five preset motions, and rebuilds the rig on the full-detail original. If Tripo answers "not enough credit" on Fil's side, the credits return: switch to `meshy-7.1` then `meshy-rig` and `meshy-animate`. `check_node` with `wait` until done; download the GLB at once.

## 4. Check the model before using it

Run `node scripts/inspect-glb.mjs model.glb`: triangles, vertices, materials and map sizes, bones and their names, every clip with its length. Then look at it (`assets/viewer.html`, below) for:
- the face up close (eyes, mouth, freckles painted where they should be);
- hands: fingers apart and following the finger bones, not webbed;
- armpits and elbows in the run clip: no collapsing or tearing;
- straps, bags and scarves: do they follow the right bone, or stretch between the arm and the hip?
- the feet on the ground in idle; no sliding in walk and run (in place);
- wireframe: H3.5 is a dense triangle soup; Smart Mesh shows loops around the eyes, mouth and joints.

## 5. three.js

`assets/viewer.html` is a complete page: copy it next to the GLB and open it through any static server (`?m=wren.glb`, or `?m=a.glb&m=b.glb&label=H3.5&label=Smart%20Mesh` for two side by side). What it does, and what to keep when you build your own:

```js
const gltf = await new GLTFLoader().loadAsync('wren.glb');
const root = SkeletonUtils.clone(gltf.scene);        // own bones per copy
const mixer = new THREE.AnimationMixer(root);        // one mixer per character
const clip = name => gltf.animations.find(c => c.name.toLowerCase().includes(name));
const act = name => mixer.clipAction(fixLoop(clip(name).clone()));  // fixLoop: see references/fixes.md
const actions = { idle: act('idle'), walk: act('walk'), run: act('run') };
let current = actions.idle; current.play();
function play(name, fade = 0.4) {                     // cross-fade, with warp so feet don't skate
  const next = actions[name]; if (next === current) return;
  next.reset().setEffectiveWeight(1).play();
  current.crossFadeTo(next, fade, true);
  current = next;
}
renderer.setAnimationLoop(() => { mixer.update(clock.getDelta()); renderer.render(scene, camera); });
```

Scale the model to a real height (Tripo exports are 1 unit tall), stand it on the ground with `Box3.setFromObject(root, true)` (the `true` measures the skinned pose, not the raw geometry), set `frustumCulled = false` on skinned meshes, and give it a soft key light with shadows, a sky fill and a cool rim.

For stills or a check without a screen: `node scripts/shot.mjs '<url>' <outdir> '<plan json>'` in Playwright's bundled Chromium (`channel: 'chromium'`), reading the canvas with `toDataURL` (more reliable than screenshots under load). The page exposes `__play(name)`, `__wireframe(on)`, `__view(x, y, z)`, `__stats` and `__weights()`.

## 6. Generated model vs Smart Mesh: how to compare

Same pictures in, both rigged with the same skeleton and the same clips, shown side by side in the viewer. Record for each: triangles (and quads), vertices, maps and sizes, GLB size, time to make, credits; then stills of idle, walk, run, a face close-up and the wireframe. Score blind (a fresh judge, models under letters) on likeness to the picture, face, deformation in motion, topology, and weight for the web. `references/comparison.md` has the first real comparison (Wren, 29 Nov 2026).

![Both rigged versions walking and running in the viewer](assets/wren-walk-run.jpg)

## Related skills

- [`character-turnaround-sheet`](../character-turnaround-sheet/SKILL.md): the brief, the sheet and the front and back views this skill starts from.
- [`image-to-3d-character`](../image-to-3d-character/SKILL.md): a game runtime copy (reduced, weighted to the head and hands), a grounded idle and a character selector.
- [`game-dev-character-model`](../game-dev-character-model/SKILL.md): a photoreal character through Hi3D or Meshy, posed in code.

## Hand-off

Keep with the model: the pictures it came from, every prompt and setting, the credits each step cost, the inspect output, and the stills. That's what makes it teachable and repeatable.
