"use strict";
// IX53 generic feature-metric certificates; exact integer model.
const modes=["fresh","same","nearest","envelope","packing"];
const cfg={"p":4,"q":16,"e":1,"g":4};
function assert(x,m){if(!x)throw Error(m)}

function safe(x){assert(Number.isSafeInteger(x),"unsafe integer");return x}

function valid(b){assert(Array.isArray(b)&&b.length===4&&b.every(x=>Number.isSafeInteger(x)&&x>=0)&&b[0]<=b[1]&&b[2]<=b[3],"invalid box");return b}

function same(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i])}

function contains(b,F,G){return b[0]<=F&&F<=b[1]&&b[2]<=G&&G<=b[3]}

function intersect(a,b){const z=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];return z[0]<=z[1]&&z[2]<=z[3]?z:null}

function rent(b){return [Math.max(0,b[0]-b[3]),Math.max(0,b[1]-b[2])]}

function metric(x,i,y,j,M){assert(x.length===y.length,"dimension mismatch");return safe(x.reduce((s,v,k)=>safe(s+Math.abs(v-y[k])),0)+safe(M.time*Math.abs(i-j)))}

function lift(b,d,M){const f=safe(M.F*d),g=safe(M.G*d);return [Math.max(0,b[0]-f),safe(b[1]+f),Math.max(0,b[2]-g),safe(b[3]+g)]}

function decide(s,b,bh,c){const l=rent(b)[0];if(s.bought)return l>0?"cache":"forward";return l>0&&safe(s.R+l)>=bh&&safe(c.q*bh)<=safe(safe(c.q*l)+safe((c.p-c.e)*safe(s.L+b[0])))?"buy":"forward"}

function gated(s,b,bh,c){return decide(s,b,bh,c)==="forward"&&(!s.bought||decide(s,[b[1],b[1],b[2],b[2]],bh,c)==="cache")}

function eligible(s,b,m,bl,c){const [l]=rent(b);return safe(c.q*safe(s.H+m))<=safe(c.e*safe(s.L+b[0]))&&safe(c.q*safe(s.H+m))<=safe(c.g*Math.min(bl,safe(s.R+l)))}

function narrowEnough(b,M,r){return b[1]-b[0]<=safe(2*M.F*r)&&b[3]-b[2]<=safe(2*M.G*r)}

function run(build,events,c,opt){
 const [bl,bh]=build,{mode,M,capacity=64,maxAge=1000000,radius=0,fanout=4}=opt;
 assert(modes.includes(mode)&&[bl,bh,c.p,c.q,c.e,c.g,M.F,M.G,M.time,capacity,maxAge,radius,fanout].every(x=>Number.isSafeInteger(x)&&x>=0)&&bl<=bh&&c.p>c.e&&c.q>0,"bad configuration");
 let records=[],s={L:0,R:0,H:0,S:0,W:0,bought:false};const rows=[];
 for(let i=0;i<events.length;i++){
  const ev=events[i],coarse=valid(ev.box);
  assert(Array.isArray(ev.x)&&ev.x.length>0&&ev.x.every(x=>Number.isSafeInteger(x)&&x>=0)&&Number.isSafeInteger(ev.fee)&&ev.fee>=0,"bad observation");
  if(i)assert(ev.x.length===events[0].x.length,"feature dimension drift");
  const n=records.length;records=records.filter(r=>i-r.i<=maxAge);const expired=n-records.length;
  let b=coarse,reads=0,transferCost=0,probeCost=0,probe=false,tightened=0,crossReads=0,crossTightened=0,conflict=false,evicted=0,skippedWidth=false;
  const sources=[];
  if(mode!=="fresh"&&gated(s,b,bh,c)){
   const candidates=records.filter(r=>mode!=="same"||same(r.x,ev.x)).map(r=>({r,d:metric(ev.x,i,r.x,r.i,M)})).sort((a,b)=>a.d-b.d||b.r.i-a.r.i);
   const limit=mode==="envelope"?fanout:mode==="packing"?1:1;
   // Every inspected certificate is charged, even if it fails to narrow.
   for(const {r,d} of candidates.slice(0,limit)){
    if(!eligible(s,b,ev.fee,bl,c))break;
    s.H=safe(s.H+ev.fee);reads++;transferCost=safe(transferCost+ev.fee);
    const cross=!same(r.x,ev.x);crossReads+=+cross;sources.push({i:r.i,d,cross});
    const next=intersect(b,lift(r.box,d,M));
    if(next===null){
     // Observable inconsistency: discard all records, retain charges,
     // revert this batch to coarse. No assertion about previous prefixes.
     records=[];b=coarse;conflict=true;break;
    }
    if(!same(b,next)){tightened++;crossTightened+=+cross;b=next}
   }
  }
  if(ev.offer){
   const m=ev.offer.upper;assert(Number.isSafeInteger(m)&&m>=0,"bad probe quote");
   const enough=mode==="packing"?narrowEnough(b,M,radius):b[0]===b[1]&&b[2]===b[3];
   if(gated(s,b,bh,c)&&eligible(s,b,m,bl,c)){
    if(enough)skippedWidth=true;
    else{
     const fresh=valid(ev.offer.reveal()),z=intersect(b,fresh);assert(same(intersect(coarse,fresh)||[],fresh)&&z!==null,"inconsistent probe");
     b=z;probe=true;probeCost=m;s.H=safe(s.H+m);
     if(mode!=="fresh"&&capacity>0){
      // A new actual measurement is the only source of a new anchor.
      records.push({x:ev.x.slice(),i,box:b.slice()});
      if(records.length>capacity){records.shift();evicted++}
     }
    }
   }
  }
  const [l,u]=rent(b),action=decide(s,b,bh,c);
  s={L:safe(s.L+b[0]),R:safe(s.R+l),H:s.H,S:safe(s.S+(action==="forward"?0:l)),W:safe(s.W+u-l),bought:s.bought||action==="buy"};
  // Conflict recovery can invalidate a budget authorized by another invalid
  // anchor earlier in this batch. Fail closed rather than emit a certificate.
  assert(safe(c.q*s.H)<=safe(c.e*s.L)&&safe(c.q*s.H)<=safe(c.g*Math.min(bl,s.R)),"information reserves");
  assert(safe(c.q*((s.bought?bh:0)-s.S))<=safe((c.p-c.e)*s.L),"build reserve");
  rows.push({action,box:b.slice(),l,u,reads,crossReads,tightened,crossTightened,probe,probeCost,transferCost,expired,evicted,conflict,skippedWidth,sources,entries:records.length,...s});
 }
 return rows;
}

function observed(events,calls){return events.map((z,i)=>({x:z.x,box:z.box,fee:z.fee,...(z.refine?{offer:{upper:z.m,reveal:()=>{if(calls)calls.push(i);return z.refine}}}:{})}))}

function contract(events,M){
 let checks=0;
 for(let i=0;i<events.length;i++){
  const z=events[i];assert(contains(z.box,z.F,z.G),"coarse truth");checks++;
  if(z.refine){assert(contains(z.refine,z.F,z.G),"fresh truth");checks++}
  for(let j=0;j<i;j++){
   const y=events[j],d=metric(z.x,i,y.x,j,M);assert(Math.abs(z.F-y.F)<=M.F*d&&Math.abs(z.G-y.G)<=M.G*d,"metric contract violated");checks+=2;
  }
 }
 return checks;
}

function score(B,build,events,c,opt){
 const {M}=opt,checks=contract(events,M),calls=[],a=run(build,observed(events,calls),c,opt),[bl,bh]=build,d=c.p-c.e,k=Math.max(d,c.q);
 const v={paid:0,forward:0,base:0,opt:0,buys:0,oneBatchBuys:0,probes:0,reads:0,crossReads:0,tightened:0,crossTightened:0,probeCost:0,transferCost:0,width:0,expired:0,evicted:0,peakEntries:0,skippedWidth:0,checks,relativeChecks:0,firstBuy:-1};
 const ok=(x,m)=>{assert(x,m);v.checks++};ok(bl<=B&&B<=bh,"build truth");
 let R=0,P=0,relative=bh<=2*bl;const prefixes=[];
 for(let i=0;i<a.length;i++){
  const x=a[i],z=events[i],r=Math.max(0,z.F-z.G);
  ok(contains(x.box,z.F,z.G)&&x.l<=r&&r<=x.u,"retained truth");
  ok(!x.conflict&&x.entries<=(opt.capacity??64),"record contract");
  ok(x.reads===x.sources.length&&x.transferCost===x.reads*z.fee,"all inspection charges");
  for(const source of x.sources)ok(source.i<i&&source.d===metric(z.x,i,events[source.i].x,source.i,M),"causal source distance");
  if(x.probe){ok(z.h>=0&&z.h<=x.probeCost,"probe charge");v.probes++;v.probeCost+=z.h;P+=z.h}
  v.transferCost+=x.transferCost;P+=x.transferCost;
  if(x.action==="buy"){ok(v.buys===0,"duplicate buy");v.buys++;v.firstBuy=i;v.paid+=B+z.G}
  else if(x.action==="cache"){ok(v.buys===1,"cache ownership");v.paid+=z.G}
  else v.paid+=z.F;
  v.paid+=(x.probe?z.h:0)+x.transferCost;v.forward+=z.F;v.base+=Math.min(z.F,z.G);R+=r;
  const O=Math.min(B,R),E=v.paid-v.base;v.opt=v.base+O;
  ok(c.q*v.paid<=(c.q+c.p)*v.forward,"actual prefix cap");
  ok(E>=O,"offline lower");
  ok(d*(E-x.W-P)<=(d+k)*O+k*(bh-B),"IX50 additive bound");
  ok(c.q*P<=c.g*O,"charged information budget");
  ok(v.paid-v.forward<=x.H+(x.bought?bh:0)-x.S,"actual ledger certificate");
  relative=relative&&x.u<=2*x.l;if(relative){ok(d*c.q*E<=((d+4*k)*c.q+c.g*d)*O,"relative bound");v.relativeChecks++}
  for(const key of ["reads","crossReads","tightened","crossTightened","expired","evicted","skippedWidth"])v[key]+=Number(x[key]);
  v.width=x.W;v.peakEntries=Math.max(v.peakEntries,x.entries);prefixes.push(v.paid);
 }
 ok(JSON.stringify(calls)===JSON.stringify(a.flatMap((x,i)=>x.probe?[i]:[])),"probe callbacks");
 if(events.length===1)v.oneBatchBuys=v.buys;
 return {v,rows:a,prefixes};
}

function quote(F,G,w){return [Math.floor(F*(100-w)/100),Math.ceil(F*(100+w)/100),Math.floor(G*(100-w)/100),Math.ceil(G*(100+w)/100)]}

function fixture(F,G,x,w,m,fee,quality="exact"){const box=quote(F,G,w);return {F,G,x,box,refine:quality==="none"?box:quality==="half"?quote(F,G,w/2):[F,F,G,G],m,h:m,fee}}

function sharpEnvelope(){
 // Exhaust all nonnegative integer 1-Lipschitz functions on 4 points,
 // then all anchor boxes [lo,hi] from 0..4 with compatible truth.
 let compatible=0,endpoints=0;
 const fs=[];for(let a=0;a<=4;a++)for(let b=0;b<=4;b++)for(let c=0;c<=4;c++)for(let d=0;d<=4;d++){const f=[a,b,c,d];if(f.slice(1).every((v,i)=>Math.abs(v-f[i])<=1))fs.push(f)}
 const boxes=[];for(let l=0;l<=4;l++)for(let u=l;u<=4;u++)boxes.push([l,u]);
 for(const a of boxes)for(const b of boxes){
  const f=fs.filter(x=>a[0]<=x[0]&&x[0]<=a[1]&&b[0]<=x[3]&&x[3]<=b[1]);if(!f.length)continue;compatible++;
  for(let i=0;i<4;i++){const lo=Math.max(0,a[0]-i,b[0]-(3-i)),hi=Math.min(4,a[1]+i,b[1]+3-i);assert(lo===Math.min(...f.map(x=>x[i]))&&hi===Math.max(...f.map(x=>x[i])),"sharp scalar envelope");endpoints+=2}
 }
 return {compatible,endpoints};
}

function audit(parentScore){
 const stats=modes.map(mode=>({mode,streams:0,prefixes:0,checks:0,relativeChecks:0,probes:0,reads:0,crossTightened:0}));
 let packingChecks=0,causalChecks=0,parentChecks=0,mutationChecks=0;
 function add(B,build,z,c,opt,packing){
  for(let i=0;i<modes.length;i++){
   const mode=modes[i],x=score(B,build,z,c,{...opt,mode}),v=x.v,t=stats[i];t.streams++;t.prefixes+=z.length;for(const k of ["checks","relativeChecks","probes","reads","crossTightened"])t[k]+=v[k];
   if(packing&&mode==="packing"){
    const ids=x.rows.flatMap((r,j)=>r.probe?[j]:[]);
    for(let j=0;j<ids.length;j++)for(let k=0;k<j;k++){assert(metric(z[ids[j]].x,ids[j],z[ids[k]].x,ids[k],opt.M)>opt.radius,"packing separation");packingChecks++}
   }
   const n=Math.min(z.length,1+z.length%7);assert(JSON.stringify(run(build,observed(z.slice(0,n)),c,{...opt,mode}))===JSON.stringify(x.rows.slice(0,n)),"causality");causalChecks++;
   if(mode==="fresh"&&opt.M.time===0){
    const y=parentScore(B,build,z.map(e=>({...e,key:e.x.join(","),drift:[0,0]})),c,{mode:"fresh"});
    for(const k of ["paid","forward","base","opt","buys","probes","probeCost","width"]){assert(v[k]===y.v[k],"IX52 fresh mismatch");parentChecks++}
   }
  }
 }
 // Fixed nonnegative affine costs, all 4-batch schedules over four classes.
 for(const B of [0,4,12,24,64])for(const w of [10,50,100])for(const r of [0,1,2])for(let n=0;n<4**4;n++){
  let j=n;const z=[];for(let i=0;i<4;i++){const x=j%4;j=Math.floor(j/4);z.push(fixture(20+3*x,4+x,[x],w,1,0))}
  add(B,[B,B],z,cfg,{M:{F:3,G:1,time:0},radius:r,capacity:8,maxAge:10},true);
 }
 let seed=5361207;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let j=0;j<320;j++){
  const B=rng(200),w=rng(51)+10,M={F:3,G:2,time:j%2},z=[],baseF=rng(60)+50,baseG=rng(30)+20;
  for(let i=0;i<24;i++){
   const x=[rng(9),rng(9)];const F=baseF+3*x[0]+2*x[1]+M.time*i,G=baseG+x[0]+2*x[1]+M.time*i;
   z.push(fixture(F,G,x,w,rng(4),rng(3),["exact","half","none"][rng(3)]));
  }
  add(B,[Math.max(0,B-5),B+5],z,{...cfg,e:j%2?2:1,g:j%2?8:4},{M,radius:rng(5),capacity:rng(8),maxAge:rng(12),fanout:3},false);
 }
 const sharp=sharpEnvelope();
 // Distinct features, false zero Lipschitz certificate: overlap hides violation.
 const z=[{...fixture(100,0,[0],10,0,0)},{...fixture(0,100,[1],100,0,0),box:[0,100,0,100]}];delete z[1].refine;
 const bad=run([120,120],observed(z),cfg,{mode:"nearest",M:{F:0,G:0,time:0}});
 assert(bad[0].probe&&bad[1].action==="buy"&&!contains(bad[1].box,0,100)&&!bad[1].conflict,"false metric witness");mutationChecks++;
 let rejected=false;try{contract(z,{F:0,G:0,time:0})}catch{rejected=true}assert(rejected,"truth audit misses false metric");mutationChecks++;
 const good=score(120,[120,120],z,cfg,{mode:"nearest",M:{F:100,G:100,time:0}});
 assert(good.rows[1].action==="forward","valid metric abstention");mutationChecks++;
 // Nontrivial packing witness: exact free anchors, forward path, tolerance.
 const line=Array.from({length:32},(_,i)=>fixture(100+i,2+i,[i],25,0,0));
 const p=score(2000,[2000,2000],line,cfg,{mode:"packing",M:{F:1,G:1,time:0},radius:3,capacity:64});
 const f=score(2000,[2000,2000],line,cfg,{mode:"fresh",M:{F:1,G:1,time:0}});
 const ids=p.rows.flatMap((r,i)=>r.probe?[i]:[]);
 assert(ids.length===8&&f.v.probes===32&&ids.every((id,i)=>id===4*i),"packing line witness");mutationChecks++;
 // Observable conflict on a disjoint coarse quote must discard record.
 const disjoint=[z[0],{...z[1],box:[0,0,100,100]}];
 const conflict=run([120,120],observed(disjoint),cfg,{mode:"nearest",M:{F:0,G:0,time:0}});
 assert(conflict[1].conflict&&conflict[1].entries===0&&conflict[1].action==="forward","disjoint invalidation");mutationChecks++;
 return {schema:"ix53-feature-audit-v1",stats,streams:stats.reduce((s,x)=>s+x.streams,0),prefixes:stats.reduce((s,x)=>s+x.prefixes,0),policyChecks:stats.reduce((s,x)=>s+x.checks,0),relativeChecks:stats.reduce((s,x)=>s+x.relativeChecks,0),packingChecks,causalChecks,parentChecks,mutationChecks,sharp,witnesses:{falseMetric:{paid:320,forward:100,cap:125,transported:bad[1].box},packing:{fresh:f.v.probes,packing:p.v.probes,indices:ids,paidFresh:f.v.paid,paidPacking:p.v.paid}}};
}

function structuralReplay(cases,solve,parentReplay,kscore){
 const fields=["paid","forward","base","opt","buys","oneBatchBuys","probes","reads","crossReads","tightened","crossTightened","probeCost","transferCost","width","skippedWidth","expired","evicted"];
 const arms=[];
 for(const width of [25,50])for(const fee of [0,1,5])for(const mode of modes)arms.push({width,fee,mode,radius:mode==="packing"?2:0,quality:"exact",capacity:64,fanout:4});
 for(const width of [25,50])for(const quality of ["half","none"])for(const mode of modes)arms.push({width,fee:1,mode,radius:mode==="packing"?2:0,quality,capacity:64,fanout:4});
 for(const radius of [1,4,8])for(const width of [25,50])arms.push({width,fee:1,mode:"packing",radius,quality:"exact",capacity:64,fanout:4});
 const rows=[];let epochs=0,batches=0,stationaryParentChecks=0,structuralChecks=0;
 // Matched original IX48 control: no new class variation. Parent fresh
 // controller's exact aggregates must survive, with same cost reserves.
 const stationary=[];
 for(const s of cases){
  const src=solve(s,"rent",()=>0,true).model,eps=[];
  for(const x of src){if(x.reset)eps.push({B:x.B,z:[]});eps.at(-1).z.push(x)}
  epochs+=eps.length;batches+=src.length;
  const control=[25,50].map(width=>{const v=Object.fromEntries(fields.map(k=>[k,0]));for(const ep of eps){
   const B=ep.B,z=ep.z.map(({F,G})=>fixture(F,G,[0],width,Math.ceil(F/100),0));const x=score(B,quote(B,B,width).slice(0,2),z,cfg,{mode:"fresh",M:{F:0,G:0,time:0}}).v;for(const k of fields)v[k]+=x[k];
  }return v});
  stationary.push(control);
  // New controlled variable-support stream. Reuse only IX48 epoch length,
  // dimension, batch size and original build quote; recompute new F,G.
  // This is an analytical cost fixture, not execution of new contractions.
  const newEps=eps.map((ep,j)=>{
   const d=s.d,k=s.shape==="fixed_sparse"?d/16:d,n=s.B,maxL=s.shape==="fixed_sparse"?d/16:d;
   const center=Math.max(1,Math.floor(maxL/2)),step=Math.max(1,Math.floor(maxL/16)),M={F:19*k*n,G:9*n,time:0};
   const z=ep.z.map((_,i)=>{
    // 9 observable support-count classes, deterministic repeated sweeps.
    const l=Math.min(maxL,Math.max(1,center+((i*5+j*3+s.id)%9-4)*step));
    const F=n*(Math.min(3*k*l+d,kscore(d)+3*d)+d+16*Math.min(d,k*l)),G=n*(9*l+8);
    return {F,G,x:[l]};
   });
   for(let i=0;i<z.length;i++)for(let j=0;j<i;j++){const dist=Math.abs(z[i].x[0]-z[j].x[0]);assert(Math.abs(z[i].F-z[j].F)<=M.F*dist&&Math.abs(z[i].G-z[j].G)<=M.G*dist,"analytical structural Lipschitz");structuralChecks+=2}
   return {B:ep.B,M,z,step};
  });
  const results=arms.map(a=>{
   const v=Object.fromEntries(fields.map(k=>[k,0]));v.peakEntries=0;
   for(const {B,M,z,step} of newEps){
    const events=z.map(({F,G,x})=>fixture(F,G,x,a.width,Math.ceil(F/100),Math.ceil(a.fee*F/1000),a.quality));
    const x=score(B,quote(B,B,a.width).slice(0,2),events,cfg,{...a,M,radius:a.radius*step}).v;
    for(const k of fields)v[k]+=x[k];v.peakEntries=Math.max(v.peakEntries,x.peakEntries);
   }return v;
  });
  rows.push({case:s,epochs:eps.length,batches:src.length,results});
 }
 for(const [i,width] of [25,50].entries()){
  const old=parentReplay.aggregates.find(x=>x.mode==="fresh"&&x.w===width&&x.quality==="exact");
  for(const k of ["paid","forward","base","opt","buys","probes","probeCost","width"]){assert(stationary.reduce((s,v)=>s+v[i][k],0)===old[k],"stationary parent control drift");stationaryParentChecks++}
 }
 const aggregates=arms.map((a,i)=>({...a,quoteWidth:a.width,...Object.fromEntries(fields.map(k=>[k,rows.reduce((s,x)=>s+x.results[i][k],0)])),peakEntries:Math.max(...rows.map(x=>x.results[i].peakEntries))}));
 return {schema:"ix53-variable-support-replay-v1",cases:rows.length,epochs,batches,arms:arms.length,stationaryParentChecks,structuralChecks,aggregates,rows};
}

function latentReplay(){
 // A separate cost fixture with genuinely unknown piecewise increments;
 // slopes fixed by construction, features on 1D grid. Repeated visits to
 // nearby distinct classes, seeded roots, fixed price within each class.
 const arms=[];
 for(const width of [25,50])for(const fee of [0,1,5])for(const mode of modes)arms.push({width,fee,mode,radius:mode==="packing"?2:0});
 const fields=["paid","forward","base","opt","buys","probes","reads","crossReads","crossTightened","probeCost","transferCost","width"];
 const rows=[];let seed=530077;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let root=0;root<32;root++){
  const M={F:4,G:2,time:0},B=1000+rng(4000),F=[200+rng(100)],G=[20+rng(20)];
  for(let i=1;i<32;i++){F.push(F.at(-1)+rng(5));G.push(G.at(-1)+rng(3))}
  const seq=Array.from({length:64},(_,i)=>(i*7+root*3)%32);
  const results=arms.map(a=>{const z=seq.map(x=>fixture(F[x],G[x],[x],a.width,Math.ceil(F[x]/100),Math.ceil(F[x]*a.fee/1000)));const v=score(B,quote(B,B,a.width).slice(0,2),z,cfg,{...a,M,capacity:64}).v;return Object.fromEntries(fields.map(k=>[k,v[k]]))});
  rows.push({root,B,results});
 }
 return {schema:"ix53-latent-replay-v1",roots:rows.length,batches:rows.length*64,arms:arms.length,aggregates:arms.map((a,i)=>({...a,quoteWidth:a.width,...Object.fromEntries(fields.map(k=>[k,rows.reduce((s,x)=>s+x.results[i][k],0)]))})),rows};
}
module.exports={run,score,audit,structuralReplay,latentReplay,metric,lift,contract};
if(require.main===module){const cmd=process.argv[2];if(cmd==="structural"){const {cases,solve}=require("../ix48_lifetime_admission/lifetime");const {kscore}=require("../ix48_lifetime_admission/kernel");console.log(JSON.stringify(structuralReplay(cases,solve,require("../ix52_information_notebook/replay.json"),kscore)))}else if(cmd==="latent")console.log(JSON.stringify(latentReplay()));else console.log(JSON.stringify(audit(require("../ix52_information_notebook/notebook").score)))}
