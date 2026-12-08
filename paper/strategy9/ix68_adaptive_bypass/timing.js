"use strict";
// CPU timings are non-deterministic and independent of exact logical receipts.
const {performance}=require("node:perf_hooks"),os=require("node:os");
const E=require("../ix63_demand_tensor/engine"),B=require("../ix64_structure_selector/batch"),I=require("./journal"),X=require("./study");
const names=["fresh","reuse","object-4096","packed-depth-256","lean-half-1024","adaptive-half-1024","separator-6-1024","sketch-half-1024"],reps=7,cases=[];
function median(a){return [...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]}
for(const n of [10,15])for(const mode of ["disjoint","common","high-low","low-high","alternating"]){
 const f=X.fixture(n,2,mode,2),arms=names.map(name=>X.arms.find(a=>a.name===name)),ref=B.state(E,f.gates,n,f.labels,B.stateQuote(f.gates,n,f.labels.length),1).values,rows=new Map(names.map(name=>[name,[]]));
 for(let j=-2;j<reps;j++)for(let k=0;k<arms.length;k++){
  const a=arms[(k+j+2)%arms.length];if(global.gc)global.gc();
  const before=performance.now(),z=X.run(I,f,a),ms=performance.now()-before;
  if(!z.values.every((v,i)=>v===ref[i]))throw Error("timing exact mismatch");
  if(j>=0)rows.get(a.name).push({ms:+ms.toFixed(4),work:z.paid,bytes:z.retainedBytes});
 }
 cases.push({n,mode,rounds:2,seed:2,reps,results:names.map(name=>{const r=rows.get(name);return {name,medianMs:median(r.map(x=>x.ms)),minMs:Math.min(...r.map(x=>x.ms)),maxMs:Math.max(...r.map(x=>x.ms)),work:r[0].work,retainedBytes:r[0].bytes,samplesMs:r.map(x=>x.ms)}})});
}
console.log("IX68_TIMING "+JSON.stringify({schema:"ix68-node-timing-v1",node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,reps,cases}));
