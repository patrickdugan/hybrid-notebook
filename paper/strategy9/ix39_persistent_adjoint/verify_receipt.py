#!/usr/bin/env python3
"""Verify the immutable IX39 local timing archive and exact output digests."""
import gzip,hashlib,json,statistics,subprocess
from pathlib import Path
HERE=Path(__file__).resolve().parent
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(HERE/'persistent.js')=='6b302827d4ba9021e8fecd15ceaaa06da306190678f084278d1714a886e25b4d'
assert sha(HERE/'benchmark.py')=='b3ef6097394e5e115631ac2b5225f580ebaf95e82586645bf2d313160b6c9915'
assert sha(HERE/'runtime_compact.json.gz')=='46945a07157d886e8183d73c4e059407ccfdd18859378925c68585b9c91adc73'
with gzip.open(HERE/'runtime_compact.json.gz','rt') as f: r=json.load(f)
assert r['sourceSha256']==sha(HERE/'persistent.js') and r['reps']==3 and not r['failures']
cases=json.loads(subprocess.check_output(['node','-e',f'console.log(JSON.stringify(require({json.dumps(str(HERE / "persistent.js"))}).cases))'],text=True))
rows=[dict(zip(r['fields'],row,strict=True)) for row in r['rows']]
assert len(rows)==144 and len({(a['id'],a['mode'],a['rep']) for a in rows})==144
assert r['checks']==4*4*3*sum(c['Q'] for c in cases)==317952
for a in rows:
    assert 0<=a['id']<len(cases) and 0<=a['mode']<4 and 0<=a['rep']<3
    assert a['wallNs']>0 and a['cpuUs']>=0 and a['rssKiB']>0 and a['processWallNs']>=a['wallNs']
for c in cases:
    a=json.loads(subprocess.check_output(['node',str(HERE/'persistent.js'),'forward',str(c['id'])],text=True))
    data=json.dumps([[v,D] for v,_,D in a['rows']],separators=(',',':')).encode()
    assert hashlib.sha256(data).hexdigest()==r['digests'][str(c['id'])]
stats={}
for i,m in enumerate(r['modes']):
    med=lambda c,k:statistics.median(a[k] for a in rows if a['id']==c['id'] and a['mode']==i)
    fmed=lambda c,k:statistics.median(a[k] for a in rows if a['id']==c['id'] and a['mode']==0)
    ratios=[med(c,'wallNs')/fmed(c,'wallNs') for c in cases]
    stats[m]={'wins':sum(x<1 for x in ratios),'median_ratio':statistics.median(ratios)}
    for k in ['wallNs','cpuUs','processWallNs']:
        stats[m][k+'_aggregate_ratio']=sum(med(c,k) for c in cases)/sum(fmed(c,k) for c in cases)
print(json.dumps({'workers':len(rows),'checks':r['checks'],'digests':len(cases),'maxRssKiB':max(a['rssKiB'] for a in rows),'stats':stats},indent=2))
