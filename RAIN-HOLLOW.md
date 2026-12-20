# How I built Rain Hollow

I made Rain Hollow with Astra 6.3. I wanted the feeling of old-school Diablo, where I could take the wrong turn in a dungeon, find something worth keeping and suddenly have to fight my way back out.

One moment took a surprising amount of work. About a minute into the *Undertow* gameplay video, the Keywarden throws a chain at the player. The player rolls and the hook keeps going. I wanted to feel the weight of that miss.

Three things had to agree. The room needed space to dodge. The boss had to stop tracking me early enough to make the dodge count. And his wrist, the chain and the damage check had to arrive together.

## Use the three skills

Open [Game Bosses](agent-skills/game-development/game-bosses/SKILL.md), [Video to Animations](agent-skills/game-development/video-to-animations/SKILL.md) or [Procedural Dungeons](agent-skills/game-development/procedural-dungeons/SKILL.md) and give the instructions to your coding agent. To install all three with the skills CLI, run the following in your project.

```sh
npx skills add MengTo/Skills --skill game-bosses video-to-animations procedural-dungeons
```

To run the combined example, use a checkout of this repository and Node.js 18 or newer. A sparse checkout lets you skip the other skill folders.

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/MengTo/Skills.git rain-hollow-skills
cd rain-hollow-skills
git sparse-checkout set scripts agent-skills/game-development/game-bosses agent-skills/game-development/video-to-animations agent-skills/game-development/procedural-dungeons
node scripts/replay-rain-hollow.mjs
```

The [replay](scripts/replay-rain-hollow.mjs) builds a small prison floor, finds the guardian in room 12 and runs the same throw three times. Standing still costs 4 health. Moving sideways lets the hook travel all 6.5 metres. Dropping a gate during flight stops it at 2 metres. All three reach the contact cue at tick 73.

The examples use original practice geometry, poses and game logic. Bring your own footage and characters to try this with a different game. The game assets and Muse clips stay out of the install.

## 1. Give the player an answer

![The Keywarden’s hook against five defenses and distances](agent-skills/game-development/game-bosses/assets/answers.svg)

The Keywarden carries a huge cleaver. For this attack I needed you to watch the empty hand instead. I had him lift the elbow, draw the chain behind his shoulder and plant his feet before throwing.

He tracks the player for the first 39% of a 0.98-second windup. At about 0.38 seconds I lock his direction. If I step across the line after that, he throws at the space I just left. I check the path again when the hook arrives. A gate can close while the chain is in the air.

A shield stops the chain at the player. An unguarded hit pulls the player in. On a long miss the iron drops and scrapes the stone. That scrape begins after the damage window ends, so you can safely close the distance. In the second phase he can follow a familiar movement with a second strike.

The Brine Trinity needed three separate origins. In *Undertow*, lightning, fire and frost leave different mouths at frames 3236, 3267 and 3318. I checked each mouth against cover and followed each projectile to its own impact. A single point at the centre of the creature would have put two of the shots in the wrong place.

[Build the four encounters, from the Spider Queen to the Pallid Hart](agent-skills/game-development/game-bosses/references/rain-hollow.md)

## 2. Take the motion from video

![Five poses and the correspondence between source frames and playable seconds](agent-skills/game-development/video-to-animations/assets/retiming.svg)

I started with a frame from the game and used Muse Video 2 to study a wider throw. I kept the camera still so I could follow the shoulder, forearm and hook against the floor. Then I marked the crest, release, first taut frame and recoil. I authored the joint rotations and secondary motion in Three.js.

In the study, frame 60 at 24 fps is 2.5 seconds in. The game needs that pose at 0.98 + 0.23 = 1.21 seconds. Speeding up the entire five-second shot to the length of the attack would put the contact almost 17 game frames late. I pinned that moment first, then gave the windup and return different speeds.

On the boss rig I sampled the existing animation, added the wider turn through the spine and arm, and read the hand position after those changes. I attached one end of the chain to the hand and the other to the moving hook. Letting the links sag between those points made the return feel heavier.

The Rogue's Fan of Knives used the same process. The video gave me the wrist flick. I released seven blades one frame apart at 60 Hz, kept the legs running and drew each tapering trail from the moving knife.

[Study the two shots, build a clip and check the grip](agent-skills/game-development/video-to-animations/references/rain-hollow.md)

## 3. Build the room around the fight

![Cave 41 with its two bridges, guardian, treasure and a route for a full-size actor](agent-skills/game-development/procedural-dungeons/assets/crossing.svg)

I started caves with a path across a river and a second crossing. In the prison I replaced the sweeping tunnels with square galleries, cells and a drop into an oubliette. I gave the cathedral a long central aisle and the catacombs a ring around a shaft. Each floor has a shape you can remember.

I used the same grid for collision, bridges, the editor and the visible walls. First I checked that every walkable cell connected to the entrance. Then I removed a one-cell border and checked the routes again. This catches a bridge that's connected on paper but too narrow for the player.

I looked for seven by seven dry cells for the boss, room for two escorts and space away from both stairs. I checked the near wall from the gameplay camera. A rock can be outside the arena and still hide the player. Projecting the rock back onto the walkable grid told me where to lower the ledge and let moss and loose stones carry the detail.

[Generate all five layouts and reproduce a broken cave](agent-skills/game-development/procedural-dungeons/references/rain-hollow.md)

## Check the same moment twice

I replayed the same input with the same camera, then stepped through the contact frame and the next quarter second. A headshot, riposte or backstab should show the correct number on impact. The camera should settle while the number is still readable. I also watched with the effects hidden. If I couldn't read the release, I went back to the pose.

From the checkout root, run the tests and compare another floor.

```sh
cd agent-skills/game-development
node --test game-bosses/scripts/*.test.mjs video-to-animations/scripts/*.test.mjs procedural-dungeons/scripts/*.test.mjs
node game-bosses/scripts/inspect.mjs
node video-to-animations/scripts/inspect.mjs
node procedural-dungeons/scripts/inspect.mjs cave 41 17 3 --svg > cave.svg
```

The test suite includes 700 example floors. To check the hand in world space too, run `node scripts/replay-rain-hollow.mjs /path/to/three.module.js` from the repository root with your own Three.js ES module. The script places the rig at the guardian's spawn, samples it every tick and checks its grip against the contact pose.

## Try it in your game

> Build one prison floor from a fixed seed. Give me a treasure branch and two ways into the boss room. Make the boss throw a chain I can dodge once the shoulder commits. Use my video for the windup and recoil. Show me the same throw when I stand still, sidestep or close a gate. Save the floor, reopen it and replay all three inputs.
