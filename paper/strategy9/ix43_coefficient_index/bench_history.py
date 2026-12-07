#!/usr/bin/env python3
import hashlib,json,os,platform,random,statistics,subprocess,sys,time
from pathlib import Path
P=Path(__file__).resolve().parent
out=Path(sys.argv[1]); dim=int(sys.argv[2]); resume="--resume" in sys.argv; assert resume==out.exists()
a=json.loads((P/'history.json').read_text()); cases=[x for x in a['rows'] if x['case']['d']==dim]; modes=['scan','dyadic','snapshot','index']
rng=random.Random(4361207+dim); rows=[json.loads(x) for x in out.read_text().splitlines()] if resume else []; failures=[]; seen={(x["id"],x["mode"],x["rep"]) for x in rows}; start=time.perf_counter_ns()
with out.open('a' if resume else 'x') as log:
 for rep in range(2):
  tasks=[(x,m) for x in cases for m in modes];rng.shuffle(tasks)
  for c,m in tasks:
   ref=next(x for x in c['arms'] if x['mode']==m);i=c['case']['id'];t=time.perf_counter_ns()
   if (i,m,rep) in seen:continue
   try:
    p=subprocess.run(['node','--max-old-space-size=512',str(P/'history_audit.js'),m,str(i)],capture_output=True,text=True,timeout=25,check=True)
    x=json.loads(p.stdout);assert x['checksum']==ref['checksum'] and x['queries']==ref['queries'] and x['stats']==ref['stats']
    x.update(rep=rep,processWallNs=time.perf_counter_ns()-t);rows.append(x)
   except Exception as e:
    x=dict(id=i,mode=m,rep=rep,error=str(e));failures.append(x)
   log.write(json.dumps(x,separators=(',',':'))+'\n');log.flush()
 print(json.dumps(dict(dim=dim,workers=len(rows),elapsedNs=time.perf_counter_ns()-start,failures=failures)))
 if failures:sys.exit(1)
