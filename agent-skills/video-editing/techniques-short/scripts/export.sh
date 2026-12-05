#!/bin/zsh
# export.sh DIR CUT [MB] : the cut's sections + its mix -> DIR/out/CUT-master.mp4 (sections joined, crf 10) and
# DIR/out/CUT.mp4 (two-pass x264 aimed at MB, default 28.3, so it lands under 30 MB; bt709 tags on the stream itself,
# or it plays dark or washed out on YouTube).
set -e; D=${1:A}; c=$2; mb=${3:-28.3}; cd $D; mkdir -p out
python3 -c "import json;C=json.load(open('short.json'));print('\n'.join(f\"file '$D/sec/{n}.mp4'\" for n in [m[0] for m in C['main']]+['end-$c']))" > out/list-$c.txt
ffmpeg -nostdin -v error -y -f concat -safe 0 -i out/list-$c.txt -i mix-$c.wav -map 0:v -map 1:a -c:v copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a aac -b:a 256k -shortest -movflags +faststart out/$c-master.mp4
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/$c-master.mp4); kb=$(python3 -c "print(int($mb*8*1024/$d-200))")
for p in 1 2; do a=(-an -f null /dev/null); [ $p = 2 ] && a=(-c:a aac -b:a 192k -movflags +faststart out/$c.mp4)
  nice -n 12 ffmpeg -nostdin -v error -y -i out/$c-master.mp4 -c:v libx264 -preset slow -b:v ${kb}k -maxrate $((kb*2))k -bufsize 12M -pass $p -passlogfile out/x264$c -threads 4 -profile:v high -x264-params colorprim=bt709:transfer=bt709:colormatrix=bt709 -g 120 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 $a
done
rm -f out/x264$c*; ls -la out/$c.mp4
