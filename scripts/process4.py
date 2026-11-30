import json,glob,os,sys
D=sys.argv[1]; OUTD=sys.argv[2]
recs=json.load(open(OUTD+'/data.json'))
heroes={r['id']:r for r in recs if r.get('rt')=='hero'}
items={r['id'] for r in recs if r.get('rt')=='item'}
# phases
ph={k:{x['hero_id']:x for x in json.load(open(f'{D}/ph_{k}.json'))} for k in ('early','mid','late')}
for hid,h in heroes.items():
    h['ph']={kk:[ph[k][hid]['wins'],ph[k][hid]['losses']] for k,kk in (('early','e'),('mid','m'),('late','l')) if hid in ph[k]}
with open(OUTD+'/data.json','w') as f: f.write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in recs)+'\n]\n')
# tracker
REG=['Europe','Asia','NAmerica','SAmerica','Oceania']
P={}
def ent(a,name):
    p=P.setdefault(a,{'i':a,'n':name or '—','g':[],'lb':[],'hl':[]})
    if (not p['n'] or p['n']=='—') and name: p['n']=name
    return p
pick=json.load(open(D+'/lbpick.json'))
for reg in REG:
    for e in json.load(open(f'{D}/lb/{reg}.json'))['entries'][:100]:
        a=pick.get(f"{reg}:{e['rank']}")
        if not a: continue
        p=ent(a,e.get('account_name')); p['lb'].append({'reg':reg,'r':e['rank']})
        if reg not in p['g']: p['g'].append(reg)
for f in glob.glob(D+'/lb/*-*.json'):
    reg,hid=os.path.basename(f)[:-5].split('-'); hid=int(hid)
    try: es=json.load(open(f)).get('entries') or []
    except Exception: es=[]
    for e in es[:10]:
        ids=e.get('possible_account_ids') or []
        if not ids: continue
        p=ent(ids[0],e.get('account_name')); p['hl'].append({'reg':reg,'h':hid,'r':e['rank']})
        if reg not in p['g']: p['g'].append(reg)
for p in P.values(): p['hl'].sort(key=lambda e:e['r'])
meta={}
for f in glob.glob(D+'/topmeta/*.json')+glob.glob(D+'/topmeta2/*.json')+glob.glob(D+'/trkmeta/*.json'):
    for m in json.load(open(f)):
        for pl in m['players']: meta[(m['match_id'],pl['account_id'])]=pl
def final_items(pl):
    out=[]
    for it in sorted(pl.get('items') or [], key=lambda x:x['game_time_s']):
        i=it['item_id']
        if i in items and not it.get('sold_time_s') and i not in out: out.append(i)
    return out[:14]
def ab_order(pl,hid):
    h=heroes.get(hid)
    if not h: return []
    sig=[a['id'] for a in h['ab']]; out=[]; lv=[0,0,0,0]
    for it in sorted(pl.get('items') or [], key=lambda x:x['game_time_s']):
        if it['item_id'] not in sig: continue
        k=sig.index(it['item_id'])
        if not it.get('upgrade_id'): out.append([k,0])
        elif lv[k]<3: lv[k]+=1; out.append([k,lv[k]])
    return out
idx=[];shards={}
NS=16
withms=0;withit=0
for n,(a,p) in enumerate(sorted(P.items(),key=lambda kv:kv[1]['n'].lower())):
    try: t=json.load(open(f'{D}/trk/{a}.json'))
    except Exception: t={'badge':0,'ms':[]}
    s=n%NS
    ms=[]
    for m in t['ms']:
        pl=meta.get((m['id'],a)); m=dict(m)
        m['it']=final_items(pl) if pl else []
        m['ao']=ab_order(pl,m['h']) if pl else []
        ms.append(m)
    withms+=bool(ms); withit+=bool(any(m['it'] for m in ms))
    idx.append({'i':a,'n':p['n'],'b':t.get('badge',0),'g':p['g'],'lb':p['lb'],'hl':p['hl'][:8],'s':s,'c':len(ms)})
    shards.setdefault(s,[]).append({'i':a,'ms':ms})
def wr(path,rows):
    with open(path,'w') as f: f.write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]\n')
wr(OUTD+'/tracker-index.json',idx)
for s,rows in shards.items(): wr(f'{OUTD}/tracker-{s}.json',rows)
print('players',len(idx),'with matches',withms,'with items',withit,'index KB',os.path.getsize(OUTD+'/tracker-index.json')//1024,
      'shard KB',[os.path.getsize(f'{OUTD}/tracker-{s}.json')//1024 for s in range(NS)])
