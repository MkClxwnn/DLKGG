#!/bin/bash
a=$1; [ -s "$D/trk/$a.json" ] && exit 0
for t in 1 2 3; do code=$(curl -s -m 180 "https://api.deadlock-api.com/v1/players/$a/match-history" -o "$D/tmpmh/$a.json" -w "%{http_code}"); [ "$code" = "200" ] && break; sleep 3; done
python3 -I "$S/scripts/extract_trk.py" "$D/tmpmh/$a.json" "$D/trk/$a.json"
