"use strict";
// IX54 generic exact integer decision-credit compression.
const cfg={"p":4,"q":16,"e":1,"g":4};
const modes=["credit","margin-credit","margin"];
const fields=["paid","forward","base","opt","buys","oneBatchBuys","probes","reads","crossReads","crossTightened","probeCost","transferCost","width","debt","forwardDebt","postAmbiguity","overBudget","ambiguous","coarseSkips","widthSkips"];
function assert(x,m){if(!x)throw Error(m)}

function safe(x){assert(Number.isSafeInteger(x),"unsafe integer");return x}

function valid(b){assert(Array.isArray(b)&&b.length===4&&b.every(x=>Number.isSafeInteger(x)&&x>=0)&&b[0]<=b[1]&&b[2]<=b[3],"invalid box");return b}

function contains(b,F,G){return b[0]<=F&&F<=b[1]&&b[2]<=G&&G<=b[3]}

function equal(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i])}

function intersect(a,b){const x=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];return x[0]<=x[1]&&x[2]<=x[3]?x:null}

function rent(b){return [Math.max(0,b[0]-b[3]),Math.max(0,b[1]-b[2])]}

function distance(x,i,y,j,M){assert(x.length===y.length,"dimension drift");return safe(x.reduce((s,v,k)=>safe(s+Math.abs(v-y[k])),0)+safe(M.time*Math.abs(i-j)))}

function lift(b,d,M){const f=safe(M.F*d),g=safe(M.G*d);return [Math.max(0,b[0]-f),safe(b[1]+f),Math.max(0,b[2]-g),safe(b[3]+g)]}

function guard(L,R,F,r,bh,c){return r>0&&safe(R+r)>=bh&&safe(c.q*bh)<=safe(safe(c.q*r)+safe((c.p-c.e)*safe(L+F)))}

function decide(s,b,bh,c){const [l]=rent(b);return s.bought?(l>0?"cache":"forward"):(guard(s.L,s.R,b[0],l,bh,c)?"buy":"forward")}

function upperBuy(s,b,bh,c){return guard(s.U,s.V,b[1],rent(b)[1],bh,c)}

function gate(s,b,bh,c){return decide(s,b,bh,c)==="forward"&&(!s.bought||rent(b)[1]>0)}

function eligible(s,b,m,bl,c){const l=rent(b)[0];return safe(c.q*safe(s.H+m))<=safe(c.e*safe(s.L+b[0]))&&safe(c.q*safe(s.H+m))<=safe(c.g*Math.min(bl,safe(s.R+l)))}

function deficits(s,b){const [l,u]=rent(b);return [safe(s.U-s.L+b[1]-b[0]),safe(s.V-s.R+u-l)]}

function skip(s,b,bh,c,mode,delta){
 if(s.bought)return false;
 const [df,dr]=deficits(s,b),bounded=df<=delta&&dr<=delta,clear=!upperBuy(s,b,bh,c);
 return mode==="credit"?bounded:mode==="margin"?clear:bounded&&clear;
}

function run(build,events,c,opt){
 const [bl,bh]=build,{mode,M,capacity=64,maxAge=1000000,numerator=1,denominator=16}=opt;
 assert(modes.includes(mode)&&[bl,bh,c.p,c.q,c.e,c.g,M.F,M.G,M.time,capacity,maxAge,numerator,denominator].every(x=>Number.isSafeInteger(x)&&x>=0)&&bl<=bh&&c.p>c.e&&c.q>0&&denominator>0,"bad config");
 const delta=Math.floor(safe(bh*numerator)/denominator);
 let records=[],s={L:0,U:0,R:0,V:0,H:0,S:0,W:0,D:0,Df:0,J:0,bought:false};const rows=[];
 for(let i=0;i<events.length;i++){
  const ev=events[i],coarse=valid(ev.box);
  assert(Array.isArray(ev.x)&&ev.x.length>0&&ev.x.every(x=>Number.isSafeInteger(x)&&x>=0)&&Number.isSafeInteger(ev.fee)&&ev.fee>=0,"bad observation");
  if(i)assert(ev.x.length===events[0].x.length,"dimension drift");
  const n=records.length;records=records.filter(x=>i-x.i<=maxAge);const expired=n-records.length;
  let b=coarse,reads=0,crossReads=0,crossTightened=0,tightened=0,transferCost=0,probeCost=0,probe=false,source=null,evicted=0;
  const coarseSkip=gate(s,b,bh,c)&&skip(s,b,bh,c,mode,delta);
  // Select using metadata only. Avoid even a record read if coarse suffices.
  if(gate(s,b,bh,c)&&!coarseSkip&&records.length&&eligible(s,b,ev.fee,bl,c)){
   let r=null,d=Infinity;
   for(const candidate of records){const dd=distance(ev.x,i,candidate.x,candidate.i,M);if(dd<d||dd===d&&candidate.i>r.i){r=candidate;d=dd}}
   source={i:r.i,d,cross:!equal(ev.x,r.x)};
   s.H=safe(s.H+ev.fee);reads=1;transferCost=ev.fee;crossReads=+source.cross;
   const z=intersect(b,lift(r.box,d,M));assert(z!==null,"certificate conflict: abort epoch");
   if(!equal(z,b)){tightened=1;crossTightened=crossReads;b=z}
  }
  const beforeProbe=b.slice(),wouldSkip=gate(s,b,bh,c)&&skip(s,b,bh,c,mode,delta),isPoint=b[0]===b[1]&&b[2]===b[3];
  let affordable=false;
  if(ev.offer){
   const m=ev.offer.upper;assert(Number.isSafeInteger(m)&&m>=0,"bad probe quote");
   affordable=eligible(s,b,m,bl,c);
   if(gate(s,b,bh,c)&&!wouldSkip&&!isPoint&&affordable){
    const fresh=valid(ev.offer.reveal()),z=intersect(b,fresh);
    assert(equal(intersect(coarse,fresh)||[],fresh)&&z!==null,"inconsistent probe");
    b=z;probe=true;probeCost=m;s.H=safe(s.H+m);
    if(capacity>0){records.push({x:ev.x.slice(),i,box:b.slice()});if(records.length>capacity){records.shift();evicted++}}
   }
  }
  const [l,u]=rent(b),action=decide(s,b,bh,c),optimistic=s.bought?(u>0?"cache":"forward"):(upperBuy(s,b,bh,c)?"buy":"forward");
  const waiting=!s.bought&&action==="forward",postMiss=s.bought&&action==="forward";
  const [df,dr]=deficits(s,b);
  s={L:safe(s.L+b[0]),U:safe(s.U+b[1]),R:safe(s.R+l),V:safe(s.V+u),H:s.H,S:safe(s.S+(action==="forward"?0:l)),W:safe(s.W+u-l),D:waiting?Math.max(s.D,dr):s.D,Df:waiting?Math.max(s.Df,df):s.Df,J:safe(s.J+(postMiss?u:0)),bought:s.bought||action==="buy"};
  assert(safe(c.q*s.H)<=safe(c.e*s.L)&&safe(c.q*s.H)<=safe(c.g*Math.min(bl,s.R)),"information reserve");
  assert(safe(c.q*((s.bought?bh:0)-s.S))<=safe((c.p-c.e)*s.L),"service reserve");
  rows.push({action,optimistic,box:b.slice(),beforeProbe,l,u,reads,crossReads,crossTightened,tightened,transferCost,probeCost,probe,source,expired,evicted,entries:records.length,coarseSkip,wouldSkip,affordable,waiting,postMiss,delta,overBudget:waiting&&(df>delta||dr>delta),ambiguous:action!==optimistic,...s});
 }
 return rows;
}

function observe(z,calls){return z.map((e,i)=>({x:e.x,box:e.box,fee:e.fee,...(e.refine?{offer:{upper:e.m,reveal:()=>{if(calls)calls.push(i);return e.refine}}}:{})}))}

function score(B,build,z,c,opt){
 const calls=[],a=run(build,observe(z,calls),c,opt),[bl,bh]=build,d=c.p-c.e,k=Math.max(d,c.q);
 const v={paid:0,forward:0,base:0,opt:0,buys:0,oneBatchBuys:0,probes:0,reads:0,crossReads:0,crossTightened:0,tightened:0,probeCost:0,transferCost:0,width:0,debt:0,forwardDebt:0,postAmbiguity:0,overBudget:0,ambiguous:0,coarseSkips:0,widthSkips:0,expired:0,evicted:0,peakEntries:0,checks:0,relativeChecks:0,firstBuy:-1,exactFirstBuy:-1};
 const ok=(x,m)=>{assert(x,m);v.checks++};ok(bl<=B&&B<=bh,"build truth");
 let R=0,P=0,L=0,relative=bh<=2*bl;const prefixes=[];
 for(let i=0;i<a.length;i++){
  const x=a[i],e=z[i],{F,G}=e,r=Math.max(0,F-G);
  ok(contains(e.box,F,G)&&(!e.refine||contains(e.refine,F,G)),"quote truth");
  for(let j=0;j<i;j++){const y=z[j],dist=distance(e.x,i,y.x,j,opt.M);ok(Math.abs(F-y.F)<=opt.M.F*dist&&Math.abs(G-y.G)<=opt.M.G*dist,"metric truth")}
  ok(contains(x.box,F,G)&&x.l<=r&&r<=x.u,"transferred truth");ok(x.entries<=(opt.capacity??64),"capacity");
  ok(x.reads===+(x.source!==null)&&x.transferCost===x.reads*e.fee,"read accounting");
  if(x.source)ok(x.source.i<i&&x.source.d===distance(e.x,i,z[x.source.i].x,x.source.i,opt.M),"causal distance");
  if(x.probe){ok(e.h>=0&&e.h<=x.probeCost,"probe accounting");v.probes++;v.probeCost+=e.h;P+=e.h}
  P+=x.transferCost;v.transferCost+=x.transferCost;
  if(v.exactFirstBuy<0&&guard(L,R,F,r,bh,c))v.exactFirstBuy=i;
  if(x.action==="buy"){ok(v.buys===0,"duplicate buy");v.buys++;v.firstBuy=i;v.paid+=B+G}
  else if(x.action==="cache"){ok(v.buys===1,"cache ownership");v.paid+=G}
  else v.paid+=F;
  v.paid+=(x.probe?e.h:0)+x.transferCost;L+=F;R+=r;v.forward=L;v.base+=Math.min(F,G);const O=Math.min(B,R),E=v.paid-v.base;v.opt=v.base+O;
  ok(x.L<=L&&L<=x.U&&x.R<=R&&R<=x.V,"dual ledger containment");
  ok(c.q*v.paid<=(c.q+c.p)*L,"true cap");
  ok(E>=O,"offline lower");
  ok(d*(E-x.W-P)<=(d+k)*O+k*(bh-B),"inherited excess bound");
  ok(d*(E-x.D-x.J-P)<=(d+k)*O+k*(bh-B),"debt-specific excess bound");
  ok(c.q*P<=c.g*O,"information excess budget");
  ok(v.paid-L<=x.H+(x.bought?bh:0)-x.S,"actual ledger certificate");
  if(x.waiting)ok(bh===0?x.R===0:d*x.R<k*bh,"prebuy threshold");
  if(x.ambiguous===false&&!x.bought)ok(!guard(L-F,R-r,F,r,bh,c),"exact shadow agreement");
  relative=relative&&x.u<=2*x.l;if(relative){ok(d*c.q*E<=((d+4*k)*c.q+c.g*d)*O,"relative bound");v.relativeChecks++}
  for(const key of ["reads","crossReads","crossTightened","tightened","expired","evicted","overBudget","ambiguous","coarseSkip","wouldSkip"]){const dest=key==="coarseSkip"?"coarseSkips":key==="wouldSkip"?"widthSkips":key;v[dest]+=Number(x[key])}
  v.width=x.W;v.debt=x.D;v.forwardDebt=x.Df;v.postAmbiguity=x.J;v.peakEntries=Math.max(v.peakEntries,x.entries);prefixes.push(v.paid);
 }
 ok(equal(calls,a.flatMap((x,i)=>x.probe?[i]:[])),"probe callbacks");
 if(z.length===1)v.oneBatchBuys=v.buys;
 return {v,rows:a,prefixes};
}

function quote(F,G,w){return [Math.floor(F*(100-w)/100),Math.ceil(F*(100+w)/100),Math.floor(G*(100-w)/100),Math.ceil(G*(100+w)/100)]}

function event(F,G,x,w,m,fee,quality="exact"){const box=quote(F,G,w);return {F,G,x,box,refine:quality==="none"?box:quality==="half"?quote(F,G,w/2):[F,F,G,G],m,h:m,fee}}

function audit(){
 let streams=0,prefixes=0,checks=0,relativeChecks=0,freeDebtChecks=0,exactChecks=0,causalChecks=0,mutationChecks=0;
 const stats=modes.map(mode=>({mode,streams:0,prefixes:0,probes:0,reads:0,overBudget:0,ambiguous:0}));
 function add(B,build,z,c,opt,free){
  for(const [i,mode] of modes.entries()){
   const x=score(B,build,z,c,{...opt,mode}),v=x.v,t=stats[i];streams++;prefixes+=z.length;checks+=v.checks;relativeChecks+=v.relativeChecks;t.streams++;t.prefixes+=z.length;for(const k of ["probes","reads","overBudget","ambiguous"])t[k]+=v[k];
   if(free&&mode!=="margin"){
    const delta=Math.floor(build[1]*opt.numerator/opt.denominator);
    for(const row of x.rows){assert(row.D<=delta&&row.Df<=delta&&row.J===0,"free exact debt theorem");freeDebtChecks++}
    if(delta===0){assert(v.firstBuy===v.exactFirstBuy,"zero debt shadow equivalence");exactChecks++}
   }
   const n=Math.min(z.length,1+z.length%7);
   assert(JSON.stringify(run(build,observe(z.slice(0,n)),c,{...opt,mode}))===JSON.stringify(x.rows.slice(0,n)),"prefix causality");causalChecks++;
  }
 }
 const a=[[0,0],[8,0],[12,7],[7,12]];
 // Feature identifies arbitrary price pair; deliberately loose valid slopes.
 for(const B of [0,1,10,25,64])for(const w of [25,100])for(const num of [0,1,4])for(let n=0;n<4**4;n++){
  let j=n;const z=[];for(let i=0;i<4;i++){const id=j%4;j=Math.floor(j/4);z.push(event(a[id][0],a[id][1],[id],w,0,0))}
  add(B,[B,B],z,cfg,{M:{F:12,G:12,time:0},numerator:num,denominator:16,capacity:8},true);
 }
 let seed=5461207;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let j=0;j<384;j++){
  const B=rng(180),w=rng(76)+25,M={F:3,G:2,time:j%2},z=[],f=rng(60),g=rng(30);
  for(let i=0;i<24;i++){const x=[rng(9),rng(9)],F=f+3*x[0]+2*x[1]+M.time*i,G=g+x[0]+2*x[1]+M.time*i;z.push(event(F,G,x,w,rng(5),rng(3),["exact","half","none"][rng(3)]))}
  add(B,[Math.max(0,B-5),B+5],z,{...cfg,e:j%2?2:1,g:j%2?8:4},{M,numerator:rng(5),denominator:16,capacity:rng(8),maxAge:rng(12)},false);
 }
 // Explicit delayed purchase despite a locally exact later measurement.
 const z=Array.from({length:3},()=>({...event(8,0,[0],100,0,0),box:[0,8,0,0]}));
 const delayed=score(10,[10,10],z,cfg,{mode:"margin",M:{F:0,G:0,time:0},numerator:0,denominator:16});
 const zero=score(10,[10,10],z,cfg,{mode:"margin-credit",M:{F:0,G:0,time:0},numerator:0,denominator:16});
 assert(delayed.v.exactFirstBuy===1&&delayed.v.firstBuy===2&&zero.v.firstBuy===1,"historical debt witness");mutationChecks++;
 // Unaffordable/refinement failure must report debt overflow, not claim theorem.
 const failed=[event(100,0,[0],100,1,0,"none")];
 const f=score(1000,[1000,1000],failed,cfg,{mode:"margin-credit",M:{F:0,G:0,time:0},numerator:0,denominator:16});
 assert(f.v.overBudget===1&&f.v.probes===0&&f.v.debt===200,"unaffordable witness");mutationChecks++;
 const partial=[event(100,0,[0],50,0,0,"half")];
 const p=score(1000,[1000,1000],partial,cfg,{mode:"credit",M:{F:0,G:0,time:0},numerator:0,denominator:16});
 assert(p.v.overBudget===1&&p.v.probes===1,"inexact witness");mutationChecks++;
 return {schema:"ix54-credit-audit-v1",streams,prefixes,checks,relativeChecks,freeDebtChecks,exactChecks,causalChecks,mutationChecks,stats,witnesses:{delay:{exactBuy:delayed.v.exactFirstBuy+1,marginBuy:delayed.v.firstBuy+1,zeroDebtBuy:zero.v.firstBuy+1,marginDebt:delayed.v.debt},unaffordable:{debt:f.v.debt,overflow:f.v.overBudget},inexact:{debt:p.v.debt,overflow:p.v.overBudget}}};
}

function arms(stress){
 const a=[];
 for(const width of [25,50])for(const fee of [0,1,5]){
  for(const mode of ["fresh","same","nearest","packing"])a.push({width,fee,mode,radius:mode==="packing"?2:0,quality:"exact",num:0,den:16,primary:fee===1});
  for(const mode of ["credit","margin-credit"])for(const num of [0,1,4])a.push({width,fee,mode,num,den:16,radius:0,quality:"exact",primary:fee===1});
  a.push({width,fee,mode:"margin",num:0,den:16,radius:0,quality:"exact",primary:fee===1});
 }
 if(stress)for(const width of [25,50])for(const quality of ["half","none"])for(const mode of ["nearest","packing","credit","margin-credit","margin"])a.push({width,fee:1,mode,num:1,den:16,radius:mode==="packing"?2:0,quality,primary:false});
 return a;
}

function evaluate(B,M,z,a,parentScore,step=1){
 const ev=z.map(({F,G,x})=>event(F,G,x,a.width,Math.ceil(F/100),Math.ceil(F*a.fee/1000),a.quality));
 const build=quote(B,B,a.width).slice(0,2);
 const common={M,capacity:64,maxAge:1000000,mode:a.mode,radius:a.radius*step,numerator:a.num,denominator:a.den};
 return (modes.includes(a.mode)?score(B,build,ev,cfg,common):parentScore(B,build,ev,cfg,common)).v;
}

function aggregate(as,rows){return as.map((a,i)=>({...a,quoteWidth:a.width,...Object.fromEntries(fields.map(k=>[k,rows.reduce((s,x)=>s+(x.results[i][k]??0),0)]))}))}

function parentMatches(ag,old){
 let n=0;
 for(const a of ag.filter(x=>!modes.includes(x.mode)&&x.quality==="exact")){
  const b=old.aggregates.find(x=>x.quoteWidth===a.quoteWidth&&x.fee===a.fee&&x.mode===a.mode&&x.radius===a.radius&&(x.quality??"exact")===a.quality);
  assert(b,"missing parent control");
  for(const k of ["paid","forward","base","opt","buys","probes","reads","crossReads","crossTightened","probeCost","transferCost","width"]){assert(a[k]===b[k],"parent numerical drift "+k);n++}
 }
 return n;
}

function structural(cases,solve,kscore,parentScore,old){
 const as=arms(true),rows=[];let batches=0,epochs=0;
 for(const s of cases){
  const src=solve(s,"rent",()=>0,true).model,eps=[];
  for(const e of src){if(e.reset)eps.push({B:e.B,z:[]});eps.at(-1).z.push(e)}
  batches+=src.length;epochs+=eps.length;
  const newEps=eps.map((ep,j)=>{
   const d=s.d,k=s.shape==="fixed_sparse"?d/16:d,n=s.B,maxL=s.shape==="fixed_sparse"?d/16:d,center=Math.max(1,Math.floor(maxL/2)),step=Math.max(1,Math.floor(maxL/16)),M={F:19*k*n,G:9*n,time:0};
   const z=ep.z.map((_,i)=>{const l=Math.min(maxL,Math.max(1,center+((i*5+j*3+s.id)%9-4)*step));return {F:n*(Math.min(3*k*l+d,kscore(d)+3*d)+d+16*Math.min(d,k*l)),G:n*(9*l+8),x:[l]}});
   return {B:ep.B,M,z,step};
  });
  const results=as.map(a=>{const v=Object.fromEntries(fields.map(k=>[k,0]));for(const ep of newEps){const x=evaluate(ep.B,ep.M,ep.z,a,parentScore,ep.step);for(const k of fields)v[k]+=x[k]??0}return v});
  rows.push({case:s,epochs:eps.length,batches:src.length,results});
 }
 const aggregates=aggregate(as,rows);return {schema:"ix54-structural-v1",cases:rows.length,batches,epochs,arms:as.length,parentMatches:parentMatches(aggregates,old),aggregates,rows};
}

function latent(parentScore,old){
 const as=arms(false),rows=[];let seed=530077;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let root=0;root<32;root++){
  const M={F:4,G:2,time:0},B=1000+rng(4000),F=[200+rng(100)],G=[20+rng(20)];
  for(let i=1;i<32;i++){F.push(F.at(-1)+rng(5));G.push(G.at(-1)+rng(3))}
  const z=Array.from({length:64},(_,i)=>{const x=(i*7+root*3)%32;return {F:F[x],G:G[x],x:[x]}});
  const results=as.map(a=>{const v=evaluate(B,M,z,a,parentScore);return Object.fromEntries(fields.map(k=>[k,v[k]??0]))});rows.push({root,B,results});
 }
 const aggregates=aggregate(as,rows);return {schema:"ix54-latent-v1",roots:rows.length,batches:rows.length*64,arms:as.length,parentMatches:parentMatches(aggregates,old),aggregates,rows};
}
module.exports={run,score,audit,structural,latent};
if(require.main===module){const p=require("../ix53_feature_transfer/feature");const cmd=process.argv[2];if(cmd==="structural"){const {cases,solve}=require("../ix48_lifetime_admission/lifetime");const {kscore}=require("../ix48_lifetime_admission/kernel");console.log(JSON.stringify(structural(cases,solve,kscore,p.score,require("../ix53_feature_transfer/structural.json"))))}else if(cmd==="latent")console.log(JSON.stringify(latent(p.score,require("../ix53_feature_transfer/latent.json"))));else console.log(JSON.stringify(audit()))}
