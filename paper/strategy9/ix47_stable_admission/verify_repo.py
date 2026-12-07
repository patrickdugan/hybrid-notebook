#!/usr/bin/env python3
"""Replay exact IX47 source and check archived descriptive statistics."""
import gzip,hashlib,json,statistics,subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
data=gzip.decompress((P/'repo_receipt.json.gz').read_bytes())
assert sha(data)=='bd174af1bff815dcc26afa0e0cc6b93bdf6ac611c8547868f313c635cbf3fc98'
a=json.loads(data);cases=a['cases'];modes=a['modes']
for f,h in a['source'].items():assert sha((P/f).read_bytes())==h,f
get=lambda *args:subprocess.check_output(['node',str(P/'stable.js'),*map(str,args)])
assert json.loads(get('plan'))==dict(cases=cases,modes=modes)
assert json.loads(get('abstract'))==a['abstract']
assert a['workers']==3*len(cases)*len(modes)==504
assert a['queries']==sum(c['E']*c['B'] for c in cases)==6144
assert a['paired_checks']==3*(4*len(modes)+3)*a['queries']==571392
rows={(r[0],r[1]):dict(zip(a['median_fields'],r[2:],strict=True)) for r in a['median_rows']}
assert set(rows)=={(c['id'],m) for c in cases for m in modes}
base={k:sum(rows[c['id'],'forward'][k] for c in cases) for k in ['wallNs','cpuUs','processWallNs']}
for m in modes:
 ratios=[rows[c['id'],m]['wallNs']/rows[c['id'],'forward']['wallNs'] for c in cases];total={k:sum(rows[c['id'],m][k] for c in cases) for k in base};r=a['results'][m]
 assert r['wins']==sum(x<1 for x in ratios) and r['median']==statistics.median(ratios)
 assert r['total']==total and r['ratios']=={k:total[k]/base[k] for k in base}
checks=0;counts={m:{} for m in modes}
for c in cases:
 i=c['id'];v=get('audit',i);assert sha(v)==a['audit_hashes'][str(i)],i;z=json.loads(v);checks+=z['checks']
 for m in modes:
  met=z['forward'] if m=='forward' else next(x['metrics'] for x in z['arms'] if x['mode']==m)
  for k,w in met.items():
   if k not in ['wallNs','setup','generationNs','computeNs']:counts[m][k]=counts[m].get(k,0)+w
 f=json.loads(get('forward',i));assert sha(json.dumps([[v,D] for v,_,D in f['rows']],separators=(',',':')).encode())==a['digests'][str(i)],i
assert checks==a['exact_checks']==166656 and counts==a['counts']
print(json.dumps(dict(abstract=a['abstract'],exact_checks=checks,archived_paired_checks=a['paired_checks'],archived_workers=a['workers'],reference_digests=len(cases),results=a['results']),indent=2))
