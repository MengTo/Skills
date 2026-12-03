---
name: texture-3d-game-landscapes
description: Texture navigable 3D landscapes with grounded transitions between meadow, gravel, rock, water margins and snow. Use when terrain tiles repeat visibly, biome edges look painted on or shader and gameplay terrain drift apart.
license: MIT
---

# 3D landscape textures

Define the physical reason for each surface. Use terrain height relative to the waterline for the wet bank, slope for exposed rock, traffic for the path and exposure for snow retention. Sample these from the same terrain coordinates used by movement, water and placement.

### Separate three scales of detail

- At town scale, lay out large patches of color and material. The riverbank should follow the river when viewed from across the valley.
- At building scale, break up boundaries using low-frequency variation fixed in world space. Keep the core of the path continuous so it still reads from the gameplay camera.
- At foot scale, add grain, small stones and restrained normal or roughness variation. Filter detail that becomes finer than a pixel at the current zoom.

For a shoreline, compute signed vertical distance from the local water surface, or distance to the bank if that is available. Blend from wet silt through exposed gravel to drier grass across overlapping bands. Disturb the edges slightly with spatial noise. Keep the waterline itself tied to the water surface. Use a slope-aware mapping such as triplanar projection on steep banks when a horizontal texture stretches.

### Let weather change the material

Darken wet earth and adjust its roughness. Accumulate snow on upward-facing, exposed patches, with thinner cover on traveled paths. Use a persistent coverage value so a weather change can stop the falling flakes while snow stays on the ground.

### Check the terrain at both distances

Orbit a shoreline at low sun, then zoom out until paths are only a few pixels wide. Check for repeated tile outlines, sparkling gravel and grass on steep rock. Reload the site and pan across chunk boundaries. Patch positions and texel scale should stay stable.
