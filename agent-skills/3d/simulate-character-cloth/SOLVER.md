# Simulation recipe

## A. Body-driven cloth

Express the body guide, collider endpoints and floor in the same world frame. Use metres and seconds. For in-place travel, add continuous estimated travel before differentiating. For a root-motion action, retain the measured root translation. Remove only the temporary offset when writing the curves. Otherwise an in-place run faces no relative air and a travelling walk can receive twice its speed.

Make a low-resolution proxy whose neighbourhood follows the fabric surface. Use sewn adjacency, with a second set of edges for bending. Preserve physical distances along the rim and hems. Place controls where the free panels split. Use a weaker guide near the tips. Give pinned vertices inverse mass zero. Keep a reference normal at each pivot.

At each substep of length h, advance free particles using velocity, gravity and drag from relative airflow. The normal component of pressure scales with `dot(relativeAir, normal) × abs(dot(relativeAir, normal))`. Use local tangents to update the normal. For each compliant constraint C with compliance α and inverse masses w:

```text
scaled = α / h²
increment = (−C − scaled × λ) / (Σ wᵢ |∇ᵢ C|² + scaled)
λ ← λ + increment
xᵢ ← xᵢ + wᵢ × increment × ∇ᵢ C
```

For an edge, C is current length minus rest length. Guard against collapsed edges and zero denominators. Reset the accumulated multipliers at the start of a substep, then retain them across iterations. Update pin positions throughout the solve. Project out of body and floor colliders and limit tangential slip at loaded contacts. Update velocity from the corrected positions. Avoid an extra unconstrained smoothing pass after collision.

Use the best local rotation of each neighbourhood to animate the detailed surface. Fit a proper rotation with positive determinant and stabilize near-flat neighbourhoods with their normal. Inspect actual triangles after reconstruction. Collision-free pivots can still leave a folded hem inside a boot.

## B. The upper scarf and wind

Ashwyrm uses five pressure shapes for the collar, five for the sash and two for the hair. The rolled edges hinge near the neck, the fronts yield outward and the rear fold responds later. Fit shape directions to the original surface using alternating local rotations and a global edge solve. Fit individual keys and their simultaneous maximum. Keep the pinned area identical in every solution.

For a damped pressure response, let K contain the squared natural frequencies on its diagonal and mild coupling between adjacent sections. Use a diagonal damping matrix D. One stable small-step update is

```text
(I + hD + h²K) v₁ = v₀ + hK (input − x₀)
x₁ = x₀ + h v₁
```

Start with the shorter folded cloth around 2.8–4.2 Hz and the longer free panels around 1.2–2.8 Hz. Measure overshoot and decay on the actor. Drive the scarf from chest acceleration and air relative to each edge. Warm repeating inputs, then store the body response on the action. Arrest any movement under the pin. A change in scale, timestep or topology requires a new fit.

Sample the independent wind field at 120 Hz. For a 12-second cycle store 1,441 rows with matching endpoints. For a 3.5-second gust use 421 rows beginning and ending at zero. Differentiate steady presets by load and windward side. Stagger neighbouring responses. Blend between presets over time. Add a bounded pulse on top of the sustained field.

For the Ashwyrm player, the embedded `ashwyrmBreeze` record contains the sample rate, per-part target names, sustained and impulse rows, and a 48 Hz exposure track per action. The first exposure channel is for the upper fold and hair, the second for the sash. Where a prop shields one part of a garment, multiply the local exposure by a separate factor for each sash mode, stored in `sashShadow`. Keep the trailing panel independent of the outer flap. Sample intermediate values as well as the maximum. A fold can pass through a collider and appear clear again at full wind. Store the created data in the scene extras after Blender export and verify it survives compression.

## C. Reversible playback

1. Before advancing or seeking the animation mixer, restore the last untouched shape values. A mixer may skip writing an unchanged channel.
2. Sample the underlying action. Read its current pressure x from each shape. Read exposure e from the **action time**, including during slow motion or scrubbing. Advance the free air clock independently so a paused pose can still show the wind.
3. Blend the sampled steady pressure s and gust g as `p = s + (1 − s)g`. Use the remaining headroom `x + (1 − x) e p` and keep the original x for restoration. Each value is between zero and one. Repeated pulses consume the remaining headroom.
4. Remove the contribution when changing models, disposing the controls or switching actions. Check the cloth settles without drift when returning to still air. Do not rebuild joints in the renderer.

## D. Check the fit

Measure pinned displacement, relative edge strain, tail speed, phase lag, recovery and ground clearance in the same pose. For the Ashwyrm surface compare the mean and 99th percentile of `abs(posedLength / referenceLength − 1)` on unique edges longer than 2 mm. Measure wind-only strain separately from body-driven deformation. Make fixed-camera comparisons under identical light.

The original build uses `loom.py`, `xpbd.cpp`, `barrier.cpp`, `fabric_modes.py`, `airflow.py`, `performance_bake.py` and `finish_coat.py` in that character's production directory. The portable GLB contains a baked performance and pressure controls. It requires a compatible player to replay the optional weather layer. A new animation or an altered costume needs fresh contact checks and a new bake.
