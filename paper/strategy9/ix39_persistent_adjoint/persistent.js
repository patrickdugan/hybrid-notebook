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
const cases=[
 [32,"sparse","reused",32,4,1],[128,"dense","dense",128,8,1],[128,"sparse","fresh",128,8,4],
 [128,"dense","dense",32,1,0],[512,"dense","dense",512,8,1],[512,"dense","dense",512,8,16],
 [512,"sparse","fresh",512,8,4],[512,"dense","reused",2048,8,1],
 [512,"dense","dense",128,8,512],[1024,"sparse","reused",512,8,4],
 [1024,"dense","dense",2048,8,1],[1024,"dense","dense",32,4,1024]
].map(([d,family,pattern,Q,E,k],i)=>({id:i,d,family,pattern,Q,E,k,seed:39061207+i*137}));
const modes=["forward","rebuild","incremental","lazy"];
function solve(s,mode,timer=()=>0){const start=timer(),{d,Q,E,k}=s,r=rng(s.seed),b=basis(d),f=Array(d).fill(0),val=()=> (r(2)?1:-1)*(1+r(31));
 ok(2*kbound(d,31,31)<2**53,"forward integer bound");for(const i of indices(d,s.family==="dense"?d:d/16,r))f[i]=val();let fn=nz(f),eta=fn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n),z=null,lazy=new Map();const fixed=indices(d,d/16,r),setup=timer()-start,rows=[];let builds=0,updates=0,updateTerms=0,buildNs=0,updateNs=0,queryNs=0,misses=0;
 if(mode==="rebuild"||mode==="incremental"){const t=timer();z=full(f,b);buildNs+=timer()-t;builds++}
 for(let ep=0;ep<E;ep++){
  if(ep){const t=timer(),delta=[];for(const i of indices(d,k,r)){const old=f[i],x=val();f[i]=x;eta+=BigInt(Math.abs(x)-Math.abs(old));if(x!==old)delta.push([i,BigInt(x-old)])}fn=nz(f);
   if(mode==="rebuild"&&delta.length){const a=timer();z=full(f,b);buildNs+=timer()-a;builds++}
   if(mode==="incremental"&&delta.length){updateAll(z,delta,b);updates++;updateTerms+=d*delta.length}
   if(mode==="lazy"&&delta.length){updateTerms+=lazy.size*delta.length;updateLazy(lazy,delta,b);updates++}updateNs+=timer()-t;
  }
  for(let q=0;q<Q/E;q++){const t=timer(),h=Array(d).fill(0),J=s.pattern==="dense"?Array.from({length:d},(_,i)=>i):s.pattern==="reused"?fixed:indices(d,d/16,r);for(const i of J)h[i]=val();const hn=nz(h),hm=hn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n);let a;
   if(mode==="forward")a=forward(f,h,fn,hn,b);
   else if(mode==="lazy"){for(const [j] of hn)if(!lazy.has(j)){lazy.set(j,coordinate(fn,j,b));misses++}a=serve(hn,lazy,(m,j)=>m.get(j),eta,hm,b)}
   else a=serve(hn,z,(m,j)=>m[j],eta,hm,b);
   const D=2n*S*(eta*hm>0n?eta*hm:1n);ok(200n*a[1]<=D,"directed radius");rows.push([a[0],a[1],D]);queryNs+=timer()-t;
  }
 }return {rows,metrics:{setup,buildNs,updateNs,queryNs,builds,updates,updateTerms,misses,wallNs:timer()-start}};
}
function verify(){let checks=0,queries=0;const rows=[];for(const s of cases){const a=solve(s,"forward"),results=modes.slice(1).map(m=>solve(s,m));for(const b of results)for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=b.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,"forward interval containment");checks+=4}queries+=a.rows.length;rows.push({id:s.id,Q:s.Q,counts:results.map(x=>x.metrics)})}return {cases:cases.length,queries,checks,rows}}
module.exports={cases,modes,solve,verify};
if(require.main===module){const mode=process.argv[2];if(mode==="verify")console.log(JSON.stringify(verify()));else{const spec=cases[Number(process.argv[3])];ok(modes.includes(mode)&&spec,"worker arguments");const cpu=process.cpuUsage(),res=solve(spec,mode,()=>Number(process.hrtime.bigint()/1n)),used=process.cpuUsage(cpu);let rss=process.resourceUsage().maxRSS;try{const m=require("node:fs").readFileSync("/proc/self/status","utf8").match(/^VmHWM:\s+(\d+)\s+kB/m);if(m)rss=Number(m[1])}catch{}console.log(JSON.stringify({id:spec.id,mode,...res.metrics,cpuUs:used.user+used.system,rssKiB:rss,rows:res.rows},(_,x)=>typeof x==="bigint"?String(x):x))}}
