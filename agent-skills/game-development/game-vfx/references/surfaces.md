# A puddle has a height, boundary and lifetime

## Recreate the bridge experiment

Place a flat stone approach, an arched deck, a narrow break in the wet strip and a river below. Put two grounded creatures on connected wet samples, a third across the break, a flying creature overhead and another actor underneath. Strike one grounded target. Draw the visited contour and chosen routes in a debug pass. The connected pair should react. The other three stay mobile. Change just one thing at a time.

[Run the example](../scripts/water.mjs) with `node scripts/water.mjs`. Import `conduct` from [field.mjs](../scripts/field.mjs) in a browser or game. It returns world-space paths from a small graph. Each cell supplies a stable support layer, center XYZ, directed neighbor links, material and expiry in simulation seconds. Each actor supplies live status, support state and zero or more actual foot cell IDs. The caller has already checked line of sight, factions, immunities and direct hit validity.

### Adapt the search

- Derive a support key from a collision receiver and walkable region. Two decks can share horizontal coordinates. Store a layer for each and link separate surfaces only across an authored physical connection. At a seam between meshes on the same deck, weld by support identity, elevation and normal tolerance.
- Start with 10–20 cm samples for a human-scale puddle. Probe corners as well as center. Subdivide where material, height or ownership changes. Use the gameplay surface, including stair treads and bridge curvature. A wet-looking shader and a conductive pool are separate inputs.
- Use four-neighbor links initially. Reject edges crossing a wall, a hole or a region boundary. Allow a diagonal only if both adjacent orthogonal routes exist. On a ramp constrain slope along the edge. On steps use a measured maximum riser. The sample uses a 22 cm step and 5 m path budget.
- Snapshot the support and reaction state at contact. Resolve an eligible direct hit on dry ground if allowed. Seed conduction from the actual wet contact. If the direct hit is airborne, decide separately whether a ground discharge also exists. An actor touching three cells still takes one hit.
- Return predecessor chains so arcs follow the real bend. Smooth the rendered polyline only inside the visited region. Offset ribbons a few millimeters along local normals. For the last segment trace from the planted foot or leg toward the moving torso. Reserve a short secondary fork for the far leg or weapon.
- The sample sorts a small frontier to keep the algorithm inspectable. In dense production fields cache neighbor indices, use a heap or fixed-cost queue, bound the domain before casting and profile maximum connected area. Exhausting a visual budget may shorten filaments. It cannot delete a victim from simulation. A visit-budget error in this example is a development failure.
- Snapshot instance color, seed and remaining life separately from the surface mesh. Rebuild the contour only when topology changes. On renderer recovery reconstruct active state from authoritative simulation times.

### Resolve reactions before drawing them

Write the table for your game. Below is an example inspired by Alderford. Use stable order within a tick, including simultaneous spells. Keep changes in a pending buffer, then apply once. Only the owning reaction consumes material or schedules a new pulse.

| Incoming effect | Existing state | What changes | Visible evidence |
| --- | --- | --- | --- |
| Water | dry support | creates a connected patch until expiry | advancing edge, reflected sky, darkened porous margin |
| Lightning | ground water | one direct or conducted hit per eligible actor | surface branches to feet, limbs lock, brief light |
| Lightning | ice, dry stone or separated patch | only an independently valid direct hit | grounded strike with no conducting fork |
| Frost | water | freezes supported area and changes traction | crystals spread to the same edge, traveling reflection stops |
| Cinder | ice or water | melt or evaporate according to local rule | shrinking boundary, lifted steam, changed footsteps |
| Cinder | volatile poison | consume the affected pocket and resolve a single blast | low flash, outward displacement, smoke and spent center |
| Force | brittle ice | break the exposed region if authored | contact-centered cracks and pieces constrained to the plane |
| Expiry or room change | temporary surface | release or serialize remaining time as specified | transition back to the actual floor, correct traction and sound |

A strong status may outlast its visible discharge. In the road encounter, the water shock lasts 120 simulation seconds. The main arcs last at most two seconds. A locked stance and faint localized activity carry the rest. Keep the project rule for refreshing a status. When moving between rooms store expiry according to the chosen world or room clock. Restoring a save must not deal the first hit again.

### Make the edge trustworthy

For a small rounded patch, sample signed distance in the support tangent plane and clip against the receiver mask. For intersecting pools use a shared density or signed-distance field, rebuild a contour with marching squares and resolve saddle cases consistently. Project every boundary vertex onto its support. Split at treads and ledges. Reject a sample whose nearest surface is on another floor. Keep the collidable wet edge within one sample of the visible edge, then tighten where a foot can straddle it.

Use separate contributions for darkening, roughness, reflecting bright sources and moving normals. Let the original stone remain visible. Decrease apparent ripple amplitude at grazing distance to avoid temporal shimmer. If a decal rolls into the river below, inspect support IDs and depth before changing its polygon offset.

### Probes that catch convincing mistakes

1. Two actors 10 cm apart on opposite sides of a lip. Move the lip through the allowed step threshold.
2. Two far-apart feet connected by a long winding stream. Compare path distance with straight-line distance.
3. Exact expiry at impact, one tick before, one tick after. Use a half-open active interval.
4. A grounded actor jumps just before discharge. A flying enemy lands just after it. Test direct and indirect strikes separately.
5. A bridge over water, a doorway and a moving platform. Save, reload and repeat from both sides.
6. Many casts with individual particles disabled. Compare the ordered list of damage keys and final health with the full presentation.
