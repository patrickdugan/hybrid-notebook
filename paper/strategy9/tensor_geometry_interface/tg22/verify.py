#!/usr/bin/env python3
"""Check complete frozen trial/replay archives and exact deterministic ledgers."""
import csv,hashlib,statistics,sys,gzip,base64,json
from pathlib import Path
from collections import defaultdict
p=Path(__file__).resolve().parent
pins={'tg22.cpp':'2b2964ef40b79d01fb0045341c711c0c1eecbc8141dae896e71f30e600736f06','prepare.py':'ac0a404405adab8bbf0e29cb55390f9036073a3840b5cb195251b16234a7ddca','../tg21/tg21.cpp':'ae488725ba09873a8838246e54b1f82998ef1adc971b9e6b6051720958ee97a4'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
arms=('guard','cost16','screen32','screen8','group_cost'); keys=('study','id','d','seed','shape','arm'); ignore={'rep','ns','cpu_ns','cold_ns','warm_ns'}
raw=json.loads(gzip.decompress(base64.b64decode((p/'receipt.json.gz.b64').read_bytes())))
expected=json.loads((p/'receipt-sha256.json').read_text());assert set(raw)==set(expected)
for f,s in raw.items():assert hashlib.sha256(s.encode()).hexdigest()==expected[f],f
def read(prefix,reps):
 g=defaultdict(list)
 for d in (128,512,1024):
  for a in csv.DictReader(raw[f'{prefix}{d}.csv'].splitlines()):
   r={k:v if k in ('shape','arm') else int(v) for k,v in a.items()};assert r['d']==d and r['arm'] in arms and min(r['ns'],r['cpu_ns'])>0;g[tuple(r[k] for k in keys)].append(r)
 assert len(g)==87*len(arms)
 for k,v in g.items():
  assert sorted(x['rep'] for x in v)==list(range(reps));assert all({i:j for i,j in x.items() if i not in ignore}=={i:j for i,j in v[0].items() if i not in ignore} for x in v)
 return g
r=read('timed',3);det={k:{i:j for i,j in v[0].items() if i not in ignore} for k,v in r.items()}
for tag in ('audit','ubsan'):
 z=read(tag,1);assert set(z)==set(det)
 for k,v in z.items():assert {i:j for i,j in v[0].items() if i not in ignore}==det[k],(tag,k)
cs={k[:-1] for k in det};assert len(cs)==87 and len([k for k in cs if k[0]!=21])==71
for k in cs:
 a=det[k+('guard',)];b=det[k+('cost16',)];
 for m in arms:
  x=det[k+(m,)];assert all(x[j]==a[j] for j in ('digest','queries','batches','epochs','rx','tx','propHits'));assert x['conv']+x['span']==a['conv'];assert x['span']==(0 if m=='guard' else b['span'])
  if m in ('screen8','screen32','group_cost'):
   assert x['groups']==a['conv'];assert x['tests']==x['pass']+x['undecided'];assert x['pass']+x['cheap']+x['rankBatches']==x['batches']
   assert x['builds']<=b['builds'];assert x['peakPayload']<=16*x['d']
  if m=='group_cost':assert all(x[j]==b[j] for j in ('conv','span','builds','cert','skipCheap','peakRank','peakPayload'))
 def sumfield(m,field):return det[k+(m,)][field]
 assert b['conv']+b['span']==a['conv']
orig=[k for k in cs if k[0]!=21];target=[k for k in cs if k[0]==21 and k[4]!='shortstop']
assert [sum(det[k+('guard',)][x] for k in orig) for x in ('queries','batches','epochs')]==[16840,2468,493]
def sums(ks,m,f='ns'):return sum(statistics.median(x[f] for x in r[k+(m,)]) for k in ks)
def counters(ks,m,f):return sum(det[k+(m,)][f] for k in ks)
gates=[counters(orig,'screen8','builds')/counters(orig,'cost16','builds'),sums(orig,'screen8')/sums(orig,'guard'),sums(target,'screen8')/sums(target,'cost16')];assert all(a<=b for a,b in zip(gates,(.05,1.05,1.05)))
print('original wall ns', {m:sums(orig,m) for m in arms});print('fresh target wall ns',{m:sums(target,m) for m in arms});print('gates',gates,'all pass');print('original builds', {m:counters(orig,m,'builds') for m in arms});print('records',len(det),'timed',len(det)*3,'replayed',len(det)*2,'scalar comparisons',sum(det[k+('guard',)]['queries'] for k in cs)*len(arms)*5*3)
print('PASS: archive hashes, source pins, exact roster, deterministic receipts, core ledgers and registered gates')
