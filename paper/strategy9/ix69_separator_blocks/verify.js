"use strict";
const A=require("./audit.json"),M=require("./matched.json"),F=require("./fresh.json"),GM=require("./generated-matched.json"),GF=require("./generated-fresh.json"),HM=require("./hybrid-matched.json"),HF=require("./hybrid-fresh.json");
const fixed=[M,F,GM,GF],hybrid=[HM,HF],sum=(v,k)=>v.reduce((s,x)=>s+x[k],0),sessions=v=>v.reduce((s,z)=>s+z.rows.reduce((n,x)=>n+x.results.length,0),0);
for(const v of fixed)for(const row of v.rows){
 const cold=row.results.find(x=>x.name==="fresh");
 for(const x of row.results){
  if(x.paid!==x.visits+x.traffic||x.netSaving!==cold.paid-x.paid||x.trace.length!==cold.trace.length)throw Error("fixed ledger");
  if(x.trace.reduce((s,t)=>s+t[2]+t[8],0)!==x.paid||x.trace.reduce((s,t)=>s+t[5],0)!==x.netSaving||x.trace.reduce((s,t)=>s+t[4],0)!==x.avoidedRows)throw Error("fixed trace sum");
  for(let i=0;i<x.trace.length;i++){const t=x.trace[i];if(t[3]!==cold.trace[i][2]||t[5]!==t[3]-t[2]-t[8]||t[4]<0)throw Error("cold counterfactual")}
  if(x.blockSize&&x.retainedBytes>0){const capacity=x.name.endsWith("-256")?256:1024,blocks=Math.floor(capacity/x.blockSize),bytes=blocks*(4+4*Math.ceil(x.blockSize/32)+8*x.blockSize);if(bytes!==x.retainedBytes||x.peakRetained>blocks*x.blockSize||x.peakBlocks>blocks)throw Error("block backing store")}
 }
}
for(const v of hybrid)for(const row of v.rows)for(const x of row.results){
 if(x.paid!==x.visits+x.traffic||x.paid+x.reserve>x.limit||x.done!==30)throw Error("hybrid ledger");
 let paid=0;for(const t of x.trace){paid+=t[2];if(paid!==t[3]||paid+t[4]>x.limit||t[5]>t[6])throw Error("hybrid trace reserve")}
 if(paid!==x.paid)throw Error("hybrid total");
}
console.log(JSON.stringify({fixedSessions:sessions(fixed),hybridSessions:sessions(hybrid),exact:A.exact+sum([...fixed,...hybrid],"exact"),fixedChecks:sum(fixed,"checks"),calibrationChecks:sum(fixed,"calibrationChecks"),reserveChecks:sum(hybrid,"reserveChecks"),hybridLedgerChecks:sum(hybrid,"ledgerChecks"),coordinateChecks:A.coordinateChecks,auditChecks:A.checks}));
