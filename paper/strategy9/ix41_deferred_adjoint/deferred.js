"use strict";
// IX39: generic synthetic integer signed-shift scalar contractions.
const S=1n<<96n, ab=x=>x<0n?-x:x;
const ok=(b,m)=>{if(!b)throw Error(m)};
function isqrt(n){if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));for(;;){const y=(x+n/x)>>1n;if(y>=x)return x;x=y}}
function basis(d){let a=[[S,S],[0n,0n],[-S,-S],[0n,0n]];while(a.length<8*d){const n=a.length,b=[];for(let j=0;j<2*n;j++){if(!(j&1)){b.push(a[j/2]);continue}const [l,u]=a[j%n],lo=isqrt((S+l)*S/2n),v=(S+u)*S/2n,hi=isqrt(v),z=hi+BigInt(hi*hi!==v);b.push(n<2*j&&2*j<3*n?[-z,-lo]:[lo,z])}a=b}let k=1;const m=[],r=[];for(let j=0;j<d;j++){m.push(a[k][0]+a[k][1]);r.push(a[k][1]-a[k][0]);k=k*5%(8*d)}ok(k===1+4*d,"signed basis");return {m,r,R:r.reduce((x,y)=>x>y?x:y,0n)}}
function kbound(n,M,N){return n<=16?Math.max(M,N,n*M*N):Math.max(2*M,2*N,5*kbound(n/2,2*M,2*N))}
function karat(a,b,z0){const n=a.length,z=Array(2*n).fill(z0);if(n<=16){for(let i=0;i<n;i++)for(let j=0;j<n;j++)z[i+j]+=a[i]*b[j];return z}const k=n/2,a0=a.slice(0,k),a1=a.slice(k),b0=b.slice(0,k),b1=b.slice(k),p=karat(a0,b0,z0),q=karat(a1,b1,z0),r=karat(a0.map((x,i)=>x+a1[i]),b0.map((x,i)=>x+b1[i]),z0);for(let i=0;i<n;i++){z[i]+=p[i];z[i+n]+=q[i];z[i+k]+=r[i]-p[i]-q[i]}return z}
function kscore(n){return n<=16?3*n*n+2*n:3*kscore(n/2)+14*n}
function conv(a,b,an,bn,wide){const d=a.length,z0=wide?0n:0;if(3*an.length*bn.length+d<=kscore(d)+3*d){const z=Array(d).fill(z0);for(const [i,x] of an)for(const [j,y] of bn){const k=i+j;z[k%d]+=(k>=d?-x:x)*y}return z}const u=karat(a,b,z0);return Array.from({length:d},(_,i)=>u[i]-u[i+d])}
const nz=a=>a.flatMap((x,i)=>x===0||x===0n?[]:[[i,x]]);
function forward(f,h,fn,hn,b){const z=conv(f,h,fn,hn,false);let v=0n,r=0n;for(let j=0;j<z.length;j++)if(z[j]){const x=BigInt(z[j]);v+=x*b.m[j];r+=ab(x)*b.r[j]}return [v,r]}
function full(f,b){const d=f.length,a=f.map((x,i)=>BigInt(i===0?x:-f[d-i]));return conv(a,b.m,nz(a),nz(b.m),true)}
function term(i,j,x,m){const k=i+j;return (k>=m.length?-x:x)*m[k%m.length]}
function coordinate(fn,j,b){let v=0n;for(const [i,x] of fn)v+=term(i,j,BigInt(x),b.m);return v}
function updateAll(z,delta,b){for(const [i,x] of delta)for(let j=0;j<z.length;j++)z[j]+=term(i,j,x,b.m)}
function updateLazy(z,delta,b){for(const [i,x] of delta)for(const [j,v] of z)z.set(j,v+term(i,j,x,b.m))}
function serve(hn,z,get,eta,hm,b){let v=0n;for(const [j,x] of hn)v+=BigInt(x)*get(z,j);return [v,eta*hm*b.R]}
function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n}}
function indices(d,k,r){const a=Array.from({length:d},(_,i)=>i);for(let i=0;i<k;i++){const j=i+r(d-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
// IX41: bounded epoch history, demand-driven exact adjoint maintenance.
const modes=["forward","dispatch_full","dispatch_hybrid","deferred_raw","deferred_merge","deferred_guard"];
const W=4, WIDE=4;
const cases=[];
for(const d of [128,512,1024])for(const shape of ["sparse_reuse","dense_weak","dense_large","cycle_cancel","shift","expiry"]){
 const Q=shape==="dense_large"?32:d===1024?64:128;
 cases.push({id:cases.length,d,shape,Q,E:8,seed:4161207+cases.length*911});
}
function convQuote(d,k,l){return Math.min(3*k*l+d,kscore(d)+3*d)}
function fullQuote(d,k){return convQuote(d,k,d)+6*d+2*k}
function wideK(d,w){return d<=16?(2*w+1)*d*d+2*d:3*wideK(d/2,w)+(6*w+8)*d}
function wideFull(d,k){const w=WIDE;return (3*k*d+d<=kscore(d)+3*d?(2*w+1)*k*d+d:wideK(d,w)+(w+2)*d)+6*d+2*k}
function fQuote(d,k,l){return convQuote(d,k,l)+d+4*WIDE*Math.min(d,k*l)}
function makeDeferred(d,b,mode){
 const entries=new Map(),history=new Map(),memo=new Map();let epoch=0,core=0,baseline=0;
 const stats={builds:0,terms:0,misses:0,refreshes:0,expired:0,recomputed:0,mergedVersions:0,rawScanned:0,zeroNets:0,cancelledTerms:0,retiredHistory:0,fallbacks:0,served:0,planScore:0,peakEntries:0,peakHistoryTerms:0,peakMemoTerms:0,guardChecks:0,coreQuote:0,forwardQuote:0};
 function advance(ep,delta){epoch=ep;history.set(ep,delta);memo.clear();while(history.size>W){history.delete(history.keys().next().value);stats.retiredHistory++}stats.peakHistoryTerms=Math.max(stats.peakHistoryTerms,[...history.values()].reduce((s,a)=>s+a.length,0))}
 function pending(v){if(memo.has(v))return memo.get(v);ok(v>=epoch-W&&v<epoch,"valid retained history");const raw=[];for(let e=v+1;e<=epoch;e++){const x=history.get(e);ok(x!==undefined,"history coverage");raw.push(...x)}stats.rawScanned+=raw.length;stats.planScore+=raw.length;
  let delta=raw;if(mode!=="deferred_raw"){const m=new Map();for(const [i,x] of raw){const y=(m.get(i)||0n)+x;if(y===0n)m.delete(i);else m.set(i,y);stats.planScore+=3}delta=[...m];stats.planScore+=delta.length;stats.mergedVersions++}
  const p={delta,raw:raw.length};memo.set(v,p);stats.peakMemoTerms=Math.max(stats.peakMemoTerms,[...memo.values()].reduce((s,x)=>s+x.delta.length,0));return p;
 }
 function run(f,fn,h,hn,hm,eta){
  const F=fQuote(d,fn.length,hn.length),service=(1+2*WIDE)*hn.length+2*WIDE,tasks=[];let refresh=0;
  for(const [j] of hn){stats.planScore++;const e=entries.get(j);if(e&&e.ep===epoch)continue;
   let p=null,why=e?"expired":"missing";
   if(e&&e.ep>=epoch-W){p=pending(e.ep);why=p.delta.length<=fn.length?"delta":"recompute"}
   const cost=why==="delta"?p.delta.length:fn.length;refresh+=(1+2*WIDE)*cost+1;tasks.push({j,e,p,why,cost});
  }
  const B=wideFull(d,fn.length),build=B<refresh,candidate=(build?B:refresh)+service;
  baseline+=F;
  if(mode==="deferred_guard"){stats.guardChecks++;if(4*(core+candidate)>5*baseline){core+=F;stats.fallbacks++;stats.coreQuote=core;stats.forwardQuote=baseline;ok(4*core<=5*baseline,"guard forward cap");return {a:forward(f,h,fn,hn,b),action:"forward"}}}
  if(build){const z=full(f,b);entries.clear();for(let j=0;j<d;j++)entries.set(j,{v:z[j],ep:epoch});stats.builds++}
  else for(const t of tasks){const {j,e,p,why,cost}=t;let v;
   if(why==="delta"){v=e.v;for(const [i,x] of p.delta)v+=term(i,j,x,b.m);stats.refreshes++;stats.cancelledTerms+=p.raw-p.delta.length;if(!p.delta.length&&p.raw)stats.zeroNets++}
   else {v=coordinate(fn,j,b);if(why==="missing")stats.misses++;else{stats.recomputed++;if(why==="expired")stats.expired++}}
   stats.terms+=cost;entries.set(j,{v,ep:epoch});
  }
  core+=candidate;stats.coreQuote=core;stats.forwardQuote=baseline;stats.served++;stats.peakEntries=Math.max(stats.peakEntries,entries.size);
  if(mode==="deferred_guard")ok(4*core<=5*baseline,"guard cache cap");
  const a=serve(hn,entries,(m,j)=>{const e=m.get(j);ok(e&&e.ep===epoch,"no stale read");return e.v},eta,hm,b);
  return {a,action:build?"rebuild":"deferred"};
 }
 return {advance,run,stats};
}
function solve(s,mode,timer=()=>0){
 const start=timer(),{d,Q,E,shape}=s,r=rng(s.seed),b=basis(d),f=Array(d).fill(0),val=()=> (r(2)?1:-1)*(1+r(31));
 ok(2*kbound(d,31,31)<2**53,"forward integer bound");for(const i of indices(d,shape==="sparse_reuse"?d/16:d,r))f[i]=val();
 const initial=f.slice(),cycle=indices(d,d/4,r),fixed=indices(d,d/8,r),A=fixed.slice(0,d/16),B=fixed.slice(d/16);
 let fn=nz(f),eta=fn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n),z=null,lazy=new Map();
 const deferred=mode.startsWith("deferred")?makeDeferred(d,b,mode):null,setup=timer()-start,rows=[],events=[];
 let builds=0,updates=0,updateTerms=0,misses=0,maintenanceNs=0,queryNs=0,promotions=0,invalidated=0;
 function rebuild(){z=full(f,b);builds++}
 if(mode==="dispatch_full"){const t=timer();rebuild();maintenanceNs+=timer()-t}
 for(let ep=0;ep<E;ep++){
  let delta=[],action="none";
  if(ep){const t=timer(),count=shape==="dense_weak"?1:shape==="dense_large"?d:shape==="shift"?[1,d/4,1,d,1,d/4,1][ep-1]:4;
   const js=shape==="cycle_cancel"?cycle:indices(d,count,r);
   for(const i of js){const old=f[i],x=shape==="cycle_cancel"?(ep%2?-initial[i]:initial[i]):val();f[i]=x;eta+=BigInt(Math.abs(x)-Math.abs(old));if(x!==old)delta.push([i,BigInt(x-old)])}fn=nz(f);
   if(deferred){deferred.advance(ep,delta);action="log"}
   else if(mode.startsWith("dispatch")&&delta.length){if(z){if(3*d*delta.length<=fullQuote(d,fn.length)){updateAll(z,delta,b);updates++;updateTerms+=d*delta.length;action="update"}else{rebuild();action="rebuild"}}
    else if(delta.length<=fn.length){updateLazy(lazy,delta,b);updates++;updateTerms+=lazy.size*delta.length;action="lazy_update"}
    else {invalidated+=lazy.size;lazy.clear();action="invalidate"}}
   maintenanceNs+=timer()-t;
  }
  let event={ep,changes:delta.length,action,queryActions:{}};events.push(event);
  for(let q=0;q<Q/E;q++){const t=timer(),h=Array(d).fill(0);let J;
   if(shape==="dense_weak"||shape==="dense_large")J=Array.from({length:d},(_,i)=>i);
   else if(shape==="cycle_cancel")J=ep%2?B:A;
   else if(shape==="expiry")J=ep===0||ep===E-1?A:B;
   else if(shape==="shift")J=ep<2?A:ep<4?indices(d,d/16,r):ep<6?Array.from({length:d},(_,i)=>i):B;
   else J=A;
   for(const i of J)h[i]=val();const hn=nz(h),hm=hn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n);let a,qa=mode;
   if(mode==="forward")a=forward(f,h,fn,hn,b);
   else if(deferred){const result=deferred.run(f,fn,h,hn,hm,eta);a=result.a;qa=result.action}
   else {if(!z&&mode==="dispatch_hybrid"){const missing=hn.filter(([j])=>!lazy.has(j)).length;if(fullQuote(d,fn.length)<=missing*(3*fn.length+1)){rebuild();invalidated+=lazy.size;lazy.clear();promotions++}}
    if(z)a=serve(hn,z,(m,j)=>m[j],eta,hm,b);
    else{for(const [j] of hn)if(!lazy.has(j)){lazy.set(j,coordinate(fn,j,b));misses++}a=serve(hn,lazy,(m,j)=>m.get(j),eta,hm,b)}}
   event.queryActions[qa]=(event.queryActions[qa]||0)+1;
   const D=2n*S*(eta*hm>0n?eta*hm:1n);ok(200n*a[1]<=D,"directed radius");rows.push([a[0],a[1],D]);queryNs+=timer()-t;
  }
 }
 return {rows,events,metrics:{setup,maintenanceNs,queryNs,builds,updates,updateTerms,misses,promotions,invalidated,deferred:deferred?.stats??null,wallNs:timer()-start}};
}
function verify(){let checks=0,queries=0;const rows=[];for(const s of cases){const a=solve(s,"forward"),rs=modes.slice(1).map(m=>solve(s,m));for(const b of rs)for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=b.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,"paired interval containment");checks+=4}const merged=rs[3].metrics.deferred,raw=rs[2].metrics.deferred,guard=rs[4].metrics.deferred;ok(merged.peakEntries<=s.d&&merged.peakHistoryTerms<=W*s.d&&merged.peakMemoTerms<=W*s.d,"bounded history");checks+=3;
 if(s.shape==="cycle_cancel"){ok(merged.zeroNets>0&&merged.cancelledTerms>0,"cancelled changes exercised");checks+=2}
 if(s.shape==="expiry"){ok(merged.expired>0,"expired entries exercised");checks++}
 ok(4*guard.coreQuote<=5*guard.forwardQuote,"final guard");checks++;queries+=a.rows.length;rows.push({id:s.id,Q:s.Q,metrics:rs.map(x=>x.metrics),events:rs.map(x=>x.events)})}return {cases:cases.length,queries,checks,rows}}
module.exports={cases,modes,solve,verify};
if(require.main===module){const mode=process.argv[2];if(mode==="verify")console.log(JSON.stringify(verify()));else{const spec=cases[Number(process.argv[3])];ok(modes.includes(mode)&&spec,"worker arguments");const cpu=process.cpuUsage(),res=solve(spec,mode,()=>Number(process.hrtime.bigint())),used=process.cpuUsage(cpu);let rss=process.resourceUsage().maxRSS;try{const m=require("node:fs").readFileSync("/proc/self/status","utf8").match(/^VmHWM:\s+(\d+)\s+kB/m);if(m)rss=Number(m[1])}catch{}console.log(JSON.stringify({id:spec.id,mode,...res.metrics,cpuUs:used.user+used.system,rssKiB:rss,events:res.events,rows:res.rows},(_,x)=>typeof x==="bigint"?String(x):x))}}
