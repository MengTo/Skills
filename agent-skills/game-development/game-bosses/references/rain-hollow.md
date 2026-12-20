# How I built the four guardians in Rain Hollow

The easiest way to make a boss look stronger was to give it a bigger weapon. The hard part was giving the player enough information to make a good decision. I picked one move per boss and tested it in a room where the player could answer it in several ways.

| Guardian | Where I placed it | Read this part of the rig | What the player can learn |
| --- | --- | --- | --- |
| Spider Queen | Prison, depth 2 | Front legs rising away from the thorax | Leave the marked floor before the web lands. |
| Keywarden | Prison, depth 4 | Empty hand drawing the chain behind a raised cleaver | Wait for the shoulder to commit, then roll across the lane. |
| Pallid Hart | Catacombs, depth 3 | Head lowered into a straight run, or hips facing you | Sidestep the rush. Staying behind the hips invites a kick. |
| Brine Trinity | Cave, depth 3 | The mouth that drew breath | Read the order of three shots and use cover between them. |

The measurements below come from the game. The runnable [encounter](../scripts/encounter.mjs) reduces the duel to one stationary attacker and a lane. Use it to learn the timing, then replace its input and collision functions with your own.

## Give the boss a room

I built the floor, placed the regular occupants and scored the remaining rooms. The stairs were off limits. A dead end gained 36 points, an existing guard cost 32, and the narrow dimension counted three times. A wide room mattered to the Hart. A room reached by a bridge gained 24 points for the Trinity. This lets the same generator give each boss a different stage.

A high score gets a room inspected first. The body still has to fit. I searched around the centre for seven by seven dry tiles and two smaller dry escort positions. I checked for props and left over 17 metres to both stair points. Orient the boss from the first connection into its room. Walk in from the other doors too. If the entrance shows you only a wall or the boss's back, move the post, change the facing or try the next candidate.

In an isometric view I check the space above the arena as well. The Queen's silk needs room overhead. Moving an ornate hoist out of that space made her attack easier to follow and saved geometry.

## The Keywarden, from first tell to next decision

I gave the Keywarden 114 health and a choice of moves based on distance, the previous move and phase. At range he can cast the chain. Up close he can cleave, guard or stomp. At half health the next chase decision opens the second pattern, which includes a rush and a delayed second strike. A hit that crosses the threshold during an attack leaves the committed attack intact.

| Seconds from entering windup | What changes |
| --- | --- |
| 0 to 0.3822 | The boss can turn toward the player for 39% of a 0.98 s windup. |
| 0.3822 to 0.98 | The line stays fixed. A lateral step now has value. |
| 0.98 | Start the 0.78 s swing. Probe 6.5 m down the line at 1.05 m above the floor. |
| 1.21 | First contact, 0.23 s into the swing. Check the obstruction again and resolve the first valid overlap. |
| Through 1.35 | Keep testing a geometric miss for up to 0.14 s. A roll or block consumes a contact. |
| 1.76 to 2.98 | The recovery lasts 1.22 s. The chain comes back. Cooldowns and room attack permissions still apply. |

For a continuous clock these are nominal seconds. In the example I count from tick zero, round the opening up and the closing down. Contact at 60 Hz spans ticks 73 through 81 inclusive. An engine that resets elapsed time at state changes may quantize differently. Check its recorded ticks.

### Put the iron where the hit really ends

1. At release, sweep along the locked heading at strike height. In Rain Hollow a line query tests the entire segment. When the far end is blocked, a binary search narrows the last clear distance to 1 cm. Testing only the endpoint would miss a thin door.
2. At contact use the weapon's narrow lane, the player's radius, height and an independent line to the defender. The chain's angular setting is 0.074 radians. Account for movement between steps when the player or weapon can cross the whole width in a tick.
3. Write the result before sending out effects. A clean hit applies damage and inward velocity. A block spends the hit and puts the end of the chain at the shield. An invulnerable player takes no pull. A miss that never touches the player can drag along the ground.
4. Sample the hand **after** skeletal corrections. Run the links from that position to the resolved end. Test the leading edge of the turned barb as well as its origin. Keep the same obstruction through recoil. A freshly opened gate should never send the retrieving hook back out.

Try a player five metres away. Move sideways by 1.5 m after commitment, then repeat without moving and close a door two metres in front of the boss. The animation should finish on two different shapes. The first carries the chain through empty space. The second folds it short against the door.

## Three variations on the same combat clock

### Spider Queen

The first pair of legs lifts and opens around the body. The other six support her weight. On this mesh the front tarsi own the visible foot vertices and the small bones at their ends serve as contact markers. I used the fitted tips for the silk. Driving only a marker can leave the visible leg on the ground.

Record the aim while the attack is still tracking. Ground that point, check the height difference and trace from the actual release point. The web in Rain Hollow has a radius of 1.92 m and lasts 3.8 s. After the aim locks, move the hero three metres. The web should stay at the old point. Close a door on the next run. No web should appear behind it. On death, release the owner's floor effect and any player slowdown attached to it.

### Pallid Hart

The rush can travel 4.5 m. Its windup lasts 1.13 s and the turn ends after 36% of that. Stop the body early enough that the antlers reach the target first. For the rear kick, project the player direction onto the Hart's forward axis. A dot product below −0.72 within 2.7 m makes the kick eligible. Leave the body facing forward. A double sweep puts the second antler pass 0.85 s after the first at a lower height. Check both contacts against the posed tips.

### Brine Trinity

Use the animal's right, left and centre, even when the heads cross on screen. I kept local release sockets for the simulation so a culled or still-loading skin could attack, and evaluated the jaws on the posed rig to check the match. With +Z forward, the animal's right is on −X.

| Jaw | Spell | Offset from first release | Frame in the 60 fps Undertow cut |
| --- | --- | ---: | ---: |
| Right | Lightning | 0.00 s | 3236 |
| Left | Fire | 0.52 s | 3267 |
| Centre | Frost | 1.37 s | 3318 |

Those frame numbers identify one recording. Treat the seconds as offsets from a common first release. Adding 1.37 to the previous shot would put the last shot 0.52 s late. Check each mouth for cover at its own release. A blocked fire shot leaves the frost shot on time. Damage follows projectile collision.

## What to log when the fight feels wrong

Record attack ID, strike index, phase, target ID, locked heading, simulation tick, sampled socket, clipped reach and result. Draw the attack volume and put a dot at the posed blade tip in the same view. Freeze on the first disagreement.

| Symptom | First check |
| --- | --- |
| The dodge works until frame rate drops | Count fixed updates, including those between rendered frames. |
| A second boss yanks the first boss's chain | Check for shared mutable bone palettes, endpoint vectors or trail histories. |
| Two damage numbers appear on a single pull | Give the strike one event ID. Keep the visual impact cue separate from the resolved hit. |
| A dead boss pays twice after travel | Key the receipt by the full floor identity and stable spawn ID. Commit inventory and clearance together. |
| The fight is fair in a test room and lethal in the level | Recheck escape routes, first sight line, flank timing and shared attack slots after decoration. |

The fastest regression test was to change one thing at a time in the same encounter. Record the seed and player inputs. Keep the five basic outcomes, then add the failure that made you change the move.
