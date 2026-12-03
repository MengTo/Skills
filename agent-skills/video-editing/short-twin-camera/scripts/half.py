#!/usr/bin/env python3
"""One camera section of a 9:16 short with Meng's Avatar 6 twin in a layout.

  half.py --twin T.mp4 --top SCENE.mp4 --frames N --out base-NAME.mp4 [options]

Layouts (--layout):
  half  (the main one, 29 Nov): the scene in the top half (1080 x 960), the twin's
        middle in the bottom half (1080 x 960), a hard edge at y 960.
  third: the scene in the top two thirds (1080 x 1280), the twin below (1080 x 640).
  full:  the twin's middle fills the frame (1080 x 1920; from a 1080p twin it is
         enlarged 1.78x, so it is softer).

No background removal: the twin keeps its own room. The twin clip (HeyGen, 25 fps,
1920 x 1080) goes to the output rate by nearest frame (no interpolation); a twin
shorter than the section holds its last frame. Frame 0 of the twin is frame 0 of
the section, so render each twin from the section's own voice window.

--top is a video or a still. A 9:16 scene gives the band at --top-y (its centre,
0 to 1, default 0.5) of the right height; any other shape is cover-fitted.
--top-ss starts the scene that many seconds in. --twin-x moves the twin's crop
(the face's centre across the frame, 0 to 1, default 0.49 for the Tracewood look).
--twin-y and --twin-zoom move and tighten it (zoom 1 = the full height).
Writes video only (the cut's voice and music are muxed later), H.264 CRF 14,
yuv420p, bt709 tags.
"""
import argparse
import json
import shlex
import subprocess
import sys

W, H = 1080, 1920
SPLIT = {'half': 960, 'third': 1280, 'full': 0}


def probe(path):
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
         'stream=width,height', '-of', 'json', path],
        capture_output=True, text=True, check=True).stdout
    s = json.loads(out)['streams'][0]
    return s['width'], s['height']


def crop_to(w, h, tw, th, cx=0.5, cy=0.5, zoom=1.0):
    """Crop box (x, y, cw, ch) of shape tw:th from a w x h frame around (cx, cy)."""
    if w / h > tw / th:
        ch = h / zoom
        cw = ch * tw / th
    else:
        cw = w / zoom
        ch = cw * th / tw
    cw, ch = min(cw, w), min(ch, h)
    x = min(max(cx * w - cw / 2, 0), w - cw)
    y = min(max(cy * h - ch / 2, 0), h - ch)
    return int(x), int(y), int(cw) // 2 * 2, int(ch) // 2 * 2


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--twin', required=True)
    a.add_argument('--top')
    a.add_argument('--frames', type=int, required=True)
    a.add_argument('--out', required=True)
    a.add_argument('--layout', default='half', choices=list(SPLIT))
    a.add_argument('--fps', type=int, default=60)
    a.add_argument('--top-y', type=float, default=0.5)
    a.add_argument('--top-ss', type=float, default=0.0)
    a.add_argument('--twin-x', type=float, default=0.49)
    a.add_argument('--twin-y', type=float, default=0.5)
    a.add_argument('--twin-zoom', type=float, default=1.0)
    a.add_argument('--twin-ss', type=float, default=0.0)
    a.add_argument('--dry', action='store_true')
    o = a.parse_args()

    split = SPLIT[o.layout]
    cam_h = H - split
    dur = o.frames / o.fps
    tw, th = probe(o.twin)
    x, y, cw, ch = crop_to(tw, th, W, cam_h, o.twin_x, o.twin_y, o.twin_zoom)
    cam = (f'[0:v]trim=start={o.twin_ss},setpts=PTS-STARTPTS,fps={o.fps}:round=near,'
           f'tpad=stop_mode=clone:stop_duration={dur + 1},'
           f'crop={cw}:{ch}:{x}:{y},scale={W}:{cam_h}:flags=lanczos,setsar=1,'
           f'trim=end_frame={o.frames}[cam]')
    inputs = ['-i', o.twin]
    if o.layout == 'full':
        graph = cam
        last = 'cam'
    else:
        if not o.top:
            sys.exit('--top is needed for half and third')
        sw, sh = probe(o.top)
        still = o.top.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))
        if still:
            inputs += ['-loop', '1', '-framerate', str(o.fps), '-i', o.top]
        else:
            inputs += ['-ss', str(o.top_ss), '-i', o.top]
        bx, by, bw, bh = crop_to(sw, sh, W, split, 0.5, o.top_y)
        top = (f'[1:v]fps={o.fps}:round=near,tpad=stop_mode=clone:stop_duration={dur + 1},'
               f'crop={bw}:{bh}:{bx}:{by},scale={W}:{split}:flags=lanczos,setsar=1,'
               f'trim=end_frame={o.frames}[top]')
        graph = f'{cam};{top};[top][cam]vstack=inputs=2[v]'
        last = 'v'
    cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', graph, '-map', f'[{last}]',
           '-frames:v', str(o.frames), '-r', str(o.fps), '-an',
           '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
           '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
           '-movflags', '+faststart', o.out]
    if o.dry:
        print(shlex.join(cmd))
        return
    subprocess.run(['nice', *cmd], check=True)
    print(f'{o.out}: {o.layout}, {o.frames} frames at {o.fps} fps, twin crop {cw}x{ch}+{x}+{y}')


if __name__ == '__main__':
    main()
