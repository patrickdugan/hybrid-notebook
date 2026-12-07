#!/usr/bin/env python3
"""Verify IX48 exact replay and descriptive historical medians."""
import gzip,hashlib,json,statistics,subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
a=json.loads(gzip.decompress((P/'repo_receipt.json.gz').read_bytes()))
for n,h in a['source'].items():assert sha((P/n).read_bytes())==h,n
get=lambda *args:subprocess.check_output(['node',str(P/'lifetime.js'),*map(str,args)])
cases=a['cases'];modes=a['modes'];assert json.loads(get('plan'))==dict(cases=cases,modes=modes)
assert json.loads(get('abstract'))==a['abstract']
assert a['workers']==len(cases)*len(modes)*3==441
assert a['queries']==sum(c['E']*c['B'] for c in cases)==2544
assert a['paired_checks']==3*(4*len(modes)+2)*a['queries']==228960
checks=0
for c in cases:
 i=c['id'];v=get('audit',i);assert sha(v)==a['audit_hashes'][str(i)],i;checks+=json.loads(v)['checks']
 f=json.loads(get('forward',i));assert sha(json.dumps([[v,D] for v,_,D in f['rows']],separators=(',',':')).encode())==a['digests'][str(i)]
assert checks==a['exact_checks']==73458
r={(x[0],x[1]):dict(zip(a['median_fields'],x[2:],strict=True)) for x in a['median_rows']};assert set(r)=={(c['id'],m) for c in cases for m in modes}
keys=['wallNs','cpuUs','processWallNs'];base={k:sum(r[c['id'],'forward'][k] for c in cases) for k in keys}
for m in modes:
 t={k:sum(r[c['id'],m][k] for c in cases) for k in keys};ratios=[r[c['id'],m]['wallNs']/r[c['id'],'forward']['wallNs'] for c in cases]
 s=a['results'][m];assert s['totals']==t and s['ratios']=={k:t[k]/base[k] for k in keys};assert s['wins']==sum(x<1 for x in ratios) and s['median_ratio']==statistics.median(ratios)
print(json.dumps({'workers':a['workers'],'archived_paired_checks':a['paired_checks'],'exact_checks':checks,'abstract':a['abstract'],'results':a['results']},indent=2))
