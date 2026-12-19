# Replay a fight and catch false contacts

## Freeze one reproducible encounter

Write down the build, asset revision, seed, spawn state, equipment, quality, save, random streams, camera pose, viewport, pixel ratio, display rate, audio route and controls. Use real gameplay inputs. Where possible replay a fixed simulation step with deterministic cosmetic seeds. Capture a second live pass on the target device. Offline stepping is useful for exact poses. It cannot measure real-time playability or audio latency.

Keep an unchanged baseline, a current candidate and the last verified version. Name the observed failure precisely. “At the first blue flash the archer on the upper deck flinches even though the puddle is under the bridge” suggests a layer query. “Needs polish” gives the next attempt no test.

## Instrument two independent points

- At the authoritative resolver, after resistance and collision, record a contact or a negative outcome for each attempt. Give a chain a different id for every resolved actor. Give each periodic tick its own id if it needs its own confirmation. For coalesced ticks log the expected aggregate contact once and audit raw damage counts separately.
- At presentation record the first visible confirmation and audible onset. For a visual timestamp use the submitted frame time and verify against the recorded pixels. For audio account for trimming, playback rate, queueing, pause and output latency. Use a shared clock mapping, reset it after a pause and compare a sound recording to a simultaneous impact flash. A callback that schedules a buffer says little about its actual onset.
- Count active short-lived effects in the encounter's own pool each frame, beginning before the first event. Include a drain window after all sources stop. Count permanent surface decals separately, with their own lifetime and cap. An emitter with invisible particles can still leak.
- Keep a log of actual contact positions, support ids, HP, effect origin and victims next to this compact trace. Compare them with the replay. Counting triggers cannot detect a cue appearing on the wrong side of a wall.

## Trace format and runnable fixture

Save the following as `trace.json` in the skill folder. Run `node scripts/audit.mjs trace.json`. The checker exits 0 for a passing trace, 1 for a mismatch and 2 for a malformed trace or file error.

```json
{
  "limits": {"visualMs": 17, "audioMs": 40, "cap": 24, "settleMs": 800},
  "audio": true,
  "events": [
    {"id":"s1/a","t":1.000,"result":"hit","response":"spider-lime"},
    {"id":"s1/b","t":1.000,"result":"miss"},
    {"id":"s2/c","t":1.620,"result":"block","response":"shield"},
    {"id":"s3/a","t":2.125,"result":"cancel"}
  ],
  "cues": [
    {"id":"s1/a","t":1.012,"channel":"visual","result":"hit","response":"spider-lime"},
    {"id":"s1/a","t":1.021,"channel":"audio","result":"hit","response":"spider-lime"},
    {"id":"s2/c","t":1.633,"channel":"visual","result":"block","response":"shield"},
    {"id":"s2/c","t":1.649,"channel":"audio","result":"block","response":"shield"}
  ],
  "samples": [
    {"t":0.9,"active":0}, {"t":1.012,"active":12},
    {"t":1.633,"active":14}, {"t":2.125,"active":2}, {"t":3,"active":0}
  ]
}
```

Times `t` use absolute seconds in the same clock. Limits ending in `Ms` use milliseconds. Set the timing tolerance from the target refresh rate and the measured audio path. The illustrative limits above assume a 60 Hz target. Record the rationale before testing. The sparse samples keep the example short. Use complete frames to find real peaks.

`hit`, `kill`, `block` and `parry` each require one primary visual cue and one primary audio cue when audio is enabled. Use a shared semantic `response` for each event and its cues. It is mandatory on hit and kill. Set `audio` to false for a silent pass and omit audio cues. `miss` and `cancel` cannot emit a primary contact. Do not log a release swish, an ordinary missed shot hitting the floor, a late body drop or a delay tail as another primary contact with the victim. Give independently resolved environmental contacts their own ids.

Change one response to `wolf-crimson`, move a cue 80 ms, add a cue to the miss, duplicate one contact and leave one slot active at the end, one fault per run. Check that each fails for the expected reason. The checker reports peak activity and worst absolute drift. It cannot verify recording provenance, pixel visibility, reaction damage, sample density or how the effect feels. Inspect those directly.

## Required variations for the actual feature

| Setup | What to verify at normal speed | If it fails first inspect |
| --- | --- | --- |
| Hit, miss by a fingertip, clean block, shield break | Target and material agree, correct hurt or deflection, no extra particles on the miss | Swept volume, armor priority and event fan-out |
| Two feet in one puddle, three enemies, one airborne | One hit per eligible victim, branch ends at a wet support | Stable ids, support layer and termination |
| Wet seam expires on the hit tick, frozen patch beside it | Resolution order matches the published gameplay rule | Clock comparison, snapshot vs mutation |
| Cast interrupted on either side of release, slow motion, pause | No ghost damage, orphaned sound or double release | Crossed markers, idempotence, clock domain |
| Enemy dies, scene changes, pool slot reused in next zone | No old trails, callbacks or input ownership follow it | Generation id, parent, disposal and listener removal |
| Wet bridge in rain, cave wall, pale snow, midday stone | Surface, warning, target and next threat all readable | Exposure, depth, light radius and camera occlusion |
| Ten consecutive casts at the legal maximum overlap | Frame cost and resource counts stabilize after warm-up | Overdraw, allocation, repeated decode and shader variants |
| Reduced motion, video muted, monochrome, small viewport | Attack, safe lane, timing and outcome remain distinct | Shape, contrast and missing local cues |

## Finish a repair

Inspect the failing frame and its neighbors, then play the sequence without pausing. Isolate one cause by disabling a layer, fixing a clock or exposing collision normals. State what should move and how much. Make the smallest causal change. Replay the exact failure, an unrelated control encounter and a stress case. Keep improvements only when the gameplay outcome and performance still satisfy the brief. If two variants fail in the same way, investigate another layer. When a constraint genuinely blocks further work, save the runnable reproduction, the strongest verified variant and the specific missing input.
