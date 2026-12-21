import json,re,glob,sys
D=json.load(open('data.json'))
byref={a['ref']:a for a in D['ayat']}
H=re.compile('[\u064B-\u065F\u0670\u0640\u06E1-\u06ED]')
def nz(s):
    s=H.sub('',s); s=re.sub('[أإآٱ]','ا',s); s=s.replace('ی','ي').replace('ى','ي').replace('ۃ','ة').replace('ک','ك').replace('ہ','ه')
    return re.sub('[^\u0621-\u064A]','',s)
pat=re.compile(r'(للجنس|لاستغراق الجنس|الجنسية|لتعريف الجنس|لام الجنس)')
out=[]
for f in sorted(glob.glob('books/p*.json')):
  b=json.load(open(f)); inv={}
  for bk,m in b['b'].items():
    for ref,i in m.items(): inv.setdefault(i,[]).append((bk,ref))
  for i,t in enumerate(b['t']):
    for m in pat.finditer(t):
      pre=t[max(0,m.start()-25):m.start()]
      if re.search('ناف|التبرئة|نفي',pre) or re.search('^ة',t[m.end():m.end()+1]): continue
      win=t[max(0,m.start()-110):m.start()]
      words=re.findall(r'[\u0621-\u0652\u0670]+',win)
      cands=[w for w in words if nz(w).startswith('ال') and len(nz(w))>3 and nz(w) not in ('الالف','اللام','الاول','الذي','التي','الوجه','الاصح')]
      refs=sorted({r for _,r in inv.get(i,[])})
      hit=None
      for w in reversed(cands):
        k=nz(w)
        for r in refs:
          a=byref.get(r)
          if not a: continue
          for j,c in enumerate(a['cols']):
            if nz(c.get('ar','')).endswith(k[2:]) and nz(c.get('ar','')).replace('وال','ال').replace('فال','ال').replace('بال','ال').replace('لل','ال').startswith(k[:2]) and len(nz(c.get('ar','')))<=len(k)+2:
              hit=(r,j,c.get('ar','')); break
          if hit: break
        if hit: break
      out.append((refs[:3],hit,win[-70:].replace('\n',' ')+' ⟨'+m.group()+'⟩'))
for o in out: print(o)
