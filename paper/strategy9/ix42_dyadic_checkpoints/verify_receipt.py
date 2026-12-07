#!/usr/bin/env python3
"""Verify IX42 archive integrity, exact replay and descriptive timings."""
import gzip,hashlib,json,statistics,subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for name,expected in {
 'checkpoint.js':'11fc7f5a9489f38155db7ede318170fa738e1e3307211e49e9a15de3d1a33db6',
 'benchmark.py':'8940a83a011bd5d57a018787d503503632404562adb39c6a416814a7b0cc8f87',
 'verify.json':'a096a298f3456ea60d514866e050c3ef57aff23ccc0463d4443071025716836c',
 'runtime_compact.json.gz':'3f160d194d771b4f2cb157f6dc0bbfcfcdfca149fe497aa413339c8b4825d735'
}.items():assert sha(P/name)==expected,name
with gzip.open(P/'runtime_compact.json.gz','rt') as f:a=json.load(f)
get=lambda cmd:json.loads(subprocess.check_output(cmd,text=True))
cases=get(['node','-e',f'console.log(JSON.stringify(require({json.dumps(str(P / "checkpoint.js"))}).cases))'])
modes=['forward','dispatch_full','scan4','scan32','dyadic32','snapshot32'];checks=0
assert a['modes']==modes and len(a['parts'])==3
for part,dim,name in zip(a['parts'],[128,512,1024],['lo','mid','high']):
 expected=[c for c in cases if c['d']==dim]
 assert part['cases']==expected and part['tranche']==name and part['reps']==2 and not part['failures']
 assert part['sourceSha256']==sha(P/'checkpoint.js') and part['modes']==modes
 assert part['checks']==sum(c['Q'] for c in expected)*len(modes)*2*4
 checks+=part['checks']
rows=[dict(zip(a['fields'],r,strict=True)) for r in a['rows']]
assert len(rows)==216 and checks==96768 and len(a['digests'])==18
assert {(r['id'],r['modeIndex'],r['rep']) for r in rows}=={(c['id'],i,j) for c in cases for i in range(6) for j in range(2)}
for r in rows:
 assert r['wallNs']>0 and r['processWallNs']>=r['wallNs'] and r['cpuUs']>=0 and r['rssKiB']>0
 assert all(r[k]>=0 for k in ['setup','maintenanceNs','queryNs'])
for c in cases:
 v=get(['node',str(P/'checkpoint.js'),'forward',str(c['id'])])
 d=json.dumps([[u,D] for u,_,D in v['rows']],separators=(',',':')).encode()
 assert hashlib.sha256(d).hexdigest()==a['digests'][str(c['id'])]
v=get(['node',str(P/'checkpoint.js'),'verify'])
assert v==json.loads((P/'verify.json').read_text())
assert v['checks']==40452 and v['queries']==2016 and v['history']['checks']==413406
med=lambda c,i,k:statistics.median(r[k] for r in rows if r['id']==c['id'] and r['modeIndex']==i)
result={}
for i,name in enumerate(modes):
 ratios=[med(c,i,'wallNs')/med(c,0,'wallNs') for c in cases]
 s={'wins':sum(x<1 for x in ratios),'median_ratio':statistics.median(ratios),'median_RSS_KiB':statistics.median(r['rssKiB'] for r in rows if r['modeIndex']==i)}
 for k in ['wallNs','cpuUs','processWallNs']:s[k+'_aggregate_ratio']=sum(med(c,i,k) for c in cases)/sum(med(c,0,k) for c in cases)
 result[name]=s
history={}
for i,m in enumerate(modes[2:],1):
 x=[c['metrics'][i] for c in v['rows']];h=[q['history'] for q in x]
 history[m]={**{k:sum(z[k] for z in x) for k in ['terms','expired','zeroNet','builds']},**{k:sum(z[k] for z in h) for k in ['appendReads','queryReads','snapshotWrites','queryBlocks','rangeQueries']},**{k:max(z[k] for z in h) for k in ['maxCover','peakSlots','peakBlocks','peakMemo']}}
print(json.dumps({'workers':len(rows),'paired_checks':checks,'exact_checks':v['checks'],'history_checks':v['history']['checks'],'peakRssKiB':max(r['rssKiB'] for r in rows),'timing':result,'history':history},indent=2))
