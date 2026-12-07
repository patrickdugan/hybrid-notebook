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
// IX40: synthetic signed-shift contractions, fixed prospective policies.
const modes=["forward","rebuild","incremental","lazy","dispatch_full","dispatch_hybrid"];
const cases=[];
// Disjoint seeds from IX39. Pattern shift and mixed update schedules are explicit stress controls.
for(const d of [128,512,1024])for(const shape of ["sparse_reuse","dense_weak","dense_mid","dense_large","shift","mixed"]){
 const family=shape==="sparse_reuse"?"sparse":"dense",pattern=shape==="sparse_reuse"?"reused":shape==="shift"?"shift":"dense";
 const k=shape==="dense_weak"?1:shape==="dense_mid"?d/16:shape==="dense_large"?d:shape==="mixed"?-1:4;
 cases.push({id:cases.length,d,family,pattern,shape,Q:d===1024?128:256,E:8,k,seed:4061207+cases.length*911});
}
function convQuote(d,k,l){return Math.min(3*k*l+d,kscore(d)+3*d)}
function fullQuote(d,k){return convQuote(d,k,d)+6*d+2*k}
function solve(s,mode,timer=()=>0){
 const start=timer(),{d,Q,E,k}=s,r=rng(s.seed),b=basis(d),f=Array(d).fill(0),val=()=> (r(2)?1:-1)*(1+r(31));
 ok(2*kbound(d,31,31)<2**53,"forward integer bound");for(const i of indices(d,s.family==="dense"?d:d/16,r))f[i]=val();
 let fn=nz(f),eta=fn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n),z=null,lazy=new Map();
 const fixed=indices(d,d/16,r),setup=timer()-start,rows=[],events=[];
 let builds=0,updates=0,updateTerms=0,buildNs=0,updateNs=0,queryNs=0,misses=0,controllerNs=0,invalidated=0,promotions=0,maintenanceScore=0;
 const rebuild=()=>{const t=timer();z=full(f,b);buildNs+=timer()-t;builds++;maintenanceScore+=fullQuote(d,fn.length)};
 const update=delta=>{updateAll(z,delta,b);updates++;updateTerms+=d*delta.length;maintenanceScore+=3*d*delta.length};
 if(["rebuild","incremental","dispatch_full"].includes(mode))rebuild();
 for(let ep=0;ep<E;ep++){
  let change=0,action="none";
  if(ep){const t=timer(),delta=[],count=k===-1?[1,d,d/16,1,d/4,1,d][ep-1]:k;
   for(const i of indices(d,count,r)){const old=f[i],x=val();f[i]=x;eta+=BigInt(Math.abs(x)-Math.abs(old));if(x!==old)delta.push([i,BigInt(x-old)])}fn=nz(f);change=delta.length;
   if(change){
    if(mode==="rebuild"){rebuild();action="rebuild"}
    if(mode==="incremental"){update(delta);action="update"}
    if(mode==="lazy"){updateTerms+=lazy.size*change;maintenanceScore+=3*lazy.size*change;updateLazy(lazy,delta,b);updates++;action="lazy_update"}
    if(mode.startsWith("dispatch")){
     const t0=timer();let decision;
     if(z)decision=3*d*change<=fullQuote(d,fn.length)?"update":"rebuild";
     else decision=change<=fn.length?"lazy_update":"invalidate";
     controllerNs+=timer()-t0;
     if(decision==="update")update(delta);
     if(decision==="rebuild")rebuild();
     if(decision==="lazy_update"){updateTerms+=lazy.size*change;maintenanceScore+=3*lazy.size*change;updateLazy(lazy,delta,b);updates++}
     if(decision==="invalidate"){invalidated+=lazy.size;lazy.clear()}
     action=decision;
    }
   }updateNs+=timer()-t;
  }
  const event={ep,change,action,cacheBefore:z?d:lazy.size,fn:fn.length,promotedAt:null};events.push(event);
  for(let q=0;q<Q/E;q++){
   const t=timer(),h=Array(d).fill(0),pat=s.pattern==="shift"?(ep<2?"reused":ep<4?"fresh":ep<6?"dense":"reused"):s.pattern;
   const J=pat==="dense"?Array.from({length:d},(_,i)=>i):pat==="reused"?fixed:indices(d,d/16,r);for(const i of J)h[i]=val();const hn=nz(h),hm=hn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n);let a;
   if(mode==="dispatch_hybrid"&&!z){const t0=timer(),missing=hn.filter(([j])=>!lazy.has(j)).length,promote=fullQuote(d,fn.length)<=missing*(3*fn.length+1);controllerNs+=timer()-t0;if(promote){rebuild();invalidated+=lazy.size;lazy.clear();promotions++;event.promotedAt=q}}
   if(mode==="forward")a=forward(f,h,fn,hn,b);
   else if(!z){for(const [j] of hn)if(!lazy.has(j)){lazy.set(j,coordinate(fn,j,b));misses++;maintenanceScore+=3*fn.length+1}a=serve(hn,lazy,(m,j)=>m.get(j),eta,hm,b)}
   else a=serve(hn,z,(m,j)=>m[j],eta,hm,b);
   const D=2n*S*(eta*hm>0n?eta*hm:1n);ok(200n*a[1]<=D,"directed radius");rows.push([a[0],a[1],D]);queryNs+=timer()-t;
  }event.cacheAfter=z?d:lazy.size;
 }
 return {rows,events,metrics:{setup,buildNs,updateNs,queryNs,controllerNs,builds,updates,updateTerms,misses,invalidated,promotions,maintenanceScore,wallNs:timer()-start}};
}
function verify(){let checks=0,queries=0;const rows=[];for(const s of cases){const a=solve(s,"forward"),results=modes.slice(1).map(m=>solve(s,m));for(const b of results)for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=b.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,"forward interval containment");checks+=4}const fullHybrid=results[3];for(const e of fullHybrid.events)if(e.change){ok(e.action===(3*s.d*e.change<=fullQuote(s.d,e.fn)?"update":"rebuild"),"maintenance dispatch");checks++}queries+=a.rows.length;rows.push({id:s.id,Q:s.Q,counts:results.map(x=>x.metrics),dispatch:results.slice(-2).map(x=>x.events)})}return {cases:cases.length,queries,checks,rows}}
module.exports={cases,modes,solve,verify};
if(require.main===module){const mode=process.argv[2];if(mode==="verify")console.log(JSON.stringify(verify()));else{const spec=cases[Number(process.argv[3])];ok(modes.includes(mode)&&spec,"worker arguments");const cpu=process.cpuUsage(),res=solve(spec,mode,()=>Number(process.hrtime.bigint())),used=process.cpuUsage(cpu);let rss=process.resourceUsage().maxRSS;try{const m=require("node:fs").readFileSync("/proc/self/status","utf8").match(/^VmHWM:\s+(\d+)\s+kB/m);if(m)rss=Number(m[1])}catch{}console.log(JSON.stringify({id:spec.id,mode,...res.metrics,cpuUs:used.user+used.system,rssKiB:rss,events:res.events,rows:res.rows},(_,x)=>typeof x==="bigint"?String(x):x))}}
