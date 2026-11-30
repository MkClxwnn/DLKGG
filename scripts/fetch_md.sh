#!/bin/bash
O=$1
for m in $(cat $O/../mids.txt); do
  [ -s $O/$m.json ] && continue
  for t in 1 2 3; do curl -s -f -o $O/$m.json --max-time 60 "https://api.deadlock-api.com/v1/matches/$m/metadata" && break; sleep 8; done; sleep 1
done
echo done
