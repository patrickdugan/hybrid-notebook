"use strict";
function assert(x,m){if(!x)throw Error(m)}
const arms=[{name:"fresh",kind:"fresh"},...["orbit","orbit-weyl","orbit-native"].map(layout=>({name:layout,kind:"block",capacity:256,layout,offset:"auto"}))];
function modules(){return [require("../ix63_demand_tensor/engine"),require("../ix64_structure_selector/batch"),require("../ix56_quantum_observable_notebook/quantum"),require("../ix63_demand_tensor/scale"),require("../ix69_separator_blocks/study"),require("./journal"),require("../ix69_separator_blocks/journal")]}
function run(E,B,P,S,T,I,J){
 const rows=[],hybrid=[],audit={inverse:0,leaf:0,phase:0,partial:0,retry:0,mixed:0},tot={fixedExact:0,hybridExact:0,reserveChecks:0,stateBuys:0,demandBuys:0,partialState:0};
 function meter(cap){return {cap,fee:1,spent:0,take(v,t){if(this.spent+v+t>this.cap)return false;this.spent+=v+t;return true}}}
 let seed=0x9e3779b9;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0};
 const kinds=[{c:3,s:4,d:5},{c:-3,s:-4,d:5},{c:0,s:1,d:1},{c:-1,s:0,d:1},{c:0,s:-1,d:1}];
 function randomGates(n,len){return Array.from({length:len},(_,j)=>({p:1+rnd()%(4**n-1),...kinds[j%kinds.length]}))}
 function auditKernel(n,gates,ps){
  for(const layout of ["orbit-weyl","orbit-native"]){
   const C=I.blockCache(n,256,gates.length,layout,"auto");
   assert(I.blockPrepare(C,gates,meter(100000)),"block setup");
   assert(!I.kernelPrepare(C,gates,meter(1))&&!C.kernel,"partial kernel");audit.partial++;
   assert(I.kernelPrepare(C,gates,meter(1000000)),"kernel");
   for(const p of ps){
    const u=I.nativeLabel(C,p);assert(I.decodeNative(C,u)===p,"inverse");audit.inverse++;
    assert(I.nativeLeaf(C,u)===I.zOnly(p,n),"leaf");audit.leaf++;
    for(let i=0;i<gates.length;i++){
     const g=gates[i],[r,ph]=I.product(g.p,p,n),comm=(ph&1)===0;
     const z=I.nativeNode(C,i,u,g),left=comm||g.c!==0?u:-1,right=!comm&&g.s!==0?I.nativeLabel(C,r):-1;
     const kind=comm?0:(ph===1?-1:1)*I.rootSign(p)*I.rootSign(r);
     assert(z.left===left&&z.right===right&&z.kind===kind,"signed Weyl recurrence "+JSON.stringify({n,p,g,layout,z,kind,left,right}));audit.phase++;
    }
   }
  }
 }
 for(const n of [1,2,3]){
  const gates=Array.from({length:4**n-1},(_,i)=>({p:i+1,...kinds[i%kinds.length]}));if(gates.length<2)throw Error("gate domain");
  auditKernel(n,gates,Array.from({length:4**n},(_,p)=>p));
 }
 for(const n of [8,15])for(let t=0;t<8;t++)auditKernel(n,randomGates(n,6+t),Array.from({length:128},()=>rnd()%(4**n)));
 function check(f,cohort,id){
  const ref=B.state(E,f.gates,f.n,f.labels,B.stateQuote(f.gates,f.n,f.labels.length),1),values=[];
  for(const a of arms){
   const z=T.run(a.name==="fresh"||a.name==="orbit"?J:I,f,a);
   assert(z.values.length===f.labels.length&&z.values.every((x,i)=>x===ref.values[i]),"fixed exact "+cohort+" "+a.name);
   tot.fixedExact+=z.values.length;
   values.push({name:a.name,work:z.paid,visits:z.visits,traffic:z.traffic,index:z.indexTraffic,bytes:z.retainedBytes,hits:z.cache.hits,rank:z.rank,offset:z.chosenOffset,basis:z.cache.basisWork,group:z.cache.groupWork});
  }
  const base=values[1];for(const v of values.slice(2))assert(v.visits===base.visits&&v.hits===base.hits&&v.rank===base.rank&&v.offset===base.offset,"same contraction/cache schedule");
  rows.push({cohort,n:f.n,id,values});
 }
 for(const n of [8,10,12,15])for(const rounds of [1,2,3])for(const mode of ["paired","common","disjoint","alternating"])check(T.fixture(n,rounds,mode,n<11?0:2),mode,rounds);
 for(const n of [8,10])for(const root of [72,74,84,86])check({n,gates:P.circuit(root,n).gates,labels:S.labels(P,n),group:5},"generated",root);
 for(const n of [6,8])for(let t=0;t<4;t++){
  const gates=randomGates(n,8+t),labels=new Set();while(labels.size<30)labels.add(1+rnd()%(4**n-1));
  check({n,gates,labels:[...labels],group:5},"mixed",t);audit.mixed++;
 }
 for(const n of [8,10,15])for(const root of [72,84])for(const alpha of [0,.0001,.002,.02,.25]){
  const gates=P.circuit(root,n).gates,labels=S.labels(P,n),ref=B.state(E,gates,n,labels,B.stateQuote(gates,n,labels.length),1);
  for(const a of arms.filter(a=>a.kind==="block")){
   const h=(a.name==="orbit"?J:I).session(E,B,gates,n,labels.length,{...a,policy:"block",alpha,minN:8}),out=[];
   for(let j=0;j<labels.length;j+=5){
    out.push(...h.arrive(labels.slice(j,j+5)));const z=h.snapshot(),t=z.trace.at(-1);
    assert(z.paid+z.reserve<=z.limit&&t.probeSpent<=t.probeCap,"reserve");tot.reserveChecks++;
    if(t.decision==="state"&&t.probeSpent>0&&t.probeReason!=="complete")tot.partialState++;
   }
   const z=h.snapshot();assert(out.length===labels.length&&out.every((x,i)=>x===ref.values[i]),"hybrid exact");tot.hybridExact+=out.length;tot.stateBuys+=z.stateBuys;tot.demandBuys+=z.demandBuys;
   hybrid.push({n,root,alpha,name:a.name,work:z.paid,probe:z.probeWork,bytes:z.retained?.bytes??0,state:z.stateBuys,demand:z.demandBuys});
  }
 }
 const f=T.fixture(8,1,"paired",0),labels=f.labels.slice(0,5),ref=B.state(E,f.gates,f.n,labels,B.stateQuote(f.gates,f.n,5),1);
 for(const layout of ["orbit-weyl","orbit-native"])for(const cap of [0,1,10,50,100,300,600,1000,2000,4000,8000,16000,32000]){
  const c=I.blockCache(f.n,256,f.gates.length,layout,"auto"),j=I.init(f.gates,f.n);
  const d=I.discover(j,labels,cap,1,c);assert(d.spent<=cap,"probe cap");audit.retry++;
  const d2=I.discover(j,labels,12000000,1,c);assert(d2.complete,"retry");
  const q=I.evalQuote(d2.plan,1,c),v=I.evaluate(j,d2.plan,q,1,c);
  assert(v.values.every((x,i)=>x===ref.values[i]),"retry exact");tot.fixedExact+=5;
 }
 assert(tot.stateBuys>0&&tot.demandBuys>0&&tot.partialState>0,"forced fallback coverage");
 const aggregate=[];
 for(const cohort of ["paired","common","disjoint","alternating","generated","mixed"])for(const a of arms){
  const v=rows.filter(r=>r.cohort===cohort).map(r=>r.values.find(x=>x.name===a.name));const sum=k=>v.reduce((s,x)=>s+x[k],0);
  aggregate.push({cohort,name:a.name,runs:v.length,work:sum("work"),visits:sum("visits"),index:sum("index"),basis:sum("basis"),group:sum("group"),hits:sum("hits"),bytes:Math.max(...v.map(x=>x.bytes))});
 }
 return {schema:"ix71-native-symplectic-v1",audit,...tot,fixedSessions:rows.length*arms.length,hybridSessions:hybrid.length,aggregate,rows,hybrid};
}
module.exports={run,arms,modules};
if(require.main===module)console.log(JSON.stringify(run(...modules()),null,2));
