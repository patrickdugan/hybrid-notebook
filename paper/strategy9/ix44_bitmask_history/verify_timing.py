#!/usr/bin/env python3
"""Reassemble the immutable timing archive and independently check output digests."""
import gzip, hashlib, json, statistics, subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
packed=b''.join((P/f'timing.part{i:02d}').read_bytes() for i in range(5))
assert sha(packed)=='c7fc2854a42becdd6bf7dfa79682cfa19945f1406d6e3e6e680d3c3c13552338'
a=json.loads(gzip.decompress(packed))
for name,h in a['source_sha256'].items():assert sha((P/name).read_bytes())==h,name
v=json.loads((P/'verify.json').read_text());cases=[r['case'] for r in v['rows']]
modes=['forward','scan','snapshot','binary','bitmask','bitgate'];checks=0
assert v['cases']==34 and v['queries']==6262 and v['checks']==125496
assert v['history']['checks']==3572992 and v['history']['maskRanges']==5120 and v['history']['maxSpans']==3
for part,dim,name in zip(a['parts'],[128,512,1024],['lo','mid','high'],strict=True):
 expected=[c for c in cases if c['d']==dim]
 assert part['cases']==expected and part['tranche']==name and part['reps']==2 and not part['failures']
 assert part['sourceSha256']==a['source_sha256']['notebook.js'] and part['modes']==modes
 assert part['checks']==sum(c['Q'] for c in expected)*len(modes)*2*4
 checks+=part['checks']
rows=[dict(zip(a['fields'],r,strict=True)) for r in a['rows']]
assert len(rows)==408 and checks==300576 and len(a['digests'])==34
assert {(r['id'],r['mode'],r['rep']) for r in rows}=={(c['id'],m,j) for c in cases for m in modes for j in range(2)}
for r in rows:
 assert r['wallNs']>0 and r['processWallNs']>=r['wallNs'] and r['cpuUs']>=0 and r['rssKiB']>0
 assert all(r[k]>=0 for k in ['setup','maintenanceNs','queryNs'])
for c in cases:
 r=json.loads(subprocess.check_output(['node',str(P/'notebook.js'),'forward',str(c['id'])],text=True))
 data=json.dumps([[u,D] for u,_,D in r['rows']],separators=(',',':')).encode()
 assert sha(data)==a['digests'][str(c['id'])]
med=lambda i,m,k:statistics.median(r[k] for r in rows if r['id']==i and r['mode']==m)
result={}
for m in modes:
 ratios=[med(c['id'],m,'wallNs')/med(c['id'],'forward','wallNs') for c in cases]
 s={'wins':sum(x<1 for x in ratios),'median':statistics.median(ratios),'medianRSS':statistics.median(r['rssKiB'] for r in rows if r['mode']==m)}
 for k in ['wallNs','cpuUs','processWallNs']:s[k]=sum(med(c['id'],m,k) for c in cases)/sum(med(c['id'],'forward',k) for c in cases)
 result[m]=s
assert result==json.loads((P/'summary.json').read_text())
print(json.dumps({'workers':len(rows),'paired_checks':checks,'history_checks':v['history']['checks'],'notebook_checks':v['checks'],'peakRssKiB':max(r['rssKiB'] for r in rows),'timing':result},indent=2))
