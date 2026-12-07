// Generated verbatim slices of the pinned IX-46/47/48 case rosters and stream functions.
// The supplied kernel is the identical pinned IX-39 generic kernel used by all three.
"use strict";
module.exports=function(kernel){
const {S,rng,indices,nz}=kernel;
const mass=a=>a.reduce((s,x)=>s+BigInt(Math.abs(x)),0n);
function shift(h,p){const d=h.length;return Array.from({length:d},(_,j)=>{const k=(j-p+2*d)%(2*d);return k<d?h[k]:-h[k-d]})}
const groups=[];
{
// ix46_batch_sharing/batch.js blob fcafa763f1c89f6d1626b91affc7879255100358
const cases=[];
for(const d of [128,512,1024])for(const shape of ['shared','proportional','orbit','churn','short','mixed','fixed_sparse','fixed_dense']){
 const E=shape.startsWith('fixed')?64:8,B=shape==='short'?1:shape.startsWith('fixed')?8:8;
 cases.push({id:cases.length,d,shape,E,B,seed:4661207+cases.length*977});
}
// Separate long fixed-operator seeds, predeclared before measuring.
for(const d of [512,1024])cases.push({id:cases.length,d,shape:'fixed_dense',E:256,B:8,seed:4691000+d});
function stream(s){const {d,shape,E,B}=s,r=rng(s.seed),val=()=> (r(2)?1:-1)*(1+r(31)),small=()=> (r(2)?1:-1)*(1+r(7)),f=Array(d).fill(0);
 for(const i of indices(d,['short','fixed_sparse'].includes(shape)?d/16:d,r))f[i]=val();const fixed=indices(d,d/16,r),part=indices(d,d,r);let t=0;
 return {next(){if(t===E)return null;const ep=t++,delta=[];if(ep&&!shape.startsWith('fixed')){const count=shape==='churn'?d:shape==='mixed'&&ep%4===0?d:shape==='short'?1:4;for(const i of indices(d,count,r)){const x=val(),old=f[i];if(x!==old){delta.push([i,x-old]);f[i]=x}}}
 const fn=nz(f),eta=mass(f),batch=[];const base=Array(d).fill(0);if(shape==='proportional'||shape==='orbit')for(const i of (shape==='orbit'?part:fixed))base[i]=small();
 for(let q=0;q<B;q++){let h;if(shape==='proportional'||shape==='orbit'){const p=shape==='orbit'?(q%4===0?0:r(2*d)):0,a=[1,-1,2,-3][q%4];h=shift(base,p).map(x=>a*x)}else{h=Array(d).fill(0);const J=shape==='fixed_dense'||shape==='churn'&&ep%2===0||shape==='mixed'&&ep%4>=2?part:shape==='mixed'?indices(d,d/16,r):fixed;for(const i of J)h[i]=val()}
 const hn=nz(h),hm=mass(h);batch.push({h,hn,hm,D:2n*S*(eta*hm>0n?eta*hm:1n)})}return {ep,f,fn,eta,delta,batch}}}}
groups.push({study:46,cases,stream});
}
{
// ix47_stable_admission/stable.js blob 7d1d1b714c16b591d4dce2aad433f1f563928efa
const cases=[];
for(const d of [128,512,1024])for(const shape of ['short','churn','bursty','abrupt','fixed_sparse','fixed_dense','proportional','orbit']){
 const E=shape==='short'?16:shape==='churn'?12:shape==='bursty'?48:shape==='abrupt'?40:shape.startsWith('fixed')?64:16;
 const B=shape==='short'?1:shape==='churn'?4:8;
 cases.push({id:cases.length,d,shape,E,B,seed:4761207+cases.length*977});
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
groups.push({study:47,cases,stream});
}
{
// ix48_lifetime_admission/lifetime.js blob 0fe2e190706c92faab0db69ca54d21dacfac17a4
const shapes=['onebatch','alternating','geometric','regime','fixed_dense','fixed_sparse','proportional'];
const cases=[];
for(const d of [128,512,1024])for(const shape of shapes){
 const E=shape.startsWith('fixed')?40:24,B=shape==='onebatch'?4:shape==='proportional'?6:4;
 cases.push({id:cases.length,d,shape,E,B,seed:4861207+cases.length*977});
}
function stream(s){
 const {d,shape,E,B}=s,r=rng(s.seed),life=rng(s.seed+91039),val=()=> (r(2)?1:-1)*(1+r(31)),f=Array(d).fill(0);
 for(const i of indices(d,shape==='fixed_sparse'?d/16:d,r))f[i]=val();
 const fixed=indices(d,d/16,r),part=indices(d,d,r);let ep=0,end=0,seg=0;
 function duration(t){
  if(shape.startsWith('fixed'))return 1000000;
  if(shape==='onebatch')return 1;
  if(shape==='alternating')return [1,2,1,8,1,3,1,12][seg%8];
  if(shape==='geometric'){let n=1;while(n<16&&life(4)!==0)n++;return n}
  if(shape==='regime')return t<8?1:t<16?8:1+life(3);
  return 1+life(5);
 }
 return {next(){if(ep===E)return null;const t=ep++,delta=[];
  if(t===end){if(t){const k=shape==='onebatch'||shape==='regime'&&t<8?d:Math.max(1,d/16);for(const i of indices(d,k,r)){const old=f[i];let x=val();if(x===old)x=-x;f[i]=x;delta.push([i,x-old])}seg++}end=t+duration(t)}
  const fn=nz(f),eta=mass(f),batch=[],p=Array(d).fill(0);if(shape==='proportional')for(const j of fixed)p[j]=(r(2)?1:-1)*(1+r(7));
  for(let q=0;q<B;q++){let h=Array(d).fill(0);if(shape==='proportional')h=p.map(x=>x*[1,-1,2,-3][q%4]);else{const J=shape==='fixed_sparse'||(shape==='onebatch'&&t%2===1)?fixed:part;for(const j of J)h[j]=val()}
   const hn=nz(h),hm=mass(h);batch.push({h,hn,hm,D:2n*S*(eta*hm>0n?eta*hm:1n)})}
  return {t,f,fn,eta,delta,batch};}};
}
groups.push({study:48,cases,stream});
}
return groups;
};
