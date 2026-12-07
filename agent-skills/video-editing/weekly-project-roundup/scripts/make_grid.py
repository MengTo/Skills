#!/usr/bin/env python3
"""Assemble four launch clips in reading order and verify the resulting MP4."""

import argparse
import json
import math
import os
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path


def probe(path, *options):
    command = ["ffprobe", "-v", "error", "-select_streams", "v:0", *options,
               "-of", "json", str(path)]
    return json.loads(subprocess.check_output(command))


def source_filter(path, start, rate, frames):
    fields = "width,height,avg_frame_rate,color_space,color_transfer,color_primaries"
    streams = probe(path, "-show_entries", "stream=" + fields)["streams"]
    if not streams:
        raise ValueError(f"{path.name} has no video stream")
    stream = streams[0]
    source_rate = stream.get("avg_frame_rate", "0/0")
    if source_rate == "0/0" or Fraction(source_rate) < rate:
        raise ValueError(f"{path.name} reports {source_rate} fps. Choose a matching master or a lower output rate.")
    print(f"{path.name}: {stream['width']}×{stream['height']}, {source_rate} fps, starting at {start:g}s", flush=True)
    color_transfer = stream.get("color_transfer", "unknown")
    primaries = stream.get("color_primaries", "unknown")
    if color_transfer not in {"unknown", "bt709", "iec61966-2-1"} or primaries not in {"unknown", "bt709"}:
        raise ValueError(f"{path.name} needs an SDR Rec.709 conversion before assembly.")
    # Untagged HD screen recordings commonly use Rec.709. Preserve the whole
    # display rectangle, including anamorphic inputs, before padding each tile.
    matrix = stream.get("color_space", "unknown")
    input_matrix = "bt709" if matrix == "unknown" else "auto"
    filters = [
        f"fps={rate}",
        f"trim=end_frame={frames}",
        "setpts=PTS-STARTPTS",
        "scale=1920:1080:force_original_aspect_ratio=decrease:force_divisible_by=2:"
        f"reset_sar=1:flags=lanczos:in_color_matrix={input_matrix}:out_color_matrix=bt709:out_range=tv",
        "format=yuv420p",
    ]
    if color_transfer == "iec61966-2-1":
        filters.append("colorspace=iall=bt709:itrc=srgb:all=bt709:format=yuv420p")
    filters.append("pad=1920:1080:(ow-iw)/2:(oh-ih)/2:black")
    return ",".join(filters)


def verify(path, rate, frames):
    result = probe(path, "-show_frames", "-show_entries",
                   "stream=width,height,time_base:frame=best_effort_timestamp")
    stream = result["streams"][0]
    timestamps = [f["best_effort_timestamp"] for f in result["frames"]]
    tick = Fraction(stream["time_base"])
    if (stream["width"], stream["height"]) != (3840, 2160) or len(timestamps) != frames:
        raise ValueError(f"Expected a 3840×2160 grid with {frames} frames. Check that every excerpt is long enough.")
    if any(pts * tick != i / rate for i, pts in enumerate(timestamps)):
        raise ValueError("The decoded frames do not follow the requested cadence.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("clips", nargs=4, type=Path, metavar="CLIP",
                        help="top left, top right, bottom left, bottom right")
    parser.add_argument("--starts", nargs=4, type=float, default=[0.0] * 4,
                        metavar="SECONDS", help="one in-point per clip")
    parser.add_argument("--seconds", type=int, default=11, help="excerpt length (default 11)")
    parser.add_argument("--fps", choices=["60", "30", "60000/1001", "30000/1001"], default="60")
    parser.add_argument("--output", required=True, type=Path, help="a new .mp4 file")
    args = parser.parse_args()
    if args.seconds <= 0 or any(not math.isfinite(t) or t < 0 for t in args.starts):
        parser.error("Choose a positive duration and nonnegative, finite start times.")
    output = args.output.absolute()
    if output.suffix.lower() != ".mp4" or output.exists():
        parser.error("Choose a new .mp4 output path.")
    rate = Fraction(args.fps)
    frames = round(args.seconds * rate)
    command = ["ffmpeg", "-v", "error", "-nostdin", "-filter_complex_threads", "4"]
    graph = []
    for i, (path, start) in enumerate(zip(args.clips, args.starts)):
        path = path.resolve(strict=True)
        chain = source_filter(path, start, rate, frames)
        graph.append(f"[{i}:v:0]{chain}[v{i}]")
        command.extend(["-threads", "2", "-ss", str(start), "-i", str(path)])
    graph.append("[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|1920_0|0_1080|1920_1080:shortest=1[grid]")
    with tempfile.TemporaryDirectory(dir=output.parent) as scratch:
        video = Path(scratch) / "grid.mp4"
        subprocess.run(command + [
            "-filter_complex", ";".join(graph), "-map", "[grid]", "-an", "-map_metadata", "-1",
            "-map_chapters", "-1", "-c:v", "libx264", "-threads", "8", "-preset", "fast", "-crf", "17",
            "-maxrate", "55M", "-bufsize", "75M", "-pix_fmt", "yuv420p", "-color_range", "tv",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-fps_mode", "passthrough", "-video_track_timescale", "60000",
            "-frames:v", str(frames), "-movflags", "+faststart", str(video),
        ], check=True)
        verify(video, rate, frames)
        os.link(video, output)
    print(f"{output}: verified {frames} frames at {rate} fps.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
