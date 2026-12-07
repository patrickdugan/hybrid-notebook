#!/usr/bin/env python3
"""IX47: fresh-process timing, frozen ordering, bounded chunks, exact paired replay."""
import argparse, hashlib, json, os, platform, random, subprocess, time
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
plan=json.loads(subprocess.check_output(['node',str(P/'stable.js'),'plan'],text=True))
p=argparse.ArgumentParser();p.add_argument('out',type=Path);p.add_argument('--dim',type=int,required=True);p.add_argument('--limit',type=int,default=28);a=p.parse_args()
assert a.dim in [128,512,1024] and a.limit>0
cases=[c for c in plan['cases'] if c['d']==a.dim];modes=plan['modes'];REPS=3
sources={x:sha((P/x).read_bytes()) for x in ['stable.js','kernel.js','benchmark.py']}
def read(path):
 try:return Path(path).read_text().strip()
 except OSError:return None
host=dict(node=subprocess.check_output(['node','--version'],text=True).strip(),platform=platform.platform(),cpu=next((x.split(':',1)[1].strip() for x in (read('/proc/cpuinfo') or '').splitlines() if x.startswith('model name')),platform.processor()),affinity=len(os.sched_getaffinity(0)) if hasattr(os,'sched_getaffinity') else None,cpuMax=read('/sys/fs/cgroup/cpu.max'),memoryMax=read('/sys/fs/cgroup/memory.max'))
manifest=dict(schema='ix47-runtime-v1',source=sources,host=host,dimension=a.dim,reps=REPS,cases=cases,modes=modes,workerTimeout=25,heapMiB=512)
if not a.out.exists():a.out.mkdir();(a.out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
else:assert json.loads((a.out/'manifest.json').read_text())==manifest
logpath=a.out/'workers.jsonl';rows=[json.loads(x) for x in logpath.read_text().splitlines()] if logpath.exists() else []
seen={(r['id'],r['mode'],r['rep']) for r in rows};assert len(seen)==len(rows) and not any('error' in r for r in rows)
rng=random.Random(4761207+a.dim);tasks=[]
for rep in range(REPS):
 order=cases.copy();rng.shuffle(order)
 for c in order:
  arms=modes.copy();rng.shuffle(arms)
  for mode in arms:tasks.append((c,mode,rep))
remaining=[(c,m,r) for c,m,r in tasks if (c['id'],m,r) not in seen];begin=time.perf_counter_ns();done=0
with logpath.open('a') as log:
 for c,m,rep in remaining[:a.limit]:
  t=time.perf_counter_ns()
  try:
   w=json.loads(subprocess.check_output(['node','--max-old-space-size=512',str(P/'stable.js'),m,str(c['id'])],text=True,timeout=25));w.update(rep=rep,processWallNs=time.perf_counter_ns()-t)
  except Exception as e:
   w=dict(id=c['id'],mode=m,rep=rep,error=str(e),processWallNs=time.perf_counter_ns()-t);log.write(json.dumps(w)+'\n');log.flush();raise
  log.write(json.dumps(w,separators=(',',':'))+'\n');log.flush();rows.append(w);done+=1
elapsed=time.perf_counter_ns()-begin
with (a.out/'chunks.jsonl').open('a') as f:f.write(json.dumps(dict(previous=len(seen),completed=done,elapsedNs=elapsed))+'\n')
if len(rows)==len(tasks):
 checks=0
 for c in cases:
  for rep in range(REPS):
   group=[w for w in rows if w['id']==c['id'] and w['rep']==rep];ref=next(w['rows'] for w in group if w['mode']=='forward');assert len(group)==len(modes)
   for w in group:
    assert len(w['rows'])==len(ref)==c['E']*c['B']
    for (v,r,D),(x,t,E) in zip(w['rows'],ref):
     assert v==x and D==E and int(r)>=int(t) and 200*int(r)<=int(D);checks+=4
     if w['mode'] in ['forward','proportional','orbit']:assert r==t;checks+=1
 (a.out/'summary.json').write_text(json.dumps(dict(**manifest,workers=len(rows),checks=checks,failures=[],elapsedNs=sum(json.loads(s)['elapsedNs'] for s in (a.out/'chunks.jsonl').read_text().splitlines())),indent=2)+'\n')
print(json.dumps(dict(dimension=a.dim,workers=len(rows),remaining=len(tasks)-len(rows),chunkWallNs=elapsed)),flush=True)
