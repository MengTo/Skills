# Generated model vs Smart Mesh: the first real comparison

Wren, a stylized game character, 29 Nov 2026, Tripo Studio on a Pro account. Same two pictures in (front and back, A-pose, flat light, plain grey), all three versions private, all rigged with the same Mixamo skeleton and the same preset clips, shown in the same three.js viewer.

| | H3.5 Preview, as generated | H3.5 + Retopology (quads) | Smart Mesh P2.0 |
|---|---|---|---|
| Steps | Generate › HD Model › H3.5 Preview (Ultra mesh, 4K PBR, Remove Lighting) | the H3.5 model › Retopology, Quad, Smart Mesh off, 20,000 | Generate › Smart Mesh › P2.0, 4 variations; Texture on the one picked |
| Credits | 60 | +10 | 100 for 4 variations, +20 texture |
| Time | about 4 minutes | under 10 minutes | about a minute for all four; texture about a minute |
| Mesh (Studio's count) | 4,839,306 triangles | 20,890 quads | 20,328 quads (picked from 5,806 / 11,726 / 20,328 / 28,679) |
| In the GLB | 4,839,306 triangles, 2.48 M vertices | 41,696 triangles, 33,682 vertices | 38,085 triangles, 34,560 vertices |
| Maps | colour, metal-rough, normal (4K) | colour 4096, normal 1024, metal-rough 2048 | colour 4096 only (metal 0, roughness 0.9) |
| GLB size | 145 MB | 8.7 MB (rigged, 3 clips) | 5.6 MB (rigged, 3 clips) |
| Rig | not tried: Tripo says Studio rigs humanoids up to 100,000 triangles, so it was retopologised first | Mixamo, 65 bones, +20 | Mixamo, 65 bones, +20 |
| Looks | the sharpest face and folds, closest to the picture | face texture softened; a pale patch shows at the neck under the scarf; a stair-step on the brow up close | clean face, freckles and eyes crisp; softer folds; colour only, so leather and brass read flat |
| Wireframe | so dense it draws as a solid surface | even triangles, no clear loops | loops around the eyes and mouth |
| Use it for | a hero that stands still, a render, a print | when the H3.5 look matters and it has to move | anything that moves, a game, a light web page |

Blind scores (two fresh judges, stills under letters, overall /10): Smart Mesh 7.5 and 7.5; H3.5 as generated 7.0 and 5.5; H3.5 + retopology 6.0 and 5.0. Both picked Smart Mesh for anything that moves; H3.5 had the best look but no readable loops and no rig; the retopology came last (patchy face colour, torn texture by the eye, noisy topology).

What it teaches:
- Generated (H3.5) and Smart Mesh answer different questions. H3.5 is for the look; Smart Mesh is for the pipeline.
- A model of millions of triangles must be retopologised before it can be rigged; retopology costs little but softens the texture.
- Smart Mesh's texture is colour only. If the materials must shine (brass, leather), add PBR in Studio afterwards or fix materials in code.
