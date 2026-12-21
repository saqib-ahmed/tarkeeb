import json,re,sys
NOUN=re.compile(r'^(N|NF|NMF|NSM|NI|NMS|NZ|NTF|N-Masdar|NOZ|TOA|POA|DP|AP|NQ)\b')
def case(c):
    v=(c.get('c') or '').split('>')[-1].strip()
    return v if v in ('R','N','J') else ''
HARF=re.compile(r'^(H|HJ|HA|HN|HQ|-ve H|H-Nida)')
def target(ayat,ai,j):
    a=ayat[ai]; cs=a['cols']; c=cs[j]; k=case(c)
    # previous non-harf piece
    p=j-1
    while p>=0 and cs[p].get('ar','').startswith('ا') is False and HARF.match(cs[p].get('t') or '') : p-=1
    after_illa = any('اِلَّا' in (cs[q].get('ar') or '') for q in range(max(0,j-2),j))
    if after_illa:
        for q in range(j-1,-1,-1):
            if (cs[q].get('r') or '').startswith('N of لَا'): return cs[q]['ar'], 'illa-la'
        for q in range(j-1,-1,-1):
            x=cs[q]
            if 'اِلَّا' in x.get('ar',''): continue
            if NOUN.match(x.get('t') or '') and not re.match(r'^(Psr|.* bc)$',x.get('r') or '') and case(x)==k: return x['ar'],'illa-noun'
            if re.match(r'^(VP|VM|VPP|VMP|-veVM)',x.get('t') or '') : return f"{x['ar']} کا فاعل", 'illa-verb'
        return None,'illa-none'
    seq=[(ai,q) for q in range(j-1,-1,-1)]
    if ai>0 and ayat[ai-1]['s']==a['s']: seq+=[(ai-1,q) for q in range(len(ayat[ai-1]['cols'])-1,-1,-1)]
    for (bi,q) in seq[:25]:
        x=ayat[bi]['cols'][q]; r=x.get('r') or ''
        if not NOUN.match(x.get('t') or ''): continue
        if (x.get('t') or '').startswith('AP') : continue
        if re.match(r'^(Psr|Sifah|Badal|Stress|Haal|Tamyeez|Taakeed)',r): continue
        if case(x)!=k: continue
        # word whose next piece is a Psr AP: fine (its owner)
        return x.get('wt') if False else x['ar'], ('prev' if bi!=ai else 'same')
    return None,'none'
if __name__=='__main__':
    d=json.load(open(sys.argv[1]))
    ay=d['ayat']; n=0
    for ai,a in enumerate(ay):
        for j,c in enumerate(a['cols']):
            if re.fullmatch(r'Badal( \d+)?',(c.get('r') or '').strip()):
                t,how=target(ay,ai,j); n+=1
                print(a['ref'],c['ar'],'→',t,how)
