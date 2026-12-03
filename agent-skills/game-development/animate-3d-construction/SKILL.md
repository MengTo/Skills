---
name: animate-3d-construction
description: Animate the assembly of placeable structures and upgrades in a 3D game. Use for construction sequences, scaffolding, staged mesh reveals and time-lapses that must finish in the exact playable model state.
license: MIT
---

# 3D build animation

Choose the piece that visibly supports the next one. For a timber house, seat the foundation, stand the posts, connect the beams, fill the walls and lay the roof. For a small bridge, seat the abutments and span the gap with beams before laying the deck. Stage the sequence from the actual gameplay camera so the order is readable.

### Pick the reveal method from the asset

For a model with named parts, group meshes by assembly stage and animate each group in its local frame. A post can settle into a socket, while a roof panel can slide along the rafters. Keep the part’s final authored transform as the source of truth.

For merged, indexed geometry, group complete triangles by construction stage. Within a stage, use a local height or distance along the build to order the reveal. Precompute cumulative index counts once and advance the visible draw range. Preserve material groups and clone shared geometry before changing its index or range. For an instanced row of roof tiles, reveal instances in laying order.

### Make progress reversible

Drive every stage from one normalized build clock. Seeking directly to a given time should produce the same arrangement as playing to it. Play impact sounds only when time crosses a placement marker in forward playback. Keep scaffolding and dust temporary, and remove them when construction finishes or is canceled. On upgrade, retain the existing structure until the replacement pieces seat.

### Verify the handoff

Pause at a quarter, halfway and one frame before completion. Look for floating roof sections or beams that pass through a wall. Compare the final frame with a normally loaded completed building, including shadows, picking and its walkable entrance. Repeat at a different frame rate, with reduced motion and after an interrupted build. In a time-lapse, speed up the construction clock while preserving the dependency order.
