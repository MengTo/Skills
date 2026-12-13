#!/usr/bin/env python3
"""Inventory a self-contained skinned GLB without extracting its textures."""

import argparse
import json
import struct
import sys
from pathlib import Path


def require(test, message):
    if not test:
        raise ValueError(message)


def read_document(f):
    head = f.read(20)
    require(len(head) == 20, "Truncated GLB")
    magic, version, length, n, kind = struct.unpack("<4sIII4s", head)
    require(
        magic == b"glTF" and version == 2 and kind == b"JSON",
        "Expected a GLB 2.0 JSON chunk",
    )
    require(
        0 < n <= min(64 * 1024**2, length - 28) and n % 4 == 0,
        "Invalid JSON chunk size",
    )
    require(f.seek(0, 2) == length, "File size disagrees with GLB header")
    f.seek(20)
    doc = json.loads(f.read(n))
    size, kind = struct.unpack("<I4s", f.read(8))
    require(
        kind == b"BIN\0" and 28 + n + size == length, "Expected one embedded BIN chunk"
    )
    require(
        len(doc["buffers"]) == 1
        and "uri" not in doc["buffers"][0]
        and 0 <= size - doc["buffers"][0]["byteLength"] <= 3,
        "Expected one local buffer",
    )
    return doc, f.tell(), size


def image_size(f, offset, view, limit):
    start = view.get("byteOffset", 0)
    end = start + view["byteLength"]
    require(
        view["buffer"] == 0 and 0 <= start < end <= limit,
        "Invalid embedded texture range",
    )
    f.seek(offset + start)
    raw = f.read(min(end - start, 1024 * 1024))
    if raw.startswith(b"\x89PNG\r\n\x1a\n") and raw[12:16] == b"IHDR":
        return struct.unpack_from(">II", raw, 16)
    if raw[:2] == b"\xff\xd8":
        i = 2
        while i + 8 <= len(raw) and raw[i] == 255:
            i += 1
            if raw[i] == 255:
                continue
            marker = raw[i]
            i += 1
            if 192 <= marker <= 207 and marker not in (196, 200, 204):
                h, w = struct.unpack_from(">HH", raw, i + 3)
                return w, h
            if marker in (217, 218):
                break
            length = struct.unpack_from(">H", raw, i)[0]
            require(length >= 2, "Invalid JPEG segment")
            i += length
    raise ValueError("Use the Blender master with embedded PNG or JPEG maps")


def audit(f, ashwyrm):
    doc, offset, limit = read_document(f)
    require(len(doc.get("skins", [])) == 1, "Expected one shared deformation rig")
    joints = doc["skins"][0]["joints"]
    require(len(set(joints)) == len(joints) > 0, "Empty or repeated joints")
    queue = list(doc["scenes"][doc.get("scene", 0)]["nodes"])
    seen = set()
    parts = {}
    sources = set()
    used = set()
    while queue:
        ix = queue.pop()
        require(
            ix not in seen and 0 <= ix < len(doc["nodes"]),
            "Repeated or invalid scene node",
        )
        seen.add(ix)
        node = doc["nodes"][ix]
        queue.extend(node.get("children", []))
        if "mesh" not in node:
            continue
        name = node["name"]
        require(
            name not in parts and node.get("skin") == 0,
            f"{name} has a duplicate name or missing shared skin",
        )
        extras = node.get("extras", {})
        source = extras.get("sourceSHA256", "")
        if source:
            sources.add(source)
        mesh = doc["meshes"][node["mesh"]]
        tris = 0
        for primitive in mesh["primitives"]:
            require(
                primitive.get("mode", 4) == 4 and "indices" in primitive,
                f"{name} needs indexed triangles",
            )
            count = doc["accessors"][primitive["indices"]]["count"]
            require(count > 0 and count % 3 == 0, f"{name} index count")
            tris += count // 3
            attrs = primitive["attributes"]
            fields = {"POSITION", "NORMAL", "TEXCOORD_0", "WEIGHTS_0", "JOINTS_0"}
            require(
                fields <= attrs.keys(),
                f"{name} missing {sorted(fields - attrs.keys())}",
            )
            require(
                len({doc["accessors"][attrs[k]]["count"] for k in fields}) == 1,
                f"{name} streams disagree",
            )
            mat = doc["materials"][primitive["material"]]
            pbr = mat["pbrMetallicRoughness"]
            for tex in (
                pbr["baseColorTexture"],
                pbr["metallicRoughnessTexture"],
                mat["normalTexture"],
            ):
                used.add(doc["textures"][tex["index"]]["source"])
        if ashwyrm:
            require(
                extras.get("partName") == name
                and len(source) == 64
                and extras.get("Visible triangles") == tris,
                f"{name} provenance or triangle count",
            )
        parts[name] = tris
    require(parts and set(joints) <= seen, "Missing mesh or unreachable joint")
    dims = {}
    for i in sorted(used):
        image = doc["images"][i]
        require("bufferView" in image, "External texture reference")
        w, h = image_size(f, offset, doc["bufferViews"][image["bufferView"]], limit)
        size = f"{w}x{h}"
        dims[size] = dims.get(size, 0) + 1
    if ashwyrm:
        expected = {
            "Brooch",
            "Cinder",
            "Clasp",
            "Doublet",
            "Ember",
            "Hair",
            "Head",
            "Sash",
            "Scales",
            "Scales.R",
            "Scarf",
            "Trousers",
            "Wyrm",
        }
        expected.update(
            n + "." + s
            for n in ("Boot", "Bracer", "Glove", "Greave", "Sleeve")
            for s in "LR"
        )
        require(
            expected == parts.keys(),
            f"Unexpected or missing parts {sorted(expected ^ parts.keys())}",
        )
        require(
            len(sources) == 17 and len(joints) == 239,
            "Expected 17 masters and 239 joints",
        )
        require(dims == {"4096x4096": 51}, f"Unexpected active textures {dims}")
        require(
            len(doc["meshes"]) == 23 and len(doc["images"]) == 51,
            "Unexpected extra mesh or image",
        )
    return {
        "parts": dict(sorted(parts.items())),
        "triangles": sum(parts.values()),
        "masters": len(sources),
        "joints": len(joints),
        "imageSizes": dims,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument(
        "--ashwyrm",
        action="store_true",
        help="Enforce the 23 object, 17 master, 4K Ashwyrm profile",
    )
    args = parser.parse_args()
    try:
        with args.model.open("rb") as data:
            print(json.dumps(audit(data, args.ashwyrm), indent=2))
    except (OSError, ValueError, TypeError, KeyError, IndexError, struct.error) as exc:
        sys.exit(f"Cannot validate {args.model.name} · {exc}")
