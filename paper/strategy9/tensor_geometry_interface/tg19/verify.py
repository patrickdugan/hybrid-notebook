#!/usr/bin/env python3
"""Verify TG-19 frozen source, raw receipts, byte budgets and exact ledgers."""
import csv,hashlib,statistics,sys
from pathlib import Path
from itertools import product
from collections import defaultdict
p=Path(__file__).resolve().parent
pins={'tg19.cpp':'f9018e34f976e02a66a7b2c65c6ff15ea288aabac8f900a5c2881f6d39e5ef58','prepare.py':'c56cf0fb31033004abfacea800755d952dce1574f10278c9eafc7dd792365acc','../tg18/tg18.cpp':'28c65c69c5401496eaa60e3ce1dcaf96ce8b75e608c8dcd91e74d6bcb1ffbdbe','../tg17/tg17.cpp':'5e8eb040c6bacb170188040545b89b500619b7949fa9ce8c02b88187e91268d1','../tg17/basis.tsv':'351cd7e80dc9ece421c0852f3b0c09410240328a6a27e546432e2e551e02e3a1','timed.csv':'1aa55547071da8139220c1a2f611b85905016b9d9decbbac26d195275086cba3','audit.csv':'9623114d4a26995b3d835798bf14f021a6f5a8f7f6efee4de4fc223dc2e67d6c','ubsan.csv':'50139b236f339f0e0e274daf409c10cb5c13800d0fb4fc87b03b6a1f6a43f7ee'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
for f in ('timed.log','audit.log','ubsan.log'):
 text=(p/f).read_text();assert 'block_audit_checks=48128 dependent=64' in text and 'sizeof_state=5552 sizeof_run=9504' in text and 'Exit status: 0' in text,f
arms=('forward','guard','four32','mix32','mix16','update16','cost16','credit16')
shapes=('stable2','plane4','plane6','plane8','return6','sparse8','full','range32','range64','gap16','gap32','late8','costshift')
roster=set(product((128,512),(190801,190802),shapes,arms));exclude={'rep','ns','cpu_ns'}
def read(f,reps):
 out=defaultdict(list)
 for row in csv.DictReader(open(f)):
  x={k:v if k in ('shape','arm') else int(v) for k,v in row.items()};k=tuple(x[i] for i in ('d','seed','shape','arm'));assert k in roster and min(x['ns'],x['cpu_ns'])>0;out[k].append(x)
 assert set(out)==roster
 for k,v in out.items():
  assert sorted(x['rep'] for x in v)==list(range(reps));a={i:j for i,j in v[0].items() if i not in exclude};assert all({i:j for i,j in x.items() if i not in exclude}==a for x in v)
 return out
r=read(p/'timed.csv',3);det={k:{i:j for i,j in v[0].items() if i not in exclude} for k,v in r.items()}
replays=[read(p/f,1) for f in ('audit.csv','ubsan.csv')]+[read(Path(f),1) for f in sys.argv[1:]]
for replay in replays:
 for k,v in replay.items():assert {i:j for i,j in v[0].items() if i not in exclude}==det[k],k
for d,s,h in product((128,512),(190801,190802),shapes):
 f=det[d,s,h,'forward'];g=det[d,s,h,'guard'];assert f['conv']==64 and g['conv']+g['propHits']==64
 for m in arms:
  x=det[d,s,h,m];budget=d*(0 if m in ('forward','guard') else 16);cap=0 if m in ('forward','guard') else 4 if m=='four32' else 8
  assert x['digest']==f['digest'] and x['reserved']==5552+48*d+budget and x['peakPayload']<=budget and x['peakRank']<=cap
  assert x['storeVisits']==d*(x['pub16']+x['pub32']+x['pub64'])
  if m not in ('forward','guard'):
   assert x['conv']+x['span']==g['conv'] and x['propHits']==g['propHits']
  if m in ('update16','cost16','credit16'):
   assert x['detCalls']==x['adjBuilds']==0 and x['updateBuilds']==x['pub16']+x['pub32']+x['pub64']
  elif m not in ('forward','guard'):assert x['adjBuilds']==x['pub16']+x['pub32']+x['pub64']
  if h in ('gap16','gap32') and m in ('mix16','update16'):
   assert x['rejectBudget']==x['afterReject']==4 and x['peakPayload']==budget
  if m in ('cost16','credit16') and h in ('sparse8','range32','range64','gap16','gap32'):
   assert x['peakRank']==x['updateBuilds']==0 and x['skipCheap']==g['conv']
 a=det[d,s,h,'mix16'];b=det[d,s,h,'update16'];diff={'arm','detCalls','adjBuilds','updateBuilds','updateTerms','updateDivisions','identityChecks','probeTests','admitQuote'}
 assert all(a[k]==b[k] for k in a if k not in diff)
 if h in ('plane6','plane8','return6'):
  assert det[d,s,h,'credit16']['conv']==b['conv']
print('verified',len(roster),'case-arm records;',len(replays),'audit rosters')
def sums(ss,field='ns'):return {m:sum(statistics.median(x[field] for x in v) for k,v in r.items() if k[-1]==m and k[-2] in ss) for m in arms}
a=sums(shapes);t=sums(('plane6','plane8','return6'));n=sums(('sparse8','full','late8','costshift'));ratios=[a['credit16']/a['mix32'],t['credit16']/t['four32'],a['update16']/a['mix16'],n['credit16']/n['update16']];gates=[r<=limit for r,limit in zip(ratios,(1.05,.85,1.05,1.))]
assert gates==[True,True,True,True]
print('wall ns sums',a,'target',t,'negative controls',n)
print('gate ratios',ratios,'gates',gates)
print('cpu ns sums',sums(shapes,'cpu_ns'))
print('exact scalar comparisons', (1248+2*416)*64*3,'independent schoolbook coefficients',2*26*64*(128+512),'block-adjugate audit comparisons per invocation',48128)
print('PASS: frozen hashes, matched roster, all deterministic counters and digests, byte budget, exact update ledgers, capacity controls and timing gates')
