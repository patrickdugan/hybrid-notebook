"use strict";
const assert=(x,m)=>{if(!x)throw Error(m)};
const M=require("./matched.json"),F=require("./fresh.json"),NM=require("./natural-matched.json"),NF=require("./natural-fresh.json"),A=require("./audit.json"),OM=require("../ix66_overlap_cache/matched.json"),OF=require("../ix66_overlap_cache/fresh.json");
let matchedChecks=0;
const oldNames=OM.rows[0].results.map(x=>x.name);
for(const [newr,oldr] of [[M,OM],[F,OF]])for(const row of newr.rows){
 const prev=oldr.rows.find(x=>x.n===row.n&&x.rounds===row.rounds&&x.group===row.group&&x.overlap===row.overlap&&x.seed===row.seed);assert(prev,"parent fixture");
 for(const name of oldNames){
  const b=row.results.find(x=>x.name===name),a=prev.results.find(x=>x.name===name);
  for(const k of ["paid","visits","traffic","probeWork","stateBuys","demandBuys","descHits","valueHits","peakEntries","peakValues","peakPlan","peakStateBytes","done","reserve"]){assert(a[k]===b[k],"parent mismatch "+name+" "+k);matchedChecks++}
  assert(JSON.stringify(a.retained)===JSON.stringify(b.retained),"parent retained mismatch");matchedChecks++;
 }
}
const z=[M,F,NM,NF],sessions=v=>v.rows.reduce((n,x)=>n+x.results.length,0),sum=k=>z.reduce((n,x)=>n+x[k],0);
console.log(JSON.stringify({syntheticSessions:sessions(M)+sessions(F),generatedSessions:sessions(NM)+sessions(NF),exact:sum("exact")+A.exact,reserve:sum("reserveChecks"),ledger:sum("ledgerChecks"),capacity:sum("capacityChecks"),matchedChecks,rankChecks:A.rankChecks}));
