#!/usr/bin/env python3
"""Check archive integrity, frozen roster, cap/interval receipts and optional fresh replays."""
import base64, gzip, hashlib, json, os, statistics, sys
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'tg12.js').read_bytes())=='bc8031bcb762941d0e11c46b01680b1765875c311d93d7bf141820e6419e14aa'
k=Path(os.environ.get('TG12_KERNEL',str(p/'../../ix48_lifetime_admission/kernel.js')))
assert sha(k.read_bytes())=='e3113aca63c0073dea65e0f6be49f5766c4fcccc576f9f67e39c3b508123a14e'
b=b''.join((p/f'receipt.b64.{i:02d}').read_bytes() for i in range(4))
assert sha(b)=='6251dda29f74678c415659515f0fa42cd7ca890ee18f6aa4303aa85f4a14e892'
raw=gzip.decompress(base64.b64decode(b));assert sha(raw)=='2bdd2504a3cf797c459f8db087bb0040cda87017f8a02a7b4074195e887b5673'
r=json.loads(raw);t=r['theory'];a=r['arms'];fields=r['fields'];rows=r['rows']
assert a==['forward','key','guard','memo','eager','lazy','dispatch','staged']
assert (t['seq'],t['prefix'],t['comps'],t['andSeq'],t['andPrefix'],t['dependent'])==(147456,442368,2101248,102400,307200,64)
roster=set(product((128,512),(120601,120602),('dense','sparse','churn','proportional','repeat','dependent','mixed')))
assert len(rows)==28 and {tuple(x[:3]) for x in rows}==roster
ref={}
for d,s,h,q,rs in rows:
 assert q==64 and len(rs)==8
 for m,z in zip(a,rs):
  ns,cpu,c,exact,digest,at,ac=z
  assert len(ns)==len(cpu)==3 and min(ns+cpu+[at,ac])>0 and len(c)==len(fields) and all(v>=0 for v in c)
  assert 0<=exact<=q and len(digest)==64
  if m in ('forward','key','guard','memo'):assert exact==q
  c=dict(zip(fields,c));ref[d,s,h,m]=(c,exact,digest)
  if m=='staged':assert c['capChecks']==c['groups'] and c['maxCapPPM']<=1250000 and 4*c['charged']<=5*c['baseline']
 assert rs[1][4]==rs[2][4]==rs[0][4]==rs[3][4]
 assert rs[1][2][fields.index('conv')]==rs[2][2][fields.index('conv')]
replayed=set()
for f in sys.argv[1:]:
 x=json.loads(Path(f).read_text())
 if x['schema']=='tg12-theory-v1':assert x==t;continue
 assert x['schema']=='tg12-timing-v1' and x['reps']==1
 for z in x['rows']:
  for m,y in z['rec'].items():
   key=z['d'],z['seed'],z['shape'],m
   assert key not in replayed;replayed.add(key)
   assert (y['c'],y['exact'],y['hash'])==ref[key]
if replayed:assert replayed==set(ref)
print('fresh replay matched',len(replayed),'case-arm records')
def sums(rs):return {m:sum(statistics.median(x[4][i][0]) for x in rs) for i,m in enumerate(a)}
all=sums(rows);stable=sums([x for x in rows if x[2] in ('dense','sparse')]);gates=[stable['staged']/stable['forward']<=.85,all['staged']/min(v for m,v in all.items() if m!='staged')<=1.05]
print('wall ns sums',all,'stable sums',stable,'gates',gates)
print('timed interval comparisons',28*8*3*64*4,'replay comparisons',28*8*64*4,'staged group prefixes per roster',sum(ref[k][0]['capChecks'] for k in ref if k[-1]=='staged'))
print('PASS: source pins, archive hash, roster, cap receipts and deterministic replay')
