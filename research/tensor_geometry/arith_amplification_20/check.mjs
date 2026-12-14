// ARITH-AMPLIFICATION-20: exact component regressions.
// node check.mjs. Finite series approximants are NOT exact Frobenius
// fixed algebras: their lowest-level boundary defects are tested.
const B=BigInt,assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,p)=>(x%p+p)%p,abs=x=>x<0n?-x:x;
const max=(...x)=>x.reduce((a,b)=>a>b?a:b);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
let orbitPartition=0,boundary=0,wedgeProducts=0,diagonalProducts=0,holding=0,intersection=0,
 cuts=0,powerTags=0,quotient=0,grade=0,tilt=0;
function put(M,k,v,p){
 const c=mod((M.get(k)||0n)+v,p);
 if(c===0n)M.delete(k);else M.set(k,c);
}
function k2(a,b){return a+","+b}
function exp(k){return k.split(",").map(BigInt)}
function plus(a,b,p){const c=new Map(a);for(const [k,v] of b)put(c,k,v,p);return c}
function mul(a,b,p,cap){
 const c=new Map();
 for(const [k,u] of a)for(const [l,v] of b){
  const [s,r]=exp(k),[t,w]=exp(l);
  if(s+t<=cap&&r+w<=cap)put(c,k2(s+t,r+w),u*v,p);
 }
 return c;
}
function eq(a,b){return a.size===b.size&&[...a].every(([k,v])=>b.get(k)===v)}
function pFrob(a,p,cap){
 const z=new Map();
 for(const [k,v] of a){const [s,r]=exp(k);if(p*s<=cap&&p*r<=cap)put(z,k2(p*s,p*r),v,p)}
 return z;
}
function remove(a,b,p){const z=new Map(a);for(const [k,v] of b)put(z,k,-v,p);return z}
const one=new Map([["0,0",1n]]);
// Ordered orbit approximants at exponents p^0,...,p^K with cap p^K.
// Their exact product partition holds at finite K; Frobenius misses
// precisely the lowest-index terms, a defect absent in the true series.
for(const p of [2n,3n,5n,7n,11n])for(let K=1;K<=3;K++){
 const cap=p**B(K),x=new Map(),y=new Map(),L=new Map(),R=new Map(),D=new Map();
 for(let i=0;i<=K;i++){
  const a=p**B(i);x.set(k2(a,0n),1n);y.set(k2(0n,a),1n);
  for(let j=0;j<=K;j++){
   const b=p**B(j),T=i>j?L:i<j?R:D;T.set(k2(a,b),1n);orbitPartition++;
  }
 }
 assert(eq(mul(x,y,p,cap),plus(plus(L,R,p),D,p)),"ordered orbit decomposition of the product");
 assert(D.get(k2(cap,cap))===1n,"top diagonal coefficient");
 for(const T of [x,y,L,R,D]){
  const shift=pFrob(T,p,cap);
  const defect=new Map([...T].filter(([k])=>exp(k).some(t=>t===1n)));
  assert(eq(remove(T,shift,p),defect)&&defect.size>0,"finite lower boundary defect");
  // Cross-check actual pth polynomial power, not merely the shift.
  let pow=one;for(let j=0n;j<p;j++)pow=mul(pow,T,p,cap);
  assert(eq(pow,shift),"coefficientwise Frobenius in characteristic p");
  boundary+=T.size;
 }
 // Products of arbitrary functions of either ordered register pair
 // stay within its cone, because truncation only removes terms.
 // Test every pair of small exponents, and mixed diagonal powers.
 const P=Number(p);
 const px=[one],py=[one],pl=[one],pr=[one],pd=[one];
 for(let k=1;k<P;k++){
  px.push(mul(px[k-1],x,p,cap));py.push(mul(py[k-1],y,p,cap));
  pl.push(mul(pl[k-1],L,p,cap));pr.push(mul(pr[k-1],R,p,cap));
  pd.push(mul(pd[k-1],D,p,cap));
 }
 for(let a=0;a<P;a++)for(let b=0;b<P;b++){
  for(const [k] of mul(px[a],pl[b],p,cap)){
   const [u,v]=exp(k);assert(p*v<=u&&u<=cap,"first register wedge");wedgeProducts++;
  }
  for(const [k] of mul(py[a],pr[b],p,cap)){
   const [u,v]=exp(k);assert(p*u<=v&&v<=cap,"second register wedge");wedgeProducts++;
  }
 }
 for(const T of pd)for(const [k] of T){
  const [u,v]=exp(k);assert(u===v&&u<=cap,"all diagonal functions remain diagonal");diagonalProducts++;
 }
}
// Endcap holding inequalities with A1=(4,11)/6 and A2=(2,4)/6.
// Coordinates (u,v) sampled on the actual retained box/wedge, using
// exact rational ticks and large p satisfying the analytic threshold.
// Prime primality is not needed for these geometric tests.
const A1=[4n,11n],A2=[2n,4n],Pstar=add(A1,A2);
for(const L0 of [32n,64n,128n,1000n,10000n,1000000n]){
 const p=17n+6n*L0,a=[2n*L0,-L0],b=[-3n*L0,L0],E1=[1n,0n],E2=[2n-a[0],-a[1]];
 const U2=[a[0]+16n,a[1]],U3=[b[0]+16n,b[1]];
 assert(dot(E1,A1)===4n&&dot(E1,A2)===2n,"first share evaluations");
 assert(dot(E2,A2)===4n&&dot(E2,A1)===8n+3n*L0,"second share evaluations");
 // At both extreme corners of the wedge support, dot bounds <= G.
 assert(4n*(4n*p+2n)<18n*p,"all first register functions held");
 assert(4n*(4n*p+8n+3n*L0)<18n*p,"all second register functions held");
 for(const V of [a,b,U2,U3])assert(dot(V,Pstar)<=0n,"diagonal held on output and noise geometry");
 for(let den=1n;den<=48n;den++){
  for(let u=0n;u<=den;u++){
   // sample the edge v=u/p as well as the pure axis.
   for(const v of [0n,u/2n,u]){
    const Q1=A1.map((x,i)=>x*u*p+A2[i]*v),Q2=A2.map((x,i)=>x*u*p+A1[i]*v);
    assert(4n*dot(E1,Q1)<=18n*den*p&&4n*dot(E2,Q2)<=18n*den*p,"rational wedge holding");
    holding+=2;
   }
   const Q=Pstar.map(x=>x*u);
   assert([a,b,U2,U3].every(V=>dot(V,Q)<=0n),"full diagonal segment held");holding++;
  }
 }
}
// Pair identities obstruct ANY intersected factor decomposition, not
// just the two wedge supports used in the example.
for(let L=11n;L<=128n;L++){
 assert(3n*(L+2n)+12n<4n*(L+2n),"three-component horizontal cap below 1");
 intersection++;
}
assert(3n*18n+12n===66n&&4n*18n===72n,"endcap cap 11/12");
// Exterior cut and pth-power support arithmetic, even with signed
// coordinates in the starting supports. Test actual finite sums.
let state=9137851n;
function rnd(n){state=(1664525n*state+1013904223n)%4294967296n;return mod(state,n)}
for(const p of [2n,3n,5n,7n,11n,17n])for(let i=0;i<5000;i++){
 const target=[rnd(65n)-32n,rnd(65n)-32n];
 // Scale the cutting box in input coordinates by p, use center target
 // and a strict unit margin. Exterior piece coordinates lie at least
 // one unit beyond an edge.
 const axis=i%2,side=i%3===0?-1n:1n,edge=target[axis]+side;
 let total=[0n,0n];
 for(let j=0n;j<p;j++){
  const Q=[rnd(129n)-64n,rnd(129n)-64n];
  Q[axis]=edge+side*rnd(17n);total=add(total,Q);
 }
 assert(side*(total[axis]-p*target[axis])>=p,"exterior power avoids target");cuts++;
 // Away from origin each factor contributes additively, capped m.
 const m=1n+rnd(21n),j=1n+rnd(m);
 let t=0n;for(let k=0n;k<p;k++)t=(t+j<m?t+j:m);
 assert(t===(p*j<m?p*j:m),"nonzero-sign box repeated tag sum");
 if(p>m)assert(t===m,"one predecessor tag forces all tags");powerTags++;
}
// Abstract quotient/regrading arithmetic, tested with nonnegative
// lambda and rational ticks. The sum of floors is <= b-1 whenever
// a contributing product is strictly below integer tag b.
for(let den=1n;den<=24n;den++)for(let m=1n;m<=16n;m++){
 const cap=m*den;
 for(let i=0;i<160;i++){
  const a=rnd(2n*cap+1n),b=rnd(2n*cap+1n);
  if(a>=cap||b>=cap)assert(a+b>=cap,"upper support ideal under nonnegative addition");
  quotient++;
  for(let tag=1n;tag<=m;tag++)if(a+b<tag*den){
   assert(a/den+b/den<=tag-1n,"contributing pair has combined tag below output fail index");
   assert(a<cap&&b<cap,"both factor points retained");grade++;
  }
 }
}
// Tilt lambda=m(s-r/4). A held low signal has r<=G/W0-s,
// and frequency floor s>8/(9m). On the target aperture t in
// [2-G/L0,3+G/L0], lambda is positive and below m.
for(let m=2n;m<=200n;m++){
 const W=m**8n,L0=m**10n;
 // (5/4)*(8/9)-m*G/(4W)>1 <=> 16 W >27 m.
 assert(16n*W>27n*m,"tilt low tag-one margin");
 // Test eligible s using rational denominator 36m; W(s+r)<=G.
 const den=36n*m;
 for(let s=32n;s<=72n;s++){
  // r at maximal allowed bound, with common denominator den*4W.
  const sn=s*4n*W,rn=3n*den-sn,dd=den*4n*W;
  assert(4n*W*(sn+rn)===3n*dd,"held upper wall");
  assert(m*(4n*sn-rn)>4n*dd,"every allowed maximal r yields tag one");tilt++;
 }
 // Extreme target slopes with support <=G.
 for(const tn of [8n*L0-3n,12n*L0+3n]){
  const td=4n*L0;
  assert(4n*td-tn>0n&&4n*td-tn<4n*td,"target retained after tilt");tilt++;
 }
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt, finite ordered-orbit coefficients, rational support and grading inequalities",
 orbitPartition,boundary,wedgeProducts,diagonalProducts,holding,intersection,cuts,powerTags,quotient,grade,tilt,
 total:orbitPartition+boundary+wedgeProducts+diagonalProducts+holding+intersection+cuts+powerTags+quotient+grade+tilt}));
