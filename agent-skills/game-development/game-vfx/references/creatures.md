# Creature impacts and voices

Answer three questions at contact. Did the attack connect? What did it hit? Can that creature still attack? Keep the flash short enough to see the answer. Read the target's actual species, hurt volume, armor, state and surface from the resolved event. A fireball can light green ichor orange for a moment. When the light falls away the green still belongs to the spider.

## Inventory every way a creature takes damage

List every spawn definition including summons, elites, boss phases, cosmetic replacements and regional aliases. Join the list by stable id to the response table in a test. Fail the test on a missing row. Give a modded unknown an intentional safe fallback and log its id once in development. Run the join in each renderer, including travel scenes. Trace melee, arrows, shield strikes, hazards, reflected hits, elemental chains, periodic damage and the last point of health. A hit and a kill in one transaction get one primary contact, then a delayed body landing if one happens.

The table is a starting grade for Alderford's wet forest and blue cave. Colors are sRGB hex, left to right from dense core to body to thin edge. The skeletal archer shares the skeleton bank. These are art choices for this world. Adapt them to other worlds and to any content settings.

| Family | Three colors | Shape and movement | Tell, pain and fall |
| --- | --- | --- | --- |
| Wolf | `780919 b81723 e42c27` | Compact red beads follow the rib arc. Keep the muzzle readable. | Intake and throat rasp, clipped yelp, chest and fur landing |
| Mossfang wolf | `780919 b81723 e42c27` | Same blood, a few wet leaves shed from the coat | Lower double snarl, rough breath, leaf drag |
| Minotaur | `780919 b81723 e42c27` | Heavy rope breaking into a fan above a cloven hoof | Low bellow and hoof scrape, nasal blast, two heavy contacts and a belt rattle |
| Goblin | `354805 789412 adca36` | Olive spray with small, quick droplets between plates | Tight reed chatter, broken squeak, small buckle followed by dirt |
| Hobgoblin | `29390f 658021 98b031` | Deeper green, heavier streak partly caught by the shield | Rougher lower rasp, tooth clack, shield edge then shoulder |
| Skeleton and archer | `361949 713898 af76d8` | Purple marrow from the cracked joint, a few bright bone chips | Bone tension, hollow snap, successive settling pieces. Give the archer a bow creak. |
| Hollow spider | `486908 9bc313 d9f642` | Yellow-green beads come from the injured plate. Leave the planted feet sharp. | Paired mandible ticks, short hiss, legs hitting ground at different times |
| Bellwater troll | `054849 0b9990 35dbbd` | Dense teal thread, dark pool and scattered bright drops | Wet uneven chest rumble, short animal exhale, weight then loose metal |
| Undead bear | `361022 80183e bf4475` | Clotted plum fluid, slow dark ground transfer | Broken low growl, rib crack, broad muffled drop |
| Lantern moth | `9f5d09 f5af19 ffed87` | Sparse amber fluid plus dry, fluttering scales. Droplets fall from flight altitude. | Wing acceleration, uneven buzz, diminishing flutters |
| Treant | `7c3406 cd6414 fbad2e` | Amber sap stretches along grain and beads at a split | Loaded timber, branch split, trunk settling and leaf tail |
| Briarling | `36500a 6c9a1e b2d648` | Fine green sap flick and a few thorns | Leaf snap, short stem tear, brush rustle |

## Build the response

1. **Choose the tissue.** A dodge leaves a travel sound. A clean block strikes the shield with sparks and a pitched ring. A partial guard can make both a shield contact and a smaller leak at the exposed region. Distinguish armor loss, a flesh hit, ice cracking, immunity and death. For blood-free settings use the same directional contact, species-colored dust or chips, recoil and sound. Preserve the timing.
2. **Place the source.** Prefer a swept intersection point or closest point on the hurt volume. Otherwise transform a stored chest, jaw, wing or plate marker at contact time. Clamp a marker outside the torso toward the nearest valid volume. Keep the first end attached to the wound only while the thread connects. Free drops remain in world space, even if the enemy teleports or despawns.
3. **Give the liquid momentum.** Seed variation from the event id. Try 6–14 visible beads for a small hit and 1–3 short strands for a heavy one. Use the weapon's tangential velocity plus an outward normal impulse. Cap travel and bias grazing hits along the tangent. Start near 1–4 m/s in a human-scale scene, then check the travel in pixels. Use `p(t) = p0 + v0*t + gravity*t*t/2` and `v(t) = v0 + gravity*t`. Sweep previous to current position each step. Stop at the first valid receiver.
4. **Make it liquid.** Orient a tapered bead along instantaneous velocity, with the round end leading. At very low speed blend toward a sphere. For elongation factor `s` shrink the two transverse axes by `1/sqrt(s)` to preserve volume. Interpolate a sagging tube between wound and leading bead for the first few frames. Pinch at the trailing end and release. Rotate a stable cross-section basis from the preceding segment. Switch reference axes near parallel. Avoid screen-filling red fog.
5. **Leave contact evidence.** A deck intercepts droplets above a river. On stone fit a small patch to the receiver normal and stretch it along tangential velocity, with an uneven edge, darker rim and two companion dots. Use depth bias and clip against ledges. On water make a short tint plume and ripple. On moving objects keep the patch in receiver space or skip it. Snow absorbs, rain washes and a dry floor slowly darkens. Fade by age and recycle. Stop new emission on death while finishing airborne drops.
6. **Keep the fight readable.** Pool droplets and patches separately. Derive caps from the busiest legal pack. Example starting point for a desktop scene is 126 shared instanced drops. Reserve primary contacts first, then strands and flecks. Coalesce periodic effects by creature and time window. Never consume the gameplay RNG for visual variation.

## Sound that belongs to this body

Map each species to anticipation, injury and death. Begin with two genuinely different takes per role. Record the origin and license of each layer. Audition at game distance. Separate a recognizable source, a secondary material and a short environment tail. Use the creature's anatomy to set the rhythm. A giant can breathe before the swing and land with delayed gear. A spider has no reason to yell on every hit. If a layer sounds like a human grunt when soloed, replace the source. Pitch shifting alone usually preserves the syllables.

Trigger the tell on preparation, attach injury to the resolved contact and put foot, gear and body noise on their own contact markers. Cancel a pending attack grunt if frozen. Cut off a hurt loop on death. Limit one strong transient per attacker at a time, allow a distinct killing sound to replace a hurt take and avoid consecutive identical variants. Use distance and occlusion relative to the gameplay listener. Check mono, stereo, quiet speakers, crowded packs and two enemies of the same type. Keep danger signals audible over rain and music.

## Prove coverage

For each family save a normal-speed hit and fatal contact in the actual level, a close crop at impact plus 100 ms, a floor view after a second, and a short audio-only extract. Repeat one case in sunlight and one in a dark room. Check that the apparent color survives grading on both. Test shield, immune, DOT, chain, distant kill, freeze and reload. Compare counts of resolved damage, responses and cleanup. A passing palette lookup cannot catch a red texture baked into an unrelated scene or an inaudible tell.
