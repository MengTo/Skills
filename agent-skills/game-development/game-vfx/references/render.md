# Put light and matter in the same scene

Start with one cast against the level as shipped. At the ordinary camera distance, measure the apparent width of a hand, a boot and a shield. Match the spell to those units. The width a shader author likes in a close-up can vanish against stone or consume an entire enemy when the camera moves.

## Establish the pass order

1. Inspect renderer version, working space, output transform, HDR target, postprocessing, MSAA, depth format, camera type, near and far, device pixel ratio and UI composition. Reproduce the existing frame with effects disabled. Tag color textures for the actual input transfer function. Treat masks, noise, normals and depth as data. Light and add in linear space. Apply the display transform exactly once.
2. Draw opaque world and silhouettes. Make depth available to soft particles with a resolved texture or a separate pass. Avoid sampling a render target while writing to it. Give cutout leaves a depth path consistent with their visible shape. Decide how water, glass, ice and mist intersect before relying on transparent sorting. Keep HUD outside postprocessing.
3. Anchor scars, frost rims and puddle masks to the receiver. Offset a small physical distance or use polygon offset. Match support layer, normal and local transform on a moving deck. Clip against ledges. A decal swimming during orbit is often a coordinate or depth problem.
4. Render opaque fragments or a masked core when they should occlude. Render translucent vapor back to front with depth testing and depth writing off. Choose straight or premultiplied alpha for the entire asset pipeline. With premultiplied RGB use source One, destination OneMinusSrcAlpha. For straight RGB use SrcAlpha and OneMinusSrcAlpha. Check fringes over white and black. Draw emitted light additively in the HDR pass. A cloud also needs absorption to remain visible against sunlight.
5. Use local spill on a few receivers. Optionally extract a thin bloom source, downsample and composite before the final display transform. Verify tone mapping once with bloom off. If the silhouette only exists with bloom on, repair the core. Keep labels, health bars and ability state unchanged.

## World width and soft intersection

For an orthographic camera, metres per drawing-buffer pixel are `(top - bottom) / (zoom * bufferHeight)`. In perspective at positive view distance `z` use `2*z*tan(verticalFov/2) / (zoom * bufferHeight)` for an unzoomed vertical field angle in radians. For custom frusta project both endpoints or use `2*z/(projection[1][1]*bufferHeight)` for a standard perspective matrix. Keep physical widths at contact. Add a minimum antialiased line footprint to fine details if required. Validate at each pixel ratio.

For a ribbon compute one tangent from adjacent points, cross with the direction toward the eye and normalize. If the vectors nearly coincide, transport the previous side onto the new tangent plane or pick the least parallel axis. Flip the side when its dot product with the old side is negative. Trim excessive miters at sharp bends. Split at teleports. Use the same view direction at every vertex in orthographic mode.

A depth fade compares distances in the same units. Here is a fragment for conventional WebGL depth, standard finite perspective or orthographic projections, and a depth texture from the same viewport. `vViewZ` is the particle's camera-space z, negative in front of the eye. For reversed, logarithmic, oblique or packed depth use that engine's matching reconstruction. For a sub-viewport include its origin in the UV conversion.

```glsl
float distanceFromDepth(float d, float n, float f, bool ortho) {
    return ortho ? mix(n, f, d) : (n*f) / (f - d*(f-n));
}
float sceneZ = distanceFromDepth(texture(uDepth, uv).r, nearZ, farZ, ortho);
float gap = sceneZ - (-vViewZ);
float edge = smoothstep(0.0, max(0.001, fadeMeters), gap);
```

Multiply opacity by `edge`, and multiply premultiplied color by the same factor. Start near 4–12 cm for small spray and 20–50 cm for broad mist. Check the sign by moving a card through one fixed cube. No depth texture available? Shorten billboards, fit small patches to the support and favor world-space geometry over screen-sized smoke.

## Tune exposure by evidence

- Lock exposure across a matched cast. Set the material colors under normal light first. Compare dark stone, polished puddle, pale bone, green leaves and white cloth. Sample a crop of the target and a crop of nearby scenery before, during and after the peak.
- Brightness should travel from hand to receiver. Use a short attack, a fast initial fall and a weaker tail. Transfer a scarce light slot to the strongest visible contact with hysteresis. A dim reflection can linger after the filament disappears. Avoid one point light per spark, full-scene exposure pulses and bloom that spills through the ceiling.
- To diagnose clipping, inspect linear values before the output curve and compare normal-size frames after it. Mark connected regions where all channels approach white. A narrow core can clip. An entire shield, face or stair washed out for multiple frames calls for less spill, reduced emission or a smaller pass. Keep warnings distinct in grayscale and preserve audio or shape cues. Avoid rapid high-contrast flashes.
- In rain, use the same direction and wind time for smoke, sparks and runoff. A gust moves fine particles more than the bolt core. Vary roughness near the wetted area and restore it on dry-down. Fade airborne trails under covered structures. Tie a reflection to the actual surface.

## Measure the expensive part

Run the identical fight with each layer individually disabled. Record CPU and GPU separately where supported. Avoid a forced readback every frame. At 60 Hz the whole frame has 16.67 ms. A world consuming 13 ms at p95 has very little headroom. Measure the combined frame directly. Percentiles of independent passes do not add reliably.

| Symptom | Isolate | Repair and measure again |
| --- | --- | --- |
| Cost tracks screen coverage | Lower particle target resolution, leave geometry fixed | Tighten cards, cap overlap, halve low-frequency fog resolution and depth-aware upsample |
| Cost tracks number of impacts | Disable draw, retain simulation | Pool allocation, batch per material, use a spatial query, stagger cosmetic work |
| Only first cast stutters | Measure first load, shader compilation, decode and audio unlock | Warm common variants before entry, retain buffers, prime only after gesture as required |
| Cost grows after travel | Log renderer memory, scene children and live timers before and after several round trips | Stop emitters, remove callbacks, reclaim instances, then dispose last-owner resources |
| Bright squares linger | Disable atlas mipmaps for diagnosis, inspect raw frames | Pad each tile at every mip, correct alpha, reset UV frame and opacity when reusing a slot |

Allocate fixed-capacity geometry once. Reset every reused field including previous position, emitter id, color, start time, opacity, frame and parent. On spawn failure keep the gameplay hit and minimal confirmation. Skip decorative trails first. Never reclaim an in-flight telegraph to make room for sparks. In three.js, mark changed buffers or instance attributes dirty and maintain a conservative animated bound. Dispose unique geometry, textures, materials and render targets at teardown. Keep references to shared resources until the last owner leaves.

## Reduced motion and low power

Keep timing, target, safe lane, secondary victims and exhausted state visible. Swap camera kicks for a contact pose, transient full-field flashes for a local mark, turbulent haze for a bounded contour and dense debris for two weight cues. Respect blood and sound settings separately. Keep one legible outline in every mode. Verify the same target ids, damage values and recovery times with quality toggled in the middle of an effect.
