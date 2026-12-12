---
name: model-retro-consoles
description: Model a display of vintage consoles, wired controllers and a beige CRT computer in Three.js. Use for close inspection of molded plastic, readable hardware labels and believable shelf contact.
---

# Model retro consoles

![The two shelves in Room 07](references/hardware.jpg)

The controller tells you which console is which before you can read a label. Block the silhouettes from the visitor's eye level, then step forward to judge the details.

## Fit the hardware

- Work in local millimeters under one group scaled by 0.001 in a meter scene. Leave space behind each housing for plugs and a bend in the cord. Start with a rail, shelf boards and a back panel.
- Give the front loader a dark lower pan, a hinged flap with a finger lip, a vertical vent stripe and two inset sockets. For the top loader, step the upper shell in from the base, raise the cartridge slot and flank it with two paddle switches.
- Hang a rectangular pad and a rounded pad separately. Make each D-pad a single cross with a concave center. Recess the buttons into a darker well. Route each cord through a strain relief, under its own weight and back to a visible anchor.
- Stand the CRT on a swivel foot. Loft rounded rectangles from the outer bezel through a sloping return to a dark gasket. Bow the glass slightly. Paint the desktop on an emissive screen behind it, with reflections on the glass. Give the tower a drive tray, eject button, ventilation slots and recessed status display.

## Age the surfaces at different rates

Project one 220 mm swatch across each housing in local coordinates. Pack grain, pale scratches and trapped dirt in separate channels. Keep the shell ivory on exposed faces, neutral below the lip and darker at the split. Brighten and smooth thumb contact areas. Use [the finish and cord helpers](scripts/hardware.mjs) to reproduce the roughness response and cable sag. Pass normalized mask values.

Use a single 1024 px atlas for legends, drive marks and keys. Leave padding for mipmaps. Place letters on the surface that carries them. Check the nameplate from slightly above and below to catch gaps and clipping. Keep the display and the power LED independent of the label material.

## Check from the doorway and at arm's length

Turn off labels and verify that the two consoles still read differently. Look along the shelf for floating feet, light leaks and wires passing through the boards. Put narrow contact shadows under the feet and a soft one behind the cases. Instance repeated keys, pins and vent slats. Check the shelf in cool window light and warm lamplight.
