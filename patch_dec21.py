import json,re,sys,collections
sys.path.insert(0,'/home/claude/tools')
from badal import target
P='/home/claude/tarkeeb/data.json'
d=json.load(open(P)); ay=d['ayat']; A={a['ref']:a for a in ay}
H=re.compile('[\u064B-\u065F\u0670\u0640\u06E1-\u06ED\u06D6-\u06DC]')
def nz(s):
    s=H.sub('',s or ''); s=re.sub('[أإآٱ]','ا',s); s=s.replace('ی','ي').replace('ى','ي').replace('ۃ','ة').replace('ک','ك').replace('ہ','ه')
    return re.sub('[^\u0621-\u064A]','',s)
def addinfo(c,t):
    if t in (c.get('info') or ''): return
    c['info']=(c['info']+' · '+t) if c.get('info') else t
log=collections.Counter()
# ---- 2 Badal targets
OVR={'3:173':('اَلَّذِیْنَ','3:172'),'19:61':('الْجَنَّةَ','19:60'),'21:3':('اَسَرُّوا کا فاعل (وْا)',None),
     '22:40':('الَّذِیْنَ (لِلَّذِیْنَ)','22:39'),'22:41':('مَنْ (مَنْ یَّنْصُرُهٗ)','22:40'),'25:17':('عِبَادِیْ',None),
     '27:91':('هٰذِهِ',None),'29:31':('هٰذِهِ',None),'29:34':('هٰذِهِ',None),'38:65':('اِلٰهٍ',None),'50:26':('كُلَّ كَفَّارٍ','50:24')}
for ai,a in enumerate(ay):
    for j,c in enumerate(a['cols']):
        m=re.fullmatch(r'Badal( \d+)?',(c.get('r') or '').strip())
        if not m: continue
        if a['ref'] in OVR: t,src=OVR[a['ref']]; how='prev' if src else 'same'
        else:
            t,how=target(ay,ai,j); src=ay[ai-1]['ref'] if how=='prev' else None
        if not t: continue
        t0=t.split(' (')[0] if 'فاعل' not in t else t
        c['r']=('Badal'+(m.group(1) or '')+' '+t0).strip()
        if re.search('بدل|Badal', c.get('info') or ''): pass
        elif how.startswith('illa'):
            if how=='illa-la': addinfo(c,f'بدل: {t0} (لَا کے اسم) کے محل سے، اِلَّا کے بعد')
            elif how=='illa-verb': addinfo(c,f'بدل: {t.replace(" کا فاعل"," کے فاعل")} سے، اِلَّا کے بعد')
            else: addinfo(c,f'بدل: {t0} سے، اِلَّا کے بعد')
        elif src: addinfo(c,f'بدل: پچھلی آیت ({src}) کے {t} کا')
        log['badal']+=1
# ---- 3 Istikhara عَنْ صلہ
for du in d['duas']:
    for a in du['parts']:
        if a['ref']!='d1:3': continue
        for c in a['cols']:
            if c.get('t')=='HJ' and nz(c['ar']).startswith('عن'):
                c['n']='و'; c['g']='صلہ'; c['info']='عَنْ: اِصْرِفْ کا صلہ'; log['sila']+=1
# ---- 4 کیا؟ → کس کو؟
def fixq(c):
    if (c.get('r') or '').strip() in ('کیا؟ yes','کیا؟ Yes'):
        if (c.get('g') or '')=='ق و ل': c['r']='کس سے؟ کیا؟ yes'
        else: c['r']='کس کو؟ yes'
        return 1
    return 0
for a in ay:
    for c in a['cols']: log['q']+=fixq(c)
for du in d['duas']:
    for a in du['parts']:
        for c in a['cols']: log['q_dua']+=fixq(c)
for w in d['ws']:
    for it in w.get('items',[]):
        for c in it.get('cols',[]): log['q_ws']+=fixq(c)
# ---- 5 merge duplicate sarf cards (one card per root + باب)
S=d['sarf']
def items(cell): return [x.strip() for x in re.split('[،,]',re.sub('[{}]','',cell or '')) if x.strip()]
grp=collections.OrderedDict()
for e in S: grp.setdefault((e['key'],e['root']),[]).append(e)
# meanings from the verb cells
VM=collections.defaultdict(collections.Counter)
BA={'ن':'ن','ض':'ض','س':'س','ف':'ف','ک':'ک','ح':'ح'}
for a in ay:
    for c in a['cols']:
        if c.get('t','').startswith(('V','COM','-veVM','-veCOM')) and c.get('c') and c.get('g') and c.get('d'):
            VM[(c['g'].replace(' ',''),c['d'])][c['c'].strip()]+=1
def baab(e): m=re.search(r'\((.*?)\)',e['root']); return m.group(1).strip() if m else ''
out=[]
for k,es in grp.items():
    if len(es)==1: out.append(es[0]); continue
    es=sorted(es,key=lambda e:(e['from']!='your file',e['grp']))
    p=dict(es[0]); p['rows']=[list(r) for r in p['rows']]
    have=[set() for _ in range(6)]
    for r in p['rows']:
        for i,x in enumerate(r[:6]): have[i].update(nz(y) for y in items(x))
    froms=[p['from']]; notes=[p.get('note','')] ; refs=list(p.get('refs') or [])
    for e in es[1:]:
        for r in e['rows']:
            new=[i for i,x in enumerate(r[:6]) if any(nz(y) not in have[i] for y in items(x))]
            if not new: continue
            # fill into a matching row (same ماضی/مضارع or an empty one) when only the empty columns are new
            tgt=None
            for pr in p['rows']:
                if all((not r[i]) or (not pr[i]) or nz(pr[i])==nz(r[i]) or all(nz(y) in have[i] for y in items(r[i])) for i in range(min(6,len(r)))) and any(pr[:2]) and (nz(pr[0])==nz(r[0]) or not r[0]):
                    tgt=pr; break
            if tgt is not None:
                for i in new:
                    tgt[i]=(tgt[i]+'، '+r[i]) if tgt[i] else r[i]
            else: p['rows'].append(list(r))
            for i,x in enumerate(r[:6]): have[i].update(nz(y) for y in items(x))
        if e['from'] not in froms: froms.append(e['from'])
        n=(e.get('note') or '').strip()
        if n and n not in ' '.join(notes): notes.append(n)
        for r in e.get('refs') or []:
            if r not in refs: refs.append(r)
        log['sarf_dropped']+=1
    p['from']=' · '.join(froms); p['note']=' '.join(x for x in notes if x).strip()
    if refs: p['refs']=refs
    out.append(p)
d['sarf']=out
# meaning m from the Quran's verb cells of this root + باب
for e in d['sarf']:
    cnt=VM.get((e['root'].split('(')[0].replace(' ',''),baab(e)))
    if not cnt: continue
    top=cnt.most_common()
    keep=[m for m,n in top if n>=max(2,top[0][1]*0.25)][:3] or [top[0][0]]
    newm='، '.join(keep)
    if newm!=e.get('m'): e['m']=newm; log['m']+=1
# ---- 6 لامِ جنس
FIRM='اَلْ: لامِ جنس'
BOTH='اَلْ: لامِ جنس (یا لامِ عہد، دونوں قول)'
for a in ay:
    for c in a['cols']:
        if re.fullmatch('(و|ف|ل)?الحمد',nz(c.get('ar'))) or nz(c.get('ar'))=='لحمد':
            addinfo(c,FIRM+' (ہر قسم کی تعریف)'); log['hamd']+=1
LIST=[('2:13','السفهاء',0),('2:25','الانهر',1),('2:60','الحجر',0),('9:97','الاعراب',1),('11:9','الانسان',1),('11:116','القرون',0),('11:40','التنور',0),
 ('16:9','السبيل',0),('19:66','الانسان',1),('21:83','الضر',1),('2:179','القصاص',1),('2:147','الحق',0),('2:183','الصيام',1),('2:217','الشهر',0),('5:2','الشهر',1),
 ('2:237','النكاح',1),('36:41','الفلك',0),('48:28','الدين',1),('55:15','الجان',1),('94:5','العسر',1),('94:6','العسر',1),('4:128','الصلح',0),('5:64','الارض',0),('7:128','الارض',0),
 ('69:17','الملك',1),('89:1','الفجر',1),('3:36','الذكر',0),('3:119','الكتب',0),('39:69','الكتب',1),('2:259','الناس',0),('6:93','الظلمون',0),('37:10','الخطفة',1),
 ('42:48','الانسان',1),('55:3','الانسان',1),('76:1','الانسان',0),('90:4','الانسان',1),('100:6','الانسان',1),('103:2','الانسان',1),('103:1','العصر',1)]
miss=[]
for ref,w,firm in LIST:
    a=A.get(ref); hit=0
    for c in (a['cols'] if a else []):
        x=nz(c.get('ar'))
        if x==w or x.endswith(w[2:]) and x[:-len(w[2:])] in ('ال','وال','فال','بال','لل','ل','كال','ب'):
            addinfo(c,FIRM if firm else BOTH); hit=1; log['jins']+=1; break
    if not hit: miss.append((ref,w))
print(dict(log)); print('jins miss',miss)
json.dump(d,open(P,'w'),ensure_ascii=False,separators=(',',':'))
