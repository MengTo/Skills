#!/bin/bash
# POD_URL=https://… ./p.sh put LOCAL REMOTE | get REMOTE LOCAL | ls DIR | job NAME FILE | log NAME
D="$(cd "$(dirname "$0")" && pwd)"; H=(-H "X-Token: $(cat "$D/token.txt")"); U="${POD_URL:?set POD_URL}"
case $1 in
  put) for i in 1 2 3 4 5; do curl -sS --fail -m 900 "${H[@]}" -T "$2" "$U/up/$3" > /dev/null && exit 0; sleep 5; done; exit 1;;
  get) curl -sS --fail -m 900 "${H[@]}" -o "$3" "$U/dl/$2";;
  ls) curl -sS --fail -m 60 "${H[@]}" "$U/ls/$2"; echo;;
  job) curl -sS --fail "${H[@]}" -T "$3" "$U/up/in/job-$2.sh" > /dev/null && echo "job $2 queued";;
  log) curl -sS -m 60 "${H[@]}" "$U/dl/in/job-$2.sh.log";;
esac
