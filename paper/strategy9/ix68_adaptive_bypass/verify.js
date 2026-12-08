"use strict";
const A=require("./audit.json"),M=require("./matched.json"),F=require("./fresh.json"),GM=require("./generated-matched.json"),GF=require("./generated-fresh.json");
const z=[M,F,GM,GF],sum=k=>z.reduce((s,x)=>s+x[k],0);
let sessions=0;
for(const v of z)for(const row of v.rows){
 const cold=row.results.find(x=>x.name==="fresh");
 if(!cold)throw Error("no fresh");
 for(const x of row.results){
  sessions++;
  if(x.paid!==x.visits+x.traffic||x.netSaving!==cold.paid-x.paid||x.trace.length!==cold.trace.length)throw Error("fixed schedule ledger");
  if(x.trace.reduce((s,t)=>s+t[2]+t[8],0)!==x.paid||x.trace.reduce((s,t)=>s+t[5],0)!==x.netSaving||x.trace.reduce((s,t)=>s+t[4],0)!==x.avoidedRows)throw Error("trace sum");
  for(let i=0;i<x.trace.length;i++){const t=x.trace[i];if(t[3]!==cold.trace[i][2]||t[5]!==t[3]-t[2]-t[8]||t[4]<0)throw Error("counterfactual trace")}
 }
}
console.log(JSON.stringify({sessions,exact:A.exact+sum("exact"),checks:sum("checks"),calibrationChecks:sum("calibrationChecks"),rankChecks:A.rankChecks}));
