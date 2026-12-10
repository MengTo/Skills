#!/usr/bin/env python3
"""
Extract razor-crisp, zero-halo transparent dry-brush ink lettering from any
high-contrast calligraphy plate (auto-detects dark-on-light or light-on-dark),
applies an optional two-stop vertical ink tint gradient, trims tightly to ink
bounds, and exports transparent WebP or PNG.

Usage:
  python3 extract_ink_alpha.py input.jpg output.webp \
    --top-color "#fffdf7" --bottom-color "#ebd39c" --gamma 0.88 --pad 12 --quality 92
"""
import argparse
import os
from PIL import Image


def parse_hex(hex_str: str) -> tuple[int, int, int]:
    h = hex_str.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        raise ValueError(f"Invalid hex color: {hex_str}")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def _luma(r: int, g: int, b: int) -> float:
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255.0


def extract_ink(
    input_path: str,
    output_path: str,
    top_hex: str = "#fffdf7",
    bottom_hex: str = "#ebd39c",
    polarity: str = "auto",
    bg_margin: float = 0.08,
    ink_cutoff: float = 0.16,
    gamma: float = 0.88,
    pad: int = 12,
    max_width: int = 1200,
    quality: int = 92,
) -> tuple[int, int, int, str]:
    img = Image.open(input_path).convert("RGB")
    if max_width > 0 and img.width > max_width:
        ratio = max_width / img.width
        img = img.resize((max_width, max(1, int(img.height * ratio))), Image.LANCZOS)

    w, h = img.size
    px = img.load()
    tr, tg, tb = parse_hex(top_hex)
    br, bg, bb = parse_hex(bottom_hex)

    # Sample perimeter border pixels to calibrate true background luminance & polarity
    border = []
    for x in range(0, w, max(1, w // 120)):
        border.append(_luma(*px[x, 0]))
        border.append(_luma(*px[x, h - 1]))
    for y in range(0, h, max(1, h // 120)):
        border.append(_luma(*px[0, y]))
        border.append(_luma(*px[w - 1, y]))
    border.sort()
    bg_med = border[len(border) // 2]

    if polarity == "auto":
        mode = "dark-on-light" if bg_med >= 0.5 else "light-on-dark"
    else:
        mode = polarity

    # Auto-calibrated background & full-ink floors with safety margin (eliminates paper vignette dust)
    if mode == "dark-on-light":
        bg_floor = min(0.98, max(0.55, border[int(len(border) * 0.10)] - bg_margin))
        ink_ceil = min(bg_floor - 0.15, ink_cutoff)
    else:
        bg_floor = max(0.02, min(0.45, border[int(len(border) * 0.90)] + bg_margin))
        ink_ceil = max(bg_floor + 0.15, 1.0 - ink_cutoff)

    alpha_img = Image.new("L", (w, h), 0)
    apx = alpha_img.load()
    span = max(1e-4, abs(bg_floor - ink_ceil))

    for y in range(h):
        for x in range(w):
            luma = _luma(*px[x, y])
            raw = (bg_floor - luma) / span if mode == "dark-on-light" else (luma - bg_floor) / span
            if raw <= 0.0:
                a = 0
            elif raw >= 1.0:
                a = 255
            else:
                a = int(round((raw ** gamma) * 255.0))
            apx[x, y] = a

    # Tight auto-crop to non-transparent ink bounds (alpha > 8 ignores faint stray specks)
    mask = alpha_img.point(lambda v: 255 if v > 8 else 0)
    bbox = mask.getbbox()
    if not bbox:
        raise RuntimeError(f"No ink strokes detected (mode={mode}, bg_med={bg_med:.2f}).")
    x0 = max(0, bbox[0] - pad)
    y0 = max(0, bbox[1] - pad)
    x1 = min(w, bbox[2] + pad)
    y1 = min(h, bbox[3] + pad)
    alpha_crop = alpha_img.crop((x0, y0, x1, y1))
    cw, ch = alpha_crop.size

    # Paint pure target pigment RGB directly (un-premultiplied -> zero white/dark fringe halo!)
    out = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    opx = out.load()
    acpx = alpha_crop.load()
    denom = max(1, ch - 1)
    for y in range(ch):
        t = y / denom
        st = t * t * (3.0 - 2.0 * t)
        cr = int(round(tr + (br - tr) * st))
        cg = int(round(tg + (bg - tg) * st))
        cb = int(round(tb + (bb - tb) * st))
        for x in range(cw):
            a = acpx[x, y]
            if a > 0:
                opx[x, y] = (cr, cg, cb, a)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    ext = os.path.splitext(output_path)[1].lower()
    if ext == ".webp":
        out.save(output_path, "WEBP", quality=quality, method=6)
    else:
        out.save(output_path, "PNG", optimize=True)

    return cw, ch, os.path.getsize(output_path), mode


def main():
    p = argparse.ArgumentParser(description="Extract zero-halo dry-brush ink lettering to transparent WebP/PNG.")
    p.add_argument("input", help="Source high-contrast calligraphy image")
    p.add_argument("output", help="Destination .webp or .png path")
    p.add_argument("--top-color", default="#fffdf7", help="Top gradient ink hex color (default: #fffdf7 ivory)")
    p.add_argument("--bottom-color", default="#ebd39c", help="Bottom gradient ink hex color (default: #ebd39c warm gold)")
    p.add_argument("--polarity", choices=["auto", "dark-on-light", "light-on-dark"], default="auto")
    p.add_argument("--bg-margin", type=float, default=0.08, help="Safety margin away from sampled border luminance")
    p.add_argument("--ink-cutoff", type=float, default=0.16, help="Luminance distance from pure ink treated as 100% opaque")
    p.add_argument("--gamma", type=float, default=0.88, help="Alpha curve gamma (<1 preserves wispy dry-brush bristles)")
    p.add_argument("--pad", type=int, default=12, help="Transparent padding around trimmed ink bbox in pixels")
    p.add_argument("--max-width", type=int, default=1200, help="Resize master width before extraction (default: 1200)")
    p.add_argument("--quality", type=int, default=92, help="WebP quality 1-100 (default: 92)")
    args = p.parse_args()

    w, h, nbytes, mode = extract_ink(
        args.input, args.output,
        top_hex=args.top_color, bottom_hex=args.bottom_color,
        polarity=args.polarity, bg_margin=args.bg_margin, ink_cutoff=args.ink_cutoff,
        gamma=args.gamma, pad=args.pad, max_width=args.max_width, quality=args.quality,
    )
    print(f"Saved {args.output} ({w}x{h}, {nbytes / 1024:.1f} KB, detected={mode})")


if __name__ == "__main__":
    main()
