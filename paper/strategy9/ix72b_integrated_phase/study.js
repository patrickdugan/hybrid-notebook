"use strict";
function assert(x,m){if(!x)throw Error(m)}
const arms=[{name:"fresh",kind:"fresh"},...["orbit","orbit-compact","orbit-wide"].map(layout=>({name:layout,kind:"block",capacity:256,layout,offset:"auto"}))];
function modules(){return [require("../ix63_demand_tensor/engine"),require("../ix64_structure_selector/batch"),require("../ix56_quantum_observable_notebook/quantum"),require("../ix63_demand_tensor/scale"),require("../ix69_separator_blocks/study"),require("./journal"),require("../ix69_separator_blocks/journal")]}
function engine(a,I,J){return a.name==="fresh"||a.name==="orbit"?J:I}
function setup(a,d){return a.name==="orbit-compact"?8+9*d:a.name==="orbit-wide"?8+13*d:0}
function bytes(a,d){return a.name==="orbit-compact"?8*d:a.name==="orbit-wide"?16*d:0}
function cases(P,S,T){
 const list=[];
 for(const n of [8,10,15])for(const rounds of [1,2])for(const mode of ["paired","common","disjoint","alternating"]){
  list.push({id:mode+"-"+n+"-"+rounds,cohort:mode,f:T.fixture(n,rounds,mode,n===15?2:0)});
 }
 for(const n of [8,10])for(const root of [72,84])list.push({id:"generated-"+n+"-"+root,cohort:"generated",f:{n,gates:P.circuit(root,n).gates,labels:S.labels(P,n),group:5}});
 let seed=0x51c73afe;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0};
 const kinds=[{c:3,s:4,d:5},{c:-3,s:-4,d:5},{c:0,s:1,d:1},{c:-1,s:0,d:1},{c:0,s:-1,d:1}];
 for(const n of [6,8])for(let t=0;t<2;t++){
  const gates=Array.from({length:8+t},(_,j)=>({p:1+rnd()%(4**n-1),...kinds[j%kinds.length]})),labels=new Set();
  while(labels.size<30)labels.add(1+rnd()%(4**n-1));
  list.push({id:"mixed-"+n+"-"+t,cohort:"mixed",f:{n,gates,labels:[...labels],group:5}});
 }
 return list;
}
function exact(x,y){return x.length===y.length&&x.every((v,i)=>v===y[i])}
function auditFixed(E,B,P,S,T,I,J){
 let exactChecks=0,scheduleChecks=0,setupChecks=0;const rows=[];
 for(const {id,cohort,f} of cases(P,S,T)){
  const ref=B.state(E,f.gates,f.n,f.labels,B.stateQuote(f.gates,f.n,f.labels.length),1),values=[];
  let parent;
  for(const a of arms){
   const z=T.run(engine(a,I,J),f,a);
   assert(exact(z.values,ref.values),"fixed exact "+id+" "+a.name);exactChecks+=z.values.length;
   if(a.name==="orbit")parent=z;
   if(a.name.startsWith("orbit-")){
    const q=setup(a,f.gates.length);
    for(const k of ["visits","rank","chosenOffset","peakScratch","peakPlan","peakRetained","blockSize","peakBlocks","peakGroups","peakRequests"]){assert(z[k]===parent[k],"schedule "+id+" "+k);scheduleChecks++}
    for(const k of Object.keys(parent.cache))if(k!=="basisWork"){assert(z.cache[k]===parent.cache[k],"cache "+id+" "+k);scheduleChecks++}
    for(let i=0;i<z.trace.length;i++)for(const k of ["rows","edges","hits","descHits","cacheWrites","evictions","eval"]){assert(z.trace[i][k]===parent.trace[i][k],"arrival schedule");scheduleChecks++}
    assert(z.paid-parent.paid===q&&z.traffic-parent.traffic===q&&z.cache.basisWork-parent.cache.basisWork===q&&z.indexTraffic-parent.indexTraffic===q,"setup only delta");setupChecks+=4;
    assert(z.retainedBytes===parent.retainedBytes+bytes(a,f.gates.length),"table bytes");setupChecks++;
   }
   values.push({name:a.name,work:z.paid,visits:z.visits,traffic:z.traffic,hits:z.cache.hits,bytes:z.retainedBytes,setup:setup(a,f.gates.length),group:z.cache.groupWork,basis:z.cache.basisWork,rank:z.rank,offset:z.chosenOffset});
  }
  rows.push({id,cohort,n:f.n,gates:f.gates.length,values});
 }
 const aggregate=[];
 for(const cohort of ["paired","common","disjoint","alternating","generated","mixed"])for(const a of arms){
  const v=rows.filter(r=>r.cohort===cohort).map(r=>r.values.find(x=>x.name===a.name));const sum=k=>v.reduce((s,x)=>s+x[k],0);
  aggregate.push({cohort,name:a.name,runs:v.length,work:sum("work"),visits:sum("visits"),hits:sum("hits"),setup:sum("setup"),bytes:Math.max(...v.map(x=>x.bytes))});
 }
 return {fixedSessions:rows.length*arms.length,exactChecks,scheduleChecks,setupChecks,aggregate,rows};
}
function auditReserve(E,B,P,S,T,I,J){
 let exactChecks=0,reserveChecks=0,stateBuys=0,demandBuys=0,partialState=0,setupChecks=0;const rows=[];
 for(const n of [8,10,15])for(const root of [72,84]){
  const gates=P.circuit(root,n).gates,labels=S.labels(P,n),ref=B.state(E,gates,n,labels,B.stateQuote(gates,n,labels.length),1);
  for(const alpha of [0,.0001,.002,.02,.25])for(const a of arms.slice(1)){
   const h=engine(a,I,J).session(E,B,gates,n,labels.length,{...a,policy:"block",alpha,minN:8}),out=[];
   for(let i=0;i<labels.length;i+=5){
    out.push(...h.arrive(labels.slice(i,i+5)));const z=h.snapshot(),t=z.trace.at(-1);
    assert(z.paid+z.reserve<=z.limit&&t.probeSpent<=t.probeCap&&z.paid===z.visits+z.traffic,"reserve");reserveChecks++;
    if(t.decision==="state"&&t.probeSpent>0&&t.probeReason!=="complete")partialState++;
    if(a.name.startsWith("orbit-")){const c=z.retained,q=setup(a,gates.length);assert(c.phaseWork>=0&&c.phaseWork<=q&&(!c.phaseReady||c.phaseWork===q),"reserve setup");setupChecks++}
   }
   const z=h.snapshot();assert(exact(out,ref.values),"reserve exact");exactChecks+=out.length;stateBuys+=z.stateBuys;demandBuys+=z.demandBuys;
   rows.push({n,root,alpha,name:a.name,work:z.paid,probe:z.probeWork,bytes:z.retained?.bytes??0,setup:z.retained?.phaseWork??0,state:z.stateBuys,demand:z.demandBuys});
  }
 }
 assert(stateBuys>0&&demandBuys>0&&partialState>0,"forced fallback coverage");
 return {hybridSessions:rows.length,exactChecks,reserveChecks,setupChecks,stateBuys,demandBuys,partialState,rows};
}
function auditInterrupted(E,B,P,S,T,I,J){
 let retries=0,exactChecks=0,partialChecks=0,identityChecks=0,freeChecks=0,postSetupChecks=0;
 const f=T.fixture(8,1,"paired",0),labels=f.labels.slice(0,5),ref=B.state(E,f.gates,f.n,labels,B.stateQuote(f.gates,f.n,5),1);
 const meter=(cap,fee=1)=>({cap,fee,spent:0,take(v,t){const c=v+fee*t;if(this.spent+c>cap)return false;this.spent+=c;return true}});
 for(const a of arms.slice(2)){
  const c=I.blockCache(f.n,256,f.gates.length,a.layout,"auto"),j=I.init(f.gates,f.n),q=I.phaseQuote(c);
  assert(I.blockPrepare(c,f.gates,meter(100000)),"block prep");
  const baseBytes=c.bytes,baseBasis=c.basisWork;
  for(const cap of [0,1,Math.floor(q/2),q-1]){
   const x=I.blockCache(f.n,256,f.gates.length,a.layout,"auto");
   assert(I.blockPrepare(x,f.gates,meter(100000)),"block prep");
   const m=meter(cap);assert(!I.phasePrepare(x,f.gates,m)&&!x.phaseTable&&x.bytes===baseBytes&&x.phaseWork===cap&&x.phaseLeft===q-cap,"partial no publication");partialChecks++;
   const tail=meter(q-cap);assert(I.phasePrepare(x,f.gates,tail)&&tail.spent===q-cap&&x.phaseWork===q&&x.bytes===baseBytes+bytes(a,f.gates.length),"atomic completion");postSetupChecks++;
   const zero=meter(0);assert(I.phasePrepare(x,f.gates,zero)&&zero.spent===0&&x.bytes===baseBytes+bytes(a,f.gates.length),"idempotent");postSetupChecks++;
  }
  const free=meter(0,0);assert(I.phasePrepare(c,f.gates,free)&&free.spent===0&&c.phaseWork===q&&c.basisWork-baseBasis===q&&c.bytes===baseBytes+bytes(a,f.gates.length),"zero traffic fee");freeChecks++;
  const other=f.gates.map(g=>({...g}));const wrong=I.init(other,f.n);
  let refused=false;try{I.discover(wrong,labels,12000000,1,c)}catch(e){refused=String(e).includes("phase circuit identity")}assert(refused,"cross circuit guard");identityChecks++;
  for(const cap of [0,1,10,50,100,300,600,1000,2000,4000,8000,16000,32000]){
   const x=I.blockCache(f.n,256,f.gates.length,a.layout,"auto"),j=I.init(f.gates,f.n);
   const p=I.discover(j,labels,cap,1,x);assert(p.spent<=cap,"interrupted cap");
   assert(!x.phaseTable||x.phaseWork===q,"interrupted publication");partialChecks++;
   const d=I.discover(j,labels,12000000,1,x);assert(d.complete,"retry");
   const quote=I.evalQuote(d.plan,1,x),v=I.evaluate(j,d.plan,quote,1,x);
   assert(exact(v.values,ref.values)&&x.phaseWork===q,"retry exact");retries++;exactChecks+=labels.length;
  }
 }
 return {retries,exactChecks,partialChecks,identityChecks,freeChecks,postSetupChecks};
}
function run(...m){return {schema:"ix72b-integrated-hermitian-v1",fixed:auditFixed(...m),reserve:auditReserve(...m),interrupted:auditInterrupted(...m)}}
module.exports={arms,modules,engine,cases,setup,bytes,exact,auditFixed,auditReserve,auditInterrupted,run};
if(require.main===module)console.log(JSON.stringify(run(...modules()),null,2));
