import json,glob,os,sys
D=sys.argv[1]; OUTD=sys.argv[2]
recs=json.load(open(OUTD+'/data.json'))
items={r['id'] for r in recs if r.get('rt')=='item'}
heroes={r['id'] for r in recs if r.get('rt')=='hero'}
meta={}
for f in glob.glob(D+'/topmeta/*.json')+glob.glob(D+'/topmeta2/*.json'):
    for m in json.load(open(f)):
        for p in m['players']: meta[(m['match_id'],p['account_id'])]=p
bname={}
def build_name(bid):
    if not bid: return None
    if bid in bname: return bname[bid]
    try:
        j=json.load(open(f'{D}/builds/{bid}.json')); n=j[0]['hero_build']['name'].strip() if j else None
    except Exception: n=None
    bname[bid]=n; return n
def final_items(p):
    out=[]
    for it in sorted(p.get('items') or [], key=lambda x:x['game_time_s']):
        i=it['item_id']
        if i in items and not it.get('sold_time_s') and i not in out: out.append(i)
    return out[:14]
mhs={}
def prof(a,hid):
    if a not in mhs:
        try: mhs[a]=json.load(open(f'{D}/mhs/{a}.json'))
        except Exception: mhs[a]=None
    r=mhs[a]
    if not r: return None
    v=r['h'].get(str(hid))
    if not v: return {'badge':r['badge'],'tm':0,'tw':0,'ms':[]}
    ms=[]
    for m in v['ms']:
        p=meta.get((m['id'],a)); m=dict(m)
        m['it']=final_items(p) if p else []
        bn=build_name(p.get('hero_build_id')) if p else None
        if bn: m['bn']=bn
        ms.append(m)
    return {'badge':r['badge'],'tm':v['tm'],'tw':v['tw'],'ms':ms}
tot=0;withp=0;withit=0
for reg in ['Europe','Asia','NAmerica','SAmerica','Oceania']:
    out=[]
    for hid in sorted(heroes):
        try: e=json.load(open(f'{D}/lb/{reg}-{hid}.json')).get('entries') or []
        except Exception: e=[]
        if not e: continue
        top=[]
        for x in e[:10]:
            a=(x.get('possible_account_ids') or [None])[0]
            p=prof(a,hid) if a else None
            tot+=1; withp+= bool(p and p['ms']); withit+= bool(p and any(m['it'] for m in p['ms']))
            top.append({'r':x['rank'],'n':x.get('account_name') or '—','p':p})
        out.append({'h':hid,'top':top})
    path=f'{OUTD}/ranked-{reg}.json'
    with open(path,'w') as f: f.write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in out)+'\n]\n')
    print(reg,len(out),'heroes',os.path.getsize(path)//1024,'KB')
print('players',tot,'with matches',withp,'with items',withit)
recs=[r for r in recs if r.get('rt')!='hlb']
with open(OUTD+'/data.json','w') as f: f.write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in recs)+'\n]\n')
print('data.json',os.path.getsize(OUTD+'/data.json')//1024,'KB')
