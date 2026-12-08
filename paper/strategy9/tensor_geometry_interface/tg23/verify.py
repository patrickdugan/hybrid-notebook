#!/usr/bin/env python3
"""Verify original timing/audit archive and deterministic orbit/rank ledgers."""
import csv,hashlib,statistics,gzip,base64,json
from pathlib import Path
from collections import defaultdict
p=Path(__file__).resolve().parent
pins={'tg23.cpp':'00aad62b08e3d3d2a147c621b93d9e444f7d399ca25e1f69f0ed924ba1fe45f4','prepare.py':'ac2cb89d783493a55ac4df43ce535aac9bae52cef1d2abb21de22b52ac0e0545','../tg22/tg22.cpp':'2b2964ef40b79d01fb0045341c711c0c1eecbc8141dae896e71f30e600736f06'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
raw=json.loads(gzip.decompress(base64.b64decode((p/'receipt.json.gz.b64').read_bytes())))
pins=json.loads((p/'receipt-sha256.json').read_text());assert set(raw)==set(pins)
for f,s in raw.items():assert hashlib.sha256(s.encode()).hexdigest()==pins[f],f
arms=('guard','orbit_all','screen8','moment1','moment2','auto');keys=('study','id','d','seed','shape','arm');ignore={'rep','ns','cpu_ns','cold_ns','warm_ns'}
def read(tag,reps):
 g=defaultdict(list)
 for d in (128,512,1024):
  for row in csv.DictReader(raw[f'{tag}{d}.csv'].splitlines()):
   r={k:v if k in ('shape','arm') else int(v) for k,v in row.items()};assert r['d']==d and r['arm'] in arms and min(r['ns'],r['cpu_ns'])>0;g[tuple(r[k] for k in keys)].append(r)
 assert len(g)==95*len(arms)
 for k,v in g.items():
  assert sorted(x['rep'] for x in v)==list(range(reps));assert all({i:j for i,j in x.items() if i not in ignore}=={i:j for i,j in v[0].items() if i not in ignore} for x in v)
 return g
r=read('timed',3);det={k:{i:j for i,j in v[0].items() if i not in ignore} for k,v in r.items()}
for tag in ('audit','ubsan'):
 z=read(tag,1);assert set(z)==set(det)
 for k,v in z.items():assert {i:j for i,j in v[0].items() if i not in ignore}==det[k],(tag,k)
cs={k[:-1] for k in det};assert len(cs)==95;orig=[k for k in cs if k[0] in (46,47,48)];target=[k for k in cs if k[0]==21 and k[4]!='shortstop'];orbit=[k for k in orig if k[4]=='orbit'];mixed=[k for k in cs if k[4]=='mixed_orbit_rank'];collision=[k for k in cs if k[4]=='signature_collision'];assert len(orig)==71 and len(target)==12 and len(mixed)==len(collision)==4
for k in cs:
 g=det[k+('guard',)];o=det[k+('orbit_all',)]
 for m in arms:
  x=det[k+(m,)];assert all(x[j]==g[j] for j in ('digest','queries','batches','epochs','rx','tx'));assert x['peakPayload']<=16*x['d']
  if m=='orbit_all':assert x['conv']+x['orbitHits']==g['conv']+g['propHits']
  else:assert x['propHits']==g['propHits'] and x['conv']+x['span']+x['orbitHits']==g['conv']
  if m in ('moment1','moment2','auto'):assert x['groups']==g['conv'] and x['candidateRows']==x['orbitRotations'] and x['candidateBatches']+x['noCandidate']==x['batches']
  if m in ('moment1','moment2'):assert x['conv']==o['conv'] and x['span']==x['builds']==0
 assert det[k+('moment2',)]['candidateRows']<=det[k+('moment1',)]['candidateRows']
assert [sum(det[k+('guard',)][x] for k in orig) for x in ('queries','batches','epochs')]==[16840,2468,493]
def sums(ks,m,f='ns'):return sum(statistics.median(x[f] for x in r[k+(m,)]) for k in ks)
def counter(ks,m,f):return sum(det[k+(m,)][f] for k in ks)
gates=[sums(orig,'moment2')/sums(orig,'guard')<=1.05,sums(orbit,'moment2')/sums(orbit,'guard')<=.65,counter(orbit,'moment2','conv')==counter(orbit,'orbit_all','conv'),sums(orig,'auto')/sums(orig,'guard')<=1.05,sums(target,'auto')/sums(target,'screen8')<=1.05];assert gates==[True]*5
assert counter(orig,'moment2','orbitRotations')==500 and counter(orig,'orbit_all','orbitRotations')==16840 and counter(orig,'moment2','orbitHits')==426
assert counter(mixed,'auto','span')==0 and counter(mixed,'screen8','span')==144 and counter(mixed,'auto','conv')==176 and counter(mixed,'screen8','conv')==48
print('original wall ns',{m:sums(orig,m) for m in arms});print('orbit wall ns',{m:sums(orbit,m) for m in arms});print('target wall ns',{m:sums(target,m) for m in arms});print('gates',gates)
print('mixed contractions',{m:counter(mixed,m,'conv') for m in arms},'signature collision contractions',{m:counter(collision,m,'conv') for m in arms})
print('records',len(det),'timed',len(det)*3,'replayed',len(det)*2,'scalar comparisons',sum(det[k+('guard',)]['queries'] for k in cs)*len(arms)*5*3)
print('PASS: source pins, archive hashes, replay, exact-path digests, orbit/rank ledgers and registered gates')
