'use strict';
// ATD-10: certified phase-ratio refinement of counted singleton bands.
function refineMain(sample,counts,coreFn){
 const X=coreFn(sample),{S,N,ds,aDen,pi,C,ck,abs,min,max,fl,ce,R,I,one,zero,add,neg,sub,times,by,mul,div,widen,absI,power,sin,weight,phase,kernel,evalK,kMin,kMax}=X;
 ck(counts.blocked===null&&BigInt(counts.cutoff)===R(129,2)[0]&&counts.bands.length===14,'complete count certificate input');
 const cutoff=BigInt(counts.cutoff),tol=S/10n**10n;
 let bands=counts.bands.map(b=>[BigInt(b.left),BigInt(b.right)]);
 const initial=bands.map(b=>b.slice());
 const unit=I(S);
 function clamp(a,l,u){const b=[max(a[0],l),min(a[1],u)];if(b[0]>b[1])throw Error('empty enclosure');return b;}
 // Range reduction at an exact midpoint; Lipschitz extension to the interval.
 function sinBound(a){
  const mid=fl(a[0]+a[1],2n),rad=max(mid-a[0],a[1]-mid);
  if(rad>=2n*S)return [-S,S];
  const period=pi[0]+pi[1],k=fl(mid+period/2n,period);
  return clamp(widen(sin(sub(I(mid),times(pi,2n*k))),rad),-S,S);
 }
 function wBand(b){
  const z=absI(b);
  return [weight(I(z[1]))[0],weight(I(z[0]))[1]];
 }
 function kBand(k,d){
  const z=absI(d);
  if(z[0]===0n)return [0n,S];
  const lo=sin(by(I(z[0]),2n*ds))[0],hi=sin(by(I(z[1]),2n*ds))[1];
  if(lo<=0n)throw Error('distance denominator');
  const num=absI(sinBound(by(times(z,k.m),2n*ds)));
  const v=power(div(num,times([lo,hi],k.m)),2*k.q);
  return clamp([max(0n,v[0]),min(S,v[1],kMax(k,z[0])[1])],0n,S);
 }
 // Uniform local alias count budget: at most 20+2|k| zeros in each
 // translated interval of length <=2; sum over both signs, divided by k^4, <=60.
 const aliasBase=times(power(R(aDen,735),4),60);
 function unknownBound(k,c,d0,mass){
  const far=mul(I(kMax(k,d0)[1]),I(mass))[1];
  const tiles=[];
  const d=min(d0,S);tiles.push([-d,d]);
  for(let a=d;a<d0;){let b=min(a+2n*S,d0);tiles.push([a,b],[-b,-a]);a=b;}
  let alias=0n;
  for(const [l,r] of tiles){
   const ra=max(abs(c+l),abs(c+r));ck(ra<=65n*S,'alias folded band contract');
   const sineBound=min(S,power(by(I(ra),aDen),4)[1]);
   const wt=mul(aliasBase,I(sineBound));
   alias+=mul(I(wt[1]),I(kMax(k,absI([l,r])[0])[1]))[1];
  }
  return {far,alias,total:min(mass,far+alias),tiles:tiles.length};
 }
 function inverseRange(l,u,c,s,v){
  const f=x=>sin(by(times(I(x-c),s),ds));
  let a=l,b=u;
  while(b-a>tol){const m=fl(a+b,2n);if(f(m)[1]<v[0])a=m;else b=m;}
  const lo=a;a=l;b=u;
  while(b-a>tol){const m=fl(a+b,2n);if(f(m)[0]>v[1])b=m;else a=m;}
  ck(lo<=b,'nonempty phase inversion');return [lo,b];
 }
 const rounds=[];
 for(let pass=0;pass<3;pass++){
  const old=bands.map(b=>b.slice()),next=[],details=[];
  let mass=C[0][1];for(const b of old)mass-=2n*wBand(b)[0];
  ck(mass>=0n,'unaccounted positive mass');
  for(let i=0;i<old.length;i++){
   const [l,u]=old[i],c=fl(l+u,2n),rad=max(c-l,u-c),d0=min(10n*S,cutoff-abs(c));
   ck(d0>rad,'target within central known range');
   const p=phase(c),rows=[];let bracket=[l,u],trialCount=0;
   for(const s of [128,256,384,512]){
    if(rad*BigInt(s)>ds*S)continue;
    let ratios=null,best=null;
    for(const q of [2,3,4,6]){
     const k=kernel(Math.floor((N-s)/q)+1,q);
     let ek=zero,jk=zero;
     for(let j=0;j<old.length;j++)for(const sign of [1,-1]){
      if(j===i&&sign===1)continue;
      const b=sign===1?old[j]:neg(old[j]),d=sub(b,I(c));
      const a=mul(wBand(b),kBand(k,d));
      ek=add(ek,a);jk=add(jk,mul(a,sinBound(by(times(d,s),ds))));
     }
     const eps=unknownBound(k,c,d0,mass),E=sub(evalK(p,k),ek),J=sub(evalK(p,k,s,true),jk);
     const lower=max(E[0]-eps.total,mul(wBand(old[i]),kMin(k,rad))[0]);
     if(lower<=0n||E[1]<lower)continue;
     const v=div(widen(J,eps.total),[lower,E[1]]);
     if(v[1]<-S||v[0]>S)throw Error('phase outside sine range');
     const r=clamp(v,-S,S);
     const row={kernel:k.name,shift:s,unknown:eps,knownE:ek,knownJ:jk,E,J,targetE:[lower,E[1]],ratio:r};
     trialCount++;
     if(!best||r[1]-r[0]<best.ratio[1]-best.ratio[0])best=row;
     ratios=ratios?[max(ratios[0],r[0]),min(ratios[1],r[1])]:r;
     ck(ratios[0]<=ratios[1],'consistent phase bounds');
    }
    if(ratios){
     const b=inverseRange(l,u,c,s,ratios);
     bracket=[max(bracket[0],b[0]),min(bracket[1],b[1])];
     ck(bracket[0]<=bracket[1],'consistent root bounds');
     rows.push({shift:s,ratio:ratios,bracket:b,best});
    }
   }
   ck(bracket[0]>=l&&bracket[1]<=u&&bracket[0]<=bracket[1],'nested root bracket');
   next.push(bracket);details.push({index:i+1,before:old[i],after:bracket,center:c,centralRadius:d0,trialCount,rows});
  }
  bands=next;
  rounds.push({pass:pass+1,unknown_mass_upper:mass,details});
 }
 ck(bands.every((b,i)=>b[1]-b[0]<=initial[i][1]-initial[i][0]),'no interval enlarged');
 return {schema:'ATD-10-refinement/v1',checks:X.checks(),scale:S,cutoff,initial,bands,rounds,scope:'Exact phase-ratio enclosures of singleton bands using the prior finite-height count certificates. No reference ordinate list.'};
}
function serializeRefine(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){
 const fs=require('fs'),{core}=require('./counts.cjs');
 process.stdout.write(serializeRefine(refineMain(JSON.parse(fs.readFileSync(__dirname+'/samples.json','utf8')),JSON.parse(fs.readFileSync(__dirname+'/counts.json','utf8')),core)));
}
