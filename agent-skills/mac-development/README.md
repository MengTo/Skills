# Mac development

Three skills from Andon, my Mac smart-home app. It shows the whole home as a live 3D model: a three.js "dollhouse" engine inside a SwiftUI app, built with Claude Code. One real device is wired: a HomePod mini over AirPlay, through the open-source pyatv project. Philips Hue is in the code too, tested against a mocked bridge.

These skills teach how it was actually done. They work for any app. Andon is the worked example.

## Choose the right skill

| Need | Start with |
| --- | --- |
| A native Mac app with a three.js or WebGL scene inside: Swift package layout, the WKWebView bridge, a written contract, demo data, idle rendering, the build script, tests on both sides, the same engine on a website | [Build a Mac App with three.js](build-mac-app-with-threejs/SKILL.md) |
| Control a real device or read how an app talks to its hardware: observe first, documented and open-source paths, a probe, a helper process, simulated devices, hardware checks, the legal line | [Reverse Engineer Devices and Apps](reverse-engineer-devices-and-apps/SKILL.md) |
| Push a three.js scene toward a realism score: a scorecard per part, target pictures, before/after rounds, blind judges, Blender and Poly Haven assets, progressive refinement, a frame budget, when to stop | [3D Realism with Dream Loop](3d-realism-with-dream-loop/SKILL.md) |

## Order

1. **Build the app first.** Write the contract, get the engine running on demo data in a browser, then host it in the Mac app. Everything else plugs into this shape.
2. **Then the devices.** Probe each device from the command line before it touches the app. Keep a simulated provider behind the same interface, so the app and the tests never need hardware.
3. **Then the realism.** Score the 3D once it works end to end. Change one part per round and keep the idle frame count at zero.

You can run 2 and 3 in parallel once the contract exists. They touch different files.

## Use a skill

Give your coding agent the linked `SKILL.md` and describe your app. For example: "Use build-mac-app-with-threejs to turn my three.js room viewer into a SwiftUI Mac app. Write the contract first, keep a demo room so the page runs on its own, and add a headless check that the scene draws 0 frames when idle."

## The prompts from the Andon film

- "less complicated but more visual, so I can edit directly into the 3D scene … with inline editing, I don't even think we need the sidebars. … It needs to be super visual."
- "make everything 8 out of 10 in terms of quality and realism."
- "improve backyard, front yard until 8 out of 10. Every part of them."
- "don't change on hover, change on click"
- "Can you give me the before and after shots, so that I can review how things have changed?"
