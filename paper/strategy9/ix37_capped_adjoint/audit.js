"use strict";
function study(traces){
const ok=(p,m)=>{if(!p)throw Error(m)};
const keys=["na","nm","wa","wm","visits","slots"],mk=()=>Object.fromEntries(keys.map(k=>[k,0])),score=(w,H)=>w.na+w.nm+w.visits+w.slots+H*(w.wa+w.wm);
function karat(n){const w=mk();if(n<=16){w.na=w.nm=w.visits=n*n;w.slots=2*n;return w}const t=karat(n/2);for(const k of keys)w[k]=3*t[k];w.na+=6*n;w.visits+=3*n;w.slots+=5*n;return w}
function forwardLower(d,k,h,H){const a=mk(),b=karat(d);a.na=a.nm=a.visits=k*h;a.slots=d;b.na+=d;b.visits+=d;b.slots+=d;return score(score(a,1)<=score(b,1)?a:b,H)+d}
function init(d,c,B,p,q,policy){return {d,c,B,p,q,policy,owned:new Set(),credit:new Map(),wholeCredit:0,full:false,A:0,L:0,control:0,rent:0,lazyBuys:0,fullAt:0,n:0}}
function decide(s,r){
 const {J,Flo,Fhi,Ghi}=r;let ops=0;
 const tick=(n=1)=>ops+=n;
 const guard=cost=>{tick(4);return s.q*(s.A+cost)<=(s.q+s.p)*(s.L+Flo)};
 let a={arm:0,price:0,buy:[],full:false,max:Fhi,ops:0};
 tick(3);
 if(Ghi<=Flo){
  if(s.full){if(guard(Ghi))a={...a,arm:1,max:Ghi};}
  else{
   const missing=[];for(const j of J){tick();if(!s.owned.has(j))missing.push(j)}
   if(missing.length===0){if(guard(Ghi))a={...a,arm:2,max:Ghi}}
   else{
    const lazy=missing.length*s.c,delta=Flo-Ghi;
    let readyLazy=true,readyFull=true;tick(4);
    if(s.policy==="patient"){
     s.wholeCredit=Math.min(s.B,s.wholeCredit+delta);let remaining=delta;tick(3);
     for(const j of missing){const old=s.credit.get(j)||0,inc=Math.min(remaining,s.c-old);s.credit.set(j,old+inc);remaining-=inc;tick(8)}
     readyLazy=missing.every(j=>{tick();return (s.credit.get(j)||0)>=s.c});readyFull=s.wholeCredit>=s.B;tick(2);
    }
    const safeFull=readyFull&&guard(s.B+Ghi),safeLazy=readyLazy&&guard(lazy+Ghi);
    if(safeFull&&(!safeLazy||s.policy==="patient"||s.B<=lazy))a={...a,arm:1,price:s.B,full:true,max:s.B+Ghi};
    else if(safeLazy)a={...a,arm:2,price:lazy,buy:missing,max:lazy+Ghi};
   }
  }
 }
 a.ops=ops;return a;
}
function settle(s,a,observed,r){
 // Only the selected service outcome is visible. A cached query never sees
 // counterfactual forward cost. The auditor checks it separately.
 ok(observed>=0&&observed<=(a.arm===0?r.Fhi:r.Ghi),"observed upper bound");
 if(a.arm===0)ok(observed>=r.Flo,"forward lower bound");
 s.A+=a.price+observed;s.L+=a.arm===0?observed:r.Flo;
 if(a.full){ok(!s.full,"repeat full");s.full=true;s.fullAt=s.n+1}
 for(const j of a.buy){ok(!s.owned.has(j),"repeat coordinate");s.owned.add(j);s.lazyBuys++}
 s.control+=a.ops+6+2*a.buy.length+Number(a.full);s.n++;s.rent+=Number(a.arm===0);
 ok(s.q*s.A<=(s.q+s.p)*s.L,"spending invariant");
 return s;
}
let seed=35061207;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>8};
function indices(d,k){const a=Array.from({length:d},(_,i)=>i);for(let i=0;i<k;i++){const j=i+rng()%(d-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
const supports=new Map();let reconstruct=0;
for(const d of [8,32,128,512,1024])for(const family of ["zero","sparse","quarter","dense"]){
 if(d===1024&&family!=="dense"&&family!=="sparse")continue;
 const k=family==="zero"?0:family==="sparse"?Math.max(1,d/16):family==="quarter"?d/4:d;
 for(const j of indices(d,k)){rng();rng()}
 const qcount=d===1024?8:16;
 for(const pattern of ["dense","fresh_sparse","reused_sparse"]){
  const fixed=indices(d,Math.max(1,d/16));
  for(let q=0;q<qcount;q++){
   const js=pattern==="dense"?Array.from({length:d},(_,i)=>i):pattern==="fresh_sparse"?indices(d,Math.max(1,d/16)):fixed;
   for(const j of js){rng();rng()}
   supports.set(`${d}:${family}:${pattern}:${q}`,js.slice().sort((a,b)=>a-b));reconstruct++;
  }
 }
}
const policies=[];for(const [p,q] of [[0,1],[1,10],[1,4],[1,2]])for(const policy of ["opportunistic","patient"])policies.push({p,q,policy,id:`${p}/${q}:${policy}`});
let checks=0;const batches=[];
for(const t of traces){
 const [dStr,family]=t.id.split(":"),d=Number(dStr),H=t.H,k=(t.coordinateCost-1)/(1+2*H);
 ok(d===t.d&&Number.isInteger(k),"kernel count");
 const requests=t.events.map(e=>{
  const J=supports.get(`${d}:${family}:${e[0]}`),Flo=forwardLower(d,k,e[1],H);
  ok(J&&J.length===e[1],"support length");ok(Flo<=e[4]&&e[4]<=e[2]&&e[5]<=e[3],"certified cost quotes");checks+=2;
  return {J,Flo,Fhi:e[2],Ghi:e[3],actualF:e[4],actualG:e[5]};
 });
 const arms=[];
 for(const policy of policies){
  const s=init(d,t.coordinateCost,t.B,policy.p,policy.q,policy.policy);
  let trueF=0,common=d+4*k;const rows=[],events=[];
  for(let i=0;i<requests.length;i++){
   const {actualF,actualG,...r}=requests[i];const a=decide(s,r);
   const obs=a.arm===0?actualF:actualG;
   settle(s,a,obs,r);trueF+=actualF;common+=d+4*r.J.length;
   ok(s.L<=trueF&&s.q*s.A<=(s.q+s.p)*trueF,"actual prefix bound");checks+=2;
   events.push([a.arm,a.price,a.buy.length,Number(a.full),obs,s.A,s.L,trueF,s.control]);
   if([1,2,4,8,12,16].includes(i+1)||i===requests.length-1){
    const old=t.prefix.find(x=>x.queries===i+1);ok(old&&old.common===common&&old.fixed[0]===trueF+common,"parent prefix forward");
    const re=init(d,t.coordinateCost,t.B,policy.p,policy.q,policy.policy);for(let j=0;j<=i;j++){const {actualF,actualG,...r}=requests[j];const a=decide(re,r);settle(re,a,a.arm===0?actualF:actualG,r)}
    ok(re.A===s.A&&re.L===s.L&&re.control===s.control&&re.fullAt===s.fullAt&&re.lazyBuys===s.lazyBuys,"prefix replay");checks+=2;
    rows.push([i+1,s.A,trueF,s.L,s.control,common,s.A+s.control+common,old.fixed[0],Math.min(...old.fixed),old.actual[0],old.actual[1],s.lazyBuys,s.fullAt,s.rent]);
   }
  }
  arms.push({policy:policy.id,rows,events});
 }
 batches.push({id:t.id,kind:t.kind,H,d,B:t.B,coordinateCost:t.coordinateCost,arms});
}
// Independent abstract controls, with service uncertainties and cheaper-forward queries.
let stressSeed=371206;const rand=n=>{stressSeed=(Math.imul(stressSeed,1664525)+1013904223)>>>0;return(stressSeed>>>8)%n};
let abstractChecks=0,worstRatio=0;const abstract=[];
for(let i=0;i<1000;i++){
 const d=1+rand(8),c=rand(30),B=rand(100),n=1+rand(30),requests=[];
 for(let j=0;j<n;j++){const J=Array.from({length:d},(_,k)=>k).filter(()=>rand(2));if(!J.length)J.push(rand(d));const actualF=1+rand(100),actualG=rand(100);requests.push({J,Flo:rand(actualF+1),Fhi:actualF+rand(50),Ghi:actualG+rand(50),actualF,actualG})}
 for(const p of policies){const s=init(d,c,B,p.p,p.q,p.policy);let base=0;for(const {actualF,actualG,...r} of requests){const a=decide(s,r);settle(s,a,a.arm===0?actualF:actualG,r);base+=actualF;ok(s.L<=base&&s.q*s.A<=(s.q+s.p)*base,"abstract cap");abstractChecks++;worstRatio=Math.max(worstRatio,s.A/base)}}
}
for(const p of policies){
 const s=init(1,9,9,p.p,p.q,p.policy),r={J:[0],Flo:10,Fhi:10,Ghi:2};let firstBuy=0;
 for(let i=0;i<100;i++){const a=decide(s,r);settle(s,a,a.arm===0?10:2,r);if(a.price&&!firstBuy)firstBuy=i+1}
 if(p.p===0)ok(!firstBuy&&s.A===1000,"zero-slack obstruction");
 abstract.push({policy:p.id,firstBuy,total:s.A,baseline:1000,controller:s.control});
}
const stats=[];
for(const kind of ["frozen","derived_shift"])for(const H of [1,4,16])for(const n of [1,2,4,8,12,16]){
 const eligible=batches.filter(b=>b.kind===kind&&b.H===H&&b.arms[0].rows.some(r=>r[0]===n));if(!eligible.length)continue;
 for(const p of policies){const rows=eligible.map(b=>b.arms.find(a=>a.policy===p.id).rows.find(r=>r[0]===n)),base=rows.reduce((s,r)=>s+r[7],0),actual=rows.reduce((s,r)=>s+r[6],0),core=rows.reduce((s,r)=>s+r[1],0),coreBase=rows.reduce((s,r)=>s+r[2],0);
  stats.push({kind,H,n,policy:p.id,batches:rows.length,wins:rows.filter(r=>r[6]<r[7]).length,aggregateRatio:actual/base,coreRatio:core/coreBase,worstCoreRatio:Math.max(...rows.map(r=>r[1]/r[2])),worstTotalRatio:Math.max(...rows.map(r=>r[6]/r[7])),worstVsFixed:Math.max(...rows.map(r=>r[6]/r[8])),controller:rows.reduce((s,r)=>s+r[4],0),partialParentRatio:rows.reduce((s,r)=>s+r[10],0)/base,fullPurchases:rows.filter(r=>r[12]>0).length,coordinatePurchases:rows.reduce((s,r)=>s+r[11],0)})
 }
}
return {schema:"ix37-spending-capped-adjoint-v1",scope:"Synthetic IX36 trace replay and abstract online service controls. No measured runtime or QPU use.",qpu_seconds:0,summary:{reconstructedQueries:reconstruct,streams:traces.length,policies:policies.length,policyRuns:batches.length*policies.length,checks,abstractChecks,worstAbstractCoreRatio:worstRatio},abstract,policies,columns:{rows:["queries","coreSpend","counterfactualForwardCore","certifiedForwardLower","controllerOperations","common","totalSpend","totalForward","bestFixed","ix36Eager","ix36Partial","coordinatePurchases","fullAt","forwardQueries"],events:["arm","purchaseCost","newCoordinateCount","fullPurchase","observedService","coreSpend","certifiedForwardLower","counterfactualForwardCore","controllerOperations"],arms:{"0":"forward","1":"full","2":"partial"}},stats,batches};
}
const fs=require("node:fs"),path=require("node:path");const load=p=>JSON.parse(fs.readFileSync(path.join(__dirname,p),"utf8"));const ts=Array.from({length:9},(_,i)=>load("../ix36_online_adjoint/traces/part"+i+".json")).flat();const r=study(ts);const chunks=Array.from({length:18},(_,i)=>r.batches.slice(15*i,15*(i+1)));delete r.batches;if(process.argv.includes("--check")){if(JSON.stringify(r)!==JSON.stringify(load("results.json")))throw Error("summary mismatch");for(let i=0;i<chunks.length;i++)if(JSON.stringify(chunks[i])!==JSON.stringify(load("traces/part"+i+".json")))throw Error("trace mismatch "+i)}console.log(JSON.stringify({summary:r.summary,abstract:r.abstract,primary:r.stats.filter(x=>x.n===8&&x.policy==="1/4:patient")},null,2));
