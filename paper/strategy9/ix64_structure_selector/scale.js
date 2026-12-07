"use strict";
// IX-64: a common budget and matched exact output roster for full batch engines.
// Selector decisions use only the charged structural compilation, not reference values.
function assert(x,m){if(!x)throw Error(m)}
const variants=[
 {name:"state",policy:"state"},
 {name:"demand",policy:"demand"},
 {name:"select-25",policy:"select",fraction:.25,minN:1},
 {name:"select-50",policy:"select",fraction:.5,minN:1},
 {name:"select-gated-25",policy:"select",fraction:.25,minN:8},
 {name:"select-gated-50",policy:"select",fraction:.5,minN:8}
];
function study(P,E,B,S){
 const rows=[];let exact=0,numericChecks=0,ledgerChecks=0,regretChecks=0,quoteChecks=0;
 for(const n of [6,8,10,12,15])for(const root of [0,1,2,72,73,74]){
  const g=P.circuit(root,n).gates,labels=S.labels(P,n),D=g.reduce((s,x)=>s*BigInt(x.d),1n),limit=24000000;
  const numeric=P.statevector(g,n),truth=labels.map(p=>S.numeric(numeric,p,n)),results=[];
  let reference=null;
  for(const a of variants){
   const opt={...a,fee:1},ticket=B.offer(g,n,labels.length,limit,opt);
   assert(ticket,"registered full batch admission");
   const v=B.buy(E,g,n,labels,ticket,opt);
   assert(v.spent<=ticket.upper&&ticket.upper<=limit,"purchase quote");quoteChecks++;
   assert(v.spent===v.visits+v.traffic,"batch cost ledger");ledgerChecks++;
   if(a.policy==="state"){assert(v.values.length===labels.length&&v.spent===ticket.stateUpper,"state reference");reference=v.values}
   for(let id=0;id<v.values.length;id++){
    assert(v.values[id]===reference[id],"exact selector mismatch");exact++;
    assert(Math.abs(Number(BigInt(v.values[id]))/Number(D)-truth[id])<=1e-10,"numeric diagnostic");numericChecks++;
   }
   if(a.policy==="select"){
    assert(v.values.length===labels.length&&v.spent<=ticket.stateUpper+ticket.probeCap&&v.probeSpent<=ticket.probeCap,"regret bound");regretChecks++;
   }
   const {values,...z}=v;
   results.push({name:a.name,...z,completed:values.length,status:values.length===labels.length?"complete":"deferred"});
  }
  const best=Math.min(...results.filter(x=>["state","demand"].includes(x.name)&&x.status==="complete").map(x=>x.spent));
  for(const x of results){x.oracleWork=best;x.regret=x.status==="complete"?x.spent-best:null}
  rows.push({n,root,kind:root%3,depth:g.length,limit,terms:labels.length,results});
 }
 const aggregates=variants.map(a=>{
  const r=rows.map(x=>x.results.find(v=>v.name===a.name));
  return {name:a.name,runs:r.length,complete:r.filter(v=>v.status==="complete").length,work:r.reduce((s,v)=>s+v.spent,0),completedWork:r.filter(v=>v.status==="complete").reduce((s,v)=>s+v.spent,0),probeWork:r.reduce((s,v)=>s+v.probeSpent,0),stateBuys:r.filter(v=>v.decision==="state").length,demandBuys:r.filter(v=>v.decision==="demand").length,deferred:r.filter(v=>v.decision==="deferred").length,totalRegret:r.reduce((s,v)=>s+(v.regret??0),0),peakBytes:Math.max(...r.map(v=>v.peakBytes)),peakMeta:Math.max(...r.map(v=>v.peakMeta))};
 });
 return {schema:"ix64-scale-v1",exact,numericChecks,ledgerChecks,regretChecks,quoteChecks,aggregates,rows}
}
module.exports={study};
if(require.main===module)console.log(JSON.stringify(study(require("../ix56_quantum_observable_notebook/quantum"),require("../ix63_demand_tensor/engine"),require("./batch"),require("../ix63_demand_tensor/scale"))));
