#!/bin/zsh
# py.sh SCRIPT ARGS : the kit's Python at low priority, with OpenCV, numpy and scipy
exec nice -n 12 uv run -q --with opencv-python-headless --with numpy --with scipy python "$@"
