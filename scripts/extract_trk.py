import json,sys,os
raw,out=sys.argv[1],sys.argv[2]
try: mh=json.load(open(raw))
except Exception: mh=[]
if not isinstance(mh,list): mh=[]
rows=[r for r in mh if r.get('game_mode')==1 and r.get('match_mode') in (1,4)]
rows.sort(key=lambda r:-r['start_time'])
lat=[r for r in rows if r.get('ranked_display_badge')]
res={'badge':lat[0]['ranked_display_badge'] if lat else 0,'n':len(rows),
 'ms':[{'id':r['match_id'],'h':r['hero_id'],'t':r['start_time'],'d':r['match_duration_s'],'r':1 if r['match_result']==r['player_team'] else 0,'k':r['player_kills'],'de':r['player_deaths'],
        'a':r['player_assists'],'nw':r['net_worth'],'lv':r.get('hero_level'),'mo':'R' if r.get('match_mode')==4 else 'N','b':r.get('ranked_display_badge') or 0} for r in rows[:15]]}
json.dump(res,open(out,'w')); os.remove(raw)
