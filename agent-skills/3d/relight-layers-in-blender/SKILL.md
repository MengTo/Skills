---
name: relight-layers-in-blender
description: Light and animate camera-projected scene layers in Blender with a moving raking key, mouse-driven cast shadows, wet reflections and a matching clay or dotted-scan breakdown. Use after a scene has registered materials and depth geometry.
---

# Relight layers in Blender

Choose one event the viewer can follow. In Slipstream, the light crosses the mecha's chest plates, picks out a worn edge, then catches the wet road beneath it. Compare [two positions of the light](references/raking-light.jpg). Show that event in the fully textured scene and repeat it in clay from the same camera.

## Install a working rig

The [Blender script](scripts/lighting.py) adds a warm area key, a broad cool fill, a focus target and an animated orbit across the current timeline. It sizes the rig to the selected subject. Its operators can also steer the same physical light interactively.

```sh
blender shot.blend --background --python-exit-code 1 --python scripts/lighting.py -- --target Rider --output lit.blend
blender lit.blend --python scripts/lighting.py
```

In a rendered 3D View, press F3 and choose **Hover Layered Light**. Point at the rider, armor and road, press **S** to compare shadows, then **Esc** to return to the authored orbit. In an existing scene you can run the script in Blender's Text Editor, select a subject mesh, then use **Add Layered Lighting Rig** once. The orbit and lights persist in the saved file. Load the script in each session that needs the interactive operators.

The picker tests actual surface depth and skips transparent texels for grid layers with a grayscale image node labeled `Coverage` using the active UV set. For a cropped atlas, apply the material's UV transform before sampling. For a different transparency network, connect the picker to the actual opacity source.

## Tune the photographic pass

- Scrub the key over a beveled panel or seam, then across a rough joint. If both light up together, inspect the normal convention and material-specific roughness. Keep painted alloy, bare chips, pressure knit, wet lane markings and asphalt distinct. A moving bright patch without a responding surface reads as a screen overlay.
- Cast the key onto a ground receiver and verify foot contact, railing occlusion and shadow direction. Shape the shadow with light size and distance. A weak photographic emission mix can preserve the source exposure; keep enough Principled response for the light to change the image.
- Put rain in near, middle and distant bands. Catch a few streaks in the beam. Use a bounded low-density volume near a motivated light and keep air clear around the face. Anchor moving traffic lights and rippled reflections to the street.
- Keep the hero's visor steady through the camera arc. Check the scene at both extremes for sliding feet, halos, exposed holes and detached reflections. A wider change of viewpoint can use a separately projected camera angle.

## Show the construction

Keep geometry, camera, coverage and normals identical across looks. For clay, swap base color to neutral gray, suppress texture emission and preserve the raking key. For a dotted scan, distribute points on visible surfaces in object or UV space, add sparse mesh edges and drive a short emissive band across them. Keep gaps between the rider, bicycle and background open.

A breakdown can open with nine seconds of clean film, then cut to Blender at the same camera angle. Show the moving light, source and distance, normals and object IDs, material roughness, layer assembly, clay, and scan. Play the final export at display size. Toggle shadows to confirm a moving cast shadow, scrub across the cut, and verify that the highlighted edge in clay also catches light in color.
