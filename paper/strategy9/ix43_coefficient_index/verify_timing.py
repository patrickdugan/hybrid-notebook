#!/usr/bin/env python3
"""Verify compact historical measurements and recompute grouped ratios."""
import gzip,hashlib,json,statistics
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(P/'timing.json.gz')=='0fb66af67ced22be656595b6914e2c01d102660a64af3a5acd030089f717f561'
with gzip.open(P/'timing.json.gz','rt') as f:a=json.load(f)
for f,h in a['source_sha256'].items():assert sha(P/f)==h,f
hist=json.loads((P/'history.json').read_text());assert hist['checks']==105813504 and hist['queries']==118092
modes=['scan','dyadic','snapshot','index']
rows=[dict(zip(a['columns'],r,strict=True)) for r in a['rows']]
assert a['reps']==2 and len(rows)==240
assert {(r['id'],r['mode'],r['rep']) for r in rows}=={(i,m,r) for i in range(30) for m in modes for r in range(2)}
assert all(r['wallNs']>0 and r['cpuUs']>=0 and r['rssKiB']>0 and r['processWallNs']>=r['wallNs'] for r in rows)
med=lambda i,m,k:statistics.median(r[k] for r in rows if r['id']==i and r['mode']==m)
result={}
for group in ['all','sparse','hot','cycle','dense','idle']:
 ids=[x['case']['id'] for x in hist['rows'] if group=='all' or x['case']['shape']==group]
 result[group]={}
 for m in modes:
  s=sum(med(i,m,'wallNs') for i in ids); b=sum(med(i,'snapshot','wallNs') for i in ids)
  result[group][m]={'wall_ratio':s/b,'wall_ms':s/1e6,'wins_vs_snapshot':sum(med(i,m,'wallNs')<med(i,'snapshot','wallNs') for i in ids)}
print(json.dumps({'workers':len(rows),'host':a['host'],'peakRSSKiB':max(r['rssKiB'] for r in rows),'groups':result,'index_wins':{m:sum(med(i,'index','wallNs')<med(i,m,'wallNs') for i in range(30)) for m in modes[:-1]}},indent=2))
