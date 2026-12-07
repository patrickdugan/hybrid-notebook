"use strict";
function makeKernels(){
 const ok=(v,m)=>{if(!v)throw Error(m)};
 const abs=x=>x<0n?-x:x, max=(a,b)=>a>b?a:b, S=1n<<96n, lim=1n<<53n;
 const mk=()=>({na:0,nm:0,wa:0,wm:0,visits:0,slots:0});
 const plus=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+b[k]]));
 const score=(w,H)=>w.na+w.nm+w.visits+w.slots+H*(w.wa+w.wm);
 const add=(a,b,w,wide)=>{w[wide?"wa":"na"]++;const z=a+b;if(!wide)ok(abs(a)<lim&&abs(b)<lim&&abs(z)<lim,"narrow addition overflow");return z};
 const mul=(a,b,w,wide)=>{w[wide?"wm":"nm"]++;const z=a*b;if(!wide)ok(abs(a)<lim&&abs(b)<lim&&abs(z)<lim,"narrow product overflow");return z};
 const zero=(d,w)=>{w.slots+=d;return Array(d).fill(0n)};
 const nz=(a,w)=>{const b=[];for(let i=0;i<a.length;i++){w.visits++;if(a[i]!==0n){b.push([i,a[i]]);w.slots+=2}}return b};
 const ceilSqrt=n=>{ok(n>=0n,"sqrt domain");if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));for(;;){const y=(x+n/x)>>1n;if(y>=x)return x*x===n?x:x+1n;x=y}};
 function rootTable(L){
  let a=[[S,S],[0n,0n],[-S,-S],[0n,0n]],sqrt=0;
  while(a.length<L){const n=a.length,b=[];for(let j=0;j<2*n;j++){
   if(!(j&1)){b.push(a[j/2]);continue}
   const [l,u]=a[j%n],lo2=(S+l)*S/2n,hi2=(S+u)*S/2n;
   const lo=ceilSqrt(lo2),floor=lo*lo===lo2?lo:lo-1n,hi=ceilSqrt(hi2);sqrt+=2;
   b.push(n<2*j&&2*j<3*n?[-hi,-floor]:[floor,hi])
  }a=b}
  return {a,sqrt};
 }
 function cosBasis(d){
  const L=8*d,{a,sqrt}=rootTable(L);let k=1;const mid=[],rad=[];
  for(let j=0;j<d;j++){const [l,u]=a[k];mid.push(l+u);rad.push(u-l);ok(l<=u,"root interval");k=k*5%L}
  ok(k===1+L/2,"signed generator order");
  let err=0;if(d<=128){k=1;for(let j=0;j<d;j++){err=Math.max(err,Math.abs(Number(mid[j])/Number(2n*S)-Math.cos(2*Math.PI*k/L)));k=k*5%L}ok(err<2e-14,"float sanity")}
  return {mid,rad,maxrad:rad.reduce(max,0n),rootWork:{entries:L,sqrt,cosineFloatDiagnostic:err}};
 }
 function karat(a,b,w,wide){
  const n=a.length;
  if(n<=16){const z=zero(2*n,w);for(let i=0;i<n;i++)for(let j=0;j<n;j++){w.visits++;z[i+j]=add(z[i+j],mul(a[i],b[j],w,wide),w,wide)}return z}
  const k=n/2,a0=a.slice(0,k),a1=a.slice(k),b0=b.slice(0,k),b1=b.slice(k);w.slots+=2*n;
  const as=a0.map((v,i)=>add(v,a1[i],w,wide)),bs=b0.map((v,i)=>add(v,b1[i],w,wide));w.slots+=n;
  const p=karat(a0,b0,w,wide),q=karat(a1,b1,w,wide),r=karat(as,bs,w,wide),z=zero(2*n,w);
  for(let i=0;i<n;i++){z[i]=add(z[i],p[i],w,wide);z[i+n]=add(z[i+n],q[i],w,wide);z[i+k]=add(z[i+k],add(add(r[i],-p[i],w,wide),-q[i],w,wide),w,wide);w.visits+=3}
  return z;
 }
 function kcost(n,wide){
  const w=mk(),A=wide?"wa":"na",M=wide?"wm":"nm";
  if(n<=16){w[A]=w[M]=w.visits=n*n;w.slots=2*n;return w}
  const t=kcost(n/2,wide);for(const k of Object.keys(w))w[k]=3*t[k];w[A]+=6*n;w.visits+=3*n;w.slots+=5*n;return w;
 }
 function pred(d,k1,k2,wide){
  const a=mk(),b=kcost(d,wide),A=wide?"wa":"na",M=wide?"wm":"nm";
  a[A]=a[M]=a.visits=k1*k2;a.slots=d;
  b[A]+=d;b.visits+=d;b.slots+=d;
  return score(a,1)<=score(b,1)?{arm:"sparse",w:a}:{arm:"karatsuba",w:b}
 }
 function conv(a,b,an,bn,neg,wide,w){
  const d=a.length,{arm,w:expected}=pred(d,an.length,bn.length,wide);const v=mk();let z;
  if(arm==="sparse"){z=zero(d,v);for(const [i,x] of an)for(const [j,y] of bn){const k=i+j,t=k>=d&&neg?-x:x;v.visits++;z[k%d]=add(z[k%d],mul(t,y,v,wide),v,wide)}}
  else {const u=karat(a,b,v,wide);z=Array.from({length:d},(_,i)=>add(u[i],neg?-u[i+d]:u[i+d],v,wide));v.visits+=d;v.slots+=d}
  ok(JSON.stringify(v)===JSON.stringify(expected),"convolution work mismatch");
  for(const k of Object.keys(w))w[k]+=v[k];return {z,arm};
 }
 function dot(a,b,w,wide=true){let z=0n;for(let i=0;i<a.length;i++){w.visits++;if(a[i]!==0n&&b[i]!==0n)z=add(z,mul(a[i],b[i],w,wide),w,wide)}return z}
 function sparseDot(h,b,w){let z=0n;for(const [i,x] of h){w.visits++;if(b[i]!==0n)z=add(z,mul(x,b[i],w,true),w,true)}return z}
 function l1(a,w){let z=0n;for(const [,x] of a){w.visits++;z=add(z,abs(x),w,false)}return z}
 function rootAdj(f,mid,rad,fn,basis){
  const d=f.length,w=mk(),fstar=f.map((x,i)=>i===0?x:-f[d-i]);w.slots+=d;w.visits+=d;
  const star=nz(fstar,w),mn=nz(mid,w);
  const b=conv(fstar,mid,star,mn,true,true,w);
  const base={...w};
  const q=mk(),g=fstar.map(abs);q.slots+=d;q.visits+=d;const gn=nz(g,q),rn=nz(rad,q);
  const z=conv(g,rad,gn,rn,false,true,q);
  return {b:b.z,r:z.z,build:base,tightExtra:q,arm:b.arm,radiusArm:z.arm};
 }
 function forward(f,fn,h,hn,b){
  const w=mk(),r=conv(f,h,fn,hn,true,false,w);let v=0n,t=0n;
  for(let i=0;i<r.z.length;i++){const x=r.z[i];w.visits++;if(x!==0n){if(b.mid[i]!==0n)v=add(v,mul(x,b.mid[i],w,true),w,true);if(b.rad[i]!==0n)t=add(t,mul(abs(x),b.rad[i],w,true),w,true)}}
  return {v,t,w,arm:r.arm};
 }
 function dotCache(hn,hMass,b,adj,eta,mode){
  const w=mk(),v=sparseDot(hn,adj.b,w);let t;
  if(mode==="global"){t=mul(mul(eta,b.maxrad,w,true),hMass,w,true)}
  else{t=0n;for(const [i,x] of hn){w.visits++;if(adj.r[i]!==0n)t=add(t,mul(abs(x),adj.r[i],w,true),w,true)}}
  return {v,t,w};
 }
 function lazy(hn,hMass,fn,b,eta,cache){
  const w=mk(),d=b.mid.length;let v=0n,miss=0;
  for(const [j,h] of hn){w.visits++;if(!cache.has(j)){
   let z=0n;for(const [i,x] of fn){w.visits++;const k=i+j,m=b.mid[k%d];if(m!==0n)z=add(z,mul(k>=d?-x:x,m,w,true),w,true)}
   cache.set(j,z);w.slots++;miss++;
  }const u=cache.get(j);if(u!==0n)v=add(v,mul(h,u,w,true),w,true)}
  return {v,t:mul(mul(eta,b.maxrad,w,true),hMass,w,true),w,miss};
 }

 // Uninstrumented exact path. The forward convolution uses Number only
 // under an explicit intermediate-integer bound, then returns BigInt coefficients.
 function bound(n,M,N){
  if(n<=16)return Math.max(M,N,n*M*N);
  return Math.max(2*M,2*N,5*bound(n/2,2*M,2*N));
 }
 function plainKarat(a,b,z0){
  const n=a.length,z=Array(2*n).fill(z0);
  if(n<=16){for(let i=0;i<n;i++)for(let j=0;j<n;j++)z[i+j]+=a[i]*b[j];return z}
  const k=n/2,a0=a.slice(0,k),a1=a.slice(k),b0=b.slice(0,k),b1=b.slice(k);
  const p=plainKarat(a0,b0,z0),q=plainKarat(a1,b1,z0),
   r=plainKarat(a0.map((x,i)=>x+a1[i]),b0.map((x,i)=>x+b1[i]),z0);
  for(let i=0;i<n;i++){z[i]+=p[i];z[i+n]+=q[i];z[i+k]+=r[i]-p[i]-q[i]}
  return z;
 }
 function plainConv(a,b,an,bn,neg,wide){
  const d=a.length,arm=pred(d,an.length,bn.length,wide).arm,z0=wide?0n:0;
  if(arm==="sparse"){
   const z=Array(d).fill(z0);
   for(const [i,x] of an)for(const [j,y] of bn){const k=i+j;z[k%d]+=(neg&&k>=d?-x:x)*y}
   return z;
  }
  const u=plainKarat(a,b,z0);
  return Array.from({length:d},(_,i)=>neg?u[i]-u[i+d]:u[i]+u[i+d]);
 }
 function fastForward(ctx,h,hn){
  const z=plainConv(ctx.fNumber,h.map(Number),ctx.fnNumber,hn.map(([i,x])=>[i,Number(x)]),true,false);
  let v=0n,t=0n;
  for(let i=0;i<z.length;i++)if(z[i]!==0){
   const x=BigInt(z[i]);v+=x*ctx.b.mid[i];t+=abs(x)*ctx.b.rad[i];
  }return {v,t};
 }
 function buildFull(ctx){
  const d=ctx.d,fstar=ctx.f.map((x,i)=>i===0?x:-ctx.f[d-i]);
  const fs=fstar.flatMap((x,i)=>x===0n?[]:[[i,x]]),mn=ctx.b.mid.flatMap((x,i)=>x===0n?[]:[[i,x]]);
  return plainConv(fstar,ctx.b.mid,fs,mn,true,true);
 }
 function coordinate(ctx,j){
  let v=0n;for(const [i,x] of ctx.fn){const k=i+j;v+=(k>=ctx.d?-x:x)*ctx.b.mid[k%ctx.d]}return v;
 }
 function serve(ctx,hn,hm,get){
  let v=0n;for(const [j,h] of hn){const x=get(j);ok(typeof x==="bigint","cache miss");v+=h*x}
  return {v,t:ctx.eta*ctx.b.maxrad*hm};
 }
 function fixture(spec){
  const d=spec.d;ok([32,128,512,1024].includes(d),"dimension");
  let seed=spec.seed>>>0;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>8};
  function indices(k){const a=Array.from({length:d},(_,i)=>i);for(let i=0;i<k;i++){const j=i+rng()%(d-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
  const k=spec.family==="sparse"?Math.max(1,d/16):spec.family==="dense"?d:0;
  ok(k>0,"family");
  const val=()=>BigInt((rng()%2?1:-1)*(1+rng()%31));
  const f=Array(d).fill(0n);for(const j of indices(k))f[j]=val();
  const fn=f.flatMap((x,i)=>x===0n?[]:[[i,x]]),eta=fn.reduce((a,[,x])=>a+abs(x),0n);
  const proofBound=2*bound(d,31,31);
  ok(Number.isSafeInteger(proofBound)&&proofBound<2**53,"safe integer proof bound");
  const ctx={d,f,fn,eta,b:cosBasis(d),fNumber:f.map(Number),fnNumber:fn.map(([i,x])=>[i,Number(x)]),proofBound};
  const fixed=indices(Math.max(1,d/16)),queries=[];
  for(let q=0;q<spec.queries;q++){
   const pattern=spec.pattern==="shift"?(q<4?"reused":q<8?"fresh":"dense"):spec.pattern;
   const h=Array(d).fill(0n),js=pattern==="dense"?Array.from({length:d},(_,i)=>i):pattern==="fresh"?indices(fixed.length):fixed;
   for(const j of js)h[j]=val();
   const hn=h.flatMap((x,i)=>x===0n?[]:[[i,x]]),hm=hn.reduce((a,[,x])=>a+abs(x),0n);
   queries.push({h,hn,hm,J:hn.map(([i])=>i),denominator:2n*S*max(1n,eta*hm),key:spec.d+":"+spec.family+":"+hn.length});
  }
  return {ctx,queries};
 }
 function verify(spec){
  const {ctx,queries}=fixture(spec),full=buildFull(ctx),memo=new Map();
  let checks=0;for(const q of queries){
   const a=forward(ctx.f,ctx.fn,q.h,q.hn,ctx.b),b=fastForward(ctx,q.h,q.hn),
    g=serve(ctx,q.hn,q.hm,j=>full[j]),l=serve(ctx,q.hn,q.hm,j=>{if(!memo.has(j))memo.set(j,coordinate(ctx,j));return memo.get(j)});
   ok(a.v===b.v&&a.t===b.t,"fast exact forward replay");ok(a.v===g.v&&g.v===l.v,"adjoint midpoint");
   ok(g.t===l.t&&g.t>=a.t&&200n*g.t<=q.denominator,"directed interval containment");
   checks+=5;
  }return {id:spec.id,checks,queries:queries.length,proofBound:ctx.proofBound};
 }
 return {fixture,verify,forward:(ctx,h,hn)=>forward(ctx.f,ctx.fn,h,hn,ctx.b),fastForward,buildFull,coordinate,serve};
}

module.exports={makeKernels};
