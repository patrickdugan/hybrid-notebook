#!/usr/bin/env python3
"""Verify frozen TG-15 archive, source pins, ledgers, gates and optional fresh replay."""
import base64,gzip,hashlib,json,os,statistics,sys
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'tg15.js').read_bytes())=='4249e30c7292c4fbb45032826c27b78ffcbe3f6788b87704019f287ac449ae21'
k=Path(os.environ.get('TG15_KERNEL',str(p/'../../ix48_lifetime_admission/kernel.js')))
assert sha(k.read_bytes())=='e3113aca63c0073dea65e0f6be49f5766c4fcccc576f9f67e39c3b508123a14e'
b=b''.join((p/f'receipt.b64.{i:02d}').read_bytes() for i in range(5))
assert sha(b)=='f8d4a328ae737bf309590ffe9f907d3fe18689d7b45fbe07dbe86309edfb9706'
raw=gzip.decompress(base64.b64decode(b));assert sha(raw)=='69c32148374e4ad02e7318a5462cdda5ab6fe34b60fd8f9bf46e216d4c0a57aa'
r=json.loads(raw);arms=r['arms'];fields=r['fields'];rows=r['rows'];t=r['theory']
assert arms==['forward','guard','memo','eager','lazy','fixed2','repair1','repair3','fixed3']
assert (t['cases'],t['coeffChecks'],t['intervalChecks'],t['repairs'],t['post'],t['saved'])==(1080,172800,172800,185,588,3514)
roster=set(product((128,512),(150801,150802),('stable2','sparse2','early','delayed','interleaved','switch','permuted','full','repeat')))
assert len(rows)==36 and {tuple(x[:3]) for x in rows}==roster
ref={}
for d,s,h,q,hashes,rs in rows:
 assert q==60 and len(rs)==9 and len(hashes)==2
 for m,z in zip(arms,rs):
  ns,cpu,c,exact,i,at,ac=z
  assert len(ns)==len(cpu)==3 and min(ns+cpu+[at,ac])>0 and len(c)==len(fields) and all(v>=0 for v in c)
  assert 0<=exact<=q and 0<=i<len(hashes) and len(hashes[i])==64
  c=dict(zip(fields,c));ref[d,s,h,m]=(c,exact,hashes[i])
  if m not in ('eager','lazy'):assert exact==q and hashes[i]==hashes[rs[0][4]]
  if m in ('fixed2','repair1','repair3','fixed3'):
   assert c['peakVectors']<=(3 if m=='fixed3' else 2)
   assert c['peakProbation']<=({'repair1':1,'repair3':3}.get(m,0))
   assert c['conv']+c['spanHits']-c['rebuilds']==rs[1][2][fields.index('conv')]
   assert c['conv']<=rs[1][2][fields.index('conv')] and c['rebuilds']==c['replacements']==c['repairHits']
 assert rs[3][4]==rs[4][4]
replayed=set()
for f in sys.argv[1:]:
 x=json.loads(Path(f).read_text())
 if x['schema']=='tg15-theory-v1':assert x==t;continue
 assert x['schema']=='tg15-timing-v1' and x['reps']==1
 for z in x['rows']:
  for m,y in z['rec'].items():
   key=z['d'],z['seed'],z['shape'],m
   assert key not in replayed;replayed.add(key);v=y['det'];assert (v['c'],v['exact'],v['hash'])==ref[key]
if replayed:assert replayed==set(ref)
def sums(rs,k=0):return {m:sum(statistics.median(x[5][i][k]) for x in rs) for i,m in enumerate(arms)}
all=sums(rows);mix=[x for x in rows if x[2] in ('early','delayed')];mixed=sums(mix)
conv=lambda arm:sum(ref[x[0],x[1],x[2],arm][0]['conv'] for x in mix)
gates=[mixed['repair3']/mixed['fixed2']<=.90 and conv('repair3')<conv('fixed2'),all['repair3']/min(all[m] for m in ('forward','guard','memo','fixed2','fixed3','repair1'))<=1.05]
assert gates==[True,False]
print('wall ns sums',all,'target sums',mixed,'target conv fixed2/repair3',conv('fixed2'),conv('repair3'),'gates',gates)
print('timed/replay interval predicates',36*9*3*60*4,36*9*60*4,'fresh replay records',len(replayed))
print('PASS: source and archive hashes, complete roster, exact-path digests, replacement ledger and replay')
