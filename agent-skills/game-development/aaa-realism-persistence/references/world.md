# Alderford field guide

Use the examples as starting hypotheses. Match the user's own scale, style, exposure and performance target. The same waterfall can look convincing from shore and paper-thin when the camera turns. Judge the route in both directions.

## Keep the path and the next threat visible

1. Record the player's projected head, feet and weapon, the next bend and the feet, crown and active reach of each imminent attacker. Draw the actual HUD rectangles, including temporary boss bars, prompts and menus. Keep coordinates consistent. For normalized device coordinates `(x,y)`, top-left pixel position is `((x+1)W/2, (1-y)H/2)`.
2. Separate camera position from framing. An orthographic window can shift without rotating the lens or running the physical camera through an arch. Preserve the approved elevation, world scale and manual orbit. Project a point one to two travel seconds along the route. Start around 3.7 m on a walking path and shorten at a wall, turn or doorway. Retain heading through a brief backstep or a swing that only turns the torso.
3. For a projected interval `[a,b]` and safe interval `[L,R]` the legal translation is `[L-a,R-b]`. Intersect the player's range with the most urgent threats. When there is no intersection, prioritize the hero, imminent impact and escape lane. Give distant patrols progressively less influence. If the attack still cannot be seen, reconsider the encounter approach, controlled zoom or cue. Always test a small screen.
4. Smooth the desired offset with `1-exp(-k*dt)`. Begin near `k=5.5` per second. Snap on a true cut or teleport. Blend both sides of a doorway toward the same projected foot position and size. Invert the final projection for picking. Recheck aim, movement and reflections after any projection change.
5. If the actor is inside the safe area yet invisible, inspect depth. For foreground scenery use short, soft openings limited to the intersecting geometry. For a tall opponent, compare a tight cropped depth pass of the posed hero with ordinary scene depth. Reveal only the covered edges with a restrained warm rim. Test side-by-side, full overlap, separation, winding up, freezing and falling. An obstruction mask left on after separation is a failure.

## Make illumination explain the scene

- Begin with a neutral sphere, rough gray card and a polished reference at player height. Check that the key direction, cast shadows, reflection direction, indirect color and fog agree. Remove the probes. Lock exposure while comparing. Check the character against a bright opening and against a dark wall.
- Separate foreground framing, playable middle distance and distant landmark using light direction, value and detail. Let the darkest approach frame an illuminated destination. Keep faces, attack paths and footfalls above the local noise. In grayscale, the weapon arc should still read past a lantern.
- Find lifted or detached contacts in shadow-only and depth views. Fit shadow bounds to the true receiver, tune bias at a grazing angle and add small contact patches only at measured support points. Tie heel and toe occlusion to the loaded foot. A large soft ellipse beneath a leaping actor suggests the wrong height.
- Compare flat albedo, normal, roughness, reflection, direct and indirect passes. Correct color conversions, normal orientation, tangent conventions and texel scale before adding effects. Give iron an environment to reflect, roughness variation and a bevel catching light. Keep wood grain along the structure and worn edges where hands, boots and ropes rub. Place grime in recesses and shelter wetness under eaves.
- Compare the strongest light with and without volumetrics and bloom. Narrow scattering to a believable opening. Reduce fog where it covers an incoming attack. Test a camera inside a shaft, a bright rear opening, rain at night and a clear sky. Check for halos across depth discontinuities.

## Water, crossings and boats

Build water in scales. Set the flow direction and bank height first. Layer long surface movement, shorter wind ripples and small contact events. Match the reflected horizon and vary absorption by depth. Distort reflection and transmission from related normals. A refracted object must stay under the correct bank. Clip sampling where it would pull dry land across the surface. Fade edge reflections to a plausible environment.

At a waterfall, keep the crest attached to the ledge, accelerate falling strands, thin the sheet, break the lower edge and place foam, mist, impact ripples and a localized low roar at the actual pool. Put drifting material downstream. A standing wave near a rock has a different cause than moving foam. Check from both banks and one low camera.

Use one authoritative surface for foot contact, particles, gameplay status and sound. A bridge stays distinct from the stream below. Emit a short splash on entry and a falling ring at the foot. Let droplets move outward while the wet footprint stays attached to the receiver. Check a hero stopping midstream, a corpse landing on the edge and a spell crossing two heights.

Give the ferry a working hull silhouette first. Establish draft, freeboard, curved planking, gunwale thickness, ribs and benches. Grounds for small details include a cleat where a rope terminates, a worn oarlock with a supported oar, a weighted basket and a raised lantern bracket. Constrain a moored hull with a slack line. Sample the surface near bow, stern and both sides, then ease pitch, roll and heave with different bounded responses. Move cargo and lamp with the boat. Keep mooring ends on their true parents and test the extremes of travel. Check submerged sides, contact shadow, reflection and a quiet wake from game distance.

## Foliage and weather in motion

Place trees by function. A large trunk frames the road, a leaning middle branch leads to a gate and distant foliage encloses the skyline. Vary species by water, slope, soil and light. Blend roots into actual terrain and break the horizon with a few grouped shapes. Check for mirrored leaf clumps, identical silhouettes and empty undersides from the return route.

Share a world wind vector and slow gust field. Keep roots pinned. Bend trunks slightly, delay limbs and flutter leaf tips at higher frequencies. Derive phase from persistent world or instance coordinates. Apply compatible deformation in shadow and depth passes. Check for a detached shadow, synchronized bouncing, transparent halos and LOD pops on slow pans.

Use one rainfall state for sky, airborne streaks, splash hits, soil, fabric, leaf motion, runoff, fog and the sound bed. Include shelter and delayed drying. Move drops in world space. Vary exposure-scaled streak length and density by distance. Suppress impacts in covered zones. Catch water on the roof before the floor and drain at the lower edge. Test movement under a gate, stopping in a doorway and walking out. Droplets should not stick to the camera unless the art direction explicitly calls for a lens effect.

## Keep the scene playable

Listen on ordinary speakers with music low, then at the intended mix. Match tell, foot, impact, splash and tail to separate events. Duck a competing bed only around the relevant cue. Test both headphones and mono. Verify that a heavy creature sounds distinct from a human, that falling gear settles after the body and that water becomes quieter inside shelter.

Run the route once without attacking, once with one repeated action and once with deliberate counters. If every approach yields the same result, inspect anticipation, tracking cutoff, recovery and available space before adding health. Preserve the user's balance goals. Check exits, re-entry, a legitimate failure, a recovery and a real successful run with ordinary resources.
