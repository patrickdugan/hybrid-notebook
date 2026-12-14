// ARITH-AMPLIFICATION-14: exact finite component regressions.
// Run node check.mjs. No evaluation of general geometric spectral functionals.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,q)=>(x%q+q)%q;
let mixed=0,mixedCases=0,permutation=0,rankFibres=0,greedy=0,greedyThresholds=0,padFibres=0,rankCases=0,singleDirection=0,aperture=0,completion=0,coupled=0,shareInverse=0;
function* words(q,n){if(!n){yield [];return}for(let i=0;i<q;i++)for(const t of words(q,n-1))yield [i,...t]}
function* perms(a){if(!a.length){yield [];return}for(let i=0;i<a.length;i++)for(const t of perms(a.slice(0,i).concat(a.slice(i+1))))yield [a[i],...t]}
function rank(A,q,k){
 const a=A.map(row=>row.slice());let r=0;
 for(let j=0;j<k&&r<a.length;j++){
  let p=r;while(p<a.length&&mod(a[p][j],q)===0)p++;
  if(p===a.length)continue;
  [a[p],a[r]]=[a[r],a[p]];
  let iv=1;while(mod(a[r][j]*iv,q)!==1)iv++;
  for(let l=j;l<k;l++)a[r][l]=mod(a[r][l]*iv,q);
  for(let i=r+1;i<a.length;i++){
   const t=a[i][j];for(let l=j;l<k;l++)a[i][l]=mod(a[i][l]-t*a[r][l],q);
  }
  r++;
 }
 return r;
}
function dot(a,b,q){return mod(a.reduce((z,x,i)=>z+x*b[i],0),q)}
function apply(A,y,q){return A.map(row=>dot(row,y,q))}
function rep(x,P){const r=mod(x,P);return 2*r>=P?r-P:r}
function hi(x,P,Q){return mod((x-rep(x,P))/P,Q/P)}
// For all residues, low/high is a full independent product alphabet.
// With a common variable lane permutation, the two projections commute.
for(const q of [2,3,5,7])for(let R=2;R<=4;R++)for(let M=1;M<R;M++){
 const Q=q**R,P=q**M,seen=new Set();
 for(let y=0;y<Q;y++){
  const low=mod(y,P),h=hi(y,P,Q),key=low+","+h;
  assert(!seen.has(key),"mixed precision bijective");seen.add(key);
  assert(mod(rep(y,P)+P*h,Q)===y,"balanced mixed precision inverse");mixed++;
 }
 assert(seen.size===Q,"uniform Cartesian product");mixedCases++;
 if(Q<=50)for(const pi of [[1,0],[0,1]])for(const x of words(Q,2)){
  const y=pi.map(i=>x[i]),u=x.map(a=>mod(a,P)),v=x.map(a=>hi(a,P,Q));
  assert(y.every((a,i)=>mod(a,P)===u[pi[i]]&&hi(a,P,Q)===v[pi[i]]),"permutation commutes with both digits");permutation++;
 }
}
// Shared-controller linear read bases and greedy thresholds, verified
// over complete finite-field fibers. Depths are integers in units 1/8.
let state=123456789;
function next(n){state=(Math.imul(1664525,state)+1013904223)>>>0;return state%n}
for(const q of [2,3,5,7])for(let k=1;k<=4;k++){
 if(q**k>1000)continue;
 for(let j=0;j<64;j++){
  const rows=Array.from({length:1+next(7)},()=>Array.from({length:k},()=>next(q)));
  const t=rows.map(()=>next(9));
  const order=rows.map((l,i)=>({l,t:t[i]})).sort((a,b)=>b.t-a.t);
  const chosen=[];let sum=0;
  for(const {l,t:d} of order){
   const old=rank(chosen,q,k);
   if(rank([...chosen,l],q,k)>old){chosen.push(l);sum+=d}
  }
  let integral=0;
  for(let h=1;h<=8;h++){
   const all=rows.filter((_,i)=>t[i]>=h),b=[];
   for(const {l,t:d} of order)if(d>=h&&rank([...b,l],q,k)>b.length)b.push(l);
   assert(b.length===rank(all,q,k),"greedy threshold span");integral+=b.length;greedyThresholds++;
  }
  assert(sum===integral,"weighted rank formula");greedy++;
  const counts=new Map();
  for(const x of words(q,k)){
   const y=apply(chosen,x,q).join(",");
   counts.set(y,(counts.get(y)||0)+1);rankFibres++;
  }
  assert(counts.size===q**chosen.length&&[...counts.values()].every(c=>c===q**(k-chosen.length)),"independent uniform basis outputs");
 }
}
// Direct local row recombination commutes with every lane permutation.
// Enumerate all seed labels on a small two-lane, two-input problem.
for(const q of [2,3,5])for(const x of words(q,4))for(const pi of [[0,1],[1,0]]){
 const ys=[x.slice(0,2),x.slice(2)];
 for(const l of words(q,2)){
  const b=pi.map(i=>mod(l[0]*ys[0][i]+l[1]*ys[1][i],q));
  const c=[0,1].map(i=>mod(l[0]*ys[0][pi[i]]+l[1]*ys[1][pi[i]],q));
  assert(b.join(",")===c.join(","),"row changes commute with variable lane permutation");permutation++;
 }
}
// Exact rank penalties with pad revealed: counts of high and joint
// images, and conditional prefix fibers of the finite coefficient map.
for(const q of [2,3,5,7])for(let k=2;k<=4;k++){
 if(q**k>1000)continue;
 for(let p=1;p<k;p++)for(let j=0;j<64;j++){
  const H=Array.from({length:next(5)},()=>Array.from({length:k},()=>next(q)));
  const L=Array.from({length:1+next(5)},()=>Array.from({length:k},()=>next(q)));
  const D=H.map(x=>x.slice(p)),E=L.map(x=>x.slice(p)),r=rank(H,q,k),ry=rank(D,q,k-p),rly=rank([...D,...E],q,k-p);
  assert(r>=ry&&rly>=ry,"nonnegative rank deficits");
  const allH=new Set(),joint=new Map(),highY=new Set();
  for(const x of words(q,k))allH.add(apply(H,x,q).join(","));
  for(const y of words(q,k-p)){
   const h=apply(D,y,q).join(","),l=apply(E,y,q).join(",");
   highY.add(h);if(!joint.has(h))joint.set(h,new Set());joint.get(h).add(l);padFibres++;
  }
  assert(allH.size===q**r&&highY.size===q**ry,"high image ranks");
  assert([...joint.values()].every(x=>x.size===q**(rly-ry)),"conditional prefix rank");
  // One pad and one data: enumerate all possible depths v in (0,1)
  // for an arbitrary nonzero high row space, with prefix=Y.
  rankCases++;
 }
}
for(const q of [2,3,5,7])for(const h1 of words(q,2))for(const h2 of words(q,2)){
 const H=[h1,h2],r=rank(H,q,2),ry=rank(H.map(x=>[x[1]]),q,1);
 const gain=1-ry,penalty=r-ry;
 for(let v=1;v<100;v++){
  const coeff=v*gain-100*penalty;
  assert(r===0?coeff>0:coeff<=0,"single data direction no positive linear coefficient");singleDirection++;
 }
}
// Geometry on exact rational direction grids. s,r can be scaled by
// any common factor. Verify collar, common holding and completion bounds.
const pos=x=>x>0n?x:0n;
const min=(...a)=>a.reduce((x,y)=>x<y?x:y),max=(...a)=>a.reduce((x,y)=>x>y?x:y);
for(const L of [4n,7n,100n,10000n])for(let s=-32n;s<=32n;s++)for(let r=-128n;r<=128n;r++){
 const F=min(pos(s),pos(2n*s-L*(2n*s-r)),pos(2n*s-L*(-3n*s+r))),hV=pos(r-s);
 if(F>0n)assert(s>0n&&r>s,"aperture inside positive mirror cone");
 if(s>0n&&2n*s<=r&&r<=3n*s)assert(F===s,"full aperture");
 if(F>hV){
  assert(s>0n&&r<2n*s&&L*(2n*s-r)<2n*s,"left collar only");
  assert(F-hV<=2n*s-r,"collar deficit bound");
 }
 for(const W of [2n,10n,1000n])for(const T of [2n,50n]){
  const hc=W*max(0n,-s,-T*s-r),h1=max(hc,W*pos(s+r));
  if(s>0n&&r>s){
   assert(hc===0n&&h1>=F,"Y free and common support zero on aperture");
   assert(pos(hV-max(hc,F))===hV-min(F,hV),"completion cancellation");
  }
  if(s<=0n&&hV>hc)assert(r>(W-1n)*(-s),"small negative-side completion arc");
  completion++;
 }
 aperture++;
}
// Exact scalar coupled identity, nonzero random shared unit, both
// branches and additive read translation. Multiplication is invertible
// in each local share register; retain the center labels.
for(const q of [2,3,5,7])for(const y of words(q,2))for(const a of words(q,2))
for(const pi of [[0,1],[1,0]])for(let c=1;c<q;c++){
 const b=pi.map(i=>y[i]),u=b.map((v,i)=>mod(v-a[i],q));
 const left=u.map(x=>mod(c*x,q)),right=pi.map((j,i)=>mod(c*y[j]-a[i]*c,q));
 assert(left.join(",")===right.join(","),"coupled products identity");coupled++;
 let inv=1;while(mod(inv*c,q)!==1)inv++;
 for(let s=0;s<q;s++){
  const t=mod(u[0]-s,q),cs=mod(c*s,q),ct=mod(c*t,q);
  assert(mod(cs+ct,q)===left[0]&&mod(inv*cs,q)===s&&mod(inv*ct,q)===t,"local unit share inverse");
  const b0=mod(s+a[0],q);
  assert(mod(b0+t,q)===b[0],"free correction share translation");shareInverse++;
 }
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact finite-field, label-bijection, and BigInt geometry regressions",
 mixed,mixedCases,permutation,rankFibres,greedy,greedyThresholds,padFibres,rankCases,singleDirection,aperture,completion,coupled,shareInverse,
 total:mixed+mixedCases+permutation+rankFibres+greedy+greedyThresholds+padFibres+rankCases+singleDirection+aperture+completion+coupled+shareInverse}));
