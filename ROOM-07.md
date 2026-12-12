# Room 07 · Five Three.js skills

I built [Room 07](https://mengto.com/) around a radio desk beside a train platform. Open a book, turn a cartridge over or watch the sign above the bed change as the train passes. These are the five techniques behind those moments.

[![Room 07 from the doorway](agent-skills/3d/build-a-cyberpunk-room/references/room.jpg)](https://mengto.com/)

### 01 · [Build the room](agent-skills/3d/build-a-cyberpunk-room/SKILL.md)

Start at the doorway. Place a warm service light opposite the cool platform window, then plan a route to the desk. The [picking example](agent-skills/3d/build-a-cyberpunk-room/scripts/pick.mjs) keeps a click on a book from opening a door behind it.

| 02 · [Make the books readable](agent-skills/3d/build-readable-3d-books/SKILL.md) | 03 · [Inspect a game cartridge](agent-skills/3d/inspect-game-cartridges/SKILL.md) |
| --- | --- |
| [![A spread from the 3D book](agent-skills/3d/build-readable-3d-books/references/books.jpg)](agent-skills/3d/build-readable-3d-books/SKILL.md) | [![The gold cartridge turning in the light](agent-skills/3d/inspect-game-cartridges/references/cartridge.jpg)](agent-skills/3d/inspect-game-cartridges/SKILL.md) |
| Pin the page at the gutter and turn it without stretching the print. [Page geometry](agent-skills/3d/build-readable-3d-books/scripts/turn-leaf.mjs) | Lift a case off the shelf, rotate it through 360° and set it back in its slot. [Drag controls](agent-skills/3d/inspect-game-cartridges/scripts/inspect.mjs) |
| **04 · [Model retro consoles](agent-skills/3d/model-retro-consoles/SKILL.md)** | **05 · [Animate the sign above the bed](agent-skills/3d/animate-a-station-sign/SKILL.md)** |
| [![Two vintage consoles and a CRT desktop](agent-skills/3d/model-retro-consoles/references/hardware.jpg)](agent-skills/3d/model-retro-consoles/SKILL.md) | [![The glowing lightbox displaying Tokyo weather](agent-skills/3d/animate-a-station-sign/references/sign.jpg)](agent-skills/3d/animate-a-station-sign/SKILL.md) |
| Age the plastic around the controls and hang cables from their sockets. [Wear and cable geometry](agent-skills/3d/model-retro-consoles/scripts/hardware.mjs) | Switch from Japanese lettering to weather and air quality without blanking the lights. [Caption timing](agent-skills/3d/animate-a-station-sign/scripts/sign.mjs) |

## Use the skills

Open any skill above and give its instructions to your coding agent. Or install all five together from your project directory.

```sh
npx skills add MengTo/Skills --skill build-a-cyberpunk-room build-readable-3d-books inspect-game-cartridges model-retro-consoles animate-a-station-sign
```

Try one small scene first.

> Build a night train compartment in Three.js. Frame the desk from the doorway. Let me pick up a book, turn a page and put it back. Keep the window reflection moving across the cartridge when I rotate it. Check that I can use every interaction with a keyboard or touchscreen.
