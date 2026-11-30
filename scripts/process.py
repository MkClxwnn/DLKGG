import json, re, os, sys, io, base64
from collections import defaultdict
from PIL import Image
D=sys.argv[1]; OUT=sys.argv[2]
L=lambda f: json.load(open(os.path.join(D,f)))
heroes=L('heroes.json'); items_all=L('items.json'); abil=L('abilities.json')
herostats=L('herostats.json'); bstats=L('buildstats.json'); istats=L('itemstats.json'); ihero=L('itemhero.json')

def clean(s):
    if not s: return ''
    s=re.sub(r'<span class="highlight">(.*?)</span>', r'⟦\1⟧', s, flags=re.S)
    s=re.sub(r'<br\s*/?>', ' ', s)
    s=re.sub(r'<[^>]+>', '', s)
    s=re.sub(r'\{[gs]:[^}]*\}', '', s)
    s=s.replace('\xa0',' ')
    return re.sub(r'\s+',' ',s).strip()

def isnum(v):
    try: float(str(v).rstrip('m')); return True
    except: return False

def fmt_prop(p):
    if not isinstance(p,dict): return None
    v=str(p.get('value',''))
    if v in ('','0','0.0') or v==str(p.get('disable_value','__')): return None
    label=(p.get('postvalue_label') or p.get('label') or '').strip()
    if not label: return None
    post=p.get('postfix','') or ''
    if p.get('display_units')=='EDisplayUnit_Meters' and not v.endswith('m'): post='m'
    pre=p.get('prefix','') or ''
    if '{s:sign}' in pre:
        sign='' if v.startswith('-') else '+'
        return f"{sign}{v}{post} {label}"
    lab=(p.get('label') or label).strip()
    if lab[:1].islower(): return f"{v}{post} {lab}"
    return f"{lab}: {v}{post}"

def img_b64(path, w, h=None):
    try:
        im=Image.open(path).convert('RGBA')
    except Exception: return None
    if h is None: h=round(im.height*w/im.width)
    im=im.resize((w,h), Image.LANCZOS)
    b=io.BytesIO(); im.save(b,'WEBP',quality=80); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()


STAT_NAME={'spirit':'poder espiritual','weapon':'daño de arma','melee':'daño cuerpo a cuerpo','boons':'nivel del héroe'}
DMG_CSS={'tech_damage':'spirit','bullet_damage':'weapon','melee_damage':'melee'}
def stat_source(sf):
    cls=sf.get('class_name'); spec=sf.get('specific_stat_scale_type'); ss=sf.get('scaling_stats') or []
    allst=set(ss)|{spec}
    if allst & {'EBaseWeaponDamageIncrease','EWeaponPower','EWeaponDamageScale'} or cls in ('scale_function_ability_weapon_damage','scale_function_kinetic_carbine_damage'): return 'weapon'
    if allst & {'ELightMeleeDamage','EHeavyMeleeDamage'}: return 'melee'
    if 'ETechPower' in allst: return 'spirit'
    if 'ELevelUpBoons' in allst or cls=='scale_function_healing_boon_scale': return 'boons'
    if cls in ('scale_function_tech_damage','scale_function_healing_spirit_scale') or (cls is None and spec is None): return 'spirit'
    return None
def num(v):
    try:
        f=float(str(v).rstrip('m')); return ('%g'%round(f,3))
    except: return None
def scaling(a):
    lines=[]; seen=set(); dts=[]
    for k,p in (a.get('properties') or {}).items():
        if not isinstance(p,dict): continue
        sf=p.get('scale_function') or {}
        coef=sf.get('stat_scale')
        css=p.get('css_class')
        v=num(p.get('value'))
        if css in DMG_CSS and v not in (None,'0') and any(t in k for t in ('Damage','DPS')) and not any(t in k for t in ('Bonus','Stolen','Amp','Pct','Threshold','Percent')):
            if DMG_CSS[css] not in dts: dts.append(DMG_CSS[css])
        if not coef: continue
        src=stat_source(sf)
        if not src: continue
        label=(p.get('label') or p.get('postvalue_label') or '').replace('\xa0',' ').strip()
        if not label: continue
        if label.startswith('de '): label=label[3:]
        label=label[:1].upper()+label[1:]
        if label in seen: continue
        seen.add(label)
        post=(p.get('postfix') or '').replace('\xa0',' ')
        if str(p.get('value','')).endswith('m'): post='m'
        c=('%g'%round(abs(float(coef)),3)); sign='−' if float(coef)<0 else '+'
        base=f"{v}{post} " if v not in (None,'0') and abs(float(v))>=0.05 else ''
        lines.append({'s':src,'t':f"{label}: {base}{sign} {c} × {STAT_NAME[src]}".replace(': + ',': ').replace(': − ',': −')})
    for l in lines:
        if l['s'] in ('spirit','weapon','melee') and 'Daño' in l['t'].split(':')[0] and l['s'] not in dts: dts.append(l['s'])
    order={'spirit':0,'weapon':1,'melee':2,'boons':3}
    lines.sort(key=lambda l:order[l['s']])
    return lines[:6], dts

SEC={'innate':'Pasivo base','passive':'Pasivo','active':'Activo','conditional':'Condicional'}
items={}
for i in items_all:
    if not i.get('shopable'): continue
    props=i.get('properties') or {}
    secs=[]
    for s in i.get('tooltip_sections') or []:
        for a in s.get('section_attributes') or []:
            text=clean(a.get('loc_string'))
            stats=[]
            for k in (a.get('properties') or [])+(a.get('elevated_properties') or [])+(a.get('important_properties') or []):
                f=fmt_prop(props.get(k))
                if f and f not in stats: stats.append(f)
            if text or stats: secs.append({'t':SEC.get(s.get('section_type'),s.get('section_type')),'d':text,'s':stats})
    desc=clean((i.get('description') or {}).get('desc'))
    if desc and not any(desc==x['d'] for x in secs): secs.insert(0,{'t':'Efecto','d':desc,'s':[]})
    items[i['id']]={'id':i['id'],'n':i['name'].replace('\xa0',' '),'slot':i['item_slot_type'],'tier':i['item_tier'],'cost':i.get('cost'),
        'act':bool(i.get('is_active_item')),'sec':secs,'img':img_b64(os.path.join(D,'raw',f"i{i['id']}.webp"),96,96)}
for s in istats:
    if s['item_id'] in items:
        items[s['item_id']].update(w=s['wins'],l=s['losses'],m=s['matches'],bt=round(s['avg_buy_time_s']))

abil_by_cls={a['class_name']:a for a in abil}
hs={s['hero_id']:s for s in herostats}
bybh=defaultdict(list)
for r in bstats: bybh[r['hero_id']].append(r)
ih=defaultdict(list)
for r in ihero:
    if r['item_id'] in items: ih[r['bucket']].append(r)

HT={'brawler':'Peleador','marksman':'Tirador','mystic':'Místico','assassin':'Asesino'}
out_h=[]
for h in heroes:
    hid=h['id']; s=hs.get(hid,{})
    ab=[]
    for k in ['signature1','signature2','signature3','signature4']:
        c=(h.get('items') or {}).get(k); a=abil_by_cls.get(c)
        if a:
            sc,dt=scaling(a)
            ab.append({'id':a['id'],'n':a['name'].replace('\xa0',' '),'d':clean((a.get('description') or {}).get('desc'))[:400],
              'img':img_b64(os.path.join(D,'raw',f"a{a['id']}.img"),56,56),'sc':sc,'dt':dt})
    sigids=[x['id'] for x in ab]
    builds=[]
    rows=sorted(bybh[hid], key=lambda r:-r['matches'])[:10]
    for r in rows:
        fp=os.path.join(D,'builds',f"{r['hero_build_id']}.json")
        try: bj=json.load(open(fp))
        except Exception: continue
        if not bj: continue
        hb=bj[0]['hero_build']; cats=[]
        for c in (hb.get('details') or {}).get('mod_categories') or []:
            ids=[m['ability_id'] for m in c.get('mods') or [] if m.get('ability_id') in items]
            if ids: cats.append({'n':clean(c.get('name'))[:60] or 'Items','i':ids})
        ao=[]; lv=[0,0,0,0]
        for cc in ((hb.get('details') or {}).get('ability_order') or {}).get('currency_changes') or []:
            aid=cc.get('ability_id')
            if aid not in sigids or (cc.get('delta') or 0)>=0: continue
            k=sigids.index(aid)
            if cc.get('currency_type')==2: ao.append([k,0])
            elif cc.get('currency_type')==1 and lv[k]<3: lv[k]+=1; ao.append([k,lv[k]])
        builds.append({'ao':ao,'id':r['hero_build_id'],'n':clean(hb.get('name'))[:90] or f"Build {r['hero_build_id']}",'d':clean(hb.get('description'))[:360],
          'v':hb.get('version'),'u':hb.get('last_updated_timestamp'),'w':r['wins'],'l':r['losses'],'m':r['matches'],'p':r['players'],'c':cats})
    itr=[{'i':r['item_id'],'w':r['wins'],'l':r['losses'],'m':r['matches']} for r in ih[hid]]
    itr.sort(key=lambda r:-r['m'])
    d=h.get('description') or {}
    out_h.append({'id':hid,'n':h['name'].replace('\xa0',' '),'type':HT.get(h.get('hero_type'),h.get('hero_type') or ''),'tags':h.get('tags') or [],'gun':h.get('gun_tag') or '',
      'cx':h.get('complexity'),'col':(h.get('colors') or {}).get('style_hex'),'role':clean(d.get('role')),'play':clean(d.get('playstyle')),'ab':ab,
      'w':s.get('wins',0),'l':s.get('losses',0),'m':s.get('matches',0),'k':s.get('total_kills',0),'de':s.get('total_deaths',0),'as':s.get('total_assists',0),'nw':s.get('total_net_worth',0),
      'img':img_b64(os.path.join(D,'raw',f"h{hid}.webp"),150),'b':builds,'it':itr[:60]})
out_h.sort(key=lambda x:x['n'])
import time
data={'gen':int(time.time()),'heroes':out_h,'items':sorted(items.values(),key=lambda x:(x['slot'],x['tier'],x['n']))}
recs=[{'rt':'meta','gen':data['gen'],'since':1793318400}]+[dict(rt='hero',**h) for h in out_h]+[dict(rt='item',**i) for i in data['items']]
with open(OUT,'w') as f:
    f.write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in recs)+'\n]\n')
print('heroes',len(out_h),'items',len(items),'size',os.path.getsize(OUT))
print(json.dumps(data['items'][5],ensure_ascii=False)[:900].replace(data['items'][5]['img'] or 'x','IMG'))
b=out_h[0]['b'][0]; print(out_h[0]['n'], b['n'], b['w'],b['l'], [ (c['n'],len(c['i'])) for c in b['c']])
print(sum(1 for x in items.values() if not x['img']), 'items no img', sum(1 for x in out_h if not x['img']),'heroes no img', sum(1 for x in out_h if len(x['ab'])<4),'heroes <4 abil')
