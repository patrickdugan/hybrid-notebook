"use strict";
function study(){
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
 let seed=35061207;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>8};
 function indices(d,k){const a=Array.from({length:d},(_,i)=>i);for(let i=0;i<k;i++){const j=i+rng()%(d-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
 const out={schema:"ix35-cached-adjoint-v1",qpu_seconds:0,scope:"Generic synthetic signed negacyclic scalar contractions only; no recovery oracle or cryptographic input.",batches:[],rootPlans:[],negativeControls:[]};
 let checks=0;
 for(const d of [8,32,128,512,1024]){
  const b=cosBasis(d);out.rootPlans.push({d,...b.rootWork,max_doubled_radius:String(b.maxrad)});
  for(const family of ["zero","sparse","quarter","dense"]){
   if(d===1024&&family!=="dense"&&family!=="sparse")continue;
   const f=Array(d).fill(0n),k=family==="zero"?0:family==="sparse"?Math.max(1,d/16):family==="quarter"?d/4:d;
   for(const j of indices(d,k))f[j]=BigInt((rng()%2?1:-1)*(1+rng()%31));
   const sharedBuild=mk(),fn=nz(f,sharedBuild),eta=l1(fn,sharedBuild),adj=rootAdj(f,b.mid,b.rad,fn,b);
   for(const pattern of ["dense","fresh_sparse","reused_sparse"]){
    const nQ=d===1024?8:16,cache=new Map(),fixed=indices(d,Math.max(1,d/16)),tot={forward:mk(),global:{...adj.build},tight:plus(adj.build,adj.tightExtra),lazy:mk()},common={...sharedBuild},rows=[],prefix=[];
    for(let q=0;q<nQ;q++){
     const h=Array(d).fill(0n),js=pattern==="dense"?Array.from({length:d},(_,i)=>i):pattern==="fresh_sparse"?indices(d,Math.max(1,d/16)):fixed;
     for(const j of js)h[j]=BigInt((rng()%2?1:-1)*(1+rng()%31));
     const w=mk(),hn=nz(h,w),hm=l1(hn,w);for(const key of Object.keys(common))common[key]+=w[key];
     const a=forward(f,fn,h,hn,b),g=dotCache(hn,hm,b,adj,eta,"global"),t=dotCache(hn,hm,b,adj,eta,"tight"),l=lazy(hn,hm,fn,b,eta,cache);
     const D=2n*S*max(1n,eta*hm);
     for(const x of [g,t,l]){ok(x.v===a.v,"adjoint center equality");ok(x.t>=a.t,"direct interval containment");ok(x.t*200n<=D,"radius target");checks+=3}
     ok(t.t<=g.t&&l.t===g.t,"tight and lazy envelope");checks+=2;
     if(d<=32){let direct=0n;for(const [i,x] of fn)for(const [j,y] of hn){const k=i+j;direct+=(k>=d?-1n:1n)*x*y*b.mid[k%d]}ok(direct===a.v,"independent scalar sum");checks++}
     for(const [key,x] of [["forward",a],["global",g],["tight",t],["lazy",l]])tot[key]=plus(tot[key],x.w);
     rows.push({q,nonzero:hn.length,cacheMisses:l.miss,forwardArm:a.arm,center:String(a.v),denominator:String(D),radii:Object.fromEntries([["forward",a],["global",g],["tight",t],["lazy",l]].map(([key,x])=>[key,String(x.t)])),costs:Object.fromEntries([["forward",a],["global",g],["tight",t],["lazy",l]].map(([key,x])=>[key,x.w]))});
     if([1,2,4,8,16].includes(q+1)){const scores=[1,4,16].map(H=>{const values=Object.fromEntries(Object.entries(tot).map(([m,w])=>[m,score(plus(w,common),H)]));const best=Object.keys(values).sort((a,b)=>values[a]-values[b]||a.localeCompare(b))[0];return {wideWeight:H,values,best}});prefix.push({queries:q+1,distinctRequestedCoordinates:cache.size,scores})}
    }
    out.batches.push({d,family,pattern,queryCount:nQ,kernelNonzeros:fn.length,eta:String(eta),rootBuildShared:b.rootWork,cacheBuild:adj.build,tightExtra:adj.tightExtra,cacheAlgorithm:adj.arm,radiusAlgorithm:adj.radiusArm,common,rows,prefix});
   }
  }
 }
 // Explicit negative: cancellations can make the forward radius zero while
 // any interval propagation that discards those dependencies remains loose.
 const f=[1n,1n],h=[1n,-1n],b={mid:[2n,4n],rad:[0n,2n],maxrad:2n};
 const w=mk(),fn=nz(f,w),hn=nz(h,w),adj=rootAdj(f,b.mid,b.rad,fn,b),a=forward(f,fn,h,hn,b),g=dotCache(hn,2n,b,adj,2n,"global"),t=dotCache(hn,2n,b,adj,2n,"tight");
 ok(a.t===0n&&t.t>0n&&g.t>=t.t,"cancellation control");checks++;
 out.negativeControls.push({kind:"interval dependency cancellation",kernel:f.map(String),input:h.map(String),forwardRadius:String(a.t),tightRadius:String(t.t),globalRadius:String(g.t)});
 const methods=["forward","global","tight","lazy"];
 out.summary={checks,batches:out.batches.length,queries:out.batches.reduce((s,x)=>s+x.queryCount,0),allRadiiMeet005:true,byWeight:[1,4,16].map(H=>({wideWeight:H,prefix:[1,2,4,8,16].map(n=>{const rows=out.batches.flatMap(x=>x.prefix.filter(y=>y.queries===n).map(y=>y.scores.find(z=>z.wideWeight===H)));return {queries:n,batches:rows.length,winners:Object.fromEntries(methods.map(m=>[m,rows.filter(r=>r.best===m).length])),strictCacheWins:rows.filter(r=>Math.min(r.values.global,r.values.tight,r.values.lazy)<r.values.forward).length}})})),largestDense:out.batches.filter(x=>x.d===1024&&x.family==="dense").map(x=>({pattern:x.pattern,prefix:x.prefix}))};
 return out;
}
const fs=require("node:fs"),path=require("node:path");const r=study();if(process.argv.includes("--check")){const frozen=JSON.parse(fs.readFileSync(path.join(__dirname,"results.json"),"utf8"));function discrete(o){for(const p of o.rootPlans){if(!Number.isFinite(p.cosineFloatDiagnostic)||p.cosineFloatDiagnostic>2e-14)throw Error("floating cosine diagnostic");delete p.cosineFloatDiagnostic;}return o;}if(JSON.stringify(discrete(r))!==JSON.stringify(discrete(frozen)))throw Error("receipt mismatch");}console.log(JSON.stringify(r.summary,null,2));
