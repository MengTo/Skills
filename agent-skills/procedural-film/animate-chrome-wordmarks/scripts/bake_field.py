"""Bake a two-panel RGB data atlas for chrome.frag. Requires Pillow, NumPy, SciPy."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree


def signed(mask):
    return distance_transform_edt(mask) - distance_transform_edt(~mask)


def bake(source, target):
    image = Image.open(source).convert("RGBA")
    bounds = image.getchannel("A").getbbox()
    if bounds is None or image.getchannel("A").getextrema()[0] == 255:
        raise ValueError("Supply a logo with both transparent background and opaque strokes")
    glyph = image.crop(bounds).getchannel("A")
    glyph.thumbnail((960, 500), Image.Resampling.LANCZOS)
    pad = max(20, round(glyph.height * 0.23))
    ink = np.pad(np.array(glyph, dtype=float) / 255.0, pad)
    height, width = ink.shape
    span = height * 0.32
    mask = ink > 0.5
    if not mask.any():
        raise ValueError("The logo needs strokes with alpha above 50 percent")
    exact = gaussian_filter(signed(mask), 0.75)
    soft = signed(gaussian_filter(ink, max(1, glyph.height * 0.026)) > 0.37)

    # A gentle double bend carries three beads across the lettering.
    t = np.linspace(0, 1, max(512, width * 2))
    x = pad + t * (glyph.width - 1)
    y = (height - 1) * 0.5 + glyph.height * 0.21 * np.sin(2 * np.pi * t + 0.25)
    points = np.column_stack([x, y])
    traveled = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
    arc = traveled / traveled[-1]
    tree = cKDTree(points)
    def encode_signed(distance):
        return np.rint(127.5 + 127.5 * np.clip(distance / span, -1, 1)).astype("uint8")
    atlas = np.zeros((height * 2, width, 3), dtype="uint8")
    atlas[:height, :, 0] = encode_signed(exact)
    atlas[:height, :, 1] = encode_signed(soft)
    for first in range(0, height, 32):
        last = min(first + 32, height)
        yy, xx = np.mgrid[first:last, :width]
        dist, near = tree.query(np.stack((xx, yy), axis=-1))
        atlas[first:last, :, 2] = np.rint(255 * np.clip(dist / span, 0, 1))
        atlas[height+first:height+last, :, 0] = np.rint(255 * arc[near])
    Image.fromarray(atlas).save(target)
    print(f"{width} × {height} field, packed in {target}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("logo", type=Path)
    parser.add_argument("atlas", type=Path)
    args = parser.parse_args()
    bake(args.logo, args.atlas)
