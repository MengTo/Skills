"""Render the Slipstream lower third as transparent PNG or single-play APNG."""
import argparse
from pathlib import Path
from random import Random
import textwrap

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = Path(__file__).resolve().parents[1] / "assets" / "JetBrainsMono-Regular.ttf"
GOLD = (228, 237, 64, 255)
MINT = (116, 223, 209, 255)
WHITE = (232, 237, 230, 255)


def plate(width, rows, seed):
    extra = (rows - 1) * 52
    image = Image.new("RGBA", (width + 6, 170 + extra))
    poly = [(28, 11), (width-47, 11), (width-35, 21), (width-15, 21),
            (width-15, 120+extra), (width-38, 146+extra), (15, 146+extra), (15, 26)]
    shadow = ImageDraw.Draw(image)
    shadow.polygon([(x+4, y+6) for x, y in poly], fill=(0, 0, 0, 205))
    image = image.filter(ImageFilter.GaussianBlur(5))
    draw = ImageDraw.Draw(image)
    draw.polygon(poly, fill=(12, 18, 21, 245))
    draw.line(poly[:4], fill=(77, 103, 98, 215), width=2)
    draw.polygon([(15,24),(27,11),(32,11),(20,25),(20,93),(15,98)], fill=GOLD)
    for y in range(19, 138 + extra, 8):
        draw.line((25,y,width-40,y), fill=(26,34,36,232))
    rng = Random(seed)
    for _ in range(width // 4):
        x = rng.randint(27, width-48)
        y = rng.choice([rng.randint(14,22), rng.randint(128+extra,143+extra)])
        draw.line((x,y,x+rng.randrange(1,9),y), fill=rng.choice(
            [(55,63,59,210),(79,83,64,175),(18,23,24,220)]))
    for i, color in enumerate([MINT, MINT, (230,94,72,255)]):
        x = width - 83 + i*9
        draw.line((x,31,x+4,24), fill=color, width=3)
    return image


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("output", type=Path, help=".png for a still or .apng for motion")
    p.add_argument("--label", required=True)
    p.add_argument("--text", required=True)
    p.add_argument("--max-width", type=int, default=1680, help="4K design pixels")
    p.add_argument("--scale", type=float, default=1, help="use 0.5 for 1080p")
    p.add_argument("--seconds", type=float, default=3.9)
    p.add_argument("--seed", type=int, default=889)
    a = p.parse_args()
    if not 320 <= a.max_width <= 7680 or not 0.1 <= a.scale <= 3 or not 0.1 <= a.seconds <= 60:
        p.error("Use a width of 320–7680, scale of 0.1–3, and duration of 0.1–60 seconds.")
    if a.output.suffix.lower() not in (".png",".apng"):
        p.error("Choose a .png or .apng output.")
    label = " ".join(a.label.split()).upper().replace(" / ", "  /  ")
    body = " ".join(a.text.split())
    header = ImageFont.truetype(str(FONT), 26)
    font = ImageFont.truetype(str(FONT), 40)
    usable = a.max_width - 108
    lines = textwrap.wrap(body, width=max(1,int(usable/font.getlength("M"))))
    if not lines or not label or header.getlength(label) + 202 > a.max_width:
        p.error("Supply copy and a label that fits the maximum width.")
    width = int(max(header.getlength(label)+196, max(font.getlength(s) for s in lines)+102))
    base = plate(width, len(lines), a.seed)
    ImageDraw.Draw(base).text((47,23), label, font=header, fill=GOLD)
    count = sum(map(len,lines))
    frames = max(1,round(a.seconds*24))
    entrance = min(frames,max(6,min(round(frames*.36),round(.17*len(body)+4))))

    def draw_frame(tick):
        image = base.copy()
        draw = ImageDraw.Draw(image)
        shown = int(count*((tick+1)/entrance)**.82) if tick < entrance else count
        for row, line in enumerate(lines):
            y = 66 + row*52
            visible = line[:max(0,shown)]
            if tick in (2,5) and tick < entrance:
                nudge = -3 if tick == 2 else 3
                draw.text((47+nudge,y+1),visible,font=font,fill=(218,83,74,210))
                draw.text((47-nudge,y-1),visible,font=font,fill=(59,175,175,220))
            draw.text((47,y),visible,font=font,fill=WHITE)
            if 0 <= shown < len(line):
                x = 52 + int(font.getlength(visible))
                draw.rectangle((x,y+8,x+4,y+42),fill=MINT)
            shown -= len(line)
        if tick in (2,7) and tick < entrance:
            y = 56 if tick == 2 else 114
            image.paste(image.crop((24,y,width-45,y+2)),(31,y))
        if a.scale != 1:
            image = image.resize(tuple(round(s*a.scale) for s in image.size),Image.Resampling.LANCZOS)
        return image

    if a.output.suffix.lower() == ".png":
        draw_frame(entrance).save(a.output)
        return
    images = [draw_frame(i) for i in range(entrance)]
    times = [round(1000*i/24) for i in range(entrance+1)]
    durations = [b-a for a,b in zip(times,times[1:])]
    if frames > entrance:
        images.append(draw_frame(entrance))
        durations.append(round(1000*frames/24)-times[-1])
    images[0].save(a.output,format="PNG",save_all=True,append_images=images[1:],
                   duration=durations,loop=1,disposal=0,blend=0)


if __name__ == "__main__":
    main()
