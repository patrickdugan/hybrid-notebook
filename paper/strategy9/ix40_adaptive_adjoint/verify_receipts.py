#!/usr/bin/env python3
"""Check archived timing measurements and regenerate exact reference outputs."""
import gzip,hashlib,json,statistics,subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(P/'adaptive.js')=='983a1ab0baef41fa17c3145281e19651743aba4ca142a9a3e33a79522c4840d6'
assert sha(P/'benchmark.py')=='3315960bd2f2e16470ceb39f33faccc6b364019ba5792b9dab55217c949b4f3f'
assert sha(P/'benchmark_mid.py')=='f26d9fe5776f0ea46a89b0b63d0494a01336b90a1759be37d850d0ca8fe50ef1'
assert sha(P/'verify.json')=='acb762a69de3c44e5e7177b562ca22c94ab066fde581682bea56f46cb74f5379'
get=lambda cmd:json.loads(subprocess.check_output(cmd,text=True))
cases=get(['node','-e',f'console.log(JSON.stringify(require({json.dumps(str(P / "adaptive.js"))}).cases))'])
rows=[];checks=0;digests={};seen=set();modes=['forward','rebuild','incremental','lazy','dispatch_full','dispatch_hybrid']
for name,dim in [('lo',128),('mid',512),('high',1024)]:
 with gzip.open(P/'receipts'/f'{name}.json.gz','rt') as f:a=json.load(f)
 b=a['part'];expected=[c for c in cases if c['d']==dim]
 assert b['cases']==expected and b['tranche']==name and b['reps']==2 and not b['failures']
 assert b['sourceSha256']==sha(P/'adaptive.js') and a['modes']==modes
 assert b['checks']==sum(c['Q'] for c in expected)*len(modes)*2*4
 checks+=b['checks'];assert len(a['rows'])==72;digests.update(a['digests'])
 for record in a['rows']:
  r=dict(zip(a['fields'],record,strict=True));r['mode']=modes[r.pop('modeIndex')]
  key=(r['id'],r['mode'],r['rep']);assert key not in seen;seen.add(key)
  assert r['id'] in {c['id'] for c in expected} and r['rep'] in [0,1]
  assert r['wallNs']>0 and r['cpuUs']>=0 and r['processWallNs']>=r['wallNs'] and r['rssKiB']>0
  rows.append(r)
assert len(rows)==216 and checks==184320 and len(digests)==18
for c in cases:
 v=get(['node',str(P/'adaptive.js'),'forward',str(c['id'])])
 x=json.dumps([[u,D] for u,_,D in v['rows']],separators=(',',':')).encode()
 assert hashlib.sha256(x).hexdigest()==digests[str(c['id'])]
def med(c,m,f):return statistics.median(r[f] for r in rows if r['id']==c['id'] and r['mode']==m)
summary={}
for m in modes:
 ratios=[med(c,m,'wallNs')/med(c,'forward','wallNs') for c in cases]
 summary[m]={'wins':sum(r<1 for r in ratios),'median_ratio':statistics.median(ratios),'median_worker_RSS_KiB':statistics.median(r['rssKiB'] for r in rows if r['mode']==m)}
 for f in ['wallNs','cpuUs','processWallNs']:
  summary[m][f+'_aggregate_ratio']=sum(med(c,m,f) for c in cases)/sum(med(c,'forward',f) for c in cases)
print(json.dumps({'workers':len(rows),'checks':checks,'digests':len(digests),'maxRssKiB':max(r['rssKiB'] for r in rows),'summary':summary},indent=2))
