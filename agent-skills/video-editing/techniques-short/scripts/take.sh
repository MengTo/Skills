#!/bin/zsh
# take.sh DIR TAKE... : records takes one at a time at low priority, each tried up to 6 times (a WebGL page under
# load can miss its ready check or jam a layout; a take that throws is simply run again). Logs in DIR/rec/logs.
K=${0:A:h}; D=${1:A}; shift; mkdir -p $D/rec/out $D/rec/logs
for i in "$@"; do echo "$(date +%H:%M:%S) $i"
  for try in 1 2 3 4 5 6; do
    nice -n 10 perl -e 'alarm 900; exec @ARGV' node $K/rec.mjs $D $i > $D/rec/logs/$i.log 2>&1
    tail -1 $D/rec/logs/$i.log | cut -c1-140; tail -1 $D/rec/logs/$i.log | grep -q ' done ' && break
  done
done; echo ALLDONE
