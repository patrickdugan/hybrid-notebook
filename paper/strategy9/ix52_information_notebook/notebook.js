"use strict";
// IX-52: generic certified cost notebook. Abstract integer charges only.
const modes=["ix51","fresh","remember","remember-all"];
const configs=[{"p":4,"q":16,"e":1,"g":4},{"p":4,"q":16,"e":2,"g":8},{"p":16,"q":16,"e":1,"g":8}];
function assert(x,m){if(!x)throw Error(m)}

function safe(x){assert(Number.isSafeInteger(x),"integer overflow");return x}

function valid(b){assert(Array.isArray(b)&&b.length===4&&b.every(x=>Number.isSafeInteger(x)&&x>=0)&&b[0]<=b[1]&&b[2]<=b[3],"invalid box");return b}

function rent(b){return [Math.max(0,b[0]-b[3]),Math.max(0,b[1]-b[2])]}

function intersect(a,b){const z=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];return z[0]<=z[1]&&z[2]<=z[3]?z:null}

function same(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i])}

function point(b){return b[0]===b[1]&&b[2]===b[3]}

function transport(b,d,t){const f=safe(d[0]*t),g=safe(d[1]*t);return [Math.max(0,b[0]-f),safe(b[1]+f),Math.max(0,b[2]-g),safe(b[3]+g)]}

function decide(s,b,bh,c){const [l]=rent(b);if(s.bought)return l>0?"cache":"forward";return l>0&&safe(s.R+l)>=bh&&safe(c.q*bh)<=safe(safe(c.q*l)+safe((c.p-c.e)*safe(s.L+b[0])))?"buy":"forward"}

function gated(s,b,bh,c){return decide(s,b,bh,c)==="forward"&&(!s.bought||decide(s,[b[1],b[1],b[2],b[2]],bh,c)==="cache")}

function eligible(s,b,m,bl,c){const [l]=rent(b);return safe(c.q*safe(s.H+m))<=safe(c.e*safe(s.L+b[0]))&&safe(c.q*safe(s.H+m))<=safe(c.g*Math.min(bl,safe(s.R+l)))}

function run(build,events,c,opt){
 const [bl,bh]=build,{mode,capacity=32,maxAge=1000000}=opt;
 assert(modes.includes(mode)&&[bl,bh,c.p,c.q,c.e,c.g,capacity,maxAge].every(x=>Number.isSafeInteger(x)&&x>=0)&&bl<=bh&&c.p>c.e&&c.q>0,"invalid config");
 const persistent=mode==="remember"||mode==="remember-all",records=new Map(),out=[];
 let s={L:0,R:0,H:0,S:0,W:0,bought:false};
 for(let i=0;i<events.length;i++){
  const z=events[i],coarse=valid(z.box);
  assert(typeof z.key==="string"&&z.key.length>0&&Array.isArray(z.drift)&&z.drift.length===2&&z.drift.every(x=>Number.isSafeInteger(x)&&x>=0),"invalid descriptor");
  const fee=z.fee;assert(Number.isSafeInteger(fee)&&fee>=0,"invalid transfer fee");
  let b=coarse,reuse=false,probe=false,transferCost=0,probeCost=0,recordAge=null,expired=false,evicted=false,conflict=false,hit=false;
  if(persistent&&records.has(z.key)){
   const rec=records.get(z.key);recordAge=i-rec.i;
   if(!same(rec.drift,z.drift)||recordAge>maxAge){records.delete(z.key);expired=true}
   else{
    hit=true;
    const candidate=intersect(coarse,transport(rec.box,rec.drift,recordAge));
    if(!candidate){records.delete(z.key);conflict=true}
    else if(!same(candidate,coarse)&&(mode==="remember-all"||gated(s,coarse,bh,c))&&eligible(s,coarse,fee,bl,c)){
     b=candidate;reuse=true;transferCost=fee;s.H=safe(s.H+fee);
     // Refresh LRU position, never the measurement's origin age.
     records.delete(z.key);records.set(z.key,rec);
    }
   }
  }
  if(z.offer){
   const m=z.offer.upper;assert(Number.isSafeInteger(m)&&m>=0,"invalid measurement quote");
   if((mode==="ix51"||!point(b))&&gated(s,b,bh,c)&&eligible(s,b,m,bl,c)){
    const fresh=valid(z.offer.reveal()),refined=intersect(b,fresh);
    assert(same(intersect(coarse,fresh)||[],fresh)&&refined!==null,"fresh measurement inconsistent");
    b=refined;probe=true;probeCost=m;s.H=safe(s.H+m);
    if(persistent&&capacity>0){
     // Retain the intersection at the actual fresh measurement time.
     records.delete(z.key);records.set(z.key,{box:b.slice(),drift:z.drift.slice(),i});
     if(records.size>capacity){records.delete(records.keys().next().value);evicted=true}
    }
   }
  }
  const [l,u]=rent(b),action=decide(s,b,bh,c);
  s={L:safe(s.L+b[0]),R:safe(s.R+l),H:s.H,S:safe(s.S+(action==="forward"?0:l)),W:safe(s.W+u-l),bought:s.bought||action==="buy"};
  assert(safe(c.q*s.H)<=safe(c.e*s.L)&&safe(c.q*s.H)<=safe(c.g*Math.min(bl,s.R)),"measurement reserves");
  assert(safe(c.q*((s.bought?bh:0)-s.S))<=safe((c.p-c.e)*s.L),"build reserve");
  out.push({action,box:b.slice(),l,u,probe,reuse,probeCost,transferCost,recordAge,expired,evicted,conflict,hit,entries:records.size,...s});
 }
 return out;
}

function observed(events,calls){return events.map((z,i)=>({box:z.box,key:z.key,drift:z.drift,fee:z.fee,...(z.refine?{offer:{upper:z.m,reveal:()=>{if(calls)calls.push(i);return z.refine}}}:{})}))}

function contains(b,F,G){return b[0]<=F&&F<=b[1]&&b[2]<=G&&G<=b[3]}

function contract(events){
 const last=new Map();let checks=0;
 for(let i=0;i<events.length;i++){const z=events[i],old=last.get(z.key);assert(contains(z.box,z.F,z.G),"coarse truth");checks++;
  if(z.refine){assert(contains(z.refine,z.F,z.G),"fresh truth");checks++}
  if(old){assert(same(z.drift,old.drift),"descriptor drift changed");assert(Math.abs(z.F-old.F)<=z.drift[0]*(i-old.i)&&Math.abs(z.G-old.G)<=z.drift[1]*(i-old.i),"transfer contract violated");checks+=2}
  last.set(z.key,{...z,i});
 }
 return checks;
}

function score(B,build,events,c,opt){
 const checksContract=contract(events),calls=[],a=run(build,observed(events,calls),c,opt),[bl,bh]=build,d=c.p-c.e,k=Math.max(d,c.q);
 const v={paid:0,forward:0,base:0,opt:0,buys:0,oneBatchBuys:0,probes:0,reuses:0,probeCost:0,transferCost:0,hits:0,expired:0,evicted:0,conflicts:0,peakEntries:0,width:0,checks:checksContract,relativeChecks:0,firstBuy:-1};
 const ok=(x,m)=>{assert(x,m);v.checks++};ok(bl<=B&&B<=bh,"build truth");
 let R=0,P=0,relative=bh<=2*bl;const prefixes=[];
 for(let i=0;i<a.length;i++){
  const x=a[i],z=events[i],{F,G}=z,r=Math.max(0,F-G);
  ok(contains(x.box,F,G)&&x.l<=r&&r<=x.u,"transferred truth");
  ok(x.entries<=(opt.capacity??32),"entry capacity");
  ok(!x.conflict,"valid contract produced conflict");
  if(x.probe){ok(z.h>=0&&z.h<=x.probeCost,"probe charge");v.probes++;v.probeCost+=z.h;P+=z.h}
  if(x.reuse){ok(z.fee===x.transferCost,"transfer charge");v.reuses++;v.transferCost+=x.transferCost;P+=x.transferCost}
  if(x.action==="buy"){ok(v.buys===0,"duplicate buy");v.buys++;v.firstBuy=i;v.paid+=B+G}
  else if(x.action==="cache"){ok(v.buys===1,"cache ownership");v.paid+=G}
  else v.paid+=F;
  v.paid+=(x.probe?z.h:0)+x.transferCost;
  v.forward+=F;v.base+=Math.min(F,G);R+=r;const O=Math.min(B,R),E=v.paid-v.base;v.opt=v.base+O;
  ok(c.q*v.paid<=(c.q+c.p)*v.forward,"true prefix cap");
  ok(E>=O,"offline lower");
  ok(d*(E-x.W-P)<=(d+k)*O+k*(bh-B),"IX50 additive bound");
  ok(c.q*P<=c.g*O,"total information budget");
  ok(v.paid-v.forward<=x.H+(x.bought?bh:0)-x.S,"ledger certificate");
  relative=relative&&x.u<=2*x.l;if(relative){ok(d*c.q*E<=((d+4*k)*c.q+c.g*d)*O,"relative bound");v.relativeChecks++}
  v.hits+=+x.hit;v.expired+=+x.expired;v.evicted+=+x.evicted;v.conflicts+=+x.conflict;v.peakEntries=Math.max(v.peakEntries,x.entries);v.width=x.W;
  prefixes.push(v.paid);
 }
 ok(JSON.stringify(calls)===JSON.stringify(a.flatMap((x,i)=>x.probe?[i]:[])),"probe callbacks");
 if(events.length===1)v.oneBatchBuys=v.buys;
 return {v,rows:a,prefixes};
}

function fixture(F,G,w,key,drift,m,fee=0,quality="exact"){
 const b=[Math.max(0,F-w),F+w,Math.max(0,G-w),G+w];
 const refine=quality==="none"?b:quality==="half"?[Math.max(0,F-Math.floor(w/2)),F+Math.floor(w/2),Math.max(0,G-Math.floor(w/2)),G+Math.floor(w/2)]:[F,F,G,G];
 return {F,G,box:b,refine,key,drift,m,h:m,fee};
}

function audit(parentRun){
 const byMode=modes.map(mode=>({mode,streams:0,prefixes:0,checks:0,relativeChecks:0,probes:0,reuses:0}));
 let parentChecks=0,amortizationChecks=0,arrivalChecks=0,prefixDominanceChecks=0,causalChecks=0,mutationChecks=0;
 function add(B,build,events,c,opt,exact){
  const scores=modes.map((mode,i)=>{const x=score(B,build,events,c,{...opt,mode}),r=byMode[i];r.streams++;r.prefixes+=events.length;for(const key of ["checks","relativeChecks","probes","reuses"])r[key]+=x.v[key];return x});
  const old=parentRun(build,observed(events),c,"service-gated");
  for(let i=0;i<old.length;i++)for(const key of ["action","probe","L","R","H","S","W","l","u","bought"]){assert(old[i][key]===scores[0].rows[i][key],"IX51 replay mismatch");parentChecks++}
  if(exact){
   const n=new Set(events.map(x=>x.key)).size;
   for(const i of [2,3]){
    const r=scores[i].v;assert(r.probes<=n,"amortized probe count");amortizationChecks++;
   }
   // Free exact transport, no eviction. Compare to IX51 and skip-point fresh.
   for(const i of [2,3]){
    const x=scores[i],y=scores[0];
    assert(y.v.firstBuy<0||x.v.firstBuy>=0&&x.v.firstBuy<=y.v.firstBuy,"acquisition later");arrivalChecks++;
    if(x.v.firstBuy===y.v.firstBuy){for(let j=0;j<x.prefixes.length;j++){assert(x.prefixes[j]<=y.prefixes[j],"equal-buy prefix dominance");prefixDominanceChecks++}}
   }
  }
  const n=Math.min(1+events.length%7,events.length);
  for(let i=0;i<modes.length;i++){const short=run(build,observed(events.slice(0,n)),c,{...opt,mode:modes[i]});assert(JSON.stringify(short)===JSON.stringify(scores[i].rows.slice(0,n)),"noncausal prefix");causalChecks++}
 }
 const alphabet=[{F:0,G:0},{F:4,G:0},{F:7,G:2},{F:2,G:7}];
 // Enumerate two exact stationary classes, all four-batch class schedules.
 for(const B of [0,1,4,9,16])for(const w of [0,2,5])for(const a of alphabet)for(const b of alphabet)for(let n=0;n<16;n++){
  const events=Array.from({length:4},(_,i)=>{const j=(n>>i)&1,x=j?b:a;return fixture(x.F,x.G,w,String(j),[0,0],1,0)});
  add(B,[B,B],events,configs[0],{capacity:2,maxAge:8},true);
 }
 let seed=5261207;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let j=0;j<480;j++){
  const B=rng(129),bw=rng(25),drift=[rng(5),rng(5)],classes=Array.from({length:1+rng(5)},()=>({F:rng(129),G:rng(129)}));
  const events=Array.from({length:24},()=>{const id=rng(classes.length),x=classes[id];x.F=Math.max(0,x.F+rng(2*drift[0]+1)-drift[0]);x.G=Math.max(0,x.G+rng(2*drift[1]+1)-drift[1]);return fixture(x.F,x.G,rng(49),String(id),drift,rng(5),rng(3),["exact","half","none"][rng(3)])});
  add(B,[Math.max(0,B-bw),B+bw],events,configs[j%configs.length],{capacity:rng(6),maxAge:rng(12)},false);
 }
 // Explicit stationary reuse and reset: independent runs never share records.
 const z=Array.from({length:32},()=>fixture(32,2,8,"A",[0,0],1,0));
 const base=score(100,[100,100],z,configs[0],{mode:"ix51"}),memo=score(100,[100,100],z,configs[0],{mode:"remember",capacity:1});
 assert(base.v.probes>1&&memo.v.probes===1&&memo.v.reuses>0&&base.v.firstBuy===memo.v.firstBuy&&memo.v.paid<base.v.paid,"nontrivial stationary reuse witness");mutationChecks++;
 const another=run([100,100],observed([fixture(2,32,15,"A",[0,0],1,0)]),configs[0],{mode:"remember",capacity:1});
 assert(!another[0].hit&&!another[0].reuse,"epoch reset");mutationChecks++;
 // LRU and expiry checks on separately controlled streams.
 const alt=Array.from({length:8},(_,i)=>fixture(20,1,4,String(i%2),[0,0],0,0));
 const lr=score(200,[200,200],alt,configs[0],{mode:"remember",capacity:1,maxAge:100});
 assert(lr.v.evicted>0&&lr.v.reuses===0,"capacity witness");mutationChecks++;
 const ttl=score(200,[200,200],alt,configs[0],{mode:"remember",capacity:2,maxAge:1});
 assert(ttl.v.expired>0&&ttl.v.reuses===0,"expiration witness");mutationChecks++;
 // Deliberate invalid transfer contract: overlap cannot certify unseen truth.
 const invalid=[fixture(100,0,0,"A",[0,0],0),fixture(0,100,100,"A",[0,0],0)];
 // Use a first broad box to force a stored exact measurement before buying.
 invalid[0]=fixture(100,0,10,"A",[0,0],0);invalid[1].box=[0,100,0,100];delete invalid[1].refine;
 const stale=run([120,120],observed(invalid),configs[0],{mode:"remember",capacity:1});
 assert(stale[0].probe&&stale[1].reuse&&!contains(stale[1].box,0,100),"stale overlap witness");mutationChecks++;
 const stalePaid=100+120+100,staleForward=100;
 assert(stale[0].action==="forward"&&stale[1].action==="buy"&&4*stalePaid>5*staleForward,"stale transfer violates actual cap");mutationChecks++;
 const disjoint=run([120,120],observed([invalid[0],{...invalid[1],box:[0,0,100,100]}]),configs[0],{mode:"remember",capacity:1});
 assert(disjoint[1].conflict&&!disjoint[1].reuse&&disjoint[1].action==="forward","disjoint record invalidation");mutationChecks++;
 let rejected=false;try{contract(invalid)}catch{rejected=true}assert(rejected,"invalid class contract not flagged by independent audit");mutationChecks++;
 const pick=x=>({paid:x.v.paid,buys:x.v.buys,firstBuy:x.v.firstBuy,probes:x.v.probes,reuses:x.v.reuses,probeCost:x.v.probeCost,transferCost:x.v.transferCost,width:x.v.width});
 return {schema:"ix52-notebook-audit-v1",byMode,streams:byMode.reduce((s,x)=>s+x.streams,0),prefixes:byMode.reduce((s,x)=>s+x.prefixes,0),policyChecks:byMode.reduce((s,x)=>s+x.checks,0),relativeChecks:byMode.reduce((s,x)=>s+x.relativeChecks,0),parentChecks,amortizationChecks,arrivalChecks,prefixDominanceChecks,causalChecks,mutationChecks,witnesses:{stationary:{baseline:pick(base),memo:pick(memo)},capacity:pick(lr),expiration:pick(ttl),stale:{true:[0,100],transported:stale[1].box,action:stale[1].action,conflict:stale[1].conflict,actualPaid:stalePaid,actualForward:staleForward,cap:125,disjointRejected:disjoint[1].conflict}}};
}

function replay(cases,solve,parentReplay){
 const fields=["paid","forward","base","opt","buys","oneBatchBuys","probes","reuses","probeCost","transferCost","hits","expired","evicted","conflicts","width"];
 const arms=[];
 for(const w of [10,25,50,100])for(const mode of modes)for(const fee of (mode.startsWith("remember")?[0,1,5]:[0]))arms.push({mode,w,fee,cost:1,quality:"exact",capacity:32,primary:fee===0||fee===1});
 for(const w of [25,50])for(const mode of modes)for(const quality of ["half","none"])arms.push({mode,w,fee:mode.startsWith("remember")?1:0,cost:1,quality,capacity:32,primary:false});
 const interval=(x,w)=>[Math.floor(x*(100-w)/100),Math.ceil(x*(100+w)/100)];
 const rows=[];let epochs=0,batches=0,classChecks=0;
 for(const s of cases){
  const events=solve(s,"rent",()=>0,true).model,eps=[];
  for(const x of events){if(x.reset)eps.push({B:x.B,events:[]});const ep=eps.at(-1);assert(ep.B===x.B,"build drift");ep.events.push(x)}
  epochs+=eps.length;batches+=events.length;
  // IX48 generator: fixed support counts within an exact operator epoch.
  // Shape and batch width are observable class descriptors, not true F/G.
  for(const ep of eps){const {F,G}=ep.events[0];for(const x of ep.events){assert(x.F===F&&x.G===G,"IX48 declared stationary quote class violated");classChecks++}}
  const results=arms.map(a=>{
   const v=Object.fromEntries(fields.map(k=>[k,0]));v.peakEntries=0;
   for(const {B,events} of eps){
    const build=interval(B,a.w),z=events.map(({F,G})=>{const b=[...interval(F,a.w),...interval(G,a.w)],refine=a.quality==="none"?b:a.quality==="half"?[...interval(F,a.w/2),...interval(G,a.w/2)]:[F,F,G,G];const m=Math.ceil(F*a.cost/100);return {F,G,box:b,refine,m,h:m,key:s.shape+":"+s.B,drift:[0,0],fee:Math.ceil(F*a.fee/1000)}});
    const x=score(B,build,z,configs[0],a).v;for(const key of fields)v[key]+=x[key];v.peakEntries=Math.max(v.peakEntries,x.peakEntries);
   }return v;
  });
  rows.push({case:s,epochs:eps.length,batches:events.length,results});
 }
 const aggregates=arms.map((a,i)=>({...a,...Object.fromEntries(fields.map(k=>[k,rows.reduce((s,x)=>s+x.results[i][k],0)])),peakEntries:Math.max(...rows.map(x=>x.results[i].peakEntries))}));
 let parentChecks=0;
 for(const a of aggregates.filter(x=>x.mode==="ix51"&&x.quality==="exact")){
  const p=parentReplay.aggregates.find(x=>x.primary&&x.mode==="service-gated"&&x.w===a.w);
  for(const key of ["paid","forward","base","opt","buys","oneBatchBuys","probes","probeCost"]){assert(a[key]===p[key],"IX51 aggregate drift");parentChecks++}
 }
 return {schema:"ix52-notebook-replay-v1",cases:rows.length,epochs,batches,classChecks,parentChecks,armCount:arms.length,aggregates,rows};
}
module.exports={run,score,contract,audit,replay,transport,intersect};
if(require.main===module){if(process.argv[2]==="replay"){const {cases,solve}=require("../ix48_lifetime_admission/lifetime");console.log(JSON.stringify(replay(cases,solve,require("../ix51_decision_probes/replay.json"))))}else console.log(JSON.stringify(audit(require("../ix51_decision_probes/decision").run)))}
