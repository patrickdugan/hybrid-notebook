#!/usr/bin/env python3
"""Verify TG-10 frozen source, complete receipts, independent payload model and gates."""
import csv, hashlib, statistics, sys
from collections import defaultdict
from itertools import product
from pathlib import Path
P=Path(__file__).resolve().parent
HASHES={
 'tg10.cpp':'41a7ca786944b3f1dc4c2bc9a1d7a1a3fe310bbf5c62ac76eca771a72eedb561',
 '../tg06/tg06.cpp':'6bafeedea742f8b3bc7e0b3bbec060c1fa52b3ac5fe4625e8d036d38359ed950',
 'timed.csv':'e8e45b24704331c716ec98ce89390dfb97bdb758dc76af4e7558f86fb2f8298f',
 'audit.csv':'e832d1f8ab3940c52cf35ac80c39858e3aa33e4d4392ecca97cafb6995b8c93a',
 'ubsan.csv':'34727653ac221f49862cbb7645abdf0d2b90b62c60104f66c38763fdccbbca98'}
for f,h in HASHES.items():assert hashlib.sha256((P/f).read_bytes()).hexdigest()==h,f
ARMS=('tile_replace','tile_progressive','rank_replace','rank_progressive','rank_eager')
SHAPES=('ascending','jump','early','mixed_shift')
ROSTER=set(product((16,64),(20270101,20270102),SHAPES,(0,10000000),ARMS))
FIELDS=('forward_bytes','reverse_bytes','terms','aligned_pairs','shifted_pairs','checks','pace_ns')
rank=lambda m:4*m-4 if m else 0

def levels(n,shape,e):
 if shape=='ascending':return [2**j for j in range(1,n.bit_length())]
 if shape=='jump':return [2,8,4,n,2,n]
 if shape=='early':return [2] if e%2 else [2,4,2]
 return [-4,4,-8,2] if e%2 else [2,-4,8,-4,n,4]

def model(n,shape,rate,arm,audit):
 fwd=rev=terms=pairs=shifted=checks=pace=0
 for e in range(4):
  old=0
  for level in levels(n,shape,e):
   m=abs(level);cnt=0;checks+=2
   rev+=40+4*(2 if level<0 else min(8,m*m))+56
   if level<0:
    cnt=1;shifted+=1;terms+=4*(n//m)**2
   elif m>old:
    t=n if arm=='rank_eager' else m
    cnt={'tile_replace':t*t,'tile_progressive':t*t-old*old,'rank_replace':rank(t),'rank_progressive':rank(t)-rank(old),'rank_eager':rank(t)}[arm]
    terms+=6*n-2*t;pairs+=cnt;old=t
    if audit:checks+=2*t*t
   msg=40+16*cnt;fwd+=msg
   if rate and not audit:pace+=(msg*10**9+rate-1)//rate
 return fwd,rev,terms,pairs,shifted,checks,pace

timed=defaultdict(list)
def load(path,reps,audit):
 seen=set();checks=shifts=0
 with open(path) as f:
  for r in csv.DictReader(f):
   key=(int(r['n']),int(r['seed']),r['shape'],int(r['rate']),r['arm']);rep=int(r['rep'])
   assert key in ROSTER and 0<=rep<reps and (key,rep) not in seen
   seen.add((key,rep));n,_,shape,rate,arm=key
   expected=model(n,shape,rate,arm,audit)
   assert tuple(int(r[f]) for f in FIELDS)==expected,(key,rep,expected)
   assert all(int(r[f])>0 for f in ('wall_ns','parent_ns','child_ns')) and int(r['wall_ns'])>=expected[-1]
   checks+=expected[5];shifts+=expected[4]
   if not audit:timed[key].append(int(r['wall_ns']))
 assert seen==set(product(ROSTER,range(reps)))
 print(path.name,'runs',len(seen),'checks',checks,'shifted fallback pairs',shifts)
load(P/'timed.csv',3,False);load(P/'audit.csv',1,True);load(P/'ubsan.csv',1,True)
for f in sys.argv[1:]:load(Path(f),1,True)
med={k:statistics.median(v) for k,v in timed.items()}
assert len(med)==160
for rate in (0,10000000):
 for shape in (*SHAPES,'all','asc_jump'):
  totals={a:sum(v for k,v in med.items() if k[3]==rate and k[4]==a and (k[2]==shape or shape=='all' or shape=='asc_jump' and k[2] in SHAPES[:2])) for a in ARMS}
  ratio=totals['rank_progressive']/totals['rank_replace']
  best=totals['rank_progressive']/min(v for a,v in totals.items() if a!='rank_progressive')
  print(rate,shape,'sums_ns',totals,'prog/replace',ratio,'prog/best_other',best)
  if rate and shape=='asc_jump':assert ratio<=0.90
  if rate and shape=='all':assert best<=1.10
print('PASS: exact source/receipt hashes, complete roster, independent payload/check/term ledgers and both timing gates')
