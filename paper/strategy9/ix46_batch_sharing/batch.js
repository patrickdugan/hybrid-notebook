"use strict";
const {S,ab,ok,basis,kbound,kscore,forward,full,coordinate,serve,rng,indices,nz,conv}=require('./kernel');
const modes=['forward','proportional','orbit','union','batch_dispatch','persistent','eager'];
const cases=[];
for(const d of [128,512,1024])for(const shape of ['shared','proportional','orbit','churn','short','mixed','fixed_sparse','fixed_dense']){
 const E=shape.startsWith('fixed')?64:8,B=shape==='short'?1:shape.startsWith('fixed')?8:8;
 cases.push({id:cases.length,d,shape,E,B,seed:4661207+cases.length*977});
}
// Separate long fixed-operator seeds, predeclared before measuring.
for(const d of [512,1024])cases.push({id:cases.length,d,shape:'fixed_dense',E:256,B:8,seed:4691000+d});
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
function stream(s){const {d,shape,E,B}=s,r=rng(s.seed),val=()=> (r(2)?1:-1)*(1+r(31)),small=()=> (r(2)?1:-1)*(1+r(7)),f=Array(d).fill(0);
 for(const i of indices(d,['short','fixed_sparse'].includes(shape)?d/16:d,r))f[i]=val();const fixed=indices(d,d/16,r),part=indices(d,d,r);let t=0;
 return {next(){if(t===E)return null;const ep=t++,delta=[];if(ep&&!shape.startsWith('fixed')){const count=shape==='churn'?d:shape==='mixed'&&ep%4===0?d:shape==='short'?1:4;for(const i of indices(d,count,r)){const x=val(),old=f[i];if(x!==old){delta.push([i,x-old]);f[i]=x}}}
 const fn=nz(f),eta=mass(f),batch=[];const base=Array(d).fill(0);if(shape==='proportional'||shape==='orbit')for(const i of (shape==='orbit'?part:fixed))base[i]=small();
 for(let q=0;q<B;q++){let h;if(shape==='proportional'||shape==='orbit'){const p=shape==='orbit'?(q%4===0?0:r(2*d)):0,a=[1,-1,2,-3][q%4];h=shift(base,p).map(x=>a*x)}else{h=Array(d).fill(0);const J=shape==='fixed_dense'||shape==='churn'&&ep%2===0||shape==='mixed'&&ep%4>=2?part:shape==='mixed'?indices(d,d/16,r):fixed;for(const i of J)h[i]=val()}
 const hn=nz(h),hm=mass(h);batch.push({h,hn,hm,D:2n*S*(eta*hm>0n?eta*hm:1n)})}return {ep,f,fn,eta,delta,batch}}}}
function solve(s,mode,timer=()=>0){const start=timer(),{d}=s,b=basis(d),g=stream(s),rows=[],prefix=[],cache=new Map();let z=null,setup=timer()-start;
 ok(2*kbound(d,31,31)<2**53,'integer bound');const c={convolutions:0,shiftDots:0,groupHits:0,planVisits:0,coordTerms:0,builds:0,discarded:0,forwardBatches:0,cacheBatches:0};let generationNs=0,computeNs=0;
 while(true){let t=timer(),e=g.next();generationNs+=timer()-t;if(!e)break;t=timer();const {ep,f,fn,eta,delta,batch}=e,k=fn.length;
 if(delta.length){c.discarded+=cache.size+(z?d:0);cache.clear();z=null}
 let out,groups=null;const direct=()=>{c.forwardBatches++;c.convolutions+=batch.length;return batch.map(q=>forward(f,q.h,fn,q.hn,b))};
 const cached=(local=false)=>{c.cacheBatches++;const C=local?new Map():cache,union=[...new Set(batch.flatMap(q=>q.hn.map(([j])=>j)))],missing=z&&!local?[]:union.filter(j=>!C.has(j));c.planVisits+=batch.reduce((a,q)=>a+q.hn.length,0);let adj=local?null:z;
  if(!adj&&buildQuote(d,k)<9*k*missing.length+missing.length){adj=full(f,b);c.builds++;if(!local){c.discarded+=C.size;C.clear();z=adj}}
  if(!adj)for(const j of missing){C.set(j,coordinate(fn,j,b));c.coordTerms+=k}
  return batch.map(q=>serve(q.hn,adj||C,(a,j)=>adj?a[j]:a.get(j),eta,q.hm,b))};
 if(mode==='forward')out=direct();else if(mode==='proportional'||mode==='orbit'){groups=group(batch,mode==='orbit',c);c.forwardBatches++;out=grouped(f,fn,groups,b,c,mode==='orbit')}
 else if(mode==='union')out=cached(true);else if(mode==='eager'){if(!z){z=full(f,b);c.builds++}c.cacheBatches++;out=batch.map(q=>serve(q.hn,z,(a,j)=>a[j],eta,q.hm,b))}
 else{groups=group(batch,false,c);const union=[...new Set(batch.flatMap(q=>q.hn.map(([j])=>j)))],missing=mode==='persistent'?(z?0:union.filter(j=>!cache.has(j)).length):union.length,service=batch.reduce((a,q)=>a+q.hn.length,0);c.planVisits+=service;
  const F=groups.reduce((a,x)=>a+fQuote(d,k,x.hn.length),0),C=(mode==='persistent'&&z?0:Math.min(buildQuote(d,k),9*k*missing+missing))+9*service+8;
  if(C<=F)out=cached(mode==='batch_dispatch');else{c.forwardBatches++;out=grouped(f,fn,groups,b,c,false)}}
 for(let i=0;i<out.length;i++){const [v,r]=out[i],D=batch[i].D;ok(200n*r<=D,'radius');rows.push([v,r,D])}computeNs+=timer()-t;prefix.push({epoch:ep+1,queries:rows.length,wallNs:timer()-start,computeNs,counts:{...c}});
 }return {rows,prefix,metrics:{wallNs:timer()-start,setup,generationNs,computeNs,...c}}}
function audit(dim=0){let checks=0,queries=0,orbitChecks=0;for(const d of [4,8,16]){const r=rng(46000+d);for(let t=0;t<32;t++){const h=Array.from({length:d},()=>t===0?0:r(7)-3),q={h,hn:nz(h)},n=normal(q,true),a=typeof n.primitive==='function'?n.primitive():n.primitive;for(let p=0;p<2*d;p++){const v=shift(h,p),m=normal({h:v,hn:nz(v)},true),u=typeof m.primitive==='function'?m.primitive():m.primitive;ok(m.key===n.key&&shift(u,m.p).every((x,i)=>x*m.scale===v[i]),'orbit canonical and reconstruction');orbitChecks+=2}}}
 const roster=cases.filter(c=>!dim||c.d===dim),details=[];for(const s of roster){const a=solve(s,'forward'),arms=[];for(const m of modes.slice(1)){const z=solve(s,m);ok(z.rows.length===a.rows.length,'row count');for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=z.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,'paired exact interval');if(m==='orbit'||m==='proportional')ok(t===r,'exact forward radius');checks+=m==='orbit'||m==='proportional'?5:4}
 if(!s.shape.startsWith('fixed')){const E=Math.floor(s.E/2),p=solve({...s,E},m);ok(JSON.stringify(p.prefix)===JSON.stringify(z.prefix.slice(0,E)),'prefix nonanticipation');checks++}arms.push({mode:m,...z.metrics,prefix:z.prefix.map(x=>({epoch:x.epoch,queries:x.queries,counts:x.counts}))})}queries+=a.rows.length;details.push({case:s,queries:a.rows.length,forward:a.metrics,arms})}return {cases:roster.length,queries,checks,orbitChecks,details}}
module.exports={cases,modes,solve,audit};
if(require.main===module){const m=process.argv[2];if(m==='audit')console.log(JSON.stringify(audit(Number(process.argv[3]||0))));else if(m==='plan')console.log(JSON.stringify({cases,modes}));else{const s=cases[Number(process.argv[3])];ok(s&&modes.includes(m),'arguments');const cpu=process.cpuUsage(),a=solve(s,m,()=>Number(process.hrtime.bigint())),u=process.cpuUsage(cpu);console.log(JSON.stringify({id:s.id,mode:m,...a.metrics,cpuUs:u.user+u.system,rssKiB:process.resourceUsage().maxRSS,prefix:a.prefix,rows:a.rows},(_,v)=>typeof v==='bigint'?String(v):v))}}
