#!/bin/bash
# $1=account $2=heroes  ; env D,S
a=$1; hs=$2
[ -s "$D/mhs/$a.json" ] && exit 0
for t in 1 2 3; do
  code=$(curl -s -m 180 "https://api.deadlock-api.com/v1/players/$a/match-history" -o "$D/tmpmh/$a.json" -w "%{http_code}")
  [ "$code" = "200" ] && break; sleep 3
done
python3 -I "$S/scripts/extract_mh.py" "$D/tmpmh/$a.json" "$D/mhs/$a.json" "$hs"
