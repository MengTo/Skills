# Ashwyrm fitting record

The same sequence works for a different body. Change the measurements and the list of parts for the new design.

## Reference set

The accepted build used 66 separate images. Fifteen visible parts and the registration figure had four views each. Brooch and clasp used one view each. Seventeen visible masters became 23 skinned objects. The registration figure is the eighteenth generation.

| Source | Result in the character | Fit check |
| --- | --- | --- |
| Head, Hair | Head, Hair | Centre using eyes, ears, crown and jaw. Hide the throat boundary under the collar. Preserve separate blink and fringe motion. |
| Doublet, Scarf | Doublet, Scarf | Set shoulder width before closing armholes. Let the raised neck turn without towing both shoulders. |
| Wyrm, Scales | Wyrm, Scales, Scales.R | Keep the asymmetrical crest. A trimmed mirrored underplate fills its opposite gap. |
| Brooch, Clasp | Brooch, Clasp | Keep the chest pin rigid and let the waist fastening follow a local fit to the belt. |
| Sleeve, Bracer, Glove | Three L/R pairs | Test both wrists, hands open, both elbows bent and a low-angle view under the lifted arm. |
| Trousers, Sash | Trousers, Sash | Preserve a continuous inseam. Inspect the covered surface separately while sitting and rolling. |
| Greave, Boot | Two L/R pairs | Match each ankle, sole, heel and forefoot. Check joint centres in profile. |
| Cinder, Ember | Two separate authored accessories | Preserve attachment transforms. Test visibility changes, closed gloves and the hands-free actions. |

The accepted fitted version contains 1,820,338 triangles, 239 deform and secondary joints and 51 referenced 4096 × 4096 textures. These are comparison values for this version. A different character can use a different budget.

## Construction order

1. **Set the frame.** Use Z up and face −Y in Blender. Convert once at the glTF boundary. Align the planted soles to a level plane. Measure centre line, crotch height, shoulder span, wrist and ankle centres, eye height, ear line and crown. Fit the native armature to a proportion guide before transferring action rotations.
2. **Check the silhouette.** Keep the original face. Place hair using the scalp and temples. Match the back of the skull in profile, then inspect the neck when looking up and down. Solve a high collar by fitting its inner edge. Avoid distorting the jaw to hide a seam.
3. **Make the second side.** Mirror in bind space. Apply the transform once. Reverse winding if handedness changes and fix tangent sign. Rebind to the other side's joints. Check lace and fastener asymmetry before accepting the mirror.
4. **Close openings from within.** At the shoulder, extend a patch from the original sleeve into the opening with the same UVs and material. Weight its perimeter toward the chest and blend the middle toward the lifting arm. Ashwyrm's two patches added 4,934 triangles each. Inspect the underside at Dodge roll frame 21.5. Keep hard plates rigid on their attachment frames.
5. **Preserve the seat.** On the trouser panel, share weights between the pelvis, upper legs and intermediate twist controls around the hip creases. Reduce weight from the opposite leg below the fork. Weld coincident vertices for the solve and write the same weights back across UV charts. Use neutral, loaded, seated, supine, pivot and recovery poses in the same fit. Reject any change that opens the seam in a different take.
6. **Test the dressed surface.** The contact plane comes from the lowest point on the posed sole or glove. A correct ankle joint does not guarantee a planted heel. Test the material itself for slide. Match a close frontal view, a profile and a foreshortened view before sign-off.

## When the production scripts are available

Resolve scripts relative to the character project's `Production/Tripo assembly/Ashwyrm` directory. Use its README for the pinned dependencies and command arguments. Preserve the master folder and use a scratch output per stage.

| Stage | Where to inspect | Stop if |
| --- | --- | --- |
| Master and working copies | `masters.mjs`, `retopology.mjs`, `lineage.py` | A working part cannot be traced to its master or its UVs have shifted. |
| Placement and shoulders | `tailoring.py`, `armholes.py`, `seam_proof.py` | The shoulder opens, a plate follows the wrong bone or the guide is visible. |
| Dressed performance | `grip_bake.py`, `performance_bake.py`, `finish_coat.py` | An approved shape or action is missing, a closure slips, or a keyed support is broken. |
| Posing | `posing.py`, `articulation.py` | Enabling the controls changes the neutral silhouette or moving a control affects the wrong side. |
| Delivery | `export.py`, `delivery.py`, `roundtrip.py`, `preview-check.mjs` | A cut loses a curve, a texture changes unexpectedly or rendering relies on a browser-side joint fix. |
