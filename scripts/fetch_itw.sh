#!/bin/bash
O=$1; P=1793394000; A=https://api.deadlock-api.com/v1/analytics
for h in $(cat $O/../hids.txt); do
  for w in "1|max_bought_at_s=599" "2|min_bought_at_s=600&max_bought_at_s=1199" "3|min_bought_at_s=1200"; do
    n=${w%%|*}; q=${w#*|}
    [ -s $O/$h-$n.json ] && continue
    for t in 1 2 3; do curl -s -f -o $O/$h-$n.json --max-time 90 "$A/item-stats?hero_id=$h&min_unix_timestamp=$P&min_matches=50&$q" && break; sleep 3; done
  done
done
echo done
