"""Replay the repository's compact IX-45 receipt; raw logs are separately archived."""
import gzip,hashlib,json,math,statistics,subprocess,tempfile
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
data=gzip.decompress((P/'receipt.json.gz').read_bytes())
assert sha(data)=='7beabac4825e49101d4e41d1609d895a07785c0efbe7f2e9c667407c2e40858a'
a=json.loads(data)
for p,h in a['source'].items():assert sha((P/p).read_bytes())==h,p
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'quotes.json';p.write_bytes(data)
 audits={}
 for split in ['cal','confirm']:
  s=subprocess.check_output(['node',str(P/'notebook.js'),'audit',str(p),split]);assert sha(s)==a['audit_sha256'][split],split
  v=json.loads(s);assert v['checks']==38454 and v['queries']==1920;audits[split]=v
 cases={x['case']['id']:x for x in audits['confirm']['details']}
 assert len(cases)==18
 assert {x['case']['seed'] for x in audits['cal']['details']}.isdisjoint(x['case']['seed'] for x in cases.values())
 for i,c in cases.items():
  assert c['case']['seed'] not in a['calibration_seeds']
  r=json.loads(subprocess.check_output(['node',str(P/'notebook.js'),'forward',str(i),str(p)]))
  assert sha(json.dumps([[u,D] for u,_,D in r['rows']],separators=(',',':')).encode())==a['digests'][str(i)]
modes=a['confirmation']['modes']
fields=a['median_fields']
rows={(r[0],r[1]):dict(zip(fields,r[2:],strict=True)) for r in a['median_rows']}
assert set(rows)=={(i,m) for i in cases for m in modes}
assert len(a['median_rows'])==108
s=a['summary'];assert s['workers']==324 and s['checks']==4*1920*6*3==138240
assert s['audit_checks']=={'cal':38454,'confirm':38454}
base={k:sum(rows[i,'forward'][k] for i in cases) for k in ['wallNs','cpuUs','processWallNs']}
for m in modes:
 t={k:sum(rows[i,m][k] for i in cases) for k in base}
 ratios=[rows[i,m]['wallNs']/rows[i,'forward']['wallNs'] for i in cases]
 r=s['results'][m]
 assert t==r['totals'] and sum(v<1 for v in ratios)==r['wins']
 assert math.isclose(statistics.median(ratios),r['median_case_ratio'],rel_tol=1e-12)
 assert all(math.isclose(t[k]/base[k],r['aggregate_ratios'][k],rel_tol=1e-12) for k in base)
 if m.startswith('cal_'):
  n=sum(e['arm']!='forward' for c in cases.values() for e in next(x['events'] for x in c['arms'] if x['mode']==m))
  assert 3*n==r['admitted_batches']
  assert 0<=r['slower_than_paired_forward']<=3*n and 0<=r['predicted_cost_exceedances']<=3*n
  for k in ['wallNs','processWallNs']:
   delta=(base[k]-t[k])/len(cases)
   assert r['recovery_streams'][k]==(math.ceil(s['calibration_wall_ns']/delta) if delta>0 else None)
print(json.dumps({'exact_audits':s['audit_checks'],'reference_digests':len(cases),'archived_worker_count':s['workers'],'archived_paired_checks':s['checks'],'summary':s['results']},indent=2))
