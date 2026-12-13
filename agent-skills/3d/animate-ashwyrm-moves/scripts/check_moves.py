#!/usr/bin/env python3
"""Profile the 25 Ashwyrm clips and compare rest cuts in an uncompressed GLB."""

import argparse
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np

TAKES = [
    "Relaxed Idle",
    "Idle",
    "Hair Turn",
    "Body Rig Study",
    "Walk",
    "Walking",
    "Walk Forward",
    "Running",
    "Strafe left",
    "Strafe right",
    "Walk backward",
    "One-handed strike",
    "Two-handed strike",
    "Staff cast",
    "Jab",
    "Hit Reaction",
    "Jump",
    "Dodge back",
    "Dodge roll",
    "Sit down",
    "Sitting",
    "Stand from sitting",
    "Lie down",
    "Sleeping",
    "Get up",
]
REST = [
    ("Sit down", "Sitting", "Stand from sitting"),
    ("Lie down", "Sleeping", "Get up"),
]
SIZES = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def inspect(path, full):
    with path.open("rb") as stream:
        magic, version, length, n, kind = struct.unpack("<4sIII4s", stream.read(20))
        require(
            magic == b"glTF"
            and version == 2
            and kind == b"JSON"
            and n < 64 * 1024**2
            and length == path.stat().st_size,
            "Bad GLB header",
        )
        doc = json.loads(stream.read(n))
        limit, kind = struct.unpack("<I4s", stream.read(8))
        start = stream.tell()
        require(
            kind == b"BIN\0" and length == start + limit, "Expected one embedded BIN"
        )
    raw = np.memmap(path, mode="r", dtype="u1", offset=start, shape=(limit,))

    def array(index):
        a = doc["accessors"][index]
        v = doc["bufferViews"][a["bufferView"]]
        require(
            v["buffer"] == 0
            and a["componentType"] == 5126
            and "sparse" not in a
            and "EXT_meshopt_compression" not in v.get("extensions", {}),
            "Use the uncompressed Blender master",
        )
        n = a["count"]
        k = SIZES[a["type"]]
        step = v.get("byteStride", 4 * k)
        vo = v.get("byteOffset", 0)
        pos = vo + a.get("byteOffset", 0)
        require(
            n >= 1
            and 4 * k <= step
            and 0 <= vo <= pos
            and pos + (n - 1) * step + 4 * k <= vo + v["byteLength"] <= limit,
            "Animation accessor out of range",
        )
        return np.ndarray(
            (n, k), dtype="<f4", buffer=raw, offset=pos, strides=(step, 4)
        )

    takes = {a["name"]: a for a in doc["animations"]}
    require(
        len(takes) == len(doc["animations"]) == 25 and takes.keys() == set(TAKES),
        f"Roster mismatch {sorted(set(TAKES) ^ takes.keys())}",
    )
    joints = set(doc["skins"][0]["joints"])
    cuts = {}
    result = {}
    anomalies = []
    for name in TAKES:
        clip = takes[name]
        ends = {}
        times = {}
        weight_nodes = []
        highest = 0.0
        fastest = ""
        for c in clip["channels"]:
            r = c["target"]
            k = (r["node"], r["path"])
            bone = doc["nodes"][k[0]]["name"]
            require(k not in ends, f"{name} duplicate channel {bone}")
            sampler = clip["samplers"][c["sampler"]]
            require(
                sampler.get("interpolation", "LINEAR") in ("LINEAR", "STEP"),
                "Bake curves as linear or stepped",
            )
            tid = sampler["input"]
            if tid not in times:
                t = array(tid).ravel()
                require(
                    np.isfinite(t).all() and t[0] >= 0 and np.all(np.diff(t) > 0),
                    f"{name} key order",
                )
                times[tid] = t
            y = array(sampler["output"]).reshape(len(times[tid]), -1)
            require(np.isfinite(y).all(), f"{name} non-finite {bone}")
            if k[1] == "rotation":
                require(
                    y.shape[1] == 4
                    and np.max(abs(np.linalg.norm(y, axis=1) - 1)) < 0.002,
                    f"{name} invalid rotation {bone}",
                )
                if len(y) > 1:
                    v = y.astype(float)
                    v /= np.linalg.norm(v, axis=1, keepdims=True)
                    peak = math.degrees(
                        2
                        * math.acos(
                            min(1.0, float(np.min(abs((v[1:] * v[:-1]).sum(1)))))
                        )
                    )
                    if peak > highest:
                        highest, fastest = peak, bone
            elif k[1] == "weights":
                weight_nodes.append(bone)
                require(
                    len(
                        doc["meshes"][doc["nodes"][k[0]]["mesh"]]["primitives"][0][
                            "targets"
                        ]
                    )
                    == y.shape[1],
                    f"{name} weight width on {bone}",
                )
            else:
                require(
                    k[1] in ("translation", "scale") and y.shape[1] == 3,
                    f"{name} transform {bone}",
                )
            ends[k] = y[[0, -1]].astype(float)
        cuts[name] = ends
        require(
            all((j, "rotation") in ends for j in joints),
            f"{name} missing joint rotation",
        )
        if full:
            require(
                {"Scarf", "Head", "Glove.L", "Glove.R"} <= set(weight_nodes),
                f"{name} missing animated shape tracks",
            )
        duration = max(float(t[-1]) for t in times.values())
        require(duration > 0 and math.isfinite(duration), f"{name} has no duration")
        result[name] = {
            "seconds": round(duration, 5),
            "channels": len(ends),
            "morphs": sorted(weight_nodes),
            "largestRotationStepDeg": round(highest, 4),
            "joint": fastest,
        }
        if highest > 90:
            anomalies.append(name)
    pairs = {}
    for enter, hold, leave in REST:
        for a, b in [(enter, hold), (hold, hold), (hold, leave)]:
            before, after = cuts[a], cuts[b]
            require(before.keys() == after.keys(), f"{a} and {b} differ in channel set")
            worst = {"translation": 0.0, "rotation": 0.0, "weights": 0.0, "scale": 0.0}
            for key in before:
                u, v = before[key][-1], after[key][0]
                if key[1] == "rotation":
                    diff = math.degrees(
                        2
                        * math.acos(
                            min(
                                1.0,
                                abs(float(u @ v))
                                / (np.linalg.norm(u) * np.linalg.norm(v)),
                            )
                        )
                    )
                elif key[1] == "translation":
                    diff = float(np.linalg.norm(u - v)) * 1000
                else:
                    diff = float(np.max(abs(u - v)))
                worst[key[1]] = max(worst[key[1]], diff)
            pairs[a + " → " + b] = worst
            for channel, tol in {
                "translation": 0.1,
                "rotation": 0.1,
                "weights": 0.001,
                "scale": 0.0001,
            }.items():
                require(
                    worst[channel] <= tol,
                    f"{a} → {b} has a {channel} discontinuity of {worst[channel]:.6f}",
                )
    return {"takes": result, "restCuts": pairs, "inspectStepsOver90Degrees": anomalies}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("model", type=Path)
    p.add_argument(
        "--cloth",
        action="store_true",
        help="Require the additional scarf drive and animated facial and glove tracks",
    )
    args = p.parse_args()
    try:
        print(json.dumps(inspect(args.model, args.cloth), indent=2))
    except (OSError, TypeError, ValueError, KeyError, IndexError, struct.error) as exc:
        sys.exit(f"Motion check failed · {exc}")
