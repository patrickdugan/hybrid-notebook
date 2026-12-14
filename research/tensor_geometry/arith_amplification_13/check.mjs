// ARITH-AMPLIFICATION-13: exact finite component regressions.
// Node/V8, no dependencies. No general spectral functionals are evaluated.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,n)=>(x%n+n)%n, abs=x=>x<0n?-x:x;
const sum=a=>a.reduce((x,y)=>x+y,0n);
const rep=(x,n)=>{const y=mod(x,n);return 2n*y>=n?y-n:y};
const high=(x,P,Q)=>mod((x-rep(x,P))/P,Q/P);
function* words(q,n){if(n===0){yield [];return}for(let i=0;i<q;i++)for(const w of words(q,n-1))yield [i,...w]}
let fanBijections=0,fanLeaves=0,groupFibres=0,aggregateUniform=0,uniformCases=0,
  aggregateCarry=0,shareCarry=0,transferCases=0,transferLabels=0,
  precision=0,precisionFibres=0,cell=0,cellCases=0,controller=0,convolution=0,fullCRT=0;
// Exact binary fan bijections, including reorientations. The full
// leaf tuple determines all fresh coordinates by subtree sums.
function split(x,lo,hi,raw,orientation,Q,out){
 if(hi-lo===1){out[lo]=x;return}
 const mid=(lo+hi)>>1,j=raw.index++,a=raw.data[j],b=mod(x-a,Q);
 const swap=(orientation>>j)&1;
 split(swap?b:a,lo,mid,raw,orientation,Q,out);
 split(swap?a:b,mid,hi,raw,orientation,Q,out);
}
function recover(leaves,lo,hi,orientation,Q,out){
 if(hi-lo===1)return leaves[lo];
 const mid=(lo+hi)>>1,j=out.length;out.push(0);
 const a=recover(leaves,lo,mid,orientation,Q,out),b=recover(leaves,mid,hi,orientation,Q,out);
 out[j]=(orientation>>j)&1?b:a;
 return mod(a+b,Q);
}
for(const Q of [2,3,4,5])for(let N=2;N<=5;N++)
for(const orientation of new Set([0,(1<<(N-1))-1,5&((1<<(N-1))-1)]))
for(let x=0;x<Q;x++){
 const all=[],seen=new Set();
 for(const fresh of words(Q,N-1)){
  const leaves=[];split(x,0,N,{index:0,data:fresh},orientation,Q,leaves);
  const inv=[];
  assert(recover(leaves,0,N,orientation,Q,inv)===x&&inv.join(",")===fresh.join(","),"invert fan tree");
  assert(!seen.has(leaves.join(",")),"fan leaf injectivity");seen.add(leaves.join(","));
  all.push(leaves);fanLeaves++;
 }
 assert(seen.size===Q**(N-1),"uniform leaf fiber cardinality");fanBijections++;
 for(let mask=1;mask<(1<<N)-1;mask++){
  const counts=new Map();
  const nr=mask.toString(2).replaceAll("0","").length,nd=N-nr;
  const pairs=new Map();
  for(const leaves of all){
   const kept=leaves.filter((_,i)=>mask&(1<<i)),drop=leaves.filter((_,i)=>!(mask&(1<<i)));
   const R=kept.reduce((x,y)=>x+y,0)%Q,D=drop.reduce((x,y)=>x+y,0)%Q;
   assert(mod(R+D,Q)===x,"grouped sum");
   counts.set(R,(counts.get(R)||0)+1);
   const key=R+"|"+kept.slice(0,-1).join(",")+"|"+drop.slice(0,-1).join(",");
   assert(!pairs.has(key),"grouped parameterization");pairs.set(key,1);
  }
  assert(counts.size===Q&&[...counts.values()].every(c=>c===Q**(nr+nd-2)),"retained sum uniform");
  assert(pairs.size===all.length,"grouped choices bijective");groupFibres++;
 }
}
// Aggregate uniformity for two lanes, with known invertible variable
// permutation and a nonunit second weight.
for(const Q of [2,3,4,5,9])for(const swap of [false,true])for(const w of [0,2,Q-1]){
 const counts=new Map();
 for(const a of words(Q,4)){
  const r0=mod(a[swap?1:0]+w*a[2],Q);
  const r1=mod(a[swap?0:1]+w*a[3],Q);
  const key=r0+","+r1;
  counts.set(key,(counts.get(key)||0)+1);aggregateUniform++;
 }
 assert(counts.size===Q*Q&&[...counts.values()].every(c=>c===Q*Q),"surjective aggregate uniform");uniformCases++;
}
// Retain a complementary CRT component; the projected uniformity
// remains true even conditional on that component.
for(const q of [2,3,5])for(const complement of [2,3,4,5])for(let offset=0;offset<q;offset++){
 const counts=new Map();
 for(let a=0;a<q;a++)for(let b=0;b<complement;b++){
  const key=b+"|"+mod(a+offset,q);counts.set(key,(counts.get(key)||0)+1);fullCRT++;
 }
 assert(counts.size===q*complement&&[...counts.values()].every(c=>c===1),"projection with complementary labels");
}
// Arbitrarily weighted aggregate, with a single carry for the relation
// and a single k-share carry for the residual. Deterministic samples.
let state=123456789n;
function next(n){state=(1664525n*state+1013904223n)%4294967296n;return mod(state,n)}
for(const q of [2n,3n,5n,7n])for(let M=1;M<=3;M++)for(let R=M+1;R<=M+2;R++){
 const P=q**BigInt(M),Q=q**BigInt(R);
 for(const T of [1,2,5,20,100,500])for(let sample=0;sample<32;sample++){
  let r=0n,d=0n,x=0n;
  for(let t=0;t<T;t++){
   const a=next(Q),b=next(Q),weight=(next(2000001n)-1000000n)*(q**BigInt(t%31));
   r=mod(r+weight*a,Q);d=mod(d+weight*b,Q);x=mod(x+weight*mod(a+b,Q),Q);
  }
  const rel=(rep(r,P)+rep(d,P)-rep(x,P))/P;
  assert(mod(r+d,Q)===x&&abs(rel)<=1n,"single aggregate relation carry");aggregateCarry++;
  assert(mod(high(r,P,Q)+high(d,P,Q)+rel,Q/P)===high(x,P,Q),"aggregate high transfer");
  for(const k of [1,2,3,5,9]){
   const shares=Array.from({length:k-1},()=>next(Q));shares.push(mod(d-sum(shares),Q));
   const c=(sum(shares.map(u=>rep(u,P)))-rep(d,P))/P;
   assert(abs(c)<=BigInt(k),"one bounded share carry");
   assert(mod(high(r,P,Q)+sum(shares.map(u=>high(u,P,Q)))+c+rel,Q/P)===high(x,P,Q),"combined aggregate carry law");shareCarry++;
  }
 }
}
// Two-site transfer with many modular splits. Count actual tuples
// on the noncentral site; residual aggregate is locally computable.
// On divisible aggregate inputs, the high quotient transfer is exact.
function tupleCount(rows,keys){return new Set(rows.map(row=>keys.map(k=>row[k]).join("|"))).size}
for(const q of [2n,3n,5n])for(const M of [1,2]){
 const P=q**BigInt(M),Q=P*q;
 for(let T=1;T<=3;T++){
  if(Number(Q)**T>200000)continue;
  for(const divisible of [false,true]){
   const rows=[],pre=[],w=Array.from({length:T},(_,i)=>i===0?1n:(i%2?2n:-1n));
   for(let p=0n;p<q;p++)for(let z=0n;z<2n;z++){
    const old=mod(p+z,2n);
    // Make all but the first fan input arbitrary. Choose the first
    // so the weighted aggregate x is the prescribed pad-dependent value.
    const X=divisible?P*p:mod(P*p+z,Q);
    const xs=w.map((_,i)=>mod((p+1n)*BigInt(i)+z,Q));
    xs[0]=mod(X-sum(xs.slice(1).map((a,i)=>a*w[i+1])),Q);
    for(const arr of words(Number(Q),T)){
     const a=arr.map(BigInt),bs=a.map((v,i)=>mod(xs[i]-v,Q));
     const r=mod(sum(a.map((v,i)=>v*w[i])),Q),d=mod(sum(bs.map((v,i)=>v*w[i])),Q);
     assert(mod(r+d,Q)===X,"weighted residual");
     const hr=high(r,P,Q),hx=high(X,P,Q),hd=high(d,P,Q);
     const c=(rep(r,P)+rep(d,P)-rep(X,P))/P;
     assert(abs(c)<=1n&&mod(hr+hd+c,q)===hx,"one high carry independent of T");
     rows.push({old,p,bs:bs.join(","),hr,hx,r,X,hd,c});transferLabels++;
     if(rows.length%Number(Q)**T===0)pre.push({old,p,hx,X});
    }
   }
   // Full group transfer is a local relabeling given the residual.
   for(const base of [["old"],["old","p"]]){
    assert(tupleCount(rows,[...base,"bs","r"])===tupleCount(rows,[...base,"bs","X"]),"exact aggregate additive transfer");
    const a=tupleCount(rows,[...base,"bs","hr"]),x=tupleCount(rows,[...base,"bs","hx"]);
    assert(a<=3*x&&x<=3*a,"bounded high transfer price ratio");
    if(divisible&&q%2n===1n)assert(a===x,"divisible odd-balanced high transfer");
    // The residual tuple is uniform for every earlier label.
    assert(x===Number(Q)**T*tupleCount(rows,[...base,"hx"]),"input read times fresh residual fiber");
    transferCases++;
   }
  }
 }
}
// Full share read <-> low shares plus high shares, including negative
// balanced representatives and arbitrary conditional carries.
for(const q of [2n,3n,5n])for(const M of [1,2]){
 const P=q**BigInt(M),Q=P*q,H=Q/P;
 for(let k=1;k<=4;k++){
  if(Number(Q)**(k-1)>30000)continue;
  for(let x=0n;x<Q;x++){
   if(x>12n&&x<Q-1n)continue;
   const seen=new Set();
   for(const raw of words(Number(Q),k-1)){
    const a=raw.map(BigInt);a.push(mod(x-sum(a),Q));
    const lo=a.map(v=>rep(v,P)),hi=a.map(v=>high(v,P,Q));
    const carry=(sum(lo)-rep(x,P))/P;
    assert(abs(carry)<=BigInt(k)&&mod(sum(lo),P)===mod(x,P),"prefix constraint");
    assert(mod(sum(hi)+carry,H)===high(x,P,Q),"conditional high share constraint");
    assert(a.every((v,i)=>mod(lo[i]+P*hi[i],Q)===v),"local mixed-precision inverse");
    const key=lo.join(",")+"|"+hi.join(",");
    assert(!seen.has(key),"precision bijection");seen.add(key);precision++;
   }
   assert(seen.size===Number(P)**(k-1)*Number(H)**(k-1),"complete conditional share fiber");precisionFibres++;
  }
 }
}
// Fixed-controller cell substitution with arbitrary fan inputs,
// retained masks and large signed weights. Reconstruct from off-cell leaves.
for(const Q of [8n,9n,25n])for(const T of [1,3,11,70])for(let C=2;C<=8;C++)
for(let sample=0;sample<24;sample++){
 const fans=[];
 for(let t=0;t<T;t++){
  const a=Array.from({length:C},()=>next(Q));
  const x=mod(sum(a),Q),mask=Number(next(1n<<BigInt(C))),w=next(1000001n)-500000n;
  fans.push({a,x,mask,w});
 }
 const r=mod(sum(fans.map(({a,mask,w})=>w*sum(a.filter((_,i)=>mask&(1<<i))))),Q);
 for(let c=0;c<C;c++){
  const xC=mod(sum(fans.filter(t=>t.mask&(1<<c)).map(t=>t.w*t.x)),Q);
  let diff=0n;
  for(const {a,mask,w} of fans){
   const retained=(mask&(1<<c))!==0;
   const use=a.map((x,i)=>({x,i})).filter(({i})=>retained?!(mask&(1<<i)):(mask&(1<<i)));
   assert(use.every(({i})=>i!==c),"every used leaf is off-cell");
   diff+=w*(retained?-1n:1n)*sum(use.map(({x})=>x));cell++;
  }
  assert(mod(r-xC,Q)===mod(diff,Q),"joint upstream substitution");cellCases++;
 }
}
// Controller support obstruction: finite rational grids, exact
// source aperture and explicit decomposition realizing convolution zero.
function pos(x){return x>0n?x:0n}
function min(...x){return x.reduce((a,b)=>a<b?a:b)}
function max(...x){return x.reduce((a,b)=>a>b?a:b)}
function F(s,r,L){return min(pos(s),pos(2n*s-L*(2n*s-r)),pos(2n*s-L*(-3n*s+r)))}
for(const L of [1n,2n,7n,100n,10000n])for(let s=-16n;s<=16n;s++)
for(let r=-96n;r<=96n;r++){
 const T=pos(r)+100n+3n*abs(s),R1=r-T;
 const hS0=1000n*(abs(0n)+pos(-T));
 assert(hS0===0n&&F(s,R1,L)===0n,"explicit zero convolution decomposition");convolution++;
 if(s>0n&&2n*s<=r&&r<=3n*s)assert(F(s,r,L)===s,"positive aperture");
 // All vertices below the seam: pointwise support nonincreasing in r.
 const K=[[0n,0n],[3n,0n],[-5n,-7n],[2n,-11n]];
 const h=(z)=>max(...K.map(([x,y])=>x*s+y*z));
 assert(h(r)<=h(R1),"lower-half-plane support monotonicity");
 if(h(r)>0n)assert(h(R1)>0n&&F(s,R1,L)===0n,"positive lower profile violates aperture at earlier slope");
 controller++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact finite-group, BigInt and two-site label counts",
 fanBijections,fanLeaves,groupFibres,aggregateUniform,uniformCases,aggregateCarry,shareCarry,
 transferCases,transferLabels,precision,precisionFibres,cell,cellCases,controller,convolution,fullCRT,
 total:fanBijections+fanLeaves+groupFibres+aggregateUniform+uniformCases+aggregateCarry+shareCarry+
 transferCases+transferLabels+precision+precisionFibres+cell+cellCases+controller+convolution+fullCRT}));
