#!/usr/bin/env python3
"""Fresh processes, persistent queries; archive every worker as it completes."""
import argparse,hashlib,json,os,platform,random,statistics,subprocess,time
from pathlib import Path
P=Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('out',type=Path);p.add_argument('--tranche',choices=['all','lo','mid','high'],default='all');p.add_argument('--reps',type=int,default=3);a=p.parse_args()
assert a.reps>0 and not a.out.exists();a.out.mkdir()
get=lambda cmd:json.loads(subprocess.check_output(cmd,text=True))
cases=get(['node','-e',f'console.log(JSON.stringify(require({json.dumps(str(P / "notebook.js"))}).cases))'])
if a.tranche!='all':cases=[c for c in cases if c['d']=={'lo':128,'mid':512,'high':1024}[a.tranche]]
modes=['forward','dispatch_full','scan4','scan32','dyadic32','snapshot32','index32','index_gate']
def read(path):
 try:return Path(path).read_text().strip()
 except OSError:return None
host=dict(node=subprocess.check_output(['node','--version'],text=True).strip(),platform=platform.platform(),cpu=next((x.split(':',1)[1].strip() for x in (read('/proc/cpuinfo') or '').splitlines() if x.startswith('model name')),platform.processor()),affinity=len(os.sched_getaffinity(0)) if hasattr(os,'sched_getaffinity') else None,cpuMax=read('/sys/fs/cgroup/cpu.max'),memoryMax=read('/sys/fs/cgroup/memory.max'))
manifest=dict(schema='ix43-notebook-runtime-v1',sourceSha256=hashlib.sha256((P/'notebook.js').read_bytes()).hexdigest(),host=host,tranche=a.tranche,reps=a.reps,cases=cases,modes=modes,timeoutSeconds=25,heapMiB=512)
(a.out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
rng=random.Random(431207);rows=[];failures=[];checks=0;begin=time.perf_counter_ns()
with (a.out/'workers.jsonl').open('x') as log:
 for rep in range(a.reps):
  order=cases.copy();rng.shuffle(order)
  for c in order:
   orderm=modes.copy();rng.shuffle(orderm);group=[]
   for m in orderm:
    t=time.perf_counter_ns()
    try:
     v=json.loads(subprocess.check_output(['node','--max-old-space-size=512',str(P/'notebook.js'),m,str(c['id'])],text=True,timeout=25))
     v.update(rep=rep,processWallNs=time.perf_counter_ns()-t);group.append(v)
     log.write(json.dumps(v,separators=(',',':'))+'\n');log.flush()
    except Exception as e:
     fail=dict(id=c['id'],mode=m,rep=rep,error=str(e),processWallNs=time.perf_counter_ns()-t);failures.append(fail);log.write(json.dumps(fail)+'\n');log.flush()
   ref=next((v for v in group if v['mode']=='forward'),None);refrows=ref['rows'] if ref else None
   for v in group:
    if refrows is not None:
     assert len(v['rows'])==len(refrows)==c['Q']
     for (x,r,D),(y,t,E) in zip(v['rows'],refrows):
      assert x==y and D==E and int(r)>=int(t) and 200*int(r)<=int(D);checks+=4
    v['digest']=hashlib.sha256(json.dumps([[x,D] for x,_,D in v.pop('rows')],separators=(',',':')).encode()).hexdigest();rows.append(v)
fields=['wallNs','cpuUs','processWallNs','rssKiB','setup','maintenanceNs','queryNs'];summary=[]
for c in cases:
 s=dict(c)
 for m in modes:
  g=[v for v in rows if v['id']==c['id'] and v['mode']==m];s[m]={k:statistics.median(v[k] for v in g) for k in fields} if len(g)==a.reps else None
 summary.append(s)
result=dict(**manifest,elapsedNs=time.perf_counter_ns()-begin,checks=checks,failures=failures,summary=summary,rows=rows)
(a.out/'summary.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(dict(workers=len(rows),checks=checks,failures=failures,elapsedNs=result['elapsedNs'],summary=[dict(id=s['id'],shape=s['shape'],**{m:round(s[m]['wallNs']/1e6,3) if s[m] else None for m in modes}) for s in summary]),indent=2))
if failures:raise SystemExit(1)
