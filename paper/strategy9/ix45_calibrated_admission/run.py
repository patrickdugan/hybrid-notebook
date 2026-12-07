"""Freeze measured primitive quotes, then measure disjoint persistent streams."""
import argparse, hashlib, json, os, platform, random, statistics, subprocess, time
from pathlib import Path
P=Path(__file__).resolve().parent
MODES=['forward','epoch_full','snapshot','bitgate','cal_snapshot','cal_mask']
DIMS=[128,512,1024]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def source():return {n:sha(P/n) for n in ['prepare.py','kernel.js','notebook.js','run.py','../ix44_bitmask_history/bitmask.js']}
def host():
 def read(p):
  try:return Path(p).read_text().strip()
  except OSError:return None
 return dict(node=subprocess.check_output(['node','--version'],text=True).strip(),platform=platform.platform(),cpu=next((x.split(':',1)[1].strip() for x in (read('/proc/cpuinfo') or '').splitlines() if x.startswith('model name')),platform.processor()),affinity=len(os.sched_getaffinity(0)) if hasattr(os,'sched_getaffinity') else None,cpuMax=read('/sys/fs/cgroup/cpu.max'),memoryMax=read('/sys/fs/cgroup/memory.max'))
def invoke(*args):
 t=time.perf_counter_ns();p=subprocess.run(['node','--max-old-space-size=512',str(P/'notebook.js'),*map(str,args)],capture_output=True,text=True,timeout=25,check=True);v=json.loads(p.stdout);v['processWallNs']=time.perf_counter_ns()-t;return v
def dump(path,v):
 with path.open('x') as f:json.dump(v,f,separators=(',',':'));f.write('\n')
def calibrate(out):
 t=time.perf_counter_ns();rows=[invoke('calibrate',d) for d in DIMS];q={f"{v['d']}:{v['W']}":v for v in rows}
 dump(out,dict(schema='ix45-cal-v1',source=source(),host=host(),wallNs=time.perf_counter_ns()-t,quotes=q,margin=.8,calibration_seeds=[v['seed'] for v in rows]))
def measure(out,qpath,split,dim,reps):
 q=json.loads(qpath.read_text());assert q['source']==source() and q['host']==host() and q['margin']==.8
 assert split in ['cal','confirm'] and reps>0 and dim in DIMS
 cases=json.loads(subprocess.check_output(['node','-e',f'console.log(JSON.stringify(require({json.dumps(str(P/"notebook.js"))}).cases))'],text=True));cases=[c for c in cases if c['split']==split and c['d']==dim];assert len(cases)==6 and not any(c['seed'] in q['calibration_seeds'] for c in cases)
 rng=random.Random(451207+dim+(split=='confirm')*10000);rows=[];errors=[];checks=0;began=time.perf_counter_ns()
 with out.open('x') as log:
  for rep in range(reps):
   cs=cases.copy();rng.shuffle(cs)
   for c in cs:
    modes=MODES.copy();rng.shuffle(modes);group=[]
    for mode in modes:
     try:
      v=invoke(mode,c['id'],qpath);v['rep']=rep;group.append(v)
     except Exception as e:
      error=dict(id=c['id'],mode=mode,rep=rep,error=str(e));errors.append(error);log.write(json.dumps(error)+'\n');log.flush()
    ref=next((v for v in group if v['mode']=='forward'),None);refrows=ref['rows'] if ref else None
    for v in group:
     if refrows is not None:
      assert len(v['rows'])==len(refrows)
      for (u,r,D),(w,t,E) in zip(v['rows'],refrows):
       assert u==w and D==E and int(r)>=int(t) and 200*int(r)<=int(D);checks+=4
     v['digest']=hashlib.sha256(json.dumps([[u,D] for u,_,D in v.pop('rows')],separators=(',',':')).encode()).hexdigest();rows.append(v);log.write(json.dumps(v,separators=(',',':'))+'\n');log.flush()
 assert len(rows)+len(errors)==len(cases)*len(MODES)*reps
 meta=dict(schema='ix45-timing-v1',source=source(),host=host(),quote_sha256=sha(qpath),split=split,dimension=dim,reps=reps,cases=cases,modes=MODES,checks=checks,errors=errors,wallNs=time.perf_counter_ns()-began,workerCount=len(rows))
 dump(out.with_suffix('.meta.json'),meta);print(json.dumps(meta,indent=2))
 if errors:raise SystemExit(1)
p=argparse.ArgumentParser();p.add_argument('command',choices=['calibrate','measure']);p.add_argument('out',type=Path);p.add_argument('--quotes',type=Path);p.add_argument('--split',default='confirm');p.add_argument('--dim',type=int);p.add_argument('--reps',type=int,default=2);a=p.parse_args()
if a.command=='calibrate':calibrate(a.out)
else:measure(a.out,a.quotes,a.split,a.dim,a.reps)
