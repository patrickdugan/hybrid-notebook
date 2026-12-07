"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{spawnSync}=require("node:child_process"),{host}=require("./worker"),plan=require("./plan.json");
const ok=(v,m)=>{if(!v)throw Error(m)},here=__dirname;
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const pins=()=>Object.fromEntries(["plan.json","kernel.js","worker.js","run.js"].map(f=>[f,hash(fs.readFileSync(path.join(here,f)))]));
const load=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const dump=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+"\n",{flag:"wx"});
const median=a=>{const x=a.slice().sort((a,b)=>a-b);return x.length%2?x[(x.length-1)/2]:(x[x.length/2-1]+x[x.length/2])/2};
let seed=plan.orderSeed>>>0;function shuffle(a){const b=a.slice();for(let i=b.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=(seed>>>8)%(i+1);[b[i],b[j]]=[b[j],b[i]]}return b}
function invoke(spec,mode,rep,quotePath,raw){
 const args=["--max-old-space-size="+plan.maxOldSpaceMiB,path.join(here,"worker.js"),spec.id,mode];if(quotePath)args.push(quotePath);
 const t=process.hrtime.bigint(),p=spawnSync(process.execPath,args,{encoding:"utf8",timeout:plan.workerTimeoutMs,maxBuffer:8*1024*1024});
 const processWallNs=Number(process.hrtime.bigint()-t);let result;
 try{ok(p.status===0&&!p.error,p.error?.message??("exit "+p.status+" "+p.stderr));result={rep,processWallNs,ok:true,...JSON.parse(p.stdout)}}catch(e){result={rep,processWallNs,ok:false,id:spec.id,mode,status:p.status,signal:p.signal,error:String(e),stderr:p.stderr?.slice(-4000),stdout:p.stdout?.slice(-2000)}}
 fs.appendFileSync(raw,JSON.stringify(result)+"\n");return result;
}
function calibrate(dir,cases,reps){
 fs.mkdirSync(dir,{recursive:false});const rows=[],raw=path.join(dir,"raw.jsonl");
 for(let rep=0;rep<reps;rep++)for(const s of shuffle(cases))rows.push(invoke(s,"calibrate",rep,null,raw));
 const bad=rows.filter(x=>!x.ok);if(bad.length)throw Error("calibration failures retained in raw.jsonl");
 const Q={},E={};
 for(const r of rows){
  const s=plan.cases.find(c=>c.id===r.id),ek=s.d+":"+s.family,e=E[ek]??={B:[],C:[]};e.B.push(r.buildNs);
  for(const q of r.rows){const z=Q[q.key]??={F:[],G:[]};z.F.push(q.F);z.G.push(q.G);e.C.push(...q.C)}
 }
 const min=a=>a.reduce((x,y)=>Math.min(x,y),Infinity),max=a=>a.reduce((x,y)=>Math.max(x,y),-Infinity),lo=a=>Math.floor(min(a)/2),hi=a=>2*max(a);
 const quote={schema:"ix38-empirical-quotes-v1",host:host(),pins:pins(),calibrationCases:cases.map(x=>x.id),reps,calibrationProcessWallNs:rows.reduce((s,x)=>s+x.processWallNs,0),calibrationCpuUs:rows.reduce((s,x)=>s+x.cpuUserUs+x.cpuSystemUs,0),epochs:Object.fromEntries(Object.entries(E).map(([k,v])=>[k,{Bhi:hi(v.B),Chi:hi(v.C),buildSamples:v.B.length,coordinateSamples:v.C.length}])),queries:Object.fromEntries(Object.entries(Q).map(([k,v])=>[k,{Flo:lo(v.F),Fhi:hi(v.F),Ghi:hi(v.G),samples:v.F.length}]))};
 dump(path.join(dir,"quotes.json"),quote);return path.join(dir,"quotes.json");
}
function compare(rows,cases,reps){
 const groups=new Map();for(const r of rows)if(r.ok){const k=r.id+":"+r.rep,g=groups.get(k)??[];g.push(r);groups.set(k,g)}
 let checks=0,pairedCapViolations=0,pairedCapChecks=0;const byMode={},failures=rows.filter(x=>!x.ok);
 for(const [key,g] of groups){
  const f=g.find(x=>x.mode==="forward");
  if(!f)continue;
  for(const a of g){ok(a.digest===f.digest,"midpoint digest "+key+" "+a.mode);
   for(let i=0;i<a.values.length;i++){const [v,t,D]=a.values[i].map(BigInt),[fv,ft,fD]=f.values[i].map(BigInt);
    ok(v===fv&&D===fD&&t>=ft&&200n*t<=D,"interval "+key+" "+a.mode);checks++}
   if(a.mode.startsWith("capped"))for(let i=0;i<a.rows.length;i++){pairedCapChecks++;if(4*a.rows[i].spentNs>5*f.rows[i].spentNs)pairedCapViolations++}
  }
 }
 const expected=cases.length*reps*plan.modes.length;ok(rows.length===expected,"incomplete scheduled rows");
 for(const mode of plan.modes){
  const perCase=[];
  for(const c of cases){
   const a=rows.filter(r=>r.ok&&r.id===c.id&&r.mode===mode),f=rows.filter(r=>r.ok&&r.id===c.id&&r.mode==="forward");
   if(a.length!==reps||f.length!==reps)continue;
   const med=median(a.map(r=>r.wallNs)),baseline=median(f.map(r=>r.wallNs));
   perCase.push({id:c.id,medianWallNs:med,forwardMedianNs:baseline,ratio:med/baseline,minWallNs:Math.min(...a.map(r=>r.wallNs)),maxWallNs:Math.max(...a.map(r=>r.wallNs)),medianCpuUs:median(a.map(r=>r.cpuUserUs+r.cpuSystemUs)),medianProcessWallNs:median(a.map(r=>r.processWallNs)),maxPeakRssKiB:Math.max(...a.map(r=>r.peakRssKiB)),quoteViolations:a.reduce((s,r)=>s+r.quoteViolations,0),empiricalCapViolations:a.reduce((s,r)=>s+r.empiricalCapViolations,0),controllerNs:a.reduce((s,r)=>s+r.controllerNs,0)});
  }
  byMode[mode]={completeCases:perCase.length,wins:perCase.filter(x=>x.ratio<1).length,medianRatio:perCase.length?median(perCase.map(x=>x.ratio)):null,aggregateRatio:perCase.length?perCase.reduce((s,x)=>s+x.medianWallNs,0)/perCase.reduce((s,x)=>s+x.forwardMedianNs,0):null,perCase};
 }
 return {expected,completed:rows.filter(x=>x.ok).length,failures,checks,pairedCapChecks,pairedCapViolations,byMode};
}
function confirm(dir,quotePath,cases,reps){
 const q=load(quotePath);ok(JSON.stringify(q.pins)===JSON.stringify(pins()),"source/plan mismatch");ok(JSON.stringify(q.host)===JSON.stringify(host()),"host mismatch");ok(cases.every(c=>!q.calibrationCases.includes(c.id)),"split overlap");
 fs.mkdirSync(dir,{recursive:false});const raw=path.join(dir,"raw.jsonl"),rows=[];
 dump(path.join(dir,"manifest.json"),{pins:pins(),host:host(),quoteSha256:hash(fs.readFileSync(quotePath)),quotePath,caseIds:cases.map(c=>c.id),reps,calibrationProcessWallNs:q.calibrationProcessWallNs,calibrationCpuUs:q.calibrationCpuUs});
 for(let rep=0;rep<reps;rep++)for(const [s,mode] of shuffle(cases.flatMap(c=>plan.modes.map(m=>[c,m]))))rows.push(invoke(s,mode,rep,quotePath,raw));
 const result=compare(rows,cases,reps);dump(path.join(dir,"summary.json"),result);console.log(JSON.stringify({expected:result.expected,completed:result.completed,checks:result.checks,pairedCapChecks:result.pairedCapChecks,pairedCapViolations:result.pairedCapViolations,summary:Object.fromEntries(Object.entries(result.byMode).map(([k,v])=>[k,{completeCases:v.completeCases,wins:v.wins,medianRatio:v.medianRatio,aggregateRatio:v.aggregateRatio}]))},null,2));
 if(result.failures.length)process.exitCode=1;
}
const command=process.argv[2],dest=path.resolve(process.argv[3]??"ix38-output");
if(command==="calibrate")calibrate(dest,plan.cases.filter(c=>c.split==="calibration"),plan.calibrationRepetitions);
else if(command==="confirm"){ok(process.argv[4],"quote path required");confirm(dest,path.resolve(process.argv[4]),plan.cases.filter(c=>c.split==="confirmation"),plan.confirmationRepetitions)}
else if(command==="smoke"){
 fs.mkdirSync(dest,{recursive:false});const shape=plan.cases[0].shape,c=plan.cases.filter(x=>x.shape===shape);
 const quote=calibrate(path.join(dest,"calibration"),c.filter(x=>x.split==="calibration"),1);
 confirm(path.join(dest,"confirmation"),quote,c.filter(x=>x.split==="confirmation").slice(0,1),1);
}else throw Error("use smoke, calibrate, or confirm");
