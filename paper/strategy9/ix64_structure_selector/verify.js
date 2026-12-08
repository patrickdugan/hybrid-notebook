"use strict";
const assert=(x,m)=>{if(!x)throw Error(m)};
const dev=require("./dev.json"),matched=require("./matched.json"),fresh=require("./fresh.json"),old=require("../ix63_demand_tensor/fresh.json");
const names={"isolated":"isolated","parent-state-1024":"state-1024","parent-packed-1024":"packed-1024"};
let controlMatches=0;
for(const row of matched.aggregates.filter(x=>Object.hasOwn(names,x.name))){
 const prev=old.aggregates.find(x=>x.w===row.w&&x.name===names[row.name]);
 for(const k of ["paid","shots","visits","rawVisits","traffic","cacheTraffic","planning","certified","covered"]){assert(row[k]===prev[k],"aggregate control mismatch "+row.name+" "+k);controlMatches++}
}
const files=[dev,matched,fresh],total=k=>files.reduce((s,v)=>s+v.aggregates.reduce((t,x)=>t+x[k],0),0);
for(const f of files)for(const x of f.aggregates)assert(x.certified===x.issued&&x.covered===x.issued,"aggregate coverage");
console.log(JSON.stringify({runs:files.reduce((s,v)=>s+v.rows.length*12,0),certified:total("certified"),traceChecks:files.reduce((s,v)=>s+v.traceChecks,0),quoteChecks:total("quoteChecks"),enclosureChecks:total("enclosureChecks"),checks:total("checks"),controlMatches}));
