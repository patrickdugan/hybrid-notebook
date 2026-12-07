#!/usr/bin/env python3
"""Isolated persistent-worker timing. No hardware or network use."""
import hashlib,json,os,platform,random,statistics,subprocess,sys,time
from pathlib import Path
HERE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1])
assert not OUT.exists(), 'fresh output required'
REPS=3
MODES=['forward','rebuild','incremental','lazy']
cases=json.loads(subprocess.check_output(['node','-e',f'console.log(JSON.stringify(require({json.dumps(str(HERE / "persistent.js"))}).cases))'],text=True))
rows=[]; failures=[]; checks=0; rng=random.Random(391207); began=time.perf_counter_ns()
for rep in range(REPS):
    order=cases.copy();rng.shuffle(order)
    for c in order:
        modes=MODES.copy();rng.shuffle(modes);group=[]
        for mode in modes:
            t=time.perf_counter_ns()
            try:
                p=subprocess.run(['node','--max-old-space-size=512',str(HERE/'persistent.js'),mode,str(c['id'])],capture_output=True,text=True,timeout=25,check=True)
                elapsed=time.perf_counter_ns()-t
                a=json.loads(p.stdout);a.update(rep=rep,processWallNs=elapsed);group.append(a)
            except Exception as exc:
                failures.append(dict(rep=rep,id=c['id'],mode=mode,error=str(exc),processWallNs=time.perf_counter_ns()-t))
        ref=next((a for a in group if a['mode']=='forward'),None)
        refrows=ref['rows'] if ref else None
        for a in group:
            if refrows is not None:
                assert len(a['rows'])==len(refrows)==c['Q']
                for (v,r,D),(w,t,E) in zip(a['rows'],refrows):
                    assert v==w and D==E and int(r)>=int(t) and 200*int(r)<=int(D)
                    checks+=4
            a['digest']=hashlib.sha256(json.dumps([[v,D] for v,_,D in a.pop('rows')],separators=(',',':')).encode()).hexdigest()
            rows.append(a)
fields=['wallNs','cpuUs','processWallNs','rssKiB','setup','buildNs','updateNs','queryNs']
summary=[]
for c in cases:
    s=dict(c)
    for m in MODES:
        a=[r for r in rows if r['id']==c['id'] and r['mode']==m]
        s[m]={k:statistics.median(r[k] for r in a) for k in fields} if len(a)==REPS else None
    summary.append(s)
def read(p):
    try:return Path(p).read_text().strip()
    except OSError:return None
host={'node':subprocess.check_output(['node','--version'],text=True).strip(),'platform':platform.platform(),'cpu':next((x.split(':',1)[1].strip() for x in (read('/proc/cpuinfo') or '').splitlines() if x.startswith('model name')),platform.processor()),'affinity':len(os.sched_getaffinity(0)) if hasattr(os,'sched_getaffinity') else None,'cpuMax':read('/sys/fs/cgroup/cpu.max'),'memoryMax':read('/sys/fs/cgroup/memory.max')}
result=dict(schema='ix39-runtime-v1',host=host,reps=REPS,workerTimeoutMs=25000,heapMiB=512,wallNs=time.perf_counter_ns()-began,sourceSha256=hashlib.sha256((HERE/'persistent.js').read_bytes()).hexdigest(),checks=checks,failures=failures,summary=summary,rows=rows)
with OUT.open('x') as f:json.dump(result,f,indent=2);f.write('\n')
print(json.dumps(dict(host=host,workers=len(rows),checks=checks,failures=failures,summary=[dict(id=s['id'],d=s['d'],Q=s['Q'],k=s['k'],**{m:round(s[m]['wallNs']/1e6,3) if s[m] else None for m in MODES}) for s in summary]),indent=2))
if failures:sys.exit(1)
