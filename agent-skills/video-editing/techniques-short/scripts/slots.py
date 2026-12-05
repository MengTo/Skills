# slots.py DIR [LEAD] : one voice slot per camera section, for the twin to lip-sync (free; nothing is sent anywhere)
# Every section named in short.json "camera" (the shared ones once, "end" once per cut as end-CUT) is cut from
# voice-CUT.wav, with LEAD seconds of silence in front (default 0.4: frame 0 of the clip is a calm face, never mid-word)
# and 0.3 s after (the twin comes back about 0.12 s short). Writes DIR/twin/slots/NAME.mp3 and DIR/twin/slots.json
# ({NAME: {lead, seconds}}: compose.py reads the lead), and prints the seconds and the HeyGen price (about $0.10 a second).
import json, sys, os, subprocess as sp
os.chdir(sys.argv[1]); lead = float(sys.argv[2]) if len(sys.argv) > 2 else .4
C = json.load(open('short.json')); FPS = C.get('fps', 60); os.makedirs('twin/slots', exist_ok=True)
out = {}; total = 0
for i, cut in enumerate(C['ends']):
    S = {s['name']: s for s in json.load(open(f'timeline-{cut}.json'))['sections']}
    for name in C.get('camera', []):
        key = f'end-{cut}' if name == 'end' else name
        if key in out or name not in S: continue
        s = S[name]; a = s['start'] / FPS; d = s['frames'] / FPS
        sp.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{a:.4f}', '-t', f'{d:.4f}', '-i', f'voice-{cut}.wav',
                '-af', f'adelay={int(lead * 1000)}:all=1,apad=pad_dur=0.3', '-ar', '48000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '192k', f'twin/slots/{key}.mp3'], check=True)
        out[key] = dict(lead=lead, seconds=round(d + lead + .3, 2)); total += d + lead + .3
        print(f'{key:10s} {d + lead + .3:5.1f} s')
json.dump(out, open('twin/slots.json', 'w'), indent=1)
print(f'{len(out)} slots, {total:.1f} s, about ${total * .1:.2f} of HeyGen at 1080p')
