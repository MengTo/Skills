#!/usr/bin/env python3
"""Test the Ashwyrm wind response and pinned zones on the portable Blender GLB."""

import argparse
import json
import struct
import sys
from pathlib import Path

import numpy as np


def require(ok, message):
    if not ok:
        raise ValueError(message)


def vectors(doc, raw, key):
    """Read VEC3 floats, including Blender's sparse target representation."""

    def table(field, n, dtype, width):
        view = doc["bufferViews"][field["bufferView"]]
        require(
            view["buffer"] == 0 and not view.get("extensions"),
            "Use the uncompressed master",
        )
        size = np.dtype(dtype).itemsize
        stride = view.get("byteStride", size * width)
        start = view.get("byteOffset", 0)
        base = start + field.get("byteOffset", 0)
        require(
            0 < n <= 10_000_000
            and stride >= size * width
            and 0 <= start <= base
            and base + (n - 1) * stride + size * width
            <= start + view["byteLength"]
            <= len(raw),
            "Invalid vector range",
        )
        return np.ndarray(
            (n, width), dtype=dtype, buffer=raw, offset=base, strides=(stride, size)
        )

    a = doc["accessors"][key]
    require(
        a["type"] == "VEC3"
        and a["componentType"] == 5126
        and 0 < a["count"] <= 10_000_000,
        "Expected float vectors",
    )
    result = (
        table(a, a["count"], "<f4", 3).copy()
        if "bufferView" in a
        else np.zeros((a["count"], 3), np.float32)
    )
    if "sparse" in a:
        s = a["sparse"]
        code = {5121: "u1", 5123: "<u2", 5125: "<u4"}[s["indices"]["componentType"]]
        ids = table(s["indices"], s["count"], code, 1)[:, 0]
        require(
            np.all(ids[1:] > ids[:-1]) and ids[-1] < len(result), "Invalid sparse index"
        )
        result[ids] = table(s["values"], s["count"], "<f4", 3)
    require(np.isfinite(result).all(), "Non-finite morph")
    return result


def maximum(delta, curve):
    """Bound the omitted vertices by triangle inequality, then test all possible maxima."""
    lengths = np.linalg.norm(delta, axis=2)
    bound = np.max(curve, axis=0) @ lengths.astype(float)
    ids = np.argsort(-bound)
    best = 0.0
    for off in range(0, len(ids), 256):
        if bound[ids[off]] + 1e-7 < best:
            break
        d = delta[:, ids[off : off + 256]].reshape(len(curve[0]), -1)
        best = max(
            best, float(np.linalg.norm((curve @ d).reshape(-1, 3), axis=1).max())
        )
    return round(best * 1000, 4)


def check(path):
    with path.open("rb") as f:
        magic, version, length, n, kind = struct.unpack("<4sIII4s", f.read(20))
        require(
            magic == b"glTF"
            and version == 2
            and kind == b"JSON"
            and n < 64 * 1024**2
            and length == path.stat().st_size,
            "Invalid GLB header",
        )
        doc = json.loads(f.read(n))
        size, kind = struct.unpack("<I4s", f.read(8))
        require(kind == b"BIN\0" and f.tell() + size == length, "Invalid BIN chunk")
        raw = np.memmap(path, dtype="u1", mode="r", offset=f.tell(), shape=(size,))
    bank = doc["scenes"][doc.get("scene", 0)]["extras"]["ashwyrmBreeze"]
    require(
        bank["version"] == 2 and bank["hz"] == 120 and bank["exposureHz"] == 48,
        "Expect the v2 Ashwyrm wind curves",
    )
    actions = {c["name"]: c for c in doc["animations"]}
    require(
        len(actions) == 25 and actions.keys() == bank["exposure"].keys(),
        "Missing exposure take",
    )
    for name, row in bank["sashShadow"].items():
        shadow = np.asarray(row)
        require(
            name in actions
            and shadow.shape == (5,)
            and np.all((shadow >= 0) & (shadow <= 1)),
            name + " invalid sash shadow",
        )
    for name, rows in bank["exposure"].items():
        values = np.asarray(rows)
        duration = max(
            doc["accessors"][s["input"]]["max"][0] for s in actions[name]["samplers"]
        )
        require(
            values.shape == (round(duration * 48) + 1, 2)
            and np.all((values >= 0) & (values <= 1)),
            name + " pressure timeline",
        )
    for a, b in [
        ("Sit down", "Sitting"),
        ("Sitting", "Stand from sitting"),
        ("Lie down", "Sleeping"),
        ("Sleeping", "Get up"),
    ]:
        require(
            bank["exposure"][a][-1] == bank["exposure"][b][0], a + " wind discontinuity"
        )
    require(not np.any(bank["exposure"]["Sleeping"]), "Wind under the sleeping actor")
    summary = {}
    for name, count in [("Scarf", 5), ("Sash", 5), ("Hair", 2)]:
        info = bank["objects"][name]
        node = next(n for n in doc["nodes"] if n.get("name") == name and "mesh" in n)
        mesh = doc["meshes"][node["mesh"]]
        require(
            info["names"] == mesh["extras"]["targetNames"]
            and len(set(info["names"])) == count,
            name + " target names",
        )
        require(len(mesh["primitives"]) == 1, name + " must have one visible surface")
        prim = mesh["primitives"][0]
        pos = vectors(doc, raw, prim["attributes"]["POSITION"])
        delta = np.array(
            [vectors(doc, raw, target["POSITION"]) for target in prim["targets"]]
        )
        require(
            delta.shape == (count, len(pos), 3)
            and np.all(np.linalg.norm(delta, axis=2).max(1) > 0.001),
            name + " missing or inactive target",
        )
        if name == "Scarf":
            pin = np.linalg.norm(pos - [-0.056, 1.355, 0.145], axis=1) < 0.047
        elif name == "Sash":
            pin = pos[:, 1] > 0.89
        else:
            pin = np.zeros(len(pos), bool)
        if name != "Hair":
            require(pin.sum() > 0, name + " pin mask is empty")
            require(
                np.max(np.linalg.norm(delta[:, pin], axis=2)) < 1e-6,
                name + " pin movement",
            )
        ranges = {}
        require(
            set(info["steady"]) == {"breeze", "crosswind", "gale"},
            "Missing wind preset",
        )
        for mode, table in [("gust", info["values"]), *info["steady"].items()]:
            c = np.asarray(table, dtype=float)
            require(
                c.shape == (421 if mode == "gust" else 1441, count)
                and np.all((c >= 0) & (c <= 1)),
                name + " " + mode + " bounds",
            )
            require(
                np.max(abs(c[0] - c[-1])) < 1e-6 and np.min(np.ptp(c, axis=0)) > 0.001,
                name + " " + mode + " static or discontinuous",
            )
            if mode == "gust":
                require(not c[0].any(), name + " loaded at rest")
            ranges[mode] = maximum(delta, c)
        require(
            ranges["gale"] > ranges["breeze"] > 0.0, name + " weak or reversed response"
        )
        summary[name] = {"pinnedVertices": int(pin.sum()), "maxBindTravelMm": ranges}
    return summary


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("model", type=Path)
    args = p.parse_args()
    try:
        print(json.dumps(check(args.model), indent=2))
    except (
        OSError,
        KeyError,
        IndexError,
        StopIteration,
        TypeError,
        ValueError,
        struct.error,
    ) as e:
        sys.exit(f"Wind check failed · {e}")
