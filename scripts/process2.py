import json, os, sys, glob, io, base64, datetime as dt
from collections import Counter
from PIL import Image
D=sys.argv[1]; OUT=sys.argv[2]
L=lambda f: json.load(open(os.path.join(D,f)))
recs=json.load(open(OUT))
meta=[r for r in recs if r['rt']=='meta'][0]
heroes={r['id']:r for r in recs if r['rt']=='hero'}
items={r['id'] for r in recs if r['rt']=='item'}
PATCH_TS=1793394000
meta['patch']={'n':'Halloween 2026 + Gameplay Update','d':int(dt.datetime(2026,10,30,20,51,tzinfo=dt.timezone.utc).timestamp()),
  'u':'https://store.steampowered.com/news/app/1422450/view/680765564125186045'}

def ts(s):
    if isinstance(s,(int,float)): return int(s)
    return int(dt.datetime.strptime(s,'%Y-%m-%d %H:%M:%S').replace(tzinfo=dt.timezone.utc).timestamp())
def final_items(p):
    out=[]
    for it in sorted(p.get('items') or [], key=lambda x:x['game_time_s']):
        i=it['item_id']
        if i in items and not it.get('sold_time_s') and i not in out: out.append(i)
    return out
MODE={'Ranked':'R','Unranked':'N'}
def ability_order(p,sigids):
    out=[]; lv=[0,0,0,0]
    for it in sorted(p.get('items') or [], key=lambda x:x['game_time_s']):
        if it['item_id'] not in sigids: continue
        k=sigids.index(it['item_id'])
        if not it.get('upgrade_id'): out.append([k,0])
        elif lv[k]<3: lv[k]+=1; out.append([k,lv[k]])
    return out
# --- recent 30 ranked matches per hero
for hid,h in heroes.items():
    rows=[]; sigids=[a['id'] for a in h['ab']]
    try: ms=L(f'recentr/{hid}.json')
    except Exception: ms=[]
    for m in ms:
        ps=[p for p in m['players'] if p.get('hero_id')==hid]
        if not ps: continue
        p=ps[0]; o=p.get('player_match_outcome')
        win = (o=='Win') if o in ('Win','Loss') else (m.get('winning_team')==p.get('team'))
        badge=m.get('average_badge') or max(m.get('average_badge_team0') or 0, m.get('average_badge_team1') or 0)
        team=p.get('team'); T0=m.get('average_badge_team0') or 0; T1=m.get('average_badge_team1') or 0
        mine=T0 if team=='Team0' else T1; theirs=T1 if team=='Team0' else T0
        al=[q['hero_id'] for q in m['players'] if q.get('team')==team and q is not p]
        en=[q['hero_id'] for q in m['players'] if q.get('team')!=team]
        rows.append({'id':m['match_id'],'t':ts(m['start_time']),'d':m.get('duration_s',0),'r':1 if win else 0,'k':p.get('kills',0),'de':p.get('deaths',0),'a':p.get('assists',0),
            'nw':p.get('net_worth',0),'lv':p.get('player_level'),'mo':MODE.get(m.get('match_mode'),'O'),'b':badge,'bm':mine,'be':theirs,'it':final_items(p)[:14],
            'al':al,'en':en,'ao':ability_order(p,sigids)})
    rows.sort(key=lambda r:-r['t']); h['rc']=rows[:30]

# --- tier list
bans={r['hero_id']:r for r in L('bans.json')}
def tiers(stats,K):
    rows=[r for r in stats if r['hero_id'] in heroes]
    total=sum(r['matches'] for r in rows)/12
    out=[]
    for r in rows:
        w,l=r['wins'],r['losses']; m=w+l
        adj=(w+0.5*K)/(m+K) if m else 0.5
        b=bans.get(r['hero_id'])
        out.append({'h':r['hero_id'],'w':w,'l':l,'m':r['matches'],'pr':r['matches']/total if total else 0,'adj':adj,
            'ban':(b['bans']/b['matches']) if b and b.get('matches') else None,
            'k':r.get('total_kills',0),'de':r.get('total_deaths',0),'as':r.get('total_assists',0)})
    out.sort(key=lambda x:-x['adj'])
    n=len(out); cuts=[('S',.12),('A',.34),('B',.66),('C',.88),('D',1.01)]
    for i,x in enumerate(out):
        q=(i+0.5)/n
        x['t']=next(t for t,c in cuts if q<c)
    return out
recs.append({'rt':'tier','mode':'all','since':PATCH_TS,'rows':tiers(L('tier_all.json'),3000)})
recs.append({'rt':'tier','mode':'high','since':PATCH_TS,'minb':81,'rows':tiers(L('tier_high.json'),800)})

# --- ranks
def b64(path,w):
    im=Image.open(path).convert('RGBA'); h=round(im.height*w/im.width); im=im.resize((w,h),Image.LANCZOS)
    b=io.BytesIO(); im.save(b,'WEBP',quality=82); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
for r in L('ranks.json'):
    p=os.path.join(D,'raw','ranks',f"{r['tier']}.webp")
    recs.append({'rt':'rank','tier':r['tier'],'n':r['name'],'col':r.get('color'),'img':b64(p,64) if os.path.exists(p) else None})

# --- leaderboards
REG=['Europe','Asia','NAmerica','SAmerica','Oceania']
for reg in REG:
    e=L(f'lb/{reg}.json').get('entries') or []
    recs.append({'rt':'lb','reg':reg,'top':[{'r':x['rank'],'n':x.get('account_name') or '—','h':(x.get('top_hero_ids') or [])[:3]} for x in e[:100]]})

# top players' matches
topmeta={}
for f in glob.glob(os.path.join(D,'topmeta','*.json')):
    for m in json.load(open(f)):
        for p in m['players']: topmeta[(m['match_id'],p['account_id'])]=(m,p)
bname={}
def build_name(bid):
    if not bid: return None
    if bid in bname: return bname[bid]
    try:
        j=json.load(open(os.path.join(D,'builds',f'{bid}.json'))); n=j[0]['hero_build']['name'].strip() if j else None
    except Exception: n=None
    bname[bid]=n; return n
tops=L('tops.json'); pairs=L('top_matches.json')
for reg in REG:
    for hid in heroes:
        key=f'{reg}-{hid}'
        try: e=L(f'lb/{key}.json').get('entries') or []
        except Exception: e=[]
        if not e: continue
        rec={'rt':'hlb','reg':reg,'h':hid,'top':[{'r':x['rank'],'n':x.get('account_name') or '—'} for x in e[:10]]}
        acc=tops.get(key)
        if acc:
            try: mh={r['match_id']:r for r in L(f'mh/{acc}.json')}
            except Exception: mh={}
            allh=[r for r in mh.values() if r['hero_id']==hid and r.get('game_mode')==1]
            badge=0
            latest=sorted([r for r in mh.values() if r.get('ranked_display_badge')],key=lambda r:-r['start_time'])
            if latest: badge=latest[0]['ranked_display_badge']
            ms=[]; bc=Counter()
            for mid in pairs.get(key,[]):
                r=mh.get(mid)
                if not r: continue
                mp=topmeta.get((mid,acc))
                it=final_items(mp[1]) if mp else []
                bid=None
                if mp:
                    for k in ('hero_build_id',):
                        bid=mp[1].get(k)
                if bid: bc[bid]+=1
                ms.append({'id':mid,'t':r['start_time'],'d':r['match_duration_s'],'r':1 if r['match_result']==r['player_team'] else 0,'k':r['player_kills'],'de':r['player_deaths'],
                    'a':r['player_assists'],'nw':r['net_worth'],'lv':r.get('hero_level'),'mo':'R' if r.get('match_mode')==4 else 'N','b':r.get('ranked_display_badge') or 0,'it':it[:14],
                    'bn':build_name(bid)})
            tw=sum(1 for r in allh if r['match_result']==r['player_team'])
            fav=bc.most_common(1)
            rec['best']={'n':e[0].get('account_name') or '—','badge':badge,'tm':len(allh),'tw':tw,'ms':ms,
                'fb':({'id':fav[0][0],'n':build_name(fav[0][0]),'c':fav[0][1]} if fav else None)}
        recs.append(rec)
meta['gen']=int(dt.datetime.now(dt.timezone.utc).timestamp())
with open(OUT,'w') as f:
    f.write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in recs)+'\n]\n')
print('size',os.path.getsize(OUT))
t=[r for r in recs if r['rt']=='tier']
for x in t: print(x['mode'],Counter(r['t'] for r in x['rows']), [(heroes[r['h']]['n'],round(r['adj']*100,1)) for r in x['rows'][:4]], [(heroes[r['h']]['n'],round(r['adj']*100,1)) for r in x['rows'][-3:]])
hb=[r for r in recs if r['rt']=='hlb']; print('hlb',len(hb),'with best',sum(1 for r in hb if r.get('best')), 'best w/ items', sum(1 for r in hb if r.get('best') and any(m['it'] for m in r['best']['ms'])))
print(json.dumps([r for r in hb if r.get('best')][0]['best'],ensure_ascii=False)[:600])
print(json.dumps(heroes[76]['rc'][0]))
