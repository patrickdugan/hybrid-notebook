"use strict";
function assert(x,m){if(!x)throw Error(m)}
const variants=["none","lower","lower-lite","forecast"];
function predictive(P,E,B,O,S,roots){
 const rows=[];let exact=0,checks=0,controls=0,certifiedStops=0,misses=0;
 for(const n of [6,8,10,12,15])for(const root of roots){
  const gates=P.circuit(root,n).gates,labels=S.labels(P,n),opts={policy:"select",fraction:.25,minN:8,fee:1},limit=24000000;
  const ref=O.buy(E,gates,n,labels,O.offer(gates,n,labels.length,limit,opts),opts);
  const results=variants.map(predictor=>{
   const opt={...opts,predictor},ticket=B.offer(gates,n,labels.length,limit,opt),x=B.buy(E,gates,n,labels,ticket,opt);
   assert(x.values.length===labels.length&&x.spent<=ticket.upper&&x.probeSpent<=ticket.probeCap&&x.spent===x.visits+x.traffic,"fallback ledger");checks+=4;
   for(let i=0;i<labels.length;i++){assert(x.values[i]===ref.values[i],"exact mismatch");exact++}
   for(let j=1;j<x.widths.length;j++){assert(x.widths[j]>=x.widths[j-1],"width monotonicity");checks++}
   if(predictor==="none"){for(const k of ["spent","probeSpent","decision","planRows","planEdges"]){assert(x[k]===ref[k],"IX64 control "+k);controls++}}
   if(x.probeReason.startsWith("lower-"))certifiedStops++;
   if(ref.decision==="demand"&&x.decision==="state")misses++;
   const {values,...v}=x;return {predictor,...v,parentDecision:ref.decision,parentWork:ref.spent,missedParentDemand:+(ref.decision==="demand"&&x.decision==="state")};
  });
  rows.push({n,root,kind:root%3,depth:gates.length,results});
 }
 const aggregates=variants.map(predictor=>{
  const r=rows.map(x=>x.results.find(y=>y.predictor===predictor)),total=k=>r.reduce((a,x)=>a+x[k],0);
  return {predictor,runs:r.length,work:total("spent"),probeWork:total("probeSpent"),checkpointWork:total("checkpointWork"),state:r.filter(x=>x.decision==="state").length,demand:r.filter(x=>x.decision==="demand").length,lowerStops:r.filter(x=>x.probeReason.startsWith("lower-")).length,forecastStops:r.filter(x=>x.probeReason==="forecast").length,missedParentDemand:total("missedParentDemand"),peakBytes:Math.max(...r.map(x=>x.peakBytes))};
 });
 return {schema:"ix65-predictive-v1",roots,exact,checks,controls,certifiedStops,misses,aggregates,rows}
}
function arrivals(P,E,B,I,S,roots){
 const rows=[];let exact=0,reserveChecks=0,ledgerChecks=0,controlChecks=0;
 for(const n of [6,10,12,15])for(const root of roots)for(const group of [5,10]){
  const gates=P.circuit(root,n).gates,labels=S.labels(P,n),K=labels.length,reference=B.state(E,gates,n,labels,B.stateQuote(gates,n,K),1);
  const results=[];
  for(const policy of ["state","fresh","reuse"]){
   const v=I.session(E,B,gates,n,K,{policy,alpha:.25,minN:8}),values=[];
   for(let j=0;j<K;j+=group){
    const chunk=v.arrive(labels.slice(j,j+group));values.push(...chunk);
    const s=v.snapshot();assert(s.paid+s.reserve<=s.limit&&s.done===values.length,"arrival reserve");reserveChecks++;
   }
   const s=v.snapshot();
   assert(s.paid===s.visits+s.traffic&&s.done===K&&s.paid<=s.limit,"arrival ledger");ledgerChecks+=3;
   for(let j=0;j<K;j++){assert(values[j]===reference.values[j],"incremental exact");exact++}
   if(policy==="state"){assert(s.paid===reference.spent,"state retained");controlChecks++}
   results.push({policy,...s});
  }
  rows.push({n,root,kind:root%3,group,results});
 }
 const aggregates=[5,10].flatMap(group=>["state","fresh","reuse"].map(policy=>{
  const r=rows.filter(x=>x.group===group).map(x=>x.results.find(y=>y.policy===policy)),total=k=>r.reduce((a,x)=>a+x[k],0);
  return {group,policy,runs:r.length,work:total("paid"),probeWork:total("probeWork"),stateBuys:total("stateBuys"),demandBuys:total("demandBuys"),descHits:total("descHits"),valueHits:total("valueHits"),peakEntries:Math.max(...r.map(x=>x.peakEntries)),peakValues:Math.max(...r.map(x=>x.peakValues)),peakPlan:Math.max(...r.map(x=>x.peakPlan)),peakStateBytes:Math.max(...r.map(x=>x.peakStateBytes))};
 }));
 return {schema:"ix65-arrivals-v1",roots,exact,reserveChecks,ledgerChecks,controlChecks,aggregates,rows};
}
function audit(P,E,B,O,I,S){
 let exact=0,checks=0,lower=0,upper=0;const witnesses=[];
 for(const n of [3,4,5,6])for(const root of [0,1,2]){
  const gates=P.circuit(root,n).gates,labels=n<4?Array.from({length:Math.min(8,4**n-1)},(_,i)=>i+1):S.labels(P,n),fee=1;
  const p=B.compile(gates,n,labels,24000000,fee,{mode:"lower"}),r=O.compile(gates,n,labels,24000000,fee);
  assert(p.complete&&r.complete&&p.rows===r.rows&&p.edges===r.edges&&p.spent===r.spent+p.checkpointWork,"checkpoint cost");checks+=4;
  const a=B.contract(p.plan,24000000,fee),b=O.contract(r.plan,24000000,fee);
  assert(a.spent===b.spent,"remaining quote");checks++;
  for(let i=0;i<labels.length;i++){assert(a.values[i]===b.values[i],"exact plan");exact++}
  const w=p.widths;
  for(let j=0;j<gates.length;j++){
   const k=w[j],depth=gates.length-1-j,R=depth+1,actual=w.slice(j,-1).reduce((x,y)=>x+y,0);
   assert(w[j+1]>=k&&actual>=R*k,"row lower");lower++;
   let u=0,v=k;for(let i=depth;i>=0;i--){u+=v;if(gates[i].c&&gates[i].s)v=Math.min(4**n,2*v)}
   assert(actual<=u&&w.at(-1)<=v,"row upper");upper++;
  }
  const J=I.init(gates,n),fail=I.discover(J,labels,Math.max(50,Math.floor(r.spent/3)),1),next=I.discover(J,labels,24000000,1);
  assert(next.complete&&(!J.entries||next.descHits>0||fail.complete),"saved descriptor reuse");checks++;
  const z=I.evaluate(J,next.plan,I.evalQuote(next.plan,1),1);
  for(let i=0;i<labels.length;i++){assert(z.values[i]===b.values[i],"journal exact");exact++}
  const hit=I.discover(J,labels,24000000,1);assert(hit.complete&&hit.valueHits===labels.length&&hit.rows===0,"exact root reuse");checks++;
  const q=I.evaluate(J,hit.plan,I.evalQuote(hit.plan,1),1);for(let i=0;i<labels.length;i++){assert(q.values[i]===b.values[i],"journal cached exact");exact++}
  witnesses.push({n,root,initial:fail.spent,descHits:next.descHits,valueHits:hit.valueHits,entries:J.entries});
 }
 return {schema:"ix65-audit-v1",exact,checks,lower,upper,witnesses}
}
module.exports={predictive,arrivals,audit};
if(require.main===module){
 const P=require("../ix56_quantum_observable_notebook/quantum"),E=require("../ix63_demand_tensor/engine"),S=require("../ix63_demand_tensor/scale"),B=require("./predict"),O=require("../ix64_structure_selector/batch"),I=require("./incremental"),arg=process.argv[2];
 const roots=arg?.endsWith("fresh")?[84,85,86]:[0,1,2,72,73,74];
 const v=arg==="audit"?audit(P,E,B,O,I,S):arg?.startsWith("arrivals")?arrivals(P,E,B,I,S,roots):predictive(P,E,B,O,S,roots);
 console.log(JSON.stringify(v));
}
