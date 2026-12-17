'use strict';
const context=require('./interval.cjs'), cache=require('./cache.cjs');
module.exports=function coefficients(T0,K,digits,goal,dir,prior=null){
 const ctx=context(digits);
 const {S,ck,checks,abs,min,max,fl,ce,R,I,zero,one,add,neg,sub,mul,div,times,by,widen,power,sum,absI,exp,log,pi,isqrt,sqrtInt,sqrtI,kappa,c0,CE,trig,sq,Hsymbol,BERN,fact,bgPrecise,plan}=ctx;

 ck(Number.isInteger(T0)&&T0>=3&&T0<=17&&Number.isInteger(K)&&K>=512&&K<=131072&&!(K&(K-1)),'range');
 const T=R(T0),R0=R(16*T0+9,16),L=times(R0,2),freq=div(pi,R0),expR=exp(by(R0,2));
 const limit=Number(ce(exp(R0)[1],S));
 const atoms=cache(limit,digits,dir,context);
 function* as(){
  for(const a of atoms.stream()){
   if(a.x[0]>R0[1])continue;
   ck(a.x[1]<R0[0],'boundary');
   yield a;
  }
 }
 let totalW=zero,last=zero,root=one,dSq=zero,count=0;
 function integrate(x,r){
  ck(last[1]<x[0],'order');
  const c=add(totalW,by(kappa,2));
  const v=add(sub(mul(sq(c),sub(x,last)),times(mul(c,sub(r,root)),8)),times(sub(sq(r),sq(root)),4));
  ck(v[1]>=0n,'primitive energy');
  dSq=add(dSq,[max(0n,v[0]),v[1]]);last=x;root=r;
 }
 for(const a of as()){integrate(a.x,a.root);totalW=add(totalW,a.w);count++;}
 integrate(R0,expR);
 const edge=sub(add(totalW,by(kappa,2)),times(expR,2));
 const energy=mul(L,times(dSq,2));
 const variation=add(add(times(totalW,2),times(sub(expR,one),4)),times(add(absI(c0),absI(edge)),2));
 const audits=[0,127,K];
 function blockedSums(degree){
  const n=2*K,nbits=Math.log2(n),P=plan(n),{fft,twerr,mid,rad}=P;
  const lo=Array.from({length:degree+1},()=>Array(n).fill(0n)),hi=Array.from({length:degree+1},()=>Array(n).fill(0n));
  let mass=0n,maxPhase=0n,momentUpdates=0;
  const L=times(R0,2),binFreq=div(R(n),L),phaseScale=by(times(pi,2*K),n);
  for(const a of as()){
   const v=mul(a.x,binFreq),j=Number(fl(mid(v)+S/2n,S));
   ck(j>=0&&j<n,'bin index');
   const off=sub(v,R(j)),phase=mul(off,phaseScale);
   ck(absI(off)[1]<=S/2n+S/10n**10n,'nearest-bin offset');
   maxPhase=max(maxPhase,absI(phase)[1]);mass+=a.w[1];
   let z=a.w;
   for(let m=0;m<=degree;m++){
    lo[m][j]+=z[0];hi[m][j]+=z[1];momentUpdates++;
    if(m<degree)z=by(mul(z,phase),m+1);
   }
  }
  const acc=Array(K+1).fill(zero),rat=Array.from({length:K+1},(_,k)=>R(k,K)),pow=Array(K+1).fill(one),radByMoment=[];
  let maxFFTError=0n,maxBinError=0n;
  function center(m){
   if(m>degree)return {a:Array(n).fill(0n),e:0n};
   const a=new Array(n);let e=0n;
   for(let j=0;j<n;j++){a[j]=fl(lo[m][j]+hi[m][j],2n);e+=max(a[j]-lo[m][j],hi[m][j]-a[j]);}
   maxBinError=max(maxBinError,e);return {a,e};
  }
  for(let m=0;m<=degree;m+=2){
   const even=center(m),odd=center(m+1),z=fft(even.a,odd.a);maxFFTError=max(maxFFTError,z.err);
   radByMoment.push(z.err+even.e);if(m<degree)radByMoment.push(z.err+odd.e);
   for(let k=0;k<=K;k++){
    const back=z.a[(n-k)%n],front=z.a[k],e=z.err+even.e,o=z.err+odd.e;
    let evenVal=[fl(front+back,2n)-e,ce(front+back,2n)+e];
    let oddVal=[fl(back-front,2n)-o,ce(back-front,2n)+o];
    // i^m for even moments; Re(i^(m+1) times odd DFT).
    if(m%4===2)evenVal=neg(evenVal);else oddVal=neg(oddVal);
    acc[k]=add(acc[k],mul(evenVal,pow[k]));
    if(m<degree){pow[k]=mul(pow[k],rat[k]);acc[k]=add(acc[k],mul(oddVal,pow[k]));pow[k]=mul(pow[k],rat[k]);}
   }
  }
  const tail=mul(I(mass),div(power(I(maxPhase),degree+1),R(fact(degree+1))))[1];
  const intervals=acc.map((x,k)=>widen(x,mul(I(tail),power(rat[k],degree+1))[1]));
  const freq=div(pi,R0);
  for(const k of [...new Set((audits).filter(k=>k<=K))]){
   let z=zero;for(const a of as())z=add(z,k===0?a.w:mul(a.w,trig(times(mul(freq,a.x),k))));
   ck(z[0]<=intervals[k][1]&&z[1]>=intervals[k][0],'blocked synthesis direct overlap '+k);
  }
  let width=0n;for(const x of intervals)width=max(width,x[1]-x[0]);
  return {intervals,stats:{n,nbits,degree,...P.stats(),audits,momentUpdates,twiddleError:twerr,maxFFTError,maxBinError,maxPhase,taylorTail:tail,maxWidth:width,oldChebyshevUpdates:count*K}};
 }


 let degree=8;
 while(totalW[1]*8n**BigInt(degree+1)>goal*5n**BigInt(degree+1)*fact(degree+1))degree++;
 const cs=blockedSums(degree);
 ck(cs.stats.maxPhase<=R(8,5)[0],'phase budget');
 ck(cs.stats.maxWidth<=goal*32n,'increase lattice precision');
 let used=zero,maxBgWidth=0n,maxCoeffWidth=0n,priorOverlap=0;
 const coeff=[],tails=[];
 for(let k=0;k<=K;k++){
  const w=times(freq,k),par=k%2?-1:1,density=div(sub(times(expR,par),one),add(R(1,4),sq(w)));
  const nu=sub(sub(sub(times(cs.intervals[k],2),density),times(c0,2)),times(edge,2*par));
  if(k===0)ck(nu[0]<=0n&&nu[1]>=0n,'compensated mass zero');
  const v=k===0?zero:nu,p=k===0?zero:bgPrecise(w),h=Hsymbol(w);
  // Signed coefficient including both ±k for k>0.
  const c=k===0?zero:times(mul(h,sub(p,v)),2);
  ck(c[0]<=c[1],'ordered coefficient');maxBgWidth=max(maxBgWidth,p[1]-p[0]);maxCoeffWidth=max(maxCoeffWidth,c[1]-c[0]);
  if(prior&&k<prior.coeff.length){const q=prior.coeff[k].map(BigInt);ck(c[0]<=q[1]&&q[0]<=c[1],'ATD-18 coefficient overlap '+k);priorOverlap++;}
  coeff.push(c);
  if(k)used=add(used,times(div(sq(v),sq(w)),2));
  if(k>=512&&(k&(k-1))===0){const rr=sub(energy,used);ck(rr[1]>=0n,'Parseval energy');tails.push({K:k,residualEnergy:[max(0n,rr[0]),rr[1]]});}
 }
 return {schema:'ATD-21-coefficients/v1',checks:checks(),scale:S,T:T0,R:[16*T0+9,16],period:[16*T0+9,8],K,primePowers:count,sieveLimit:limit,digits,atomRoot:atoms.root,energy,variation,maxBgWidth,maxCoeffWidth,priorOverlap,blocked:cs.stats,coeff,tails};
}
