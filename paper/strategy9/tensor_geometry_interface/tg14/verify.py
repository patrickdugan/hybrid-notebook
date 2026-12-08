#!/usr/bin/env python3
"""Verify source/receipt pins, frozen roster, exact-path digests and replay."""
import base64,gzip,hashlib,json,os,statistics,sys
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'tg14.js').read_bytes())=='1d7aa5c902087014cac1fa0a8cba16e85b0e2ac7872958861cee475f163629bc'
k=Path(os.environ.get('TG14_KERNEL',str(p/'../../ix48_lifetime_admission/kernel.js')))
assert sha(k.read_bytes())=='e3113aca63c0073dea65e0f6be49f5766c4fcccc576f9f67e39c3b508123a14e'
b=b''.join((p/f'receipt.b64.{i:02d}').read_bytes() for i in range(5))
assert sha(b)=='d3e9c92325ec9a1263c1055cf96abad4f101b97c989e7fcf670ac3ad3e392577'
raw=gzip.decompress(base64.b64decode(b));assert sha(raw)=='74cfa6ac3a6035640ef18a553ea9b69c591ed04004ce8ba5eb8ab4ce4b3402b5'
r=json.loads(raw);arms=r['arms'];fields=r['fields'];rows=r['rows'];t=r['theory']
assert arms==['forward','guard','memo','eager','lazy','whole2','partial2','budget2']
assert (t['fixtures'],t['permutations'],t['coeffChecks'],t['intervalChecks'],t['postMissHits'],t['spanHits'],t['skips'],t['convSaved'])==(128,1024,131072,98304,384,1216,640,1216)
roster=set(product((128,512),(140801,140802),('stable2','churn2','sparse2','lateescape','interleaved','earlyescape','full','proportional','repeat')))
assert len(rows)==36 and {tuple(x[:3]) for x in rows}==roster
ref={}
for d,s,h,q,hashes,rs in rows:
 assert q==64 and len(rs)==8 and len(hashes)==2
 for m,z in zip(arms,rs):
  ns,cpu,c,exact,i,at,ac=z
  assert len(ns)==len(cpu)==3 and min(ns+cpu+[at,ac])>0 and len(c)==len(fields) and all(v>=0 for v in c)
  assert 0<=exact<=q and 0<=i<len(hashes) and len(hashes[i])==64
  c=dict(zip(fields,c));ref[d,s,h,m]=(c,exact,hashes[i])
  if m not in ('eager','lazy'):assert exact==q and hashes[i]==hashes[rs[0][4]]
  if m in ('whole2','partial2','budget2'):assert c['peakReps']<=2 and c['conv']<=rs[1][2][fields.index('conv')]
  if m=='partial2':assert c['conv']+c['spanHits']==rs[1][2][fields.index('conv')]
 assert rs[3][4]==rs[4][4]
replayed=set()
for f in sys.argv[1:]:
 x=json.loads(Path(f).read_text())
 if x['schema']=='tg14-theory-v1':assert x==t;continue
 assert x['schema']=='tg14-timing-v1' and x['reps']==1
 for z in x['rows']:
  for m,y in z['rec'].items():
   key=z['d'],z['seed'],z['shape'],m
   assert key not in replayed;replayed.add(key);v=y['det'];assert (v['c'],v['exact'],v['hash'])==ref[key]
if replayed:assert replayed==set(ref)
def sums(rs,k=0):return {m:sum(statistics.median(x[5][i][k]) for x in rs) for i,m in enumerate(arms)}
all=sums(rows);mix=[x for x in rows if x[2] in ('lateescape','interleaved')];mixed=sums(mix)
conv=lambda arm:sum(ref[x[0],x[1],x[2],arm][0]['conv'] for x in mix)
gates=[mixed['partial2']/mixed['whole2']<=.85,conv('partial2')<conv('whole2'),all['budget2']/min(all[m] for m in ('forward','guard','memo','whole2','partial2'))<=1.05]
assert all is not None and gates==[True,True,True]
print('wall ns sums',all,'mixed sums',mixed,'mixed conv whole/partial',conv('whole2'),conv('partial2'),'gates',gates)
print('timed/replay interval predicates',36*8*3*64*4,36*8*64*4,'fresh replay records',len(replayed))
print('PASS: source and archive hashes, complete roster, exact-path digests, contraction counts and replay')
