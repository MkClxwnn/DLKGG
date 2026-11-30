#!/bin/bash
i=0
while read m a; do i=$((i+1)); [ -s "$D/topmeta2/$i.json" ] && continue
  for t in 1 2 3 4; do
    code=$(curl -s -m 240 "https://api.deadlock-api.com/v1/matches/metadata?match_ids=$m&account_ids=$a&only_filtered_players=true&include_player_info=true&include_player_items=true&limit=1000" -o "$D/topmeta2/$i.json" -w "%{http_code}")
    [ "$code" = "200" ] && break; echo "chunk $i code $code retry $t"; rm -f "$D/topmeta2/$i.json"; sleep $((t*15))
  done
done < "$D/chunks2.txt"
echo done
