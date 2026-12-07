"use strict";
function assert(x,m){if(!x)throw Error(m)}
// Synthetic family: active X rotations branch within Y/Z cosets; spectator
// labels distinguish disjoint cones. Group index occupies the high active bits,
// so overlapping groups meet after the earliest backward branching layers.
function fixture(n,rounds,group,overlap,seed){
 assert(n>=8&&n<=15&&[5,10].includes(group)&&[0,.5,1].includes(overlap),"fixture");
 const m=6,K=30,groups=K/group,bits=Math.ceil(Math.log2(group)),gates=[],labels=[];
 let x=(0x9e3779b9^seed^n)>>>0;
 const sign=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return (x>>>27)&1?1:-1};
 for(let j=0;j<n;j++)gates.push({p:2<<(2*j),c:0,s:sign(),d:1});
 for(let r=0;r<rounds;r++)for(let j=0;j<m;j++)gates.push({p:1<<(2*j),c:3,s:4*sign(),d:5});
 for(let a=0;a<groups;a++){
  const coset=overlap===1?0:overlap===.5?Math.floor(a/2):a;
  const within=overlap===1?a:overlap===.5?a%2:0;
  for(let j=0;j<group;j++){
   const variant=j+(within<<bits);assert(variant<2**m,"variant");
   let p=coset<<(2*m);
   for(let k=0;k<m;k++)p|=((variant>>k)&1?2:3)<<(2*k);
   labels.push(p)
  }
 }
 assert(new Set(labels).size===K,"distinct labels");return {gates,labels,n,rounds,group,overlap,seed};
}
const arms=[
 {name:"state",policy:"state"},
 {name:"fresh",policy:"fresh"},
 {name:"reuse",policy:"reuse"},
 {name:"value-256",policy:"bounded",capacity:256,admit:"value"},
 {name:"value-1024",policy:"bounded",capacity:1024,admit:"value"},
 {name:"value-4096",policy:"bounded",capacity:4096,admit:"value"},
 {name:"both-1024",policy:"bounded",capacity:1024,admit:"both"},
 {"name":"packed-fifo-256","policy":"packed","capacity":256,"ways":4,"rank":"fifo"},
 {"name":"packed-depth-256","policy":"packed","capacity":256,"ways":4,"rank":"depth"},
 {"name":"packed-tree-256","policy":"packed","capacity":256,"ways":4,"rank":"tree"},
 {"name":"packed-fifo-1024","policy":"packed","capacity":1024,"ways":4,"rank":"fifo"},
 {"name":"packed-depth-1024","policy":"packed","capacity":1024,"ways":4,"rank":"depth"},
 {"name":"packed-tree-1024","policy":"packed","capacity":1024,"ways":4,"rank":"tree"},
 {"name":"packed-fifo-4096","policy":"packed","capacity":4096,"ways":4,"rank":"fifo"},
 {"name":"packed-depth-4096","policy":"packed","capacity":4096,"ways":4,"rank":"depth"},
 {"name":"packed-tree-4096","policy":"packed","capacity":4096,"ways":4,"rank":"tree"},
 {"name":"packed-tree-age-1024","policy":"packed","capacity":1024,"ways":4,"rank":"tree-age"},
 {"name":"packed-direct-1024","policy":"packed","capacity":1024,"ways":1,"rank":"fifo"},
 {"name":"packed-direct-fifo-256","policy":"packed","capacity":256,"ways":1,"rank":"fifo"},
 {"name":"packed-direct-depth-256","policy":"packed","capacity":256,"ways":1,"rank":"depth"},
 {"name":"packed-direct-tree-256","policy":"packed","capacity":256,"ways":1,"rank":"tree"},
 {"name":"packed-direct-depth-1024","policy":"packed","capacity":1024,"ways":1,"rank":"depth"},
 {"name":"packed-direct-tree-1024","policy":"packed","capacity":1024,"ways":1,"rank":"tree"},
 {"name":"packed-direct-fifo-4096","policy":"packed","capacity":4096,"ways":1,"rank":"fifo"},
 {"name":"packed-direct-depth-4096","policy":"packed","capacity":4096,"ways":1,"rank":"depth"},
 {"name":"packed-direct-tree-4096","policy":"packed","capacity":4096,"ways":1,"rank":"tree"}
];
function run(E,B,I,f,a){
 const s=I.session(E,B,f.gates,f.n,f.labels.length,{...a,alpha:.25,minN:8}),values=[];
 for(let j=0;j<f.labels.length;j+=f.group)values.push(...s.arrive(f.labels.slice(j,j+f.group)));
 return {values,...s.snapshot()}
}
function study(E,B,I,seeds=[0,1],dims=[8,12,15]){
 let exact=0,reserveChecks=0,ledgerChecks=0,capacityChecks=0;const rows=[];
 for(const n of dims)for(const rounds of [1,2,3])for(const group of [5,10])for(const overlap of [0,.5,1])for(const seed of seeds){
  const f=fixture(n,rounds,group,overlap,seed),ref=B.state(E,f.gates,n,f.labels,B.stateQuote(f.gates,n,f.labels.length),1),results=[];
  for(const a of arms){
   const z=run(E,B,I,f,a);
   assert(z.done===f.labels.length&&z.paid===z.visits+z.traffic&&z.paid<=z.limit,"session ledger");ledgerChecks+=3;
   for(const t of z.trace){assert(t.paid+t.reserve<=z.limit&&t.probeSpent<=t.probeCap,"arrival reserve");reserveChecks++}
   if(z.retained){assert(z.retained.peak<=a.capacity&&z.retained.hits===z.retained.valueHits+z.retained.descHits,"cache ledger");capacityChecks+=2}
   for(let j=0;j<f.labels.length;j++){assert(z.values[j]===ref.values[j],"exact overlap output");exact++}
   if(a.policy==="state")assert(z.paid===ref.spent,"state control");
   const {values,trace,...rest}=z;results.push({name:a.name,...rest,arrivals:trace.length})
  }
  rows.push({n,rounds,group,overlap,seed,results})
 }
 const aggregates=[0,.5,1].flatMap(overlap=>[5,10].flatMap(group=>arms.map(a=>{
  const r=rows.filter(x=>x.overlap===overlap&&x.group===group).map(x=>x.results.find(y=>y.name===a.name)),total=k=>r.reduce((s,x)=>s+x[k],0),ret=k=>r.reduce((s,x)=>s+(x.retained?.[k]??0),0);
  return {overlap,group,name:a.name,runs:r.length,work:total("paid"),probeWork:total("probeWork"),stateBuys:total("stateBuys"),demandBuys:total("demandBuys"),valueHits:total("valueHits"),descHits:total("descHits"),cacheHits:ret("hits"),evictions:ret("evictions"),cacheWrites:ret("writes"),rejected:ret("rejected"),setupWork:ret("setupWork"),scanSlots:ret("scanSlots"),scoreOps:ret("scoreOps"),indexTraffic:ret("admissionReads")+ret("admissionWrites")+ret("lookupReads")+ret("setupWork")+ret("scoreOps"),peakBytes:Math.max(...r.map(x=>x.retained?.bytes??0)),peakRetained:Math.max(...r.map(x=>x.retained?.peak??0)),peakJournal:Math.max(...r.map(x=>x.peakEntries))};
 })));
 return {schema:"ix67-weighted-v1",seeds,dims,exact,reserveChecks,ledgerChecks,capacityChecks,aggregates,rows};
}
function naturalStudy(E,B,I,P,S,roots){
 const names=["state","fresh","reuse","value-256","value-1024","value-4096","packed-fifo-256","packed-depth-256","packed-tree-256","packed-fifo-1024","packed-depth-1024","packed-tree-1024","packed-tree-age-1024","packed-direct-1024","packed-direct-depth-256","packed-direct-depth-1024","packed-direct-tree-1024","packed-direct-depth-4096"];
 const selected=names.map(name=>arms.find(a=>a.name===name));assert(selected.every(Boolean),"natural roster");
 let exact=0,reserveChecks=0,ledgerChecks=0,capacityChecks=0;const rows=[];
 for(const n of [10,15])for(const root of roots){
  const gates=P.circuit(root,n).gates,labels=S.labels(P,n),f={gates,labels,n,group:5,root},ref=B.state(E,gates,n,labels,B.stateQuote(gates,n,labels.length),1),results=[];
  for(const a of selected){
   const z=run(E,B,I,f,a);
   assert(z.done===labels.length&&z.paid===z.visits+z.traffic&&z.paid<=z.limit,"natural ledger");ledgerChecks+=3;
   for(const t of z.trace){assert(t.paid+t.reserve<=z.limit&&t.probeSpent<=t.probeCap,"natural reserve");reserveChecks++}
   if(z.retained){assert(z.retained.peak<=a.capacity&&z.retained.hits===z.retained.valueHits+z.retained.descHits,"natural cache");capacityChecks+=2}
   for(let j=0;j<labels.length;j++){assert(z.values[j]===ref.values[j],"natural exact");exact++}
   const {values,trace,...rest}=z;results.push({name:a.name,...rest,arrivals:trace.length});
  }
  rows.push({n,root,kind:root%3,depth:gates.length,results});
 }
 const aggregates=names.map(name=>{const a=rows.map(x=>x.results.find(y=>y.name===name)),sum=k=>a.reduce((s,x)=>s+x[k],0),ret=k=>a.reduce((s,x)=>s+(x.retained?.[k]??0),0);return {name,runs:a.length,work:sum("paid"),probeWork:sum("probeWork"),stateBuys:sum("stateBuys"),demandBuys:sum("demandBuys"),hits:sum("valueHits"),rejected:ret("rejected"),indexTraffic:ret("admissionReads")+ret("admissionWrites")+ret("lookupReads")+ret("setupWork")+ret("scoreOps"),peakBytes:Math.max(...a.map(x=>x.retained?.bytes??0)),peakRetained:Math.max(...a.map(x=>x.retained?.peak??0))}});
 return {schema:"ix67-generated-v1",roots,exact,reserveChecks,ledgerChecks,capacityChecks,aggregates,rows};
}
function audit(E,B,I){
 const f=fixture(8,1,5,1,0),C=I.cache(1,"both"),ref=B.state(E,f.gates,8,f.labels,B.stateQuote(f.gates,8,f.labels.length),1),rows=[];
 for(let j=0;j<30;j+=5){
  const labels=f.labels.slice(j,j+5),J=I.init(f.gates,8),p=I.discover(J,labels,10000000,1,C);
  assert(p.complete,"tiny cache discovery");
  const v=I.evaluate(J,p.plan,I.evalQuote(p.plan,1,C),1,C);
  assert(v.values.every((x,i)=>x===ref.values[j+i])&&C.peak===1,"eviction-safe active graph");
  rows.push({j,probe:p.spent,eval:v.spent,evictions:C.evictions,peak:C.peak});
 }
 assert(C.evictions>0,"eviction exercised");let exact=30,forced=0;
 for(const rank of ["fifo","depth","tree","tree-age"]){
  const Q=I.packedCache(8,4,4,rank);
  // Real contractions stress a single four-way bucket and verify all outputs.
  for(let j=0;j<30;j+=5){
   const J=I.init(f.gates,8),p=I.discover(J,f.labels.slice(j,j+5),10000000,1,Q);
   assert(p.complete,"packed tiny discovery");
   const v=I.evaluate(J,p.plan,I.evalQuote(p.plan,1,Q),1,Q);
   assert(v.values.every((x,i)=>x===ref.values[j+i])&&Q.peak<=4,"packed tiny exact");exact+=5;
  }
  assert(Q.evictions>0&&Q.bytes===96&&Q.setupWork===16,"packed eviction/setup");forced++;
 }
 // Direct, charged rank-selection witnesses independent of circuit evaluation.
 function m(cap){return {cap,fee:1,spent:0,take(v,t){if(this.spent+v+t>this.cap)return false;this.spent+=v+t;return true}}}
 const Q=I.packedCache(8,4,4,"tree");
 const first=m(7);assert(I.packedGet(Q,0,1,first)===false&&first.spent===7&&Q.bytes===0&&Q.setupLeft===9,"partial setup");
 const second=m(13);assert(I.packedGet(Q,0,1,second)===null&&second.spent===13&&Q.bytes===96,"setup resume");
 Q.epoch=1;
 for(let k=1;k<=4;k++){const z=m(100);I.packedPut(Q,0,k,{value:BigInt(-k),weight:2*k+1},z);assert(z.spent===20,"empty slot charge")}
 let z=m(100);I.packedPut(Q,0,5,{value:5n,weight:1},z);assert(z.spent===16&&Q.rejected===1&&Q.writes===4,"lower score rejection");
 z=m(100);I.packedPut(Q,0,6,{value:6n,weight:12},z);assert(z.spent===21&&Q.evictions===1&&Q.peak===4,"high score replacement");
 assert(I.packedGet(Q,0,1,m(100))===null&&I.packedGet(Q,0,6,m(100)).value===6n&&I.packedGet(Q,0,2,m(100)).value===-2n,"tagged victim and signed value");
 const reads=Q.admissionReads,writes=Q.writes;z=m(15);I.packedPut(Q,0,7,{value:7n,weight:20},z);assert(z.spent===0&&Q.admissionReads===reads&&Q.writes===writes,"unaffordable scan skipped");
 return {schema:"ix67-audit-v2",exact,forced,rankChecks:10,rows};
}
module.exports={fixture,arms,run,study,naturalStudy,audit};
if(require.main===module){
 const E=require("../ix63_demand_tensor/engine"),B=require("../ix64_structure_selector/batch"),I=require("./journal"),arg=process.argv[2];
 const v=arg==="audit"?audit(E,B,I):arg==="natural-matched"||arg==="natural-fresh"?naturalStudy(E,B,I,require("../ix56_quantum_observable_notebook/quantum"),require("../ix63_demand_tensor/scale"),arg==="natural-matched"?[72,73,74]:[84,85,86]):arg==="fresh"?study(E,B,I,[2],[10,12,15]):study(E,B,I,[0],[8,12,15]);console.log(JSON.stringify(v));
}
