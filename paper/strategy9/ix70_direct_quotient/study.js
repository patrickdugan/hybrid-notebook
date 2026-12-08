"use strict";
// IX-70 deterministic, CPU-only pilot; timing intentionally excluded.
function assert(x,m){if(!x)throw Error(m)}
const arms=[{name:"fresh",kind:"fresh"},...["orbit","orbit-direct","orbit-lut"].map(layout=>({name:layout,kind:"block",capacity:256,layout,offset:"auto"}))];
function run(E,B,P,S,T,I,J){
 const rows=[],hybrid=[],audit={coordinate:0,linear:0,partial:0,cap:0},tot={fixedExact:0,hybridExact:0,reserveChecks:0};
 function meter(cap){return {cap,fee:1,spent:0,take(v,t){if(this.spent+v+t>this.cap)return false;this.spent+=v+t;return true}}}
 let seed=123456789;const rnd=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 // Dense mixed-axis bases, rank-deficient and capped bases; negative phases
 // are also exercised by the end-to-end independent state reference.
 for(const n of [2,4,8,15])for(let trial=0;trial<8;trial++){
  const g=Array.from({length:1+trial},()=>({p:1+rnd()%(4**n-1),c:3,s:4,d:5}));
  if(g.length===1)g.push({...g[0]});
  const a=I.blockCache(n,256,g.length,"orbit-direct","auto"),b=I.blockCache(n,256,g.length,"orbit-lut","auto");
  for(const c of [a,b]){
   assert(I.blockPrepare(c,g,meter(10000)),"block setup");
   assert(!I.coordinatePrepare(c,g,meter(1))&&!c.coordReady&&!c.coordMasks,"partial coordinate setup");audit.partial++;
   assert(I.coordinatePrepare(c,g,meter(100000))&&c.coordReady,"coordinate setup");
  }
  for(let j=0;j<128;j++){
   const p=rnd()%(4**n),g0=g[j%g.length].p,[q,k]=I.encode(a,p),[qg,kg]=I.encode(a,g0),[qx,kx]=I.encode(a,p^g0),[ql,kl]=I.coordLut(b,p);
   assert(q===ql&&k===kl&&(p^a.coordMasks[k])===q,"LUT / inverse");
   const packed=I.packedCoord(a,p,k);assert(I.rawCoord(a,packed)===p&&I.lowCoord(a,packed)===k,"packing");
   audit.coordinate+=2;
   assert(qx===(q^qg)&&kx===(k^kg),"linearity");audit.linear++;
  }
 }
 function check(f,cohort,id){
  const ref=B.state(E,f.gates,f.n,f.labels,B.stateQuote(f.gates,f.n,f.labels.length),1);
  const values=[];
  for(const a of arms){
   const z=T.run(a.name==="orbit"?J:I,f,a);
   assert(z.values.length===f.labels.length&&z.values.every((x,i)=>x===ref.values[i]),"fixed exact "+cohort+" "+a.name);
   tot.fixedExact+=z.values.length;
   values.push({name:a.name,work:z.paid,visits:z.visits,traffic:z.traffic,index:z.indexTraffic,bytes:z.retainedBytes,hits:z.cache.hits,rank:z.rank,offset:z.chosenOffset,basis:z.cache.basisWork,group:z.cache.groupWork});
  }
  const base=values[1];for(const v of values.slice(2)){assert(v.visits===base.visits&&v.hits===base.hits&&v.rank===base.rank&&v.offset===base.offset,"same contraction/cache schedule");}
  rows.push({cohort,n:f.n,id,values});
 }
 for(const n of [8,10,12,15])for(const rounds of [1,2,3])for(const mode of ["paired","common","disjoint","alternating"])check(T.fixture(n,rounds,mode,n<11?0:2),mode,rounds);
 for(const n of [8,10])for(const root of [72,74,84,86])check({n,gates:P.circuit(root,n).gates,labels:S.labels(P,n),group:5},"generated",root);
 // Budget-limited setup and discovery must keep the parent state fallback.
 for(const n of [10,15])for(const root of [72,84]){
  const gates=P.circuit(root,n).gates,labels=S.labels(P,n),ref=B.state(E,gates,n,labels,B.stateQuote(gates,n,labels.length),1);
  for(const a of arms){
   const h=(a.name==="orbit"?J:I).session(E,B,gates,n,labels.length,{...a,policy:a.kind==="block"?"block":"fresh",alpha:.25,minN:8}),out=[];
   for(let j=0;j<labels.length;j+=5){
    out.push(...h.arrive(labels.slice(j,j+5)));const z=h.snapshot();assert(z.paid+z.reserve<=z.limit,"reserve");tot.reserveChecks++;
   }
   const z=h.snapshot();assert(out.length===labels.length&&out.every((x,i)=>x===ref.values[i]),"hybrid exact");tot.hybridExact+=out.length;
   hybrid.push({n,root,name:a.name,work:z.paid,probe:z.probeWork,bytes:z.retained?.bytes??0,state:z.stateBuys,demand:z.demandBuys});
  }
 }
 // Explicit low-budget discovery check around initialization boundaries.
 const f=T.fixture(8,1,"paired",0);
 for(const layout of ["orbit-direct","orbit-lut"])for(const cap of [0,1,10,50,100,300,600,1000,2000,4000]){
  const c=I.blockCache(f.n,256,f.gates.length,layout,"auto"),j=I.init(f.gates,f.n);
  const d=I.discover(j,f.labels.slice(0,5),cap,1,c);assert(d.spent<=cap,"probe cap");audit.cap++;
  const d2=I.discover(j,f.labels.slice(0,5),12000000,1,c);assert(d2.complete,"retry");
  const q=I.evalQuote(d2.plan,1,c),v=I.evaluate(j,d2.plan,q,1,c),r=B.state(E,f.gates,f.n,f.labels.slice(0,5),B.stateQuote(f.gates,f.n,5),1);
  assert(v.values.every((x,i)=>x===r.values[i]),"retry exact");tot.fixedExact+=5;
 }
 const aggregate=[];
 for(const cohort of ["paired","common","disjoint","alternating","generated"])for(const a of arms){
  const v=rows.filter(r=>r.cohort===cohort).map(r=>r.values.find(x=>x.name===a.name));const sum=k=>v.reduce((s,x)=>s+x[k],0);
  aggregate.push({cohort,name:a.name,runs:v.length,work:sum("work"),visits:sum("visits"),index:sum("index"),basis:sum("basis"),group:sum("group"),hits:sum("hits"),bytes:Math.max(...v.map(x=>x.bytes))});
 }
 return {schema:"ix70-direct-quotient-pilot-v1",audit,...tot,fixedSessions:rows.length*arms.length,hybridSessions:hybrid.length,aggregate,rows,hybrid};
}
module.exports={run};
if(require.main===module){
 const E=require("../ix63_demand_tensor/engine"),B=require("../ix64_structure_selector/batch"),P=require("../ix56_quantum_observable_notebook/quantum"),S=require("../ix63_demand_tensor/scale"),T=require("../ix69_separator_blocks/study"),I=require("./journal"),J=require("../ix69_separator_blocks/journal");
 console.log(JSON.stringify(run(E,B,P,S,T,I,J),null,2));
}
