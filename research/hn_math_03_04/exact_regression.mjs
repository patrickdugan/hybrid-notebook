// Generic finite vector-space and tensor-equality controls. No external dependencies.
const check=(p,m)=>{if(!p)throw Error(m)};
function parity(x){let b=0;while(x){b^=1;x&=x-1}return b}
function apply(A,x){return A.reduce((z,row,i)=>z|(parity(row&x)<<i),0)}
function matrix(n,k){return Array.from({length:n},(_,i)=>(k>>>(i*n))&((1<<n)-1))}
function members(n,A,K){return Array.from({length:1<<n},(_,i)=>i).filter(x=>A.every(a=>K.has(apply(a,x))))}
function allWordsKill(A,x,h){if(h===0)return x===0;return A.every(a=>allWordsKill(A,apply(a,x),h-1))}
let families=0,wordChecks=0,stepChecks=0,plateaus=0,stableChecks=0,strictAtDimension=0,zeroKernel=0;
function audit(n,A){
 families++;let K=new Set([0]),fixed=null;
 const sizes=[1];
 for(let h=1;h<=n+2;h++){
  const L=new Set(members(n,A,K));
  for(let x=0;x<(1<<n);x++){
   check(L.has(x)===allWordsKill(A,x,h),"word kernel mismatch");wordChecks++;
   check(!K.has(x)||L.has(x),"nonmonotone chain");stepChecks++;
  }
  const equal=K.size===L.size;
  if(equal&&fixed===null){fixed=h-1;plateaus++}
  if(fixed!==null)check(equal,"plateau not permanent");
  if(!equal){check(Math.log2(L.size)>=h,"dimension bound");if(h===n)strictAtDimension++}
  sizes.push(L.size);K=L;
 }
 check(fixed!==null&&fixed<=n,"stabilization bound");
 for(let x=0;x<(1<<n);x++){
  check(K.has(x)===A.every(a=>K.has(apply(a,x))),"stable-sector fixed point");stableChecks++;
 }
 if(sizes[1]===1){zeroKernel++;check(sizes.every(s=>s===1),"zero kernel growth")}
 return sizes;
}
for(let a=0;a<16;a++)for(let b=0;b<16;b++)audit(2,[matrix(2,a),matrix(2,b)]);
let state=417093;
function rnd(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state}
for(let j=0;j<512;j++)audit(3,[matrix(3,rnd()&511),matrix(3,(rnd()>>>9)&511)]);
// The dimension bound is sharp for abstract nilpotent shifts.
let sharpness=0;
for(let n=1;n<=8;n++){
 const A=[Array.from({length:n},(_,i)=>i+1<n?1<<(i+1):0)];
 const s=audit(n,A);
 for(let h=0;h<=n;h++){check(s[h]===1<<h,"sharp dimension witness");sharpness++}
}
// Empty generator family: every positive-length word obligation is vacuous.
audit(3,[]);
const alphabet=[-2,-1,0,1,2],vs=alphabet.flatMap(a=>alphabet.map(b=>[a,b]));
const tp=(u,v)=>u.flatMap(a=>v.map(b=>a*b));
const eq=(u,v)=>u.length===v.length&&u.every((x,i)=>x===v[i]);
let tensorChecks=0,scalarCases=0,anchorCases=0;
for(const u of vs.filter(x=>x.some(Boolean)))for(const v of vs.filter(x=>x.some(Boolean))){
 const a=u.findIndex(Boolean),b=v.findIndex(Boolean),target=tp(u,v);
 for(const p of vs)for(const q of vs){
  const same=eq(tp(p,q),target);
  const ratio=p[a]!==0&&p.every((x,i)=>x*u[a]===p[a]*u[i])&&q.every((x,j)=>p[a]*x===u[a]*v[j]);
  check(same===ratio,"reciprocal scalar criterion");tensorChecks++;
  if(same){scalarCases++;if(p[a]===u[a]){check(eq(p,u)&&eq(q,v),"anchor");anchorCases++}}
 }
}
const small=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>[a,b]));
const fam=small.flatMap(u=>small.map(v=>[u,v]));
const choi=(F,i,j)=>F.reduce((s,x)=>s+x[i]*x[j],0);
let independentFamilies=0,choiEntries=0;
for(const F of fam)for(const G of fam){
 const T=F.flatMap(u=>G.map(v=>tp(u,v)));independentFamilies++;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  check(choi(T,i,j)===choi(F,i>>1,j>>1)*choi(G,i&1,j&1),"independent Choi product");choiEntries++;
 }
}
const P=[[1,1],[1,-1]],Q=[P[1],P[0]],C=P.map((x,h)=>tp(x,P[h])),D=P.map((x,h)=>tp(x,Q[h]));
for(let i=0;i<2;i++)for(let j=0;j<2;j++)check(choi(P,i,j)===choi(Q,i,j),"same marginals");
check(choi(C,0,3)===2&&choi(D,0,3)===-2,"different joint correlations");
console.log(JSON.stringify({status:"PASS",scope:"abstract GF(2) linear maps and finite integer tensor arrays",
 wordKernel:{families,wordChecks,stepChecks,plateaus,stableChecks,strictAtDimension,zeroKernel,sharpness},
 tensor:{tensorChecks,scalarCases,anchorCases,independentFamilies,choiEntries,
 sameMarginalDifferentJoint:"PASS",jointEntry:[2,-2]},lean:"SEPARATE_STRICT_CI"},null,2));
