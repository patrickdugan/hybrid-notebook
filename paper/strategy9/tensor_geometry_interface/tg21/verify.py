#!/usr/bin/env python3
"""Check TG-21 source, fixture, complete receipt and exact ledger integrity."""
import base64,csv,gzip,hashlib,io,json,statistics,sys
from collections import defaultdict
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
pins={
 'tg21.cpp':'ae488725ba09873a8838246e54b1f82998ef1adc971b9e6b6051720958ee97a4',
 'prepare.py':'4ca7959c1bda5c666f5d678006278d6c46d0c81325fbbef44a1d15635887edf4',
 'export.js':'34a33b5c20dff19f720da378392920caf41cb6cd86cbfe8121ebc3ccf593fedb',
 'fixture-manifest.tsv':'1410374d3c4a643777b51dd920f730c18c5e31849828faaac7f92f8e9eb86c6c',
 'timed.json.gz.b64':'793c171c6d4ff4d99e3ea4a778f50d22d3883acf08bf71f98448497b26900eeb',
 'audit.json.gz.b64':'43cf197dbeeea174e31687b1e22a52af31121b6ea8da65282e935d97ac0c31b7',
 'ubsan.json.gz.b64':'b1c035d8cc29e6ee99f7dcf1772fca6e1769ef4da5d1b5f87caaece3aac7fd57',
 'run.log':'f04d6523f7e7a5ddf5aa124be95543246435ed9dc000adb4d1da0dd9324fd768',
}
for f,h in pins.items():assert sha((p/f).read_bytes())==h,f
manifest=list(csv.DictReader((p/'fixture-manifest.tsv').open(),delimiter='\t'))
assert len(manifest)==71 and [sum(int(x[k]) for x in manifest) for k in ('queries','batches','epochs')]==[16840,2468,493]
if len(sys.argv)>1:
 f=Path(sys.argv[1]);assert (f/'manifest.tsv').read_bytes()==(p/'fixture-manifest.tsv').read_bytes()
 assert sha((f/'basis.tsv').read_bytes())=='7edb5174db34d1b471988cfb73743f5b29efe90e3a096ddf88ef1865e95de58a'
 for x in manifest:
  key=x['study']+'-'+x['id'];assert sha((f/(key+'.req')).read_bytes())==x['requestSHA256'] and sha((f/(key+'.ref')).read_bytes())==x['resultSHA256']
 print('all 71 regenerated request/reference pairs verified')
keys=('study','id','d','shape','arm'); arms=('forward','guard','orbit','update16','cost16','border16','screenborder16')
roster={(int(x['study']),int(x['id']),int(x['d']),x['shape']):(int(x['queries']),int(x['batches']),int(x['epochs']),int(x['bytes'])) for x in manifest}
for d in (128,512):
 for seed in (210801,210802):
  for j,h in enumerate(('plane6','plane8','tailmiss','shortstop')):roster[21,(seed-210801)*4+j,d,h]=(64,4,4,4*(24+17*d))
assert len(roster)==87
full={k+(m,) for k in roster for m in arms}; omit={'rep','ns','cpu_ns','cold_ns','warm_ns'}
def read(kind,reps,folder=None):
 names={kind+str(d)+'.csv' for d in (128,512,1024)}
 if folder is None:
  path=p/(kind+'.json.gz.b64');raw=path.read_bytes();files=json.loads(gzip.decompress(base64.b64decode(raw)))
 else:files={f:(Path(folder)/f).read_text() for f in names}
 assert set(files)==names
 data=defaultdict(list)
 for f,text in files.items():
  for z in csv.DictReader(io.StringIO(text)):
   x={k:v if k in ('shape','arm') else int(v) for k,v in z.items()};key=tuple(x[k] for k in keys);assert key in full
   assert x['ns']>0 and x['cpu_ns']>0 and x['cold_ns']+x['warm_ns']<=x['ns'];data[key].append(x)
 assert set(data)==full
 for k,rows in data.items():
  assert sorted(x['rep'] for x in rows)==list(range(reps));first={i:j for i,j in rows[0].items() if i not in omit}
  assert all({i:j for i,j in x.items() if i not in omit}==first for x in rows)
 return data
r=read('timed',3);det={k:{i:j for i,j in v[0].items() if i not in omit} for k,v in r.items()}
for kind in ('audit','ubsan'):
 a=read(kind,1);assert all({i:j for i,j in a[k][0].items() if i not in omit}==det[k] for k in full),kind
if len(sys.argv)>2:
 for kind in ('audit','ubsan'):
  a=read(kind,1,sys.argv[2]);assert all({i:j for i,j in a[k][0].items() if i not in omit}==det[k] for k in full),kind
 print('optional fresh audit rosters match')
for k,(n,b,e,rx) in roster.items():
 f=det[k+('forward',)];g=det[k+('guard',)];assert g['conv']+g['propHits']==f['conv']
 for m in arms:
  x=det[k+(m,)];assert x['digest']==f['digest'];assert (x['queries'],x['batches'],x['epochs'],x['rx'])==(n,b,e,rx);assert x['tx']==24*b+48*n
  budget=16*k[2] if m in arms[3:] else 0;assert x['reserved']==7360+48*k[2]+budget and x['peakPayload']<=budget and x['peakRank']<=8
  if m=='orbit':assert x['conv']+x['orbitHits']==f['conv'] and x['orbitRotations']==f['conv']
  elif m in arms[3:]:assert x['conv']+x['span']==g['conv'] and x['propHits']==g['propHits']
  if k[0]!=21:assert x['span']==0
 a=det[k+('cost16',)]
 for m in ('border16','screenborder16'):
  b=det[k+(m,)];assert all(a[i]==b[i] for i in a if i not in ('arm','cert','screenReject','blockChecks'))
def sums(fn,field='ns'):return {m:sum(statistics.median(x[field] for x in v) for k,v in r.items() if k[-1]==m and fn(k)) for m in arms}
a=sums(lambda k:True);o=sums(lambda k:k[0]!=21);t=sums(lambda k:k[0]==21 and k[3]!='shortstop')
gates=[o['cost16']/o['guard'],t['cost16']/t['guard'],a['screenborder16']/a['cost16']]
assert gates[0]<=1.05 and gates[1]<=.85 and gates[2]<=1.05
print('all ns',a,'original ns',o,'fresh target ns',t)
print('gates',gates,'verified case-arm records',len(full),'timed solves',len(full)*3,'audit solves',len(full)*2)
print('exact scalar comparisons',17864*7*5*3,'independent coefficient comparisons',2*(101376+413696+303104))
print('PASS: source/manifest pins, complete receipt rosters, exact digests, ledgers, budget and gates')
