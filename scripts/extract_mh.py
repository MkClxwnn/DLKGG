import json,sys,os
# argv: raw_path out_path heroes_csv
raw,out,heroes=sys.argv[1],sys.argv[2],[int(x) for x in sys.argv[3].split(',') if x]
try: mh=json.load(open(raw))
except Exception: mh=[]
if not isinstance(mh,list): mh=[]
res={'badge':0,'h':{}}
lat=sorted([r for r in mh if r.get('ranked_display_badge')],key=lambda r:-r['start_time'])
if lat: res['badge']=lat[0]['ranked_display_badge']
for hid in heroes:
    rows=[r for r in mh if r['hero_id']==hid and r.get('game_mode')==1]
    rows.sort(key=lambda r:-r['start_time'])
    res['h'][hid]={'tm':len(rows),'tw':sum(1 for r in rows if r['match_result']==r['player_team']),
      'ms':[{'id':r['match_id'],'t':r['start_time'],'d':r['match_duration_s'],'r':1 if r['match_result']==r['player_team'] else 0,'k':r['player_kills'],'de':r['player_deaths'],
             'a':r['player_assists'],'nw':r['net_worth'],'lv':r.get('hero_level'),'mo':'R' if r.get('match_mode')==4 else 'N','b':r.get('ranked_display_badge') or 0} for r in rows[:10]]}
json.dump(res,open(out,'w'))
os.remove(raw)
