#!/usr/bin/env python3
"""Verify TG-16 frozen source pins, compact receipt, exact ledgers and optional fresh replay."""
import base64,gzip,hashlib,json,os,statistics,sys
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'tg16.js').read_bytes())=='19d8e5c7749d2b7d9f7666f6215bd2c86092ff15505d6ec245151e71a5d3e020'
k=Path(os.environ.get('TG16_KERNEL',str(p/'../../ix48_lifetime_admission/kernel.js')))
assert sha(k.read_bytes())=='e3113aca63c0073dea65e0f6be49f5766c4fcccc576f9f67e39c3b508123a14e'
b=b''.join((p/f'receipt.b64.{i:02d}').read_bytes() for i in range(4))
assert sha(b)=='ecc7ae68db52d0f7e129d82183ec273b550b0bb8c065bc7faa461e6af0f4d42c'
raw=gzip.decompress(base64.b64decode(b));assert sha(raw)=='d36b0eebbf26ea5e997e7bf56d1a78a0e02422cbaa2782737dc5fdb9601c7ee7'
r=json.loads(raw);arms=r['arms'];fields=r['fields'];rows=r['rows'];t=r['theory']
assert r['schema']=='tg16-archive-v1' and arms==['forward','guard','fixed2','repair3','fixed3','fixed4','turn0','turn25']
assert (t['cases'],t['coeffChecks'],t['intervalChecks'])==(1024,262144,393216)
assert t['counts']['turn0']['turns']==432 and t['counts']['turn0']['capReject']==312
assert t['counts']['turn25']['turns']==536 and t['counts']['turn25']['capReject']==0
shapes=('stable','switch','cold','return','alternating','early','sparse','full')
roster=set(product((128,512),(160801,160802),shapes))
assert len(rows)==32 and {tuple(x[:3]) for x in rows}==roster
ref={}
for d,s,h,q,digest,rs in rows:
 assert q==64 and len(rs)==8 and len(digest)==64
 U=rs[1][2][fields.index('conv')]
 for m,z in zip(arms,rs):
  ns,cpu,c,at,ac=z
  assert len(ns)==len(cpu)==3 and min(ns+cpu+[at,ac])>0 and len(c)==len(fields) and all(v>=0 for v in c)
  c=dict(zip(fields,c));ref[d,s,h,m]=(c,digest)
  if m=='forward':assert c['conv']==q
  if m in arms[2:]:
   assert c['conv']+c['spanHits']-c['rebuilds']==U and c['rebuilds']==c['single']+2*c['turns']
   assert c['peakVectors']<={'fixed3':3,'fixed4':4}.get(m,2) and c['peakProbation']<=3
   assert 4*c['conv']<=(5 if m=='turn25' else 4)*U
  if m.startswith('turn'):
   assert c['prefixChecks']==U and c['maxCapPPM']<=(1250000 if m=='turn25' else 1000000)
replayed=set()
for f in sys.argv[1:]:
 x=json.loads(Path(f).read_text())
 if x['schema']=='tg16-theory-v1':assert x==t;continue
 assert x['schema']=='tg16-timing-v1' and x['reps']==1
 for z in x['rows']:
  assert z['q']==64
  for m,y in z['rec'].items():
   key=z['d'],z['seed'],z['shape'],m
   assert key not in replayed;replayed.add(key);v=y['det'];assert (v['c'],v['hash'])==ref[key]
if replayed:assert replayed==set(ref)
def sums(rs,i=0):return {m:sum(statistics.median(x[5][j][i]) for x in rs) for j,m in enumerate(arms)}
a=sums(rows);target=[x for x in rows if x[2] in ('switch','cold')];b=sums(target)
cv=lambda rs,m:sum(ref[x[0],x[1],x[2],m][0]['conv'] for x in rs)
gates=[b['turn25']/b['repair3']<=.85,cv(target,'turn25')<cv(target,'repair3'),a['turn25']/min(a[m] for m in arms if m!='turn25')<=1.05]
assert gates==[True,True,False]
print('wall ns sums',a,'target sums',b,'target conv repair3/turn25',cv(target,'repair3'),cv(target,'turn25'),'gates',gates)
print('timed/replay interval predicates',32*8*3*64*4,32*8*64*4,'fresh replay records',len(replayed))
print('PASS: source and archive hashes, complete roster, exact-path digests, contraction/cap ledgers and optional replay')
