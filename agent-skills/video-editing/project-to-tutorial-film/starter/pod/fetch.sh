#!/bin/bash
# The rendered scenes back into fx/render/, sizes checked.
set -e; D="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$D/../fx/render"; "$D/p.sh" ls film/fx/render | python3 -c "import json,sys; [print(k, v) for k, v in json.load(sys.stdin).items() if not k.endswith('.part.mp4')]" | while read -r f n; do o="$D/../fx/render/$f"; [ -f "$o" ] && [ "$(wc -c < "$o" | tr -d ' ')" = "$n" ] || "$D/p.sh" get "film/fx/render/$f" "$o"; [ "$(wc -c < "$o" | tr -d ' ')" = "$n" ] || { echo "$f is the wrong size"; exit 1; }; done; echo "all here"
