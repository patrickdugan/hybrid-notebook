"use strict";
function assert(x,m){if(!x)throw Error(m)}
function run(E,B,P,S,I,J){
 const rows=[];let exact=0,reserveChecks=0,stateBuys=0,demandBuys=0,partialState=0;
 for(const n of [8,10])for(const root of [72,84])for(const alpha of [0,.0001,.002,.02]){
  const gates=P.circuit(root,n).gates,labels=S.labels(P,n),ref=B.state(E,gates,n,labels,B.stateQuote(gates,n,labels.length),1);
  for(const layout of ["orbit","orbit-direct","orbit-lut"]){
   const h=(layout==="orbit"?J:I).session(E,B,gates,n,labels.length,{policy:"block",capacity:256,layout,offset:"auto",alpha,minN:8}),out=[];
   for(let j=0;j<labels.length;j+=5){
    out.push(...h.arrive(labels.slice(j,j+5)));
    const s=h.snapshot(),t=s.trace.at(-1);
    assert(s.paid+s.reserve<=s.limit&&t.probeSpent<=t.probeCap,"fallback reserve/probe");reserveChecks++;
    if(t.decision==="state"&&t.probeSpent>0&&t.probeReason!=="complete")partialState++;
   }
   const z=h.snapshot();assert(out.length===labels.length&&out.every((v,i)=>v===ref.values[i]),"fallback exact");exact+=out.length;
   stateBuys+=z.stateBuys;demandBuys+=z.demandBuys;
   rows.push({n,root,alpha,layout,work:z.paid,probe:z.probeWork,state:z.stateBuys,demand:z.demandBuys,bytes:z.retained?.bytes??0,trace:z.trace.map(t=>[t.decision,t.probeReason,t.probeCap,t.probeSpent,t.reserve])});
  }
 }
 assert(stateBuys>0&&partialState>0&&demandBuys>0,"fallback coverage");
 return {schema:"ix70-forced-fallback-v1",sessions:rows.length,exact,reserveChecks,stateBuys,demandBuys,partialState,rows};
}
module.exports={run};
if(require.main===module)console.log(JSON.stringify(run(require("../ix63_demand_tensor/engine"),require("../ix64_structure_selector/batch"),require("../ix56_quantum_observable_notebook/quantum"),require("../ix63_demand_tensor/scale"),require("./journal"),require("../ix69_separator_blocks/journal")),null,2));
