#!/bin/bash
# The film (code, media frames, voice) to the machine, in 300 MB parts, each checked by size. Renders, captures and takes stay home.
set -e; D="$(cd "$(dirname "$0")" && pwd)"; cd "$D/.."; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; node tools/build.mjs --quiet
tar --exclude ./node_modules --exclude ./out --exclude ./captures --exclude ./fx/render --exclude ./voice/takes --exclude ./pod -cf - . | split -b 300m - "$T/film.tar."
for f in "$T"/film.tar.*; do n=$(basename "$f"); "$D/p.sh" put "$f" "up/$n"; s=$("$D/p.sh" ls up | python3 -c "import json,sys; print(json.load(sys.stdin).get('$n'))"); [ "$s" = "$(wc -c < "$f" | tr -d ' ')" ] && echo "$n ok" || { echo "$n is the wrong size"; exit 1; }; done
