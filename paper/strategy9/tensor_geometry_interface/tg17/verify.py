#!/usr/bin/env python3
"""Verify frozen TG-17 native receipts, exact deterministic ledgers, and prospective gates."""
import csv, hashlib, statistics, sys
from collections import defaultdict
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
pins={'tg17.cpp':'5e8eb040c6bacb170188040545b89b500619b7949fa9ce8c02b88187e91268d1','basis.js':'25b401001453a7a005014850db982a8e8a1e9bf2a4d1552f2e178714d66744f9','basis.tsv':'351cd7e80dc9ece421c0852f3b0c09410240328a6a27e546432e2e551e02e3a1','timed.csv':'d04101056e5676041ffd77aeb1aa6e400c5473905e9f798d45cd4f1043ea4430','audit.csv':'0ef1ee1d762350125e615eec0d28b5f4d2ee0ba3870a3e14ee529ab9b4c42fd6','ubsan.csv':'3cfd3b2e57f4926ce7d072c4c50429fa4ae82543bd5d5e758cdf54759a2520ee'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
arms=('forward','guard','fixed2_64','fixed2_32','fixed3_64','fixed4_64','fixed4_32','adaptive','turn25_64')
shapes=('stable','switch','cold','return','alternating','early','sparse','full','overflow','mixedwidth')
roster=set(product((128,512),(170801,170802),shapes,arms))
units=dict(zip(arms,(0,0,4,2,6,8,4,4,4)));ranks=dict(zip(arms,(0,0,2,2,3,4,4,4,2)))
det={};digests={};time=defaultdict(list);cpu=defaultdict(list)
def load(path,reps,record=False):
 seen=set()
 for r in csv.DictReader(open(path)):
  d,s,rep=(int(r[k]) for k in ('d','seed','rep'));sh,a=r['shape'],r['arm'];key=(d,s,sh,a)
  assert key in roster and 0<=rep<reps and (key,rep) not in seen;seen.add((key,rep))
  assert int(r['reserved'])==2576+48*d+4*d*units[a]
  assert int(r['peakPayload'])<=4*d*units[a] and int(r['peakRank'])<=ranks[a]
  assert int(r['ns'])>0 and int(r['cpu_ns'])>0
  vals={k:int(v) for k,v in r.items() if k not in ('d','seed','shape','arm','rep','ns','cpu_ns')}
  assert all(v>=0 for v in vals.values());assert digests.setdefault(key[:3],r['digest'])==r['digest']
  assert det.setdefault(key,vals)==vals
  if record:time[key].append(int(r['ns']));cpu[key].append(int(r['cpu_ns']))
 assert seen==set(product(roster,range(reps)))
 print(Path(path).name,'verified trials',len(seen))
load(p/'timed.csv',3,True);load(p/'audit.csv',1);load(p/'ubsan.csv',1)
for f in sys.argv[1:]:load(Path(f),1)
for d,s,sh in set(k[:3] for k in roster):
 U=det[d,s,sh,'guard']['conv'];assert det[d,s,sh,'forward']['conv']==64
 for a in arms[2:]:
  x=det[d,s,sh,a];assert x['conv']+x['span']-x['rebuild']==U and x['rebuild']==x['single']+2*x['turns']
  assert x['narrow']+x['wide']<=x['conv']
  if a!='turn25_64':assert x['conv']<=U and x['rebuild']==0
  else:assert x['prefix']==U and x['maxCapPPM']<=1250000 and 4*x['conv']<=5*U
  if sh not in ('overflow','mixedwidth'):assert x['overflow']==x['rejected']==0
  if a in ('fixed2_32','fixed4_32'):assert x['wide']==0 and x['overflow']==x['rejected']
  if sh=='overflow' and a in ('fixed2_32','fixed4_32'):assert x['peakRank']==0 and x['rejected']==U
  if a=='adaptive' and sh=='mixedwidth':assert x['peakRank']==3 and x['narrow']==8 and x['wide']==4
 if sh not in ('overflow','mixedwidth'):
  for a,b in [('fixed2_64','fixed2_32'),('fixed4_64','fixed4_32'),('fixed4_32','adaptive')]:
   assert all(det[d,s,sh,a][k]==det[d,s,sh,b][k] for k in ('conv','span','certVisits','radVisits','peakRank'))
for sh in shapes:
 print(sh, {a:sum(statistics.median(v) for k,v in time.items() if k[2]==sh and k[3]==a) for a in arms})
def sums(filter=lambda k:True,data=time):return {a:sum(statistics.median(v) for k,v in data.items() if k[3]==a and filter(k)) for a in arms}
A=sums();N=sums(lambda k:k[2] not in ('overflow','mixedwidth'));T=sums(lambda k:k[2] in ('return','alternating'))
ratios=(T['fixed4_32']/T['fixed2_64'],N['fixed4_32']/N['fixed4_64'],A['adaptive']/min(A['fixed2_64'],A['fixed4_32']))
print('all',A,'normal',N,'target',T,'CPU sums',sums(data=cpu))
print('gate ratios',ratios,'gates',[ratios[0]<=.9,ratios[1]<=1.05,ratios[2]<=1.05])
print('PASS: exact source/receipt hashes, 360 case-arm deterministic records, storage, convolution and prefix ledgers')
