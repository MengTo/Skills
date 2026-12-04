---
name: light-photorealistic-threejs-sets
description: Bring a Three.js film set toward photographic realism through scale, geometry, material wear, grounding and lighting. Use when props or background surfaces look synthetic in the final camera.
---

# Light and finish photorealistic 3D sets

Pick a representative film frame, then name the first physical detail that breaks the illusion. Keep a locked-camera baseline. Fix silhouette and support first, material response second, and signs of use third. This order matters when a tiny chair leg or a blank wall takes up only a few dozen pixels in the export.

## Work from construction and use

- **Scale and joints.** Establish one known dimension such as seat height or tube diameter. Trace each leg to its attachment under the seat. Give tubular metal a continuous bend, a weld or fastener where it joins, plausible wall thickness at exposed ends, and a rubber foot where it meets the floor. Check that each visible foot actually bears weight.
- **Material response.** Start with one broad light source that can reflect along the tube. Tune the highlight's width with roughness. Bare metal, chipped paint revealing metal, and a rubber foot require different metalness and roughness. Look at the result from the final camera before increasing texture resolution.
- **Wear.** Put abrasion where objects meet. Hands polish the top of an armrest, feet scuff the outer chair legs, and dust gathers in protected seams. Give those masks separate scales and vary them across adjacent chairs. Inspect the normal and roughness passes individually if grime looks painted on.
- **Walls and light.** Define the plane and paint finish first. Add restrained plaster variation, a reveal at adjoining panels, and localized wear near fixtures. Let real occluders and bounced light explain the darker upper corners. On a neutral wall, large tonal changes should have a cause you can point to.
- **Render and finish.** Assign color textures their authored color space and keep roughness, normal and metalness maps as data. Set exposure using a neutral diffuse surface before grading. If contact shadows look heavy, inspect light size, shadow bias and actual separation at the feet.

For the final check, capture the locked frame plus a short move through the shot. Look for a highlight traveling around the curved leg, contact that stays put through the move, and repeated scratches or crawling wall grain. Judge background wear against the foreground action at delivery size. Keep the variation that survives the encode and supports the scene.
