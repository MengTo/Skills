---
name: reverse-engineer-devices-and-apps
description: Find out how a real device or app talks before writing an integration for it, the way Andon wired a HomePod mini over AirPlay (pyatv in a small helper process) and a Philips Hue bridge (mDNS discovery, link-button pairing, a pinned certificate checked against Philips' root certificates, which were found with REA). Covers observing first, preferring documented and open-source paths, a tiny probe before any app code, a helper-process boundary, simulated devices behind the same interface, recorded replies for tests, confirming every command, what to verify on real hardware, and the legal and ethical line. Use when someone wants to control a smart-home device, speaker, light or appliance from their own app, asks "how does this device's app talk to it", wants to reverse engineer a protocol or integrate a device with no public API, or wants to read how a desktop app talks to its hardware.
---

# Reverse Engineer Devices and Apps

Most integration work is finding out how the thing talks. Do that first, with the smallest tools, and write it down. App code comes last.

Worked example, Andon's two real integrations:
- **HomePod mini over AirPlay.** Verified on hardware: volume both ways, play and pause, what's playing.
- **Philips Hue over the CLIP v2 local API.** Unit tested against a mocked bridge. Not yet run on a real bridge, and the docs say so at the top.

## The line

Read this before anything else.

- **Your own devices, your own network, your own accounts.** Nothing else.
- **No bypassing.** Not authentication, pairing, DRM, paywalls or rate limits. Andon's HomePod path works only because the speaker's own AirPlay setting allows everyone on the same network. If a speaker is set to ask for a code, or to allow only people in the Home, respect that and stop.
- **Climb the source ladder in order.** Published API, then open-source projects that already worked the protocol out, then reading the vendor's app. That last step is for strings and public material (endpoint paths, header names, public CA certificates). Never copy the vendor's code.
- **Respect the terms.** Read the vendor's license and terms of use. If they rule out what you want to do, use the documented path or stop.
- **Don't redistribute what you read.** No vendor binaries, no private keys, no one else's credentials. Keep pairing keys in the Keychain and out of logs.
- **Label what's unverified.** "Matches the documented shapes" is not "works on hardware". Say which one is true, with a date.
- **Leave what you can't reach.** The HomePod's temperature sensor is a HomeKit accessory. Only Apple's HomeKit framework can read it, so Andon doesn't try.

## Workflow

1. **Observe what's on the network.** Browse the Bonjour services the device announces and read its TXT records. Andon browses `_hue._tcp` with `NWBrowser` and reads `bridgeid` and `modelid`. pyatv's scan lists AirPlay devices with their model and OS. A HomePod's TXT record `acl=0` means its access is set to everyone on the same network. Generic, built into macOS:

   ```bash
   dns-sd -B _hue._tcp local.            # who announces the service
   dns-sd -L "<service name>" _airplay._tcp local.   # its host, port and TXT record
   ```

2. **Collect sources and tag every fact.** Andon's `HUE.md` opens with a table: official public pages, official text quoted in public forums, Philips' archived colour note, a community OpenAPI description (openhue-api) and Home Assistant's client libraries (aiohue). Every wire key in the code traces to one of those tags. When the official pages sit behind a login you haven't used, say so, and label the facts you took from elsewhere.
3. **Prefer an open-source path.** Apple publishes no API for controlling an AirPlay speaker. pyatv worked the protocol out, so Andon uses it as is: AirPlay 2 with a transient pairing that needs no code on a HomePod, plus the channel that carries volume, play and pause, and what's playing. Pin the version that works (`pyatv==0.18.0`, `srptools<2`, because srptools 2.0 broke pyatv's call) and expect an OS update on the device to break it.
4. **Probe before any app code.** A command-line target in the same package drives the device through the real core library. It keeps its own key and certificate pin, so the app's first pairing stays clean.

   ```bash
   swift run andon-probe hue discover [--cloud]   # mDNS, then the vendor's discovery endpoint
   swift run andon-probe hue pair <host>          # press the bridge's link button within 60 s
   swift run andon-probe hue lights <host>        # lights, rooms and zones as the app sees them
   swift run andon-probe hue watch <host>         # the event stream, as the provider reports it
   swift run andon-probe airplay scan
   swift run andon-probe airplay volume <host> 40
   swift run andon-probe airplay watch <host>
   ```

5. **Put foreign code behind a helper process.** When the best library is in another language, run it as a child process that speaks JSON lines on stdin and stdout. Andon's `airplay-helper/andon_airplay.py` takes `scan`, `connect`, `volume`, `play`, `pause`, `toggle`, `state` and `quit`, and answers with `ready`, `devices`, `connected`, `state`, `disconnected` and `error` events. It reports `state` on every push from the speaker and writes nothing to disk. `setup.sh` builds its own virtual environment.

   ```python
   # shortened from andon_airplay.py: AirPlay only, no Companion or MRP pairing
   self.atv = await pyatv.connect(self.config, self.loop, protocol=const.Protocol.AirPlay)
   self.atv.push_updater.listener = self
   self.atv.push_updater.start()
   ```

   ```swift
   // shortened from AirPlayHelperProcess
   let p = Process()
   p.executableURL = python                  // airplay-helper/.venv/bin/python
   p.arguments = ["-I", script.path]         // isolated mode
   p.standardInput = stdin; p.standardOutput = stdout
   p.standardError = FileHandle.nullDevice
   stdout.fileHandleForReading.readabilityHandler = { h in /* split on newlines, hand each line over */ }
   p.terminationHandler = { proc in onExit("exit \(proc.terminationStatus)") }
   try p.run()
   ```

   Each request waits for its event, or an error for the same command, with a timeout (12 s). If the helper exits, the speaker goes offline with the reason. Find the helper through an environment variable, an `Info.plist` key, or the folder next to the sources.
6. **One interface for simulated and real.** Real and simulated providers implement the same protocol. The UI never imports a provider.

   ```swift
   public protocol DeviceProvider: AnyObject, Sendable {
       var id: String { get }
       var isSimulated: Bool { get }
       var status: ProviderStatus { get }
       func fetchDevices() async throws -> [DeviceSnapshot]
       func apply(_ commands: [DeviceCommand]) async throws -> [CommandResult]
       func events() -> AsyncStream<ProviderEvent>
   }
   ```

   Andon's `DemoProvider` answers with 120 to 450 ms of latency, so pending states show in the UI exactly as they will with hardware.
7. **Confirm, never assume.** A command marks the device `pending` until the device's own report matches: AirPlay volume within 1; Hue brightness within 1, xy within 0.01, mirek within 2. No match after 4 s means `offline`, with the reason. A late matching report brings it back. A change made elsewhere (another app, a wall switch) arrives through the same report path.
8. **Record real replies for tests.** The transport is a protocol (`start(onLine:onExit:)`, `send`, `stop`). In tests a fake helper replays lines recorded from the real speaker. Hue tests run through a `URLProtocol` mock with fixtures marked synthetic. Replace real identifiers and addresses with made-up ones before you commit.
9. **Read the vendor's app when the docs are locked.** Philips' HTTPS and discovery guidance sat behind a developer login. Andon used REA with Ghidra 12.2 to search the strings in Philips' Hue Sync for Mac binary, and saved each search as a JSON evidence record (shortened):

   ```json
   { "operation": "search_strings", "parameters": { "pattern": "clip/v2" },
     "subject": { "identity": { "sha256": "…", "format": "mach-o", "architecture": "arm64" } },
     "provider": { "name": "Ghidra", "version": "12.2" },
     "normalized_result": [ { "value": "/eventstream/clip/v2" }, { "value": "/clip/v2/resource" } ],
     "confidence": "observed", "authority": "shipped-artifact" }
   ```

   Searches for patterns like `meethue`, `_hue\._tcp`, `devicetype|generateclientkey`, `hue-application-key`, `BEGIN CERTIFICATE|root-bridge` and `link button|pushlink` confirmed the pairing body, the auth header, the resource and event-stream paths, the discovery URL, and found Philips' two `root-bridge` CA certificates. Treat them as strings found in the app, not as decompiled behaviour.
10. **Pin LAN certificates per host.** Answer server-trust challenges only for the device's own host; every other host gets the system's default handling. Validation is never switched off globally. During pairing, pin the leaf certificate's SHA-256 (trust on first use); afterwards a different certificate cancels the connection. Andon then checks whether the chain leads to one of Philips' roots and reports `.philipsRoot` or `.unverified`. It reports and does not block, because older bridges are self-signed, so the pin stays the gate.
11. **Be gentle with the device.** Hue: about 10 commands a second for lights, 1 a second for groups, one lane each. Merge a waiting command for the same target so a dragged slider sends only its latest value. Identical commands covering a whole room become one group command. Retry a 429 or 503 once after 1 s. AirPlay volume drags send at most one value every 100 ms.
12. **Write the hardware checklist, then run it.** `HUE.md` ends with nine numbered checks to run on a real bridge (the TXT id matches the API, pairing replies, the pin survives a reboot and refuses a swapped certificate, the event stream confirms commands within 4 s, no 429s on a dragged slider). `AIRPLAY.md` starts with what was verified on the speaker and when.

## Pairing a bridge (Andon's Hue flow)

- `POST https://<bridge>/api` with `{"devicetype":"andon#mac","generateclientkey":true}`.
- A `101` error ("link button not pressed") means wait: poll every 2 s for up to 60 s while the UI says "Press the link button on the Hue Bridge".
- Store the returned app key and client key in the Keychain, keyed by the bridge id.
- On reconnect, check the key with `GET /clip/v2/resource/bridge`. A 401 or 403 deletes it and pairs again.
- Declare `NSBonjourServices`, `NSLocalNetworkUsageDescription` and ATS `NSAllowsLocalNetworking` in `Info.plist`. macOS asks the user once.

## Pitfalls

- **Writing app code first.** The protocol surprises you in the UI layer. Probe first.
- **Trusting one source.** Community docs drift from firmware. Tag the source and check on hardware.
- **Disabling TLS checks to get a self-signed device working.** Pin per host instead.
- **Assuming a command worked.** Show pending until the device says so.
- **A helper that dies quietly.** Watch its exit and surface the reason in the UI.
- **Unpinned Python dependencies.** One minor release broke pyatv here. Pin both.
- **Probing with the app's own credentials.** Give the probe its own key and pin.
- **Committing captures with real addresses or device ids.** Swap them for fake ones.

## Acceptance checks

- A sources table exists, and every wire field traces to a tagged source.
- The probe drives the device before the app does.
- The app, the tests and a browser preview all run with no hardware, on the simulated provider.
- Every command shows pending, then confirmed or offline with a reason.
- Real and simulated devices share one protocol, and no UI file imports a provider.
- The docs say, with a date, what was verified on hardware and what still needs checking.
- Nothing in the repo bypasses a device's access setting, and no pairing key is stored outside the Keychain.
