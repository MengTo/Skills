---
name: build-a-cyberpunk-room
description: Build a compact, explorable cyberpunk room in Three.js with practical lighting, a lived-in workbench, a moving exterior and walk-up interactions.
---

# Build a cyberpunk room

Choose a resident, a task they perform at the desk, and something happening outside. A night radio operator suggests a receiver, a repair in progress and a passing commuter train. Use those details to decide which objects earn space in the first view.

## Block the camera and the route together

Work in metres. Place an eye at standing height in the threshold. Compose that view with a near object framing one side, a clear midground destination and a recognizable far wall. Block the door swing or sliding pocket, the aisle, and a chair pulled slightly off-axis. Walk the route from landing to desk before adding trim. Keep the seated eye, laptop screen normal and chair footprint in the same coordinate system so using the chair lands the visitor facing the screen.

## Light the work, then dress it

Pick a practical source for each pool of light. A cool window can rake across the desk while a warm service tube grazes the back wall. Build emitter geometry, light falloff and occluding louvers together. If a sign glows, inspect the nearby panel at grazing incidence. If a train crosses the window, drive its passage, reflected highlights and sound from the same clock.

Use an identifiable material at each distance. Fold sheet metal around the worktop lip, expose primer where a wrist rubs the enamel, and run loom or cable to equipment that needs power. Inspect one glossy ceramic object, one painted panel and one textile near the camera. Put distinct roughness and microrelief on each. Reserve high-resolution scans for close views.

## Make the room playable

Use a common interaction target for a mesh and its action label. Support walking, looking, sitting and backing out of each inspection. Keep the native pointer usable while the room loads. Unlock scene input after the first completed room frame. A real loading stage can move a small receiver needle while the GPU prepares the scene.

Measure a fresh visit from navigation to the first camera movement. Measure frame times at the threshold, desk and back corner during an exterior pass. Time geometry creation, texture decoding, shader compilation and first draw separately. Reuse static lighting and reflection captures where the pose is fixed. Rebuild captures when the lighting or room layout changes. Turn the camera during verification to catch reflection seams, clipping and furniture that blocks the return path.
