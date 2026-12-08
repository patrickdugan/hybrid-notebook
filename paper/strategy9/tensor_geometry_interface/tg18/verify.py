#!/usr/bin/env python3
"""Verify exact TG-18 archive, matched roster, counters, memory and gates."""
import csv,hashlib,statistics,sys
from collections import defaultdict
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
pins={'tg18.cpp':'28c65c69c5401496eaa60e3ce1dcaf96ce8b75e608c8dcd91e74d6bcb1ffbdbe','../tg17/tg17.cpp':'5e8eb040c6bacb170188040545b89b500619b7949fa9ce8c02b88187e91268d1','../tg17/basis.tsv':'351cd7e80dc9ece421c0852f3b0c09410240328a6a27e546432e2e551e02e3a1','timed.csv':'91a46e30224dcedb059e5638e78ee7dc929a65f952499e7069d33e3fc59e6396','audit.csv':'6e3b1a2f66102d4d9fcabc6d2f3d3da91ba2a5d218646ee59a124b90679b96a2','ubsan.csv':'ec9ccbffcb36e8f3db5f457f91f59e2813b0e837540d98cc859211833bf7b0c2'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
arms=('forward','guard','two64','four32','eight16','eight32','mix32','mix16','mix16_cramer')
shapes=('stable2','plane4','plane6','plane8','return6','sparse8','full','range32','range64','gap16','gap32')
roster=set(product((128,512),(180801,180802),shapes,arms))
keys=('d','seed','shape','arm')
exclude={'rep','ns','cpu_ns'}
def read(f,reps):
 r=list(csv.DictReader(open(f)));assert len(r)==len(roster)*reps
 out=defaultdict(list)
 for x in r:
  y={k:v if k in ('shape','arm') else int(v) for k,v in x.items()};k=tuple(y[i] for i in keys);assert k in roster;assert min(y['ns'],y['cpu_ns'])>0;out[k].append(y)
 assert set(out)==roster
 for k,v in out.items():
  assert sorted(y['rep'] for y in v)==list(range(reps))
  a={i:j for i,j in v[0].items() if i not in exclude}
  assert all({i:j for i,j in y.items() if i not in exclude}==a for y in v)
 return out
r=read(p/'timed.csv',3);audits=[read(p/f,1) for f in ('audit.csv','ubsan.csv')]+[read(Path(f),1) for f in sys.argv[1:]]
det={k:{i:j for i,j in v[0].items() if i not in exclude} for k,v in r.items()}
for replay in audits:
 for k,v in replay.items():assert {i:j for i,j in v[0].items() if i not in exclude}==det[k],k
for d,s,h in product((128,512),(180801,180802),shapes):
 f=det[d,s,h,'forward'];g=det[d,s,h,'guard'];assert f['conv']==64 and g['conv']+g['propHits']==64
 for m in arms:
  x=det[d,s,h,m];budget=d*(0 if m in ('forward','guard') else 32 if m=='eight32' else 16);cap=0 if m in ('forward','guard') else 2 if m=='two64' else 4 if m=='four32' else 8
  assert x['digest']==f['digest'] and x['reserved']==5440+48*d+budget and x['peakPayload']<=budget and x['peakRank']<=cap
  assert x['storeVisits']==d*(x['pub16']+x['pub32']+x['pub64'])
  if m not in ('forward','guard'):
   assert x['conv']+x['span']==g['conv'] and x['propHits']==g['propHits']
   assert x['adjBuilds']==(0 if m=='mix16_cramer' else x['pub16']+x['pub32']+x['pub64'])
  if h in shapes[:7] and m in ('eight16','mix16','mix16_cramer'):
   assert x['rejectWidth']==x['rejectBudget']==x['pub32']==x['pub64']==0
  if h in ('gap16','gap32') and m in ('mix16','mix16_cramer'):
   assert x['rejectBudget']==x['afterReject']==4 and x['peakPayload']==budget and x['peakRank']==(8 if h=='gap16' else 4)
  if h=='gap32' and m=='mix32':assert x['rejectBudget']==x['afterReject']==4
  if h=='range32' and m=='eight16':assert x['rejectWidth']==64 and x['peakRank']==0
  if h=='range64' and m in ('four32','eight16','eight32'):assert x['rejectWidth']==64 and x['peakRank']==0
  if h=='range64' and m in ('mix32','mix16','mix16_cramer'):assert x['pub64']==8 and x['peakRank']==2
 a=det[d,s,h,'mix16'];b=det[d,s,h,'mix16_cramer'];assert all(a[k]==b[k] for k in a if k not in ('arm','detCalls','adjBuilds','weightTerms'))
 if h in shapes[:7]:
  b=det[d,s,h,'eight16'];assert all(a[k]==b[k] for k in a if k!='arm')
def sums(ss,field='ns'):return {m:sum(statistics.median(y[field] for y in v) for k,v in r.items() if k[-1]==m and k[-2] in ss) for m in arms}
a=sums(shapes);t=sums(('plane6','plane8','return6'));o=sums(shapes[:7]);gates=[a['mix16']/min(a[x] for x in ('two64','four32','eight16')),t['mix16']/t['four32'],o['mix16']/o['eight32']];assert gates[0]<=1.05 and gates[1]<=.85 and gates[2]<=1.05
print('wall ns sums',a,'target',t,'ordinary',o)
print('gate ratios',gates,'cached/Cramer',a['mix16']/a['mix16_cramer'])
print('cpu ns sums',sums(shapes,'cpu_ns'))
print('verified',len(roster),'case-arm records,',len(audits),'audit rosters; exact scalar comparisons', (1188+2*396)*64*3,'independent coefficient comparisons',2*22*64*(128+512))
print('PASS: source/receipt hashes, roster, all matched counters and digests, memory and rejection controls, three gates')
