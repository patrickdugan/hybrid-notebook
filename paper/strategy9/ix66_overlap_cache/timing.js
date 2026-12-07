"use strict";
// Physical host timings are intentionally separate from deterministic receipts.
const {performance}=require("node:perf_hooks"),os=require("node:os");
const E=require("../ix63_demand_tensor/engine"),B=require("../ix64_structure_selector/batch"),I=require("./journal"),X=require("./study");
const cases=[];const names=["state","fresh","reuse","value-1024","value-4096","both-1024"],reps=7;
function median(a){return [...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]}
for(const n of [10,15])for(const overlap of [0,.5,1]){
 const f=X.fixture(n,2,5,overlap,2),arms=names.map(name=>X.arms.find(a=>a.name===name)),expected=B.state(E,f.gates,n,f.labels,B.stateQuote(f.gates,n,f.labels.length),1).values,rows=new Map(names.map(name=>[name,[]]));
 for(let j=-1;j<reps;j++)for(let k=0;k<arms.length;k++){
  const a=arms[(k+j+1)%arms.length];if(global.gc)global.gc();
  const before=performance.now(),z=X.run(E,B,I,f,a),ms=performance.now()-before;
  if(!z.values.every((v,i)=>v===expected[i]))throw Error("timing exact mismatch");
  if(j>=0)rows.get(a.name).push({ms:+ms.toFixed(4),work:z.paid});
 }
 cases.push({n,overlap,group:5,rounds:2,seed:2,reps,results:names.map(name=>{const r=rows.get(name);return {name,medianMs:median(r.map(x=>x.ms)),minMs:Math.min(...r.map(x=>x.ms)),maxMs:Math.max(...r.map(x=>x.ms)),work:r[0].work,samplesMs:r.map(x=>x.ms)}})});
}
console.log("IX66_TIMING "+JSON.stringify({schema:"ix66-node-timing-v1",node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,reps,cases}));
