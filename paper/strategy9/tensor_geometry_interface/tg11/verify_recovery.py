#!/usr/bin/env python3
"""Verify the archived TG-11 recovery measurements; optional fresh replay inputs."""
import base64, gzip, hashlib, json, statistics, sys
from pathlib import Path
from collections import Counter
p=Path(__file__).resolve().parent
pins={'recovery.js':'2c8cc99afd29cbf75a95364018e15e7464a9c10ad631237e2cccc2be66214599','run_cases.js':'d6857dbad0ba66041c86c6c09de7de8a6a4630d319bff10be8befa3cd2065a93','workloads.js':'2fde6304bf4c52daf72d9580b3a980f291663f4cb2a367cc0d83fc3df1f1bf44','../../ix48_lifetime_admission/kernel.js':'e3113aca63c0073dea65e0f6be49f5766c4fcccc576f9f67e39c3b508123a14e'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
b=b''.join((p/('recovery.b64.'+s)).read_bytes() for s in ('aa','ab','ac','ad'))
assert hashlib.sha256(b).hexdigest()=='dd66fe611da7c88a9f54acbb006f32770458cd01247fc0367ab1fe498976eda7'
raw=gzip.decompress(base64.b64decode(b));assert hashlib.sha256(raw).hexdigest()=='dd84c5e33649f4746afaaf5763585e90f54b071ef1eb14147ce7074442050e94'
a=json.loads(raw);rank=a['rank'];arms=a['arms'];fields=a['fields'];records=a['records']
assert len(rank['cases'])==71 and len(records)==21
assert arms==['forward','prop','memo','eager','lazy','dispatch','hybrid']
assert rank['fields']==['queries','primitive','support','lower','upper','lastPrime','updates']
assert len({(c['study'],c['id']) for c in rank['cases']})==71
for c in rank['cases']:
 for rows in (c['batches'],c['epochs']):
  for q,u,s,lo,hi,prime,updates in rows:
   assert 0<=lo==hi==min(u,s)<=q and s<=c['d'] and prime in (251,65521) and updates>=0
 assert sum(x[0] for x in c['batches'])==sum(x[0] for x in c['epochs'])
e=[x for c in rank['cases'] for x in c['epochs']];batches=[x for c in rank['cases'] for x in c['batches']]
assert (len(e),len(batches),sum(x[0] for x in e),sum(x[1] for x in e),sum(x[3] for x in e))==(493,2468,16840,15898,8978)
assert len({s['id'] for s,q,r in records})==21
assert {s['id'] for s,q,r in records}==set(range(21))
for s,q,r in records:
 assert len(r)==len(arms) and q==s['E']*s['B']
 for m,(times,cpu,c,exact,digest,at,ac) in zip(arms,r):
  assert len(times)==len(cpu)==3 and len(at)==len(ac)==1 and min(times+cpu+at+ac)>0
  assert len(c)==len(fields) and all(v>=0 for v in c) and 0<=exact<=q and len(digest)==64
  if m in ('forward','prop','memo'): assert exact==q
  assert dict(zip(fields,c))['crossBatchMemoHits']==0
assert sum(q for s,q,r in records)==2544
# Optional paths: a fresh rank JSON and one or more one-repetition timing chunks.
replayed=[]
for f in sys.argv[1:]:
 x=json.loads(Path(f).read_text())
 if x['schema']=='tg11-recovery-rank-v1': assert x==rank
 else: replayed+=x['cases']
if replayed:
 assert len(replayed)==21
 fresh={x['s']['id']:x for x in replayed}
 for s,q,r in records:
  x=fresh[s['id']];assert x['s']==s and x['queries']==q
  for m,z in zip(arms,r):
   c,exact,digest=z[2:5];assert x['record'][m]['det']==dict(c=dict(zip(fields,c)),exact=exact,digest=digest)
 print('fresh replay counters/digests matched',len(replayed)*len(arms))
def sums(rows):return {m:sum(statistics.median(r[i][0]) for s,q,r in rows) for i,m in enumerate(arms)}
all=sums(records);stable=sums([r for r in records if r[0]['shape'].startswith('fixed')]);gate=[stable['hybrid']/stable['forward']<=.85,all['hybrid']/min(v for m,v in all.items() if m!='hybrid')<=1.05]
print('rank witnesses',len(batches),len(e),'exact ranks',sum(x[3] for x in e),'second-prime use',sum(x[5]!=251 for x in batches+e))
print('wall sums ns',all,'stable sums ns',stable,'gates',gate)
print('PASS: source pins, archive hash, rank upper/lower closure, timings and deterministic receipts')
