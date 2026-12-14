// Exact bounded-stopping-time memory/fidelity frontier regression.
// Generic scalar optimization only; no cryptographic instances.
const check=(x,m)=>{if(!x)throw Error(m)};
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){let r=a%b;a=b;b=r}return a}
function q(a,b=1n){a=BigInt(a);b=BigInt(b);check(b!==0n,"denominator");if(b<0n){a=-a;b=-b}let g=gcd(a,b);return[a/g,b/g]}
const add=([a,b],[c,d])=>q(a*d+b*c,b*d),sub=([a,b],[c,d])=>q(a*d-b*c,b*d),mul=([a,b],[c,d])=>q(a*c,b*d),div=([a,b],[c,d])=>q(a*d,b*c);
const cmp=([a,b],[c,d])=>a*d-b*c, max=(a,b)=>cmp(a,b)>=0n?a:b,min=(a,b)=>cmp(a,b)<=0n?a:b;
const zero=q(0),one=q(1);
function levels(D){
 let k=0;while((2n<<BigInt(k))<=D)k++;
 const K=(1n<<BigInt(k))===D?k:k+1;
 const f=Array.from({length:K+1},(_,m)=>q((1n<<BigInt(m))<D?(1n<<BigInt(m)):D,D));
 return {k,K,f};
}
function g(D,F,{k,K,f}){
 const s=div(sub(one,f[0]),q(K)),s1=div(sub(f[k],f[0]),q(k));
 if(cmp(F,f[0])<=0n)return zero;
 if(cmp(s1,s)<=0n)return div(sub(F,f[0]),s);
 return max(div(sub(F,f[0]),s1),add(q(k),div(sub(F,f[k]),sub(one,f[k]))));
}
function predicted(D,L,F,lev){
 if(cmp(L,zero)===0n)return zero;
 return mul(L,g(D,max(zero,sub(one,div(sub(one,F),L))),lev));
}
// Independent endpoint LP. T is normalized to 1. Each vertex has duration
// 0 or 1 and a capped fidelity for its integer memory. The feasible extreme
// points have at most three nonzero weights (normalization, time, fidelity).
// Enumerate all dead-single/live-pair and dead-pair/live-single possibilities,
// including singleton endpoints and slack fidelity constraints.
function enumerateLP(L,F,{K,f}){
 const dead=sub(one,L);
 let best=null, count=0;
 function offer(cost,actual){
   count++;if(cmp(actual,F)>=0n)best=best===null?cost:min(best,cost);
 }
 for(let a=0;a<=K;a++)for(let b=0;b<=K;b++){
   offer(mul(L,q(b)),add(mul(dead,f[a]),mul(L,f[b])));
   if(cmp(L,zero)>0n){
     for(let c=b+1;c<=K;c++){
       const base=add(mul(dead,f[a]),mul(L,f[b]));
       const slope=mul(L,sub(f[c],f[b]));
       const t=div(sub(F,base),slope);
       if(cmp(t,zero)>=0n&&cmp(t,one)<=0n){
         const actual=add(base,mul(t,slope));
         offer(mul(L,add(q(b),mul(t,q(c-b)))),actual);
       }
     }
   }
   if(cmp(dead,zero)>0n){
     for(let c=a+1;c<=K;c++){
       const base=add(mul(dead,f[a]),mul(L,f[b]));
       const slope=mul(dead,sub(f[c],f[a]));
       const t=div(sub(F,base),slope);
       if(cmp(t,zero)>=0n&&cmp(t,one)<=0n)offer(mul(L,q(b)),add(base,mul(t,slope)));
     }
   }
 }
 check(best!==null,"feasible exact branch");
 return {best,count};
}
let lpChecks=0,candidates=0,zeroArea=0,positiveArea=0,attainChecks=0,randomControls=0;
for(let D=2n;D<=48n;D++){
 const lev=levels(D);
 for(let i=0;i<=8;i++)for(let j=0;j<=16;j++){
   const L=q(i,8),F=q(j,16);
   const a=predicted(D,L,F,lev),r=enumerateLP(L,F,lev);
   check(cmp(a,r.best)===0n,"bounded duration LP mismatch");
   lpChecks++;candidates+=r.count;
   if(cmp(a,zero)===0n)zeroArea++;else positiveArea++;
   // Explicit independent-coin attainment: zero duration with fidelity 1,
   // positive duration L/T of histories with the exact one-cut frontier.
   if(i){
     const liveF=max(lev.f[0],sub(one,div(sub(one,F),L)));
     const total=add(sub(one,L),mul(L,liveF));
     check(cmp(total,F)>=0n,"mixture fidelity");
     check(cmp(mul(L,g(D,liveF,lev)),a)===0n,"mixture area");
     attainChecks++;
   }
 }
}
// Arbitrary correlated history controls with fractional durations.
let seed=12345;
function rnd(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%n}
for(let rep=0;rep<2000;rep++){
 const D=BigInt(2+rnd(47)),lev=levels(D),H=1+rnd(7);
 const weights=Array.from({length:H},()=>1+rnd(11)),W=weights.reduce((a,b)=>a+b,0);
 let L=zero,F=zero,area=zero;
 for(let h=0;h<H;h++){
   const p=q(weights[h],W),t=q(rnd(11),10),m=rnd(lev.K+3);
   const f=mul(lev.f[Math.min(m,lev.K)],q(rnd(11),10));
   L=add(L,mul(p,t));F=add(F,mul(p,f));area=add(area,mul(mul(p,t),q(m)));
 }
 check(cmp(predicted(D,L,F,lev),area)<=0n,"correlated path lower bound");
 randomControls++;
}
// Unbounded-time control: a positive rare rank-one probability can carry
// arbitrarily long duration with zero quantum area while the other paths
// are instant and exact. This disproves a bound using only mean time and F<1.
const eps=q(1,1000),D=64n,pBad=min(one,div(eps,sub(one,q(1,D)))),L=q(7);
const tauBad=div(L,pBad);
check(cmp(mul(pBad,tauBad),L)===0n,"mean duration");
check(cmp(add(sub(one,pBad),mul(pBad,q(1,D))),sub(one,eps))===0n,"rare loss fidelity");
console.log(JSON.stringify({status:"EXACT_BOUNDED_STOPPING_FRONTIER_PASS",
 dimensions:47,lpChecks,extremePointCandidates:candidates,zeroAreaCases:zeroArea,
 positiveAreaCases:positiveArea,attainChecks,correlatedHistoryControls:randomControls,
 unboundedTimeCounterexample:"PASS",proof:"ANALYTIC",lean:"NOT_RUN"},null,2));
