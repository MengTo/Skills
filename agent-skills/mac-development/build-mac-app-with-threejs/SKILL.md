---
name: build-mac-app-with-threejs
description: Build a native SwiftUI Mac app that hosts a three.js scene in a WKWebView, the way Andon (a Mac smart-home app that shows the whole home as a live 3D model) was built with Claude Code. Covers the Swift package layout (core library, app target, probe tool, tests), bundling the web engine and serving it through a custom URL scheme, a JSON bridge in both directions with a written contract, a demo dataset so the engine runs with no app and no devices, state that flows one way, rendering nothing when idle, building the .app with a script, swift test plus a headless browser check, and reusing the same engine on a website. Use when someone wants a Mac app with a 3D view, three.js or WebGL inside SwiftUI, a WKWebView bridge, "turn my web 3D scene into a Mac app", or a native shell around a web engine.
---

# Build a Mac App with three.js

SwiftUI owns the window, the state and the devices. A `WKWebView` shows the scene. The 3D engine is plain ES modules that also run in any browser. One written contract is the only thing the two sides share.

Worked example: Andon. The engine draws a cut-away house with its lights, devices, yards and time of day. The Mac app adds glass controls, presets, a menu-bar panel and real devices.

Not for: a scene that must be native (use RealityKit, SceneKit or Metal), or an iOS app (same idea, but test it on its own).

## The shape

```txt
CONTRACT.md              # home JSON, engine API, bridge messages, provider boundary
web/
  index.html  site.js    # the website: imports the same engine
  engine/
    andon-engine.js      # createHouse() and its API
    app.html             # the page the Mac app hosts; implements the bridge
    demo-home.json       # canonical demo data
    lib/  vendor/three/  textures/
mac/
  Package.swift
  Sources/AndonCore/     # models, store, providers. No SwiftUI.
  Sources/Andon/         # SwiftUI app, EngineBridge, EngineSchemeHandler
  Sources/Probe/         # command-line tool that drives real devices
  Tests/AndonCoreTests/
  scripts/build-app.sh  scripts/sync-demo-home.sh
tests/check.mjs  tests/web-check.mjs
```

## Workflow

1. **Write the contract first.** `CONTRACT.md` holds four sections: the data document, the engine's JS API, the bridge messages, and the Swift provider protocol. Later changes go in as dated, versioned sections ("v3.10", "v3.11"). Nothing is removed. Agents working in parallel read it before they edit. Rules worth copying from Andon's: the app computes the display colour (`state.rgb`) and the engine only draws it; the engine ignores kinds it doesn't know; demo values are illustrative, never product claims.
2. **Build the engine with no build step.** ES modules, three.js vendored in `vendor/three/`, an import map in each page. One entry point returns an object with methods and events:

   ```js
   import { createHouse } from './andon-engine.js';
   const house = await createHouse(el, { home, theme: 'night', quality: 'high' });
   house.updateLights([{ id, state }]);   // partial, tweened
   house.setActive(false);                // stop rendering entirely
   house.on('select', (e) => { /* report only */ });
   ```

3. **Ship demo data with the engine.** `demo-home.json` is the source of truth. `app.html` waits up to `?wait=` ms for the host's `setHome`, then fetches the demo file, and reports `ready { homeSource: 'host' | 'demo' }`. `scripts/sync-demo-home.sh` embeds the same JSON in the core library as a Swift string, so the app has the home even without the engine bundle. Result: the engine runs in a browser with no app, the app runs with no devices, and the tests need neither.
4. **Lay out the Swift package.** Shortened from Andon's `Package.swift`:

   ```swift
   // swift-tools-version: 6.2
   let package = Package(
       name: "Andon",
       platforms: [.macOS(.v14)],
       targets: [
           // Models, store, providers. No SwiftUI: device code never touches UI code.
           .target(name: "AndonCore", path: "Sources/AndonCore"),
           .executableTarget(name: "Andon", dependencies: ["AndonCore"], path: "Sources/Andon",
                             swiftSettings: [.defaultIsolation(MainActor.self)]),
           .executableTarget(name: "andon-probe", dependencies: ["AndonCore"], path: "Sources/Probe"),
           .testTarget(name: "AndonCoreTests", dependencies: ["AndonCore"], path: "Tests/AndonCoreTests"),
       ]
   )
   ```

5. **Serve the bundled engine through a custom scheme.** WebKit blocks ES module imports from `file://`. Copy `web/engine/` into `Contents/Resources/engine/` and answer `andon-engine://app/...` with a `WKURLSchemeHandler`: resolve the path, refuse anything outside the engine folder, and send the right MIME type (`text/javascript` for modules, `model/gltf-binary` for GLB, `application/wasm`). For `swift run`, let an environment variable (`ANDON_ENGINE_DIR`) point at `web/engine`.

   ```swift
   let config = WKWebViewConfiguration()
   config.setURLSchemeHandler(EngineSchemeHandler(root: engineDir), forURLScheme: "andon-engine")
   config.userContentController.add(WeakMessageHandler(self), name: "andon")   // JS to native
   let web = WKWebView(frame: .zero, configuration: config)
   web.load(URLRequest(url: URL(string: "andon-engine://app/app.html?wait=4000")!))
   ```

6. **Bridge both ways, and queue on both sides.** Native to JS: `window.andon.receive({ type, ... })`. JS to native: `window.webkit.messageHandlers.andon.postMessage({ type, ... })`, a no-op in a plain browser. `app.html` defines `receive` in `<head>` and queues messages until the engine exists:

   ```js
   // shortened from app.html
   window.andon = { _queue: [], _handle: null, receive(msg) {
     if (typeof msg === 'string') { try { msg = JSON.parse(msg); } catch (e) { return; } }
     if (window.andon._handle) window.andon._handle(msg); else window.andon._queue.push(msg);
   } };
   ```

   On the Swift side, keep an outbox until `receive` exists, then send the whole home and current state at once (`syncAll`). Deliver with `evaluateJavaScript("window.andon && window.andon.receive(\(json)); void 0;")`. Inject a user script at document start that forwards `error` and `unhandledrejection` as `log` messages, so engine errors land in the app's log.
7. **Let state flow one way.** The engine reports gestures (`select`, `move`, `adjust`, `toggle`, `place`). The app decides, updates its store, sends commands to the device provider, and pushes the result back (`updateLights`, `updateDevices`). The engine never changes state on its own. A command shows `pending` until the device reports the matching state, and `offline` after a timeout.
8. **Keep every field you don't model.** The Swift model stores unknown keys (`extra: [String: JSONValue]`) and writes them back, so the engine can add fields freely. A test re-encodes the canonical demo home and fails if any key is dropped.
9. **Render nothing when idle.** The engine draws a frame only while something changes: a tween, a drag, damping, a resize. Then it stops, not even `requestAnimationFrame` runs. The app sends `setActive(false)` when it resigns active, when the window is occluded or miniaturised, and when the menu-bar popover closes. While inactive, state calls queue and replay on resume. After `ready`, keep the engine awake 1.6 s so the first frames land.

   ```js
   // shortened from andon-engine.js
   requestRender() {
     if (!this.active || this.hidden || this.disposed) return;
     if (!this.raf) this.raf = requestAnimationFrame((t) => this._frame(t));
   }
   ```

10. **Build the .app with a script.** `mac/scripts/build-app.sh`: sync the demo home, `swift build -c release --product Andon`, assemble `Contents/MacOS` and `Contents/Resources`, write `Info.plist`, make the icon with `sips` and `iconutil`, `rsync` the engine in, then sign ad hoc and verify (`codesign --force --sign -`, `codesign --verify --strict`). For engine-only changes, `rsync` the engine into the built app and sign again.
11. **Test both sides.** `swift test` covers the store, presets, migration, colour maths and every provider against fakes. `tests/web-check.mjs` serves `web/`, opens the site and `engine/app.html` in headless Chromium, and checks: no console errors, no failed or off-site requests, the demo home boots on its own, every preset lands on every light, a room and a yard focus work, and idle draws 0 frames. `npm test` runs both. CI runs it on a macOS runner on every pull request.
12. **Reuse the engine on the website.** `site.js` imports the same `createHouse` with web options (`mode: 'view'`, `wheel: 'ctrl'`, `touchScroll: true`) and pauses it with an `IntersectionObserver` when the hero leaves the screen. `app.html` notices it isn't inside the app (no message handler, not the custom scheme) and shows a browser demo with the app's controls.

## Commands (from Andon's README)

```bash
npm start                     # serves web/ at http://localhost:8732; open /engine/app.html
npm ci && npm run setup       # Playwright's Chromium, once
npm test                      # swift test + the headless web check
ANDON_GL=gpu npm run test:web # GPU instead of SwiftShader, faster on a Mac
cd mac && scripts/sync-demo-home.sh && swift test && scripts/build-app.sh   # mac/build/Andon.app
```

## Defaults

| Item | Default |
| --- | --- |
| Toolchain | Swift 6.2 tools, macOS 14 minimum, Xcode selected with `DEVELOPER_DIR` |
| Engine | three.js r170 vendored, ES modules, import map, no bundler |
| Host wait for data | `?wait=4000` in the app, 500 ms in a browser, then the demo file |
| Idle | 0 frames; ambient loops capped at 30 fps and only while visible |
| Lights | 16 or fewer real-time lights on high, 8 on low |
| Web check | WebGL on SwiftShader by default, so a Mac and a CI runner behave the same |
| Info.plist | `NSLocalNetworkUsageDescription`, `NSBonjourServices`, ATS `NSAllowsLocalNetworking` when devices are on the LAN |

## The prompts that shaped Andon

- "less complicated but more visual, so I can edit directly into the 3D scene … with inline editing, I don't even think we need the sidebars. … It needs to be super visual." This became the house as the whole interface: floating glass, and cards anchored to lights through an `anchors` event that sends their screen positions after frames where the camera or the selection moved.
- "don't change on hover, change on click"
- "Can you give me screenshots of your progress?"

## Pitfalls

- **Modules fail from `file://`.** Serve the bundle through a custom scheme, never a file URL.
- **Early messages vanish.** Queue in `app.html` and in Swift. Hand over the full home when the receiver appears.
- **Retain cycle.** `WKUserContentController` keeps its handler strongly. Register a weak wrapper.
- **The web content process dies.** Reload in `webViewWebContentProcessDidTerminate` and resend everything.
- **Links open inside the app.** In `decidePolicyFor`, allow only your scheme and send other clicked links to `NSWorkspace`.
- **A CDN import.** The app breaks offline. Vendor three.js.
- **The decoder drops new fields.** Keep unknown keys and test the round trip.
- **Pausing throws away work.** If the engine accumulates samples while still, keep that buffer on `setActive(false)`, or every return to the app re-converges from scratch.
- **Discovery silently finds nothing.** Missing local network keys in `Info.plist`. macOS asks the user once.

## Acceptance checks

- `engine/app.html` boots the demo data in a plain browser with zero console errors.
- The app shows the same scene from its bundle, with no network.
- Every bridge message in the contract has a handler on the other side, and unknown types log a warning.
- A UI change goes through the store and comes back as `updateLights`, never directly into the page.
- `swift test` passes, including the lossless round trip of the demo data.
- The headless check reports 0 frames over 2 s once the scene settles.
- `scripts/build-app.sh` produces a signed `.app` that passes `codesign --verify --strict`.
