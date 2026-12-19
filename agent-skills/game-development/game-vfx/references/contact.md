# Time a spell or weapon from the point of contact

## Resolve the event in one place

Start with a recording of the actual move. Mark input, commitment, release, first valid hit, last active tick, first legal cancel and first return to neutral. Identify which one spends resources. Compare the HUD cooldown and the combat log with those instants. A projectile can leave a hand before the arm finishes its cast. A canceled draw has no released projectile.

Give the simulation a stable clock and a fixed or bounded step. Pass presentation time separately. Drive a one-shot marker with a crossing test such as `oldAge < marker && marker <= newAge`, and dispatch time-zero markers on entry. Keep the greatest consumed marker per activation to survive a pause, dropped frame or crossfade. Split a tick if it passes both release and impact. A re-seek into replay reconstructs the persistent state and suppresses historical audio. A fresh swing gets a fresh ID.

Use a key like `[runId, castSerial, hitIndex, victimId, lifeSerial]`. A deliberate second pulse increments `hitIndex`. The left and right foot of one wolf share an identity. Snapshot before announcing defeat or recycling the actor. Return a struck set from primary resolution to the area pass. Resolve all recipients from the same snapshot so a first knockback cannot change later targets.

| Record | Needed fields | Common failure |
| --- | --- | --- |
| Intent | actor, move, input time, requested aim, valid surfaces | Freezing a target before the cast commits |
| Release | socket transform, stable direction, aim sample, cost, age | Tracer follows the hand after release |
| Contact | event key, tick and fraction, point, normal, incoming velocity, support, defense result, pre/post state | A damage number on a successful parry |
| Condition | effect owner, start and expiry, refresh rule, resistance | Character moves while the freeze still reads |
| End | reason, serial, pool handles, fade owner | Old flash hits a respawned body |

## A worked clock

These are Alderford road values. Read the target game's authored move first. Use seconds in the simulation and label milliseconds on recorded comparisons.

| Move | Gather ends | Impact | Gesture startup | Recovery ends | Reach or area |
| --- | ---: | ---: | ---: | ---: | --- |
| Spring | 0.1628 | 0.3009 | 0.37 | 0.77 | 2.18 m radius |
| Lightning | 0.3696 | 0.42 | 0.42 | 0.82 | 8.5 m aim, propagation by wet contact |
| Frost | 0.1672 | 0.3091 | 0.38 | 0.78 | 1.80 m radius |
| Cinder | 0.1584 | 0.2928 | 0.36 | 0.76 | 1.48 m radius |
| Venom | 0.1364 | 0.2521 | 0.31 | 0.71 | 1.84 m radius |
| Force | 0.2332 | 0.4311 | 0.53 | 0.93 | 1.56 m radius |

Here the non-bolt travel interval is shortened independently, `arrival = gather + (startup - gather) / 1.5`. The bolt commits late and hits on startup. The move retains 120 ms of active motion and 280 ms of recovery. Read the actual release and arrival fields. Changing animation playback speed globally also shortens telegraphs, cooldowns and foot plants. Test a frame step that jumps over the whole interval.

## Get the world point right

1. Advance locomotion, sample the authored pose, apply additive aim, hand and foot constraints, refresh world matrices. Read the socket after those steps. Store the previous solved pose for sweeps. If simulation precedes rendering, evaluate an equivalent compact contact rig at the same simulation instant.
2. Place a tiny temporary triad on the exact edge or muzzle. A hand or root origin can be 30–100 cm from the visible tip. Transform a bind-local point once. Convert points into the effect parent's space only if the parent moves. Keep detached droplets, trails and bolts in world space.
3. For a blade, sweep the base, mid and tip between poses. Sample additional substeps when angular travel times blade length exceeds the thinnest target. Use a swept capsule or triangles to cover the interior. Resolve shields, walls and body in time-of-impact order. Use the first valid contact, then filter duplicate hits for this swing.
4. For a missile, integrate from the release point with its launch velocity. Query the previous-to-current path against moving targets and the environment. Place the leading tip at contact and stop its trail there. A homing correction has an explicit turn budget. A miss carries into a physical receiver.
5. For a beam, sample the socket continuously during sustain. Clip to the first obstruction every update. Keep gameplay ticks on their own interval. For an instant bolt, snapshot the final path once and let it fade.
6. For an area, draw its preview on the same supported samples the resolver accepts. Reject backfaces, unseen floors and walls. Mark a blocked aim before charging if that is the design.

## Make defenses legible

- **Block.** Anchor at the shield rim or face. Direct short hard flecks along the surface tangent. Let the shield absorb the recoil. Apply a distinct shield sound. Emit flesh only for a separate resolved injury.
- **Parry.** Show the contact earlier than the counter. Stop the hostile follow-through. Give a bright short directional break and a longer vulnerable posture. Leave the opening clear for a riposte.
- **Miss or dodge.** Use interrupted air movement and a possible independent environmental impact. Suppress a target flash, collision thud, blood and camera kick.
- **Armored windup.** Show the brace through a change in stance and shield angle. Deflect weak sparks toward the missing opening. A resisted interrupt preserves the committed attack. A successful counter must change the pose visibly on the same simulation step.
- **Death.** Emit the killing contact once, then let weight transfer to the floor. Give the corpse landing a separate, quieter event based on contact with the support. Stop shock loops and attack tells even if an enemy is removed mid-draw.

For hit stop, define which clocks freeze. Hold the paired bodies on the contact pose, freeze world-space emission with them and let the first sound transient play once. Avoid queuing fresh inputs or damaging again when time resumes. In reduced motion, remove camera jolts and pulsing exposure while keeping pose, edge and sound cues.
