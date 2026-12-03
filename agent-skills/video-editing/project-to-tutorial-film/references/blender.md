# 7 · 3D shots: the work in a real place

A film of screens needs somewhere to breathe. Desk shots, a hero object turning, a set from the game: 5 to 9 % of the film, 2 to 5 seconds each, at chapter starts and under connecting sentences. A general sentence ("let the agent work") has no picture of its own: this is it.

Skip them without harm if there is no time or money. Full-frame captures do the same job.

## Making them

1. **Match the real place.** The creator's own desk, display, keyboard. Ask for photos. No maker's logos.
2. **One still of every shot first**, on one sheet, approved. Then a short test of one move. Then the batch, priced.
3. 4K, 60 fps, 300 frames, real camera moves with parallax (dolly, rise, orbit, over the chair). Never a push on a still.
4. Cycles at 64 samples with denoising is about 13 s a 4K frame on one RTX 4090: 300 frames is about an hour. Rent the GPU, delete it, read it back as gone.
5. Remove game leftovers before lighting: painted contact shadows, flat decals, cards. Look at every object close up.

## The live page on the display

Render a **clean plate** (screen black), and export the display's four corners for every frame:

```python
# in Blender, after the render settings are set: corners TL TR BR BL of the screen mesh, per frame, in pixels
import bpy, json; from bpy_extras.object_utils import world_to_camera_view as w2c
s, o, c = bpy.context.scene, bpy.data.objects['screen'], None; W, H, out = 3840, 2160, []
for f in range(s.frame_start, s.frame_end + 1):
    s.frame_set(f); out.append([[p.x * W, (1 - p.y) * H] for p in (w2c(s, s.camera, o.matrix_world @ v.co) for v in (o.data.vertices[i] for i in (3, 2, 1, 0)))])
json.dump(out, open('desk.json', 'w'))
```

```json
"desk": { "src": "blender/desk.mp4", "quads": "blender/desk.json" }
```

`K.desk('b-desk', { from: 'and here is', plate: 'desk', media: 'hero', into: 'let me show you' })` puts the capture on the screen at full resolution, and `into` carries the push through the glass into the page. For things in front of the display, render a matte too and mask the page with it (`K.custom`).

- The display shows **what is being talked about**.
- Play at 1×, one source frame a film frame, from the frame the cut falls on. If a shot is too long, cut off its start so its last frame lands on the end of the sentence.
- Keep the quads, mattes and the delivered MP4s as carefully as code. Frames can be rebuilt from the MP4s; quads cannot.

## Live 3D drawn in the film

Small objects that act out a number (a calendar that flips to 4, a counter that rolls to 250) are worth more than a slide: three.js scenes that are pure functions of `t`, one canvas each, lit like the project. Do not copy one shared WebGL canvas into several 2D ones: on some drivers every other copy is blank. Render those scenes where you tested them.
