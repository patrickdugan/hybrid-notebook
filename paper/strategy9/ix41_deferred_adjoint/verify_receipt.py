#!/usr/bin/env python3
"""Verify the IX41 archive, replay exact outputs, and recompute descriptive timings."""
import gzip, hashlib, json, statistics, subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for name,expected in {
    'deferred.js':'6886bf285f8c58acdf461aedb06e8c0d0b4508745d66228924d8610ef241b1da',
    'benchmark.py':'1a8b60102ca765028c79544022e2807ccbe366c4f6e9de9ce50d07b5cc26be48',
    'verify.json':'09d08245692130e1d6bc297a0b8d902eec56c4e144d72dc1b1ca8b9fb737b290',
    'runtime_compact.json.gz':'d19d3bbc4a3b7df45bbfe040b1a8875115d8f5910f04ba1d00410f21aae03024'
}.items():assert sha(P/name)==expected,name
with gzip.open(P/'runtime_compact.json.gz','rt') as f:a=json.load(f)
get=lambda cmd:json.loads(subprocess.check_output(cmd,text=True))
cases=get(['node','-e',f'console.log(JSON.stringify(require({json.dumps(str(P / "deferred.js"))}).cases))'])
modes=['forward','dispatch_full','dispatch_hybrid','deferred_raw','deferred_merge','deferred_guard']
assert a['modes']==modes and len(a['parts'])==3
checks=0
for part,dim,name in zip(a['parts'],[128,512,1024],['lo','mid','high']):
    assert part['tranche']==name and part['reps']==2 and not part['failures']
    assert part['sourceSha256']==sha(P/'deferred.js') and part['modes']==modes
    expected=[c for c in cases if c['d']==dim]
    assert part['cases']==expected
    assert part['checks']==sum(c['Q'] for c in expected)*len(modes)*2*4
    checks+=part['checks']
rows=[dict(zip(a['fields'],r,strict=True)) for r in a['rows']]
assert len(rows)==216 and checks==81408
assert {(r['id'],r['modeIndex'],r['rep']) for r in rows}=={(c['id'],i,j) for c in cases for i in range(6) for j in range(2)}
for r in rows:
    assert r['wallNs']>0 and r['processWallNs']>=r['wallNs'] and r['cpuUs']>=0 and r['rssKiB']>0
    assert all(r[k]>=0 for k in ['setup','maintenanceNs','queryNs'])
for c in cases:
    v=get(['node',str(P/'deferred.js'),'forward',str(c['id'])])
    d=json.dumps([[u,D] for u,_,D in v['rows']],separators=(',',':')).encode()
    assert hashlib.sha256(d).hexdigest()==a['digests'][str(c['id'])]
verify=get(['node',str(P/'deferred.js'),'verify'])
assert verify==json.loads((P/'verify.json').read_text())
assert verify['checks']==34001 and verify['queries']==1696
for c in verify['rows']:
    m=c['metrics'][4]['deferred'];assert 4*m['coreQuote']<=5*m['forwardQuote']
med=lambda c,i,k:statistics.median(r[k] for r in rows if r['id']==c['id'] and r['modeIndex']==i)
result={}
for i,name in enumerate(modes):
    ratios=[med(c,i,'wallNs')/med(c,0,'wallNs') for c in cases]
    s={'wins':sum(x<1 for x in ratios),'median_ratio':statistics.median(ratios),'median_RSS_KiB':statistics.median(r['rssKiB'] for r in rows if r['modeIndex']==i)}
    for k in ['wallNs','cpuUs','processWallNs']:s[k+'_aggregate_ratio']=sum(med(c,i,k) for c in cases)/sum(med(c,0,k) for c in cases)
    result[name]=s
merged=[c['metrics'][3]['deferred'] for c in verify['rows']]
raw=[c['metrics'][2]['deferred'] for c in verify['rows']]
guard=[c['metrics'][4]['deferred'] for c in verify['rows']]
print(json.dumps({'workers':len(rows),'archived_paired_checks':checks,'replayed_exact_checks':verify['checks'],'maxRSSKiB':max(r['rssKiB'] for r in rows),'timing':result,'raw_terms':sum(x['terms'] for x in raw),'merged_terms':sum(x['terms'] for x in merged),'cancelled_terms':sum(x['cancelledTerms'] for x in merged),'zero_net_refreshes':sum(x['zeroNets'] for x in merged),'expired_refreshes':sum(x['expired'] for x in merged),'fallbacks':sum(x['fallbacks'] for x in guard)},indent=2))
