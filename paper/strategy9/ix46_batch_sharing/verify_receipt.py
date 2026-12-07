#!/usr/bin/env python3
"""Verify the compact archive and replay exact outputs; historical timings are descriptive."""
import gzip,hashlib,json,statistics,subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
data=gzip.decompress((P/'receipt.json.gz').read_bytes())
assert sha(data)=='64ba81ec4ece9f8b49da8567cc0a5c9d59c24039512c2a1f2cb1edba3f5b4644'
a=json.loads(data);cases=a['cases'];modes=a['modes']
for f,h in a['source'].items():assert sha((P/f).read_bytes())==h,f
assert a['workers']==2*len(cases)*len(modes)==364
assert a['queries']==sum(c['E']*c['B'] for c in cases)==8152
assert a['paired_checks']==2*(4*len(modes)+3)*a['queries']==505424
rows={(r[0],r[1]):dict(zip(a['median_fields'],r[2:],strict=True)) for r in a['median_rows']}
assert set(rows)=={(c['id'],m) for c in cases for m in modes}
base={k:sum(rows[c['id'],'forward'][k] for c in cases) for k in ['wallNs','cpuUs','processWallNs']}
for m in modes:
 ratios=[rows[c['id'],m]['wallNs']/rows[c['id'],'forward']['wallNs'] for c in cases]
 total={k:sum(rows[c['id'],m][k] for c in cases) for k in base}
 r=a['results'][m]
 assert r['wins']==sum(v<1 for v in ratios) and r['median_case_ratio']==statistics.median(ratios)
 assert total==r['totals'] and r['ratios']=={k:total[k]/base[k] for k in base}
checks=0;details=[]
for d in [128,512]:
 f=f'audit{d}.json';v=subprocess.check_output(['node',str(P/'batch.js'),'audit',str(d)])
 assert sha(v)==a['audit_hashes'][f],f
 z=json.loads(v);assert z['orbitChecks']==a['unique_orbit_checks'];checks+=z['checks'];details.extend(z['details'])
for c in [c for c in cases if c['d']==1024]:
 f=f'high_audit/{c["id"]}.json';v=subprocess.check_output(['node',str(P/'audit_case.js'),str(c['id'])])
 assert sha(v)==a['audit_hashes'][f],f
 z=json.loads(v);checks+=z['checks'];details.append(z)
assert checks==a['exact_checks']==212060
for m in modes:
 for k,v in a['counters'][m].items():
  assert sum((d['forward'] if m=='forward' else next(x for x in d['arms'] if x['mode']==m))[k] for d in details)==v
for c in cases:
 v=json.loads(subprocess.check_output(['node',str(P/'batch.js'),'forward',str(c['id'])]))
 assert sha(json.dumps([[u,D] for u,_,D in v['rows']],separators=(',',':')).encode())==a['digests'][str(c['id'])]
print(json.dumps(dict(exact_checks=checks,orbit_checks=a['unique_orbit_checks'],forward_digests=len(cases),archived_workers=a['workers'],archived_paired_checks=a['paired_checks'],results=a['results']),indent=2))
