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
 {name:"both-1024",policy:"bounded",capacity:1024,admit:"both"}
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
   const {values,...rest}=z;results.push({name:a.name,...rest})
  }
  rows.push({n,rounds,group,overlap,seed,results})
 }
 const aggregates=[0,.5,1].flatMap(overlap=>[5,10].flatMap(group=>arms.map(a=>{
  const r=rows.filter(x=>x.overlap===overlap&&x.group===group).map(x=>x.results.find(y=>y.name===a.name)),total=k=>r.reduce((s,x)=>s+x[k],0),ret=k=>r.reduce((s,x)=>s+(x.retained?.[k]??0),0);
  return {overlap,group,name:a.name,runs:r.length,work:total("paid"),probeWork:total("probeWork"),stateBuys:total("stateBuys"),demandBuys:total("demandBuys"),valueHits:total("valueHits"),descHits:total("descHits"),cacheHits:ret("hits"),evictions:ret("evictions"),cacheWrites:ret("writes"),peakRetained:Math.max(...r.map(x=>x.retained?.peak??0)),peakJournal:Math.max(...r.map(x=>x.peakEntries))};
 })));
 return {schema:"ix66-overlap-v1",seeds,dims,exact,reserveChecks,ledgerChecks,capacityChecks,aggregates,rows};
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
 assert(C.evictions>0,"eviction exercised");return {schema:"ix66-audit-v1",exact:30,rows};
}
module.exports={fixture,arms,run,study,audit};
if(require.main===module){
 const E=require("../ix63_demand_tensor/engine"),B=require("../ix64_structure_selector/batch"),I=require("./journal"),arg=process.argv[2];
 const v=arg==="audit"?audit(E,B,I):arg==="fresh"?study(E,B,I,[2],[10,12,15]):study(E,B,I,[0],[8,12,15]);console.log(JSON.stringify(v));
}
