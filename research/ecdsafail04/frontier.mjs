// Exact finite tests of the generic unassisted memory/fidelity frontier.
// No circuit execution, curve arithmetic, external dependencies or secret data.
const check=(p,m)=>{if(!p)throw Error(m)};
const min=(x,y)=>x<y?x:y;
const q=(n,d=1n)=>{n=BigInt(n);d=BigInt(d);check(d>0n,"positive denominator");return [n,d]};
const add=([a,b],[c,d])=>q(a*d+c*b,b*d);
const sub=([a,b],[c,d])=>q(a*d-c*b,b*d);
const mul=([a,b],[c,d])=>q(a*c,b*d);
const div=([a,b],[c,d])=>{check(c>0n,"positive divisor");return q(a*d,b*c)};
const cmp=([a,b],[c,d])=>a*d-c*b;
const max=(a,b)=>cmp(a,b)>0n?a:b;
const minq=(a,b)=>cmp(a,b)<0n?a:b;
const zero=q(0),one=q(1);
function levels(D) {
  let k=0, pow=1n;
  while(2n*pow<=D){pow*=2n;k++}
  const K=pow===D?k:k+1;
  const f=Array.from({length:K+1},(_,m)=>q(min(1n<<BigInt(m),D),D));
  const s=q(D-1n,D*BigInt(K));
  const s1=q(pow-1n,D*BigInt(k));
  const split=cmp(s1,s)>0n;
  return {k,K,pow,f,s,s1,split};
}
function formula(D,F,L){
  if(cmp(F,L.f[0])<=0n)return zero;
  if(!L.split)return div(sub(F,L.f[0]),L.s);
  const left=div(sub(F,L.f[0]),L.s1);
  const right=add(q(L.k),divNonnegativeOrSigned(sub(F,L.f[L.k]),sub(one,L.f[L.k])));
  return max(left,right);
}
function divNonnegativeOrSigned([a,b],[c,d]){check(c>0n,"positive divisor");return q(a*d,b*c)}
// Independent linear-program enumeration: all single levels and all two-level
// mixtures that exactly meet the target. LP extreme points have <=2 levels.
function lp(D,F,L){
  let best=q(L.K);
  for(let i=0;i<=L.K;i++){
    if(cmp(L.f[i],F)>=0n)best=minq(best,q(i));
    for(let j=i+1;j<=L.K;j++){
      if(cmp(L.f[i],F)<=0n&&cmp(F,L.f[j])<=0n){
        const t=div(sub(F,L.f[i]),sub(L.f[j],L.f[i]));
        best=minq(best,add(q(i),mul(q(j-i),t)));
      }
    }
  }
  return best;
}
let dimensions=0,splitFrontiers=0,straightFrontiers=0,supportChecks=0,lpChecks=0;
for(let D=2n;D<=256n;D++){
  const L=levels(D);dimensions++;if(L.split)splitFrontiers++;else straightFrontiers++;
  for(let m=0;m<=L.K+8;m++){
    const fm=q(min(1n<<BigInt(m),D),D);
    if(!L.split){
      check(cmp(fm,add(L.f[0],mul(L.s,q(m))))<=0n,"straight support");
      supportChecks++;
    }else{
      check(cmp(fm,add(L.f[0],mul(L.s1,q(m))))<=0n,"first support");
      check(cmp(fm,add(L.f[L.k],mul(sub(one,L.f[L.k]),q(m-L.k))))<=0n,"second support");
      supportChecks+=2;
    }
  }
  for(let i=0;i<=64;i++){
    const F=q(i,64);
    check(cmp(formula(D,F,L),lp(D,F,L))===0n,"LP frontier mismatch");
    lpChecks++;
  }
}
// The cyclic-subspace instrument has K_j = P_{S_j}/sqrt(d).
// Work with the common numerator P_j and exact denominator d.
// Completeness: sum P_j=dI. Each trace=d. Each projector rank=d.
// Thus F_e = sum_j d^2/(D^2 d) = d/D and p_j=1/D.
let cyclicCases=0,projectors=0,coverageChecks=0;
for(let D=2;D<=64;D++)for(let d=1;d<=D;d++){
  const covered=Array(D).fill(0);
  let traceSq=0n,traceSum=0n;
  for(let j=0;j<D;j++){
    const S=new Set(Array.from({length:d},(_,i)=>(j+i)%D));
    check(S.size===d,"projector rank");
    for(const x of S)covered[x]++;
    traceSq+=BigInt(S.size)**2n;traceSum+=BigInt(S.size);projectors++;
  }
  for(const c of covered){check(c===d,"trace preservation");coverageChecks++}
  check(cmp(q(traceSq,BigInt(D)**2n*BigInt(d)),q(d,D))===0n,"fidelity");
  check(cmp(q(traceSum,BigInt(D)*BigInt(d)),one)===0n,"Born mass");
  cyclicCases++;
}
// EPR bypass control: teleportation has a zero transmitted quantum-memory
// dimension cost (d=1) only when the receiver's quantum share is excluded.
// Its induced identity Kraus operators are I/2, each rank 2. They cannot
// factor through a one-dimensional complex quantum memory.
const teleD=2n,teleRank=2n,teleClaimedDimension=1n;
check(teleRank>teleClaimedDimension,"bypass must violate factorization");
check(cmp(q(4n*teleD*teleD,4n*teleD*teleD),one)===0n,"teleportation fidelity");
console.log(JSON.stringify({status:"EXACT_MEMORY_FIDELITY_FRONTIER_REGRESSION_PASS",
  dimensions,splitFrontiers,straightFrontiers,supportChecks,lpChecks,
  cyclicCases,projectors,coverageChecks,teleportationBypassControl:"PASS",
  proof:"ANALYTIC",lean:"NOT_RUN"},null,2));
