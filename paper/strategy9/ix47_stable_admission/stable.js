"use strict";
const {S,ab,ok,basis,kbound,kscore,forward,full,coordinate,serve,rng,indices,nz,conv}=require('./kernel');
// IX47: generic synthetic signed-shift scalar contractions, no future-lifetime input.
const modes=['forward','proportional','orbit','parent_persistent','eager','rent','capped_rent'];
const cases=[];
for(const d of [128,512,1024])for(const shape of ['short','churn','bursty','abrupt','fixed_sparse','fixed_dense','proportional','orbit']){
 const E=shape==='short'?16:shape==='churn'?12:shape==='bursty'?48:shape==='abrupt'?40:shape.startsWith('fixed')?64:16;
 const B=shape==='short'?1:shape==='churn'?4:8;
 cases.push({id:cases.length,d,shape,E,B,seed:4761207+cases.length*977});
}
const gcd=(a,b)=>{while(b){const r=a%b;a=b;b=r}return a};
const mass=h=>h.reduce((s,x)=>s+BigInt(Math.abs(x)),0n);
const score=(d,k,l)=>Math.min(3*k*l+d,kscore(d)+3*d);
function wideK(d){return d<=16?9*d*d+2*d:3*wideK(d/2)+32*d}
const buildQuote=(d,k)=>(3*k*d+d<=kscore(d)+3*d?9*k*d+d:wideK(d)+6*d)+6*d+2*k;
const fQuote=(d,k,l)=>score(d,k,l)+d+16*Math.min(d,k*l);
function shift(h,p){const d=h.length;return Array.from({length:d},(_,j)=>{const k=(j-p+2*d)%(2*d);return k<d?h[k]:-h[k-d]})}
function leastRotation(v){const n=v.length;let i=0,j=1,k=0;while(i<n&&j<n&&k<n){const a=v[(i+k)%n],b=v[(j+k)%n];if(a===b){k++;continue}if(a>b){i+=k+1;if(i===j)i++}else{j+=k+1;if(i===j)j++}k=0}return Math.min(i,j)%n}
function normal(q,orbit){let g=0;for(const [,x] of q.hn)g=gcd(g,Math.abs(x));if(!g)return {key:'zero',primitive:Array(q.h.length).fill(0),scale:0,p:0};
 if(!orbit){const a=q.hn[0][1]<0?-g:g,key=q.hn.map(([j,x])=>j+':'+x/a).join(',');return {key,scale:a,p:0,primitive:()=>q.h.map(x=>x/a)}}
 const h=q.h.map(x=>x/g),v=h.concat(h.map(x=>-x)),p=leastRotation(v),c=Array.from({length:h.length},(_,j)=>v[(p+j)%v.length]);return {key:c.join(','),primitive:()=>c,scale:g,p};
}
function group(batch,orbit,c){const m=new Map();for(let i=0;i<batch.length;i++){const q=batch[i],n=normal(q,orbit);c.planVisits+=orbit?2*q.h.length:q.hn.length;let a=m.get(n.key);if(!a){a={primitive:typeof n.primitive==='function'?n.primitive():n.primitive,items:[]};a.hn=nz(a.primitive);m.set(n.key,a)}a.items.push({i,scale:n.scale,p:n.p})}return [...m.values()]}
function dotShift(z,p,b){const d=z.length;let v=0n,r=0n;for(let j=0;j<d;j++){const k=(j-p+2*d)%(2*d),x=k<d?z[k]:-z[k-d];if(x){const y=BigInt(x);v+=y*b.m[j];r+=ab(y)*b.r[j]}}return [v,r]}
function grouped(f,fn,groups,b,c,orbit){const out=[];for(const a of groups){c.convolutions++;let z=null;const memo=new Map(),seen=new Set();if(orbit)z=conv(f,a.primitive,fn,a.hn,false);else memo.set(0,forward(f,a.primitive,fn,a.hn,b));for(const {i,scale,p} of a.items){if(!memo.has(p)){memo.set(p,dotShift(z,p,b));c.shiftDots++}if(seen.has(p))c.groupHits++;seen.add(p);const [v,r]=memo.get(p);out[i]=[v*BigInt(scale),r*BigInt(Math.abs(scale))]}}return out}
// Fixed scores inherited from IX46; these are definitions of an abstract cost, not time bounds.
const gQuote=l=>9*l+8;
function rentStep(state,F,G,B,capped){
 const r=Math.max(F-G,0),L=state.L+F;
 const buy=F>G&&state.credit+r>=B&&(!capped||4*(state.A+B+G)<=5*L);
 if(buy)return {buy:true,credit:state.credit,A:state.A+B+G,L};
 return {buy:false,credit:state.credit+r,A:state.A+F,L};
}
function stream(s){
 const {d,shape,E,B}=s,r=rng(s.seed),val=()=> (r(2)?1:-1)*(1+r(31)),small=()=> (r(2)?1:-1)*(1+r(7)),f=Array(d).fill(0);
 for(const i of indices(d,['short','fixed_sparse'].includes(shape)?d/16:d,r))f[i]=val();
 const fixed=indices(d,d/16,r),part=indices(d,d,r),burstLengths=[1,2,4,8,16,1,2,4,8,16];let t=0,burstEnd=burstLengths[0],burstIndex=0;
 return {next(){if(t===E)return null;const ep=t++,delta=[];let count=0;
 if(ep){
  if(shape==='short')count=1;
  else if(shape==='churn')count=d;
  else if(shape==='bursty'&&ep===burstEnd){count=burstIndex%3===0?d:4;burstEnd+=burstLengths[++burstIndex%burstLengths.length]}
  else if(shape==='abrupt'&&(ep===8||ep===24||ep===25||ep===26))count=ep===8?d:4;
  else if((shape==='proportional'||shape==='orbit')&&ep%4===0)count=4;
  for(const i of indices(d,count,r)){const x=val(),old=f[i];if(x!==old){delta.push([i,x-old]);f[i]=x}}
 }
 const fn=nz(f),eta=mass(f),batch=[],base=Array(d).fill(0);
 if(shape==='proportional'||shape==='orbit')for(const i of (shape==='orbit'?part:fixed))base[i]=small();
 for(let q=0;q<B;q++){let h;
  if(shape==='proportional'||shape==='orbit'){const p=shape==='orbit'?(q%4===0?0:r(2*d)):0,a=[1,-1,2,-3][q%4];h=shift(base,p).map(x=>a*x)}
  else {h=Array(d).fill(0);const J=shape==='fixed_dense'||shape==='bursty'||shape==='abrupt'&&ep>=8&&ep<24||shape==='churn'&&ep%2===0?part:fixed;for(const i of J)h[i]=val()}
  const hn=nz(h),hm=mass(h);batch.push({h,hn,hm,D:2n*S*(eta*hm>0n?eta*hm:1n)})}
 return {ep,f,fn,eta,delta,batch};}};
}
function solve(s,mode,timer=()=>0,traceModel=false){
 const start=timer(),{d}=s,b=basis(d),g=stream(s),rows=[],prefix=[],cache=new Map();let z=null,setup=timer()-start;
 ok(2*kbound(d,31,31)<2**53,'exact narrow bound');
 const c={convolutions:0,shiftDots:0,groupHits:0,planVisits:0,coordTerms:0,builds:0,discarded:0,forwardBatches:0,cacheBatches:0,fastHits:0,quoteBatches:0,operatorChanges:0};
 let state={credit:0,A:0,L:0},Bquote=0,generationNs=0,computeNs=0;
 const online=mode==='rent'||mode==='capped_rent',model=[];
 while(true){const gen=timer(),e=g.next();generationNs+=timer()-gen;if(!e)break;
 const t=timer(),{ep,f,fn,eta,delta,batch}=e,k=fn.length;
 if(ep===0||delta.length){if(ep)c.operatorChanges++;c.discarded+=cache.size+(z?d:0);cache.clear();z=null;state={credit:0,A:0,L:0};if(online)Bquote=buildQuote(d,k)}
 let out,action='forward';const direct=()=>{c.forwardBatches++;c.convolutions+=batch.length;return batch.map(q=>forward(f,q.h,fn,q.hn,b))};
 const fast=()=>{c.cacheBatches++;return batch.map(q=>serve(q.hn,z,(a,j)=>a[j],eta,q.hm,b))};
 const cached=()=>{c.cacheBatches++;const union=[...new Set(batch.flatMap(q=>q.hn.map(([j])=>j)))],missing=z?[]:union.filter(j=>!cache.has(j));c.planVisits+=batch.reduce((a,q)=>a+q.hn.length,0);
  if(!z&&buildQuote(d,k)<9*k*missing.length+missing.length){z=full(f,b);c.builds++;c.discarded+=cache.size;cache.clear()}
  if(!z)for(const j of missing){cache.set(j,coordinate(fn,j,b));c.coordTerms+=k}
  return batch.map(q=>serve(q.hn,z||cache,(a,j)=>z?a[j]:a.get(j),eta,q.hm,b))};
 if(mode==='forward')out=direct();
 else if(mode==='proportional'||mode==='orbit'){const gs=group(batch,mode==='orbit',c);c.forwardBatches++;out=grouped(f,fn,gs,b,c,mode==='orbit')}
 else if(mode==='eager'){if(!z){z=full(f,b);c.builds++;action='buy'}else{c.fastHits++;action='cache'}out=fast()}
 else if(mode==='parent_persistent'){
  const gs=group(batch,false,c),union=[...new Set(batch.flatMap(q=>q.hn.map(([j])=>j)))],missing=z?0:union.filter(j=>!cache.has(j)).length,service=batch.reduce((a,q)=>a+q.hn.length,0);c.planVisits+=service;
  const F=gs.reduce((a,x)=>a+fQuote(d,k,x.hn.length),0),C=(z?0:Math.min(buildQuote(d,k),9*k*missing+missing))+9*service+8;
  if(C<=F){out=cached();action='cache'}else{c.forwardBatches++;out=grouped(f,fn,gs,b,c,false)}
 }else{
  // After acquisition the quote comparison is unnecessary for k>=1:
  // fQuote(d,k,l) >= d+16*l >= gQuote(l), for d>=128.
  if(z&&k>0){action='cache';c.fastHits++;out=fast()}
  else {let F=0,G=0;for(const q of batch){F+=fQuote(d,k,q.hn.length);G+=gQuote(q.hn.length)}c.quoteBatches++;
   if(z){if(G<=F){action='cache';out=fast()}else out=direct()}
   else {const next=rentStep(state,F,G,Bquote,mode==='capped_rent');state=next;
    if(next.buy){z=full(f,b);c.builds++;action='buy';out=fast()}else out=direct()}
  }
 }
 for(let i=0;i<out.length;i++){const [v,r]=out[i],D=batch[i].D;ok(200n*r<=D,'radius');rows.push([v,r,D])}
 computeNs+=timer()-t;prefix.push({epoch:ep+1,queries:rows.length,action,wallNs:timer()-start,computeNs,counts:{...c}});
 // Independently reconstruct modeled quotes during untimed verification only.
 if(traceModel&&online){model.push({reset:ep===0||delta.length>0,action,F:batch.reduce((a,q)=>a+fQuote(d,k,q.hn.length),0),G:batch.reduce((a,q)=>a+gQuote(q.hn.length),0),B:Bquote})}
 }
 return {rows,prefix,model,metrics:{wallNs:timer()-start,setup,generationNs,computeNs,...c}};
}
function verifyModel(events,capped){let A=0,Fsum=0,base=0,rent=0,credit=0,B=0,bought=false,checks=0,maxRatio=0,buys=0;
 for(const e of events){if(e.reset){A=Fsum=base=rent=credit=0;B=e.B;bought=false}ok(e.B===B,'fixed build quote');const r=Math.max(0,e.F-e.G),g=Math.min(e.F,e.G);Fsum+=e.F;base+=g;rent+=r;
  if(e.action==='buy'){ok(!bought&&e.F>e.G&&credit+r>=B,'admission');if(capped)ok(4*(A+B+e.G)<=5*Fsum,'admission cap');bought=true;buys++;A+=B+e.G}
  else if(e.action==='cache'){ok(bought&&e.G<=e.F,'valid fast path');A+=e.G}
  else{ok(e.action==='forward','action');if(bought)ok(e.F<=e.G,'cheapest cached or forward');else{ok(e.F<=e.G||credit+r<B||capped&&4*(A+B+e.G)>5*Fsum,'no missed threshold');credit+=r}A+=e.F}
  const opt=base+Math.min(B,rent);if(capped)ok(4*A<=5*Fsum,'prefix cost cap');else ok(A-base<=2*Math.min(B,rent),'factor-two excess');
  maxRatio=Math.max(maxRatio,opt?A/opt:1);checks+=4;
 }return {checks,maxRatio,buys};}
function abstract(){let checks=0,sequences=0,maxExcessRatio=0,maxCap=0;const prices=[[0,0],[0,3],[3,0],[4,1],[1,4],[7,2],[2,7]];
 for(const B of [0,1,4,9,16])for(let n=0;n<7**5;n++){
  let a=n,qs=[];for(let j=0;j<5;j++){qs.push(prices[a%7]);a=Math.floor(a/7)}
  for(const capped of [false,true]){let state={credit:0,A:0,L:0},bought=false,base=0,R=0,A=0,L=0;
   for(const [F,G] of qs){base+=Math.min(F,G);R+=Math.max(0,F-G);L+=F;
    if(bought)A+=Math.min(F,G);else{state=rentStep(state,F,G,B,capped);bought=state.buy;A+=bought?B+G:F}
    let opt=base+Math.min(B,R);ok(A>=opt,'offline lower bound');if(capped){ok(4*A<=5*L,'abstract cap');if(L)maxCap=Math.max(maxCap,A/L)}else{ok(A-base<=2*Math.min(B,R),'abstract factor two');if(Math.min(B,R))maxExcessRatio=Math.max(maxExcessRatio,(A-base)/Math.min(B,R))}checks+=2;
   }sequences++
  }
 }return {checks,sequences,maxExcessRatio,maxCap};}
function auditCase(s){const a=solve(s,'forward'),arms=[];let checks=0;for(const m of modes.slice(1)){const x=solve(s,m,()=>0,true);ok(x.rows.length===a.rows.length,'rows');for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=x.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,'paired interval');checks+=4;if(m==='proportional'||m==='orbit'){ok(t===r,'exact forward radius');checks++}}
 const E=Math.floor(s.E/2),p=solve({...s,E},m,()=>0,true);ok(JSON.stringify(p.prefix)===JSON.stringify(x.prefix.slice(0,E)),'prefix nonanticipation');ok(JSON.stringify(p.model)===JSON.stringify(x.model.slice(0,E)),'prefix model');checks+=2;
 const model=x.model.length?verifyModel(x.model,m==='capped_rent'):null;if(model)checks+=model.checks;
 arms.push({mode:m,metrics:x.metrics,model,actions:x.prefix.map(z=>z.action)})}
 return {case:s,queries:a.rows.length,checks,forward:a.metrics,arms};}
module.exports={cases,modes,solve,auditCase,abstract};
if(require.main===module){const m=process.argv[2];if(m==='plan')console.log(JSON.stringify({cases,modes}));else if(m==='abstract')console.log(JSON.stringify(abstract()));else if(m==='audit')console.log(JSON.stringify(auditCase(cases[Number(process.argv[3])])));else{const s=cases[Number(process.argv[3])];ok(s&&modes.includes(m),'worker');const cpu=process.cpuUsage(),x=solve(s,m,()=>Number(process.hrtime.bigint())),u=process.cpuUsage(cpu);console.log(JSON.stringify({id:s.id,mode:m,...x.metrics,cpuUs:u.user+u.system,rssKiB:process.resourceUsage().maxRSS,prefix:x.prefix,rows:x.rows},(_,v)=>typeof v==='bigint'?String(v):v))}}
