#!/bin/zsh
# check.sh DIR CUT : the checks every export gets, on DIR/out/CUT.mp4 (read every line; FAIL lines must be fixed):
# size, frame size and rate, bt709, loudness and true peak, silences over 1 s, the transcript (to read word for word
# against the script), frozen picture over 1.5 s, banned names readable on screen (short.json check.banned, Vision OCR
# on a frame every half second), the twin's lip sync, and the text layer's 3:4 bounds and word order.
K=${0:A:h}; D=${1:A}; c=$2; f=$D/out/$c.mp4; [ -s $f ] || { echo "no $f"; exit 1; }
export WHISPER_MODEL=${WHISPER_MODEL:-$HOME/Library/Caches/whisper.cpp/ggml-large-v3-turbo-q5_0.bin}
echo "== file"; bash $K/../../long-video-to-short/scripts/check_export.sh $f 30   # from the long-video-to-short skill beside this one
echo; echo "== frozen picture over 1.5 s (only the end hold should be here)"
fr=$(ffmpeg -nostdin -hide_banner -i $f -vf freezedetect=n=0.002:d=1.5 -an -f null - 2>&1 | grep -E 'freeze_(start|duration)' | sed 's/.*\] /  /'); echo "${fr:-  none}"
B=$(python3 -c "import json;print(','.join(json.load(open('$D/short.json')).get('check',{}).get('banned',[])))")
if [ -n "$B" ]; then echo "== banned names on screen"
  mkdir -p $K/.bin; [ -x $K/.bin/ocr ] || swiftc -O $K/ocr.swift -o $K/.bin/ocr 2>/dev/null
  t=$D/out/ocr-$c; rm -rf $t; mkdir -p $t; ffmpeg -nostdin -v error -i $f -vf fps=2 -q:v 3 $t/%04d.jpg
  $K/.bin/ocr "$B" $t/*.jpg | tail -20; rm -rf $t; fi
echo "== lip sync"; $K/py.sh $K/lipsync.py $D
echo "== text layer"; node $K/safe.mjs $D
