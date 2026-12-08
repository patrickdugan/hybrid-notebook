"use strict";
function assert(x,m){if(!x)throw Error(m)}
const GROUP=5,ARRIVALS=12,CAP=12000000,MODES=["disjoint","paired","common","high-low","low-high","alternating"];
const arms=[
 {name:"fresh",kind:"fresh"},
 {name:"reuse",kind:"reuse"},
 {name:"object-1024",kind:"object",capacity:1024},
 {name:"object-4096",kind:"object",capacity:4096},
 {name:"packed-depth-256",kind:"packed",capacity:256,ways:4,rank:"depth"},
 {name:"packed-direct-1024",kind:"packed",capacity:1024,ways:1,rank:"fifo"},
 {name:"lean-fifo-1024",kind:"lean",capacity:1024,rank:"fifo",window:1},
 {name:"lean-depth-256",kind:"lean",capacity:256,rank:"depth",window:1},
 {name:"lean-depth-1024",kind:"lean",capacity:1024,rank:"depth",window:1},
 {name:"lean-half-1024",kind:"lean",capacity:1024,rank:"depth",window:.5},
 {name:"lean-quarter-1024",kind:"lean",capacity:1024,rank:"depth",window:.25},
 {name:"adaptive-depth-1024",kind:"lean",capacity:1024,rank:"depth",window:1,adaptive:true,cooldown:2},
 {name:"adaptive-half-1024",kind:"lean",capacity:1024,rank:"depth",window:.5,adaptive:true,cooldown:2},
 {name:"adaptive-half-1024-fast",kind:"lean",capacity:1024,rank:"depth",window:.5,adaptive:true,cooldown:1},
 {name:"separator-3-1024",kind:"lean",capacity:1024,rank:"fifo",window:1,bandOffset:3},
 {name:"separator-6-1024",kind:"lean",capacity:1024,rank:"fifo",window:1,bandOffset:6},
 {name:"sketch-half-1024",kind:"lean",capacity:1024,rank:"depth",window:.5,sketch:true}
];
function fixture(n,rounds,mode,seed){
 assert(n>=8&&n<=15&&MODES.includes(mode),"fixture");
 const m=6,gates=[],labels=[],counts=new Map();
 let x=(0x9e3779b9^seed^n)>>>0;
 const sign=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return (x>>>27)&1?1:-1};
 for(let j=0;j<n;j++)gates.push({p:2<<(2*j),c:0,s:sign(),d:1});
 for(let r=0;r<rounds;r++)for(let j=0;j<m;j++)gates.push({p:1<<(2*j),c:3,s:4*sign(),d:5});
 const cosets=Array.from({length:ARRIVALS},(_,i)=>mode==="disjoint"?i:mode==="paired"?Math.floor(i/2):mode==="common"?0:mode==="high-low"?i<6?0:i-5:mode==="low-high"?i<6?i+1:0:i%2?1+(i>>1):0);
 for(const coset of cosets){
  const a=counts.get(coset)??0;counts.set(coset,a+1);
  for(let j=0;j<GROUP;j++){
   const variant=GROUP*a+j;assert(variant<64,"variant");
   let p=coset<<(2*m);for(let k=0;k<m;k++)p|=((variant>>k)&1?2:3)<<(2*k);
   labels.push(p);
  }
 }
 assert(new Set(labels).size===GROUP*ARRIVALS,"unique labels");
 return {n,rounds,mode,seed,gates,labels,group:GROUP,cosets};
}
function coldWork(rows,edges,d,k,fee=1){
 return rows*(2+14*fee)+4*fee*edges+fee*(3*d+3*k+1);
}
// Exact structural prefix sketch of at most six backward layers. The sketch
// knows only current labels. Stop before an operation would exceed its cap.
function sketch(gates,n,labels,history){
 const cap=4096,limit=256;let work=0,current=new Set(labels),complete=true;
 const take=x=>{if(work+x>cap){complete=false;return false}work+=x;return true};
 if(!take(labels.length+1))return {work,complete:false,match:false,keys:null};
 for(let i=gates.length-1;i>=Math.max(0,gates.length-6);i--){
  const g=gates[i],next=new Set();
  for(const p of current){
   if(!take(2))break;
   let anti=0;for(let j=0;j<n;j++){const a=(g.p>>>(2*j))&3,b=(p>>>(2*j))&3;if(a&&b&&a!==b)anti^=1}
   const deps=anti?[...(g.c?[p]:[]),...(g.s?[p^g.p]:[])]:[p];
   if(!take(2*deps.length))break;
   for(const q of deps)next.add(q);
   if(next.size>limit){complete=false;break}
  }
  if(!complete)return {work,complete:false,match:false,keys:null};
  current=next;
 }
 let match=false;
 for(const p of current){
  for(const h of history){if(!take(1))return {work,complete:false,match:false,keys:null};if(h.has(p))match=true}
 }
 // Charge retained-key publication and metadata before storing the sketch.
 if(!take(current.size+2))return {work,complete:false,match:false,keys:null};
 return {work,complete:true,match,keys:current};
}
function cacheStats(C){
 const names=["hits","valueHits","descHits","lookups","writes","evictions","skips","rejected","filtered","scanSlots","scoreOps","admissionReads","admissionWrites","lookupReads","setupWork","gateChecks","layerChecks"];
 return Object.fromEntries(names.map(k=>[k,C?.[k]??0]));
}
function cacheTraffic(C){return ["scoreOps","admissionReads","admissionWrites","lookupReads","setupWork","gateChecks","layerChecks"].reduce((s,k)=>s+(C?.[k]??0),0)}
function run(I,f,a){
 const fee=1,d=f.gates.length,cap=CAP;
 const J=a.kind==="reuse"?I.init(f.gates,f.n):null;
 const C=a.kind==="object"?I.cache(a.capacity,"value"):a.kind==="packed"?I.packedCache(f.n,a.capacity,a.ways,a.rank):a.kind==="lean"?I.leanCache(f.n,a.capacity,d,a.rank,a.window,a.bandOffset==null?null:Math.max(0,d-1-a.bandOffset)):null;
 let paid=0,visits=0,traffic=0,peakScratch=0,peakRetained=0,peakPlan=0,controller=0,active=0,bypassed=0,cool=0,streak=0,baseline=null,checks=0,calibrationChecks=0,sketchMatches=0,sketchComplete=0,peakSketch=0;
 const history=[];
 const trace=[],values=[];
 for(let start=0;start<f.labels.length;start+=f.group){
  const labels=f.labels.slice(start,start+f.group),k=labels.length;
  // A fixed all-demand schedule. The controller only receives the present
  // labels and previous measured costs. No oracle or fresh shadow enters it.
  let use=!!C;
  if(a.adaptive){controller+=6;traffic+=6;paid+=6;if(cool>0){use=false;cool--;streak=0}else streak++}
  let controlCost=a.adaptive?6:0;
  if(a.sketch){const z=sketch(f.gates,f.n,labels,history);controlCost=z.work;controller+=z.work;traffic+=z.work;paid+=z.work;use=start===0||!z.complete||z.match;sketchComplete+=+z.complete;sketchMatches+=+z.match;if(z.keys){history.push(z.keys);if(history.length>2)history.shift();peakSketch=Math.max(peakSketch,history.reduce((s,h)=>s+h.size,0))}}
  const cache=use?C:null,j=J??I.init(f.gates,f.n),before=cacheStats(C),indexBefore=cacheTraffic(C);
  const p=I.discover(j,labels,cap,fee,cache);assert(p.complete,"fixed discovery cap");
  const q=I.evalQuote(p.plan,fee,cache);assert(p.spent+q<=cap,"fixed batch cap");
  const v=I.evaluate(j,p.plan,q,fee,cache);
  const work=p.spent+v.spent,now=cacheStats(C),hits=p.valueHits,index=cacheTraffic(C)-indexBefore;
  assert(work===p.visits+v.visits+p.traffic+v.traffic,"fixed ledger");checks++;
  assert(v.values.length===k&&(!C||C.peak<=C.cap),"fixed publication/capacity");checks++;
  const estimate=coldWork(p.rows,p.edges,d,k,fee);
  // With no cached exact or descriptor hits, the active plan is the cold
  // graph, so its parent fresh-work formula can be verified exactly.
  if(!p.valueHits&&!p.descHits){
   assert(estimate===coldWork(p.rows,p.edges,d,k)&&(!cache&& !J?work===estimate:work>=estimate),"cold work certificate");
   calibrationChecks++;
   if(a.adaptive)baseline=estimate;
  }
  if(a.adaptive&&use){
   // Initial active pair permits warm-up. After any later trial, a high
   // charged cost relative to the most recent cold observation triggers
   // cooldown. Low hit count alone is not enough to keep a costly cache.
   if(streak>=2&&(hits===0||baseline!==null&&work+6>=baseline)){cool=a.cooldown;streak=0}
  }
  active+=+use;bypassed+=+(!!C&&!use);paid+=work;visits+=p.visits+v.visits;traffic+=p.traffic+v.traffic;
  peakScratch=Math.max(peakScratch,j.peakEntries);peakPlan=Math.max(peakPlan,p.peakPlan);peakRetained=Math.max(peakRetained,C?.peak??0);
  values.push(...v.values);
  trace.push({start,k,active:use,work,rows:p.rows,edges:p.edges,hits,descHits:p.descHits,index,controller:controlCost,baseline,cool,cacheWrites:now.writes-before.writes,evictions:now.evictions-before.evictions,probe:p.spent,eval:v.spent});
 }
 assert(paid===visits+traffic&&values.length===f.labels.length,"session ledger");
 return {values,paid,visits,traffic,peakScratch,peakPlan,peakRetained,retainedBytes:C?.bytes??0,controller,active,bypassed,checks,calibrationChecks,sketchMatches,sketchComplete,peakSketch,cache:cacheStats(C),indexTraffic:cacheTraffic(C),trace};
}
function compare(E,B,I,f,selected=arms){
 const reference=B.state(E,f.gates,f.n,f.labels,B.stateQuote(f.gates,f.n,f.labels.length),1),results=[];
 const cold=run(I,f,arms[0]);assert(cold.values.every((x,i)=>x===reference.values[i]),"cold exact");
 for(const a of selected){
  const z=a.name==="fresh"?cold:run(I,f,a);
  assert(z.values.every((x,i)=>x===reference.values[i]),"fixed exact "+a.name);
  const trace=z.trace.map((t,i)=>({...t,coldWork:cold.trace[i].work,avoidedRows:cold.trace[i].rows-t.rows,netSaving:cold.trace[i].work-t.work-t.controller}));
  assert(trace.every(t=>t.avoidedRows>=0),"subgraph subset");
  const {values,...rest}=z;results.push({name:a.name,...rest,netSaving:cold.paid-z.paid,avoidedRows:trace.reduce((s,t)=>s+t.avoidedRows,0),trace});
 }
 return results;
}
function aggregate(rows,groups){
 return groups.flatMap(mode=>{
  const sub=rows.filter(x=>x.mode===mode);
  return arms.filter(a=>sub[0]?.results.some(x=>x.name===a.name)).map(a=>{
   const r=sub.map(x=>x.results.find(y=>y.name===a.name)),sum=k=>r.reduce((s,x)=>s+x[k],0),cache=k=>r.reduce((s,x)=>s+x.cache[k],0);
   return {mode,name:a.name,runs:r.length,work:sum("paid"),netSaving:sum("netSaving"),avoidedRows:sum("avoidedRows"),indexTraffic:sum("indexTraffic"),controller:sum("controller"),active:sum("active"),bypassed:sum("bypassed"),hits:cache("hits"),evictions:cache("evictions"),sketchMatches:sum("sketchMatches"),sketchComplete:sum("sketchComplete"),peakSketch:Math.max(...r.map(x=>x.peakSketch)),peakScratch:Math.max(...r.map(x=>x.peakScratch)),peakRetained:Math.max(...r.map(x=>x.peakRetained)),retainedBytes:Math.max(...r.map(x=>x.retainedBytes))};
  });
 });
}
function compact(results){return results.map(x=>({...x,trace:x.trace.map(t=>[t.start,+t.active,t.work,t.coldWork,t.avoidedRows,t.netSaving,t.hits,t.index,t.controller,t.cool])}))}
function study(E,B,I,seed,dims){
 const rows=[];let exact=0,checks=0,calibrationChecks=0;
 for(const n of dims)for(const rounds of [1,2,3])for(const mode of MODES){
  const f=fixture(n,rounds,mode,seed),results=compare(E,B,I,f);
  exact+=f.labels.length*results.length;checks+=results.reduce((s,x)=>s+x.checks,0);calibrationChecks+=results.reduce((s,x)=>s+x.calibrationChecks,0);
  rows.push({n,rounds,mode,seed,cosets:f.cosets,results:compact(results)});
 }
 return {schema:"ix68-fixed-v1",seed,dims,exact,checks,calibrationChecks,aggregates:aggregate(rows,MODES),rows};
}
function generated(E,B,I,P,S,roots){
 const rows=[];let exact=0,checks=0,calibrationChecks=0;
 const selected=arms.filter(a=>["fresh","reuse","object-1024","object-4096","packed-depth-256","packed-direct-1024","lean-depth-1024","lean-half-1024","adaptive-depth-1024","adaptive-half-1024","separator-6-1024","sketch-half-1024"].includes(a.name));
 for(const n of [8,10])for(const root of roots){
  const f={n,gates:P.circuit(root,n).gates,labels:S.labels(P,n),group:GROUP},results=compare(E,B,I,f,selected);
  exact+=f.labels.length*results.length;checks+=results.reduce((s,x)=>s+x.checks,0);calibrationChecks+=results.reduce((s,x)=>s+x.calibrationChecks,0);
  rows.push({n,root,mode:"generated",results:compact(results)});
 }
 return {schema:"ix68-generated-v1",roots,exact,checks,calibrationChecks,aggregates:aggregate(rows,["generated"]),rows};
}
function audit(E,B,I){
 function m(cap){return {cap,fee:1,spent:0,take(v,t){if(this.spent+v+t>this.cap)return false;this.spent+=v+t;return true}}}
 const C=I.leanCache(8,1,8,"depth",1);
 let z=m(2);assert(I.leanGet(C,3,7,z)===false&&C.setupLeft===1&&C.bytes===0,"lean partial setup");
 z=m(3);assert(I.leanGet(C,3,7,z)===null&&z.spent===3&&C.bytes===16,"lean setup");
 z=m(4);I.leanPut(C,3,7,{value:-19n},z);assert(z.spent===4&&C.entries===1,"lean insert");
 z=m(3);I.leanPut(C,2,8,{value:21n},z);assert(z.spent===3&&C.rejected===1,"lean depth rejection");
 z=m(6);I.leanPut(C,4,9,{value:23n},z);assert(z.spent===6&&C.evictions===1,"lean higher depth");
 assert(I.leanGet(C,4,9,m(3)).value===23n&&I.leanGet(C,3,7,m(2))===null,"lean tags");
 const W=I.leanCache(8,4,8,"depth",.5);z=m(1);assert(I.leanGet(W,3,7,z)===null&&W.bytes===0&&z.spent===1,"window avoids allocation");
 const f=fixture(8,1,"high-low",0),results=compare(E,B,I,f);
 assert(results.every(x=>x.trace.length===ARRIVALS),"fixed schedule");
 return {schema:"ix68-audit-v1",exact:f.labels.length*results.length,rankChecks:8,results:results.map(x=>({name:x.name,paid:x.paid,active:x.active,bypassed:x.bypassed,bytes:x.retainedBytes}))};
}
module.exports={fixture,arms,run,compare,study,generated,audit,coldWork,sketch};
if(require.main===module){
 const E=require("../ix63_demand_tensor/engine"),B=require("../ix64_structure_selector/batch"),I=require("./journal"),arg=process.argv[2];
 const v=arg==="audit"?audit(E,B,I):arg==="generated-matched"||arg==="generated-fresh"?generated(E,B,I,require("../ix56_quantum_observable_notebook/quantum"),require("../ix63_demand_tensor/scale"),arg==="generated-matched"?[72,73,74]:[84,85,86]):arg==="fresh"?study(E,B,I,2,[10,15]):study(E,B,I,0,[8,12]);console.log(JSON.stringify(v));
}
