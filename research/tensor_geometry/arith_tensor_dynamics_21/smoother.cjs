'use strict';
module.exports=function smoothInput(input,mesh=128,prior=null){
 const ctx=require('./interval.cjs')(input.digits);
 if(!(input.T>=3&&input.T<=17&&input.scale==ctx.S))throw Error('requires R > pi and matching lattice');
 const {S,ck,checks,abs,min,max,fl,ce,R,I,zero,one,add,neg,sub,mul,div,times,by,widen,power,sum,absI,exp,log,pi,isqrt,sqrtInt,sqrtI,kappa,c0,CE,trig,sq,Hsymbol,BERN,fact,bgPrecise,plan}=ctx;
 const rising=(s,n)=>{let z=1n;for(let i=0;i<n;i++)z*=BigInt(s+i);return z;};
 const M=12,E=12;
 // -2 log(sinc(sqrt(y))) = sum l_m y^m.
 const h=Array.from({length:M+1},(_,m)=>R(m%2?-1:1,fact(2*m+1))),l=[zero];
 for(let m=1;m<=M;m++){
  let a=times(h[m],-2);for(let j=1;j<m;j++)a=sub(a,by(times(mul(l[m-j],h[j]),m-j),m));
  ck(a[1]>=0n,'positive log-sinc coefficient');l.push([max(0n,a[0]),a[1]]);
 }
 // Scaled Hurwitz power sum: sum_(j>J) (J/j)^s.
 function scaledPowerSum(s,J){
  let v=sub(R(J,s-1),R(1,2));
  for(let k=1;k<=E;k++){const [a,b]=BERN[k-1];v=add(v,R(BigInt(a)*rising(s,2*k-1),BigInt(b)*fact(2*k)*BigInt(J)**BigInt(2*k-1)));}
  const err=R(4n*rising(s,2*E-1),6n**BigInt(2*E)*BigInt(J)**BigInt(2*E-1))[1];
  return widen(v,err);
 }
 const table=J=>Array.from({length:M},(_,i)=>scaledPowerSum(4*(i+1),J));
 const J=input.digits>34?32:16,ts=table(J),alt=table(2*J);
 function sincSmall(x,imag){
  const y=imag?sq(x):neg(sq(x));let a=one,t=one;
  for(let m=1;m<=20;m++){t=by(mul(t,y),(2*m)*(2*m+1));a=add(a,t);}
  return widen(a,1n);
 }
 function sinc(x,imag){
  if(x[1]<=S)return sincSmall(x,imag);
  if(imag)return div(sub(exp(x),exp(neg(x))),times(x,2));
  return div(trig(x,true),x);
 }
 function smooth(w,imag=false,j0=J,pows=ts){
  if(w[1]===0n)return one;
  let a=one;
  for(let j=1;j<=j0;j++)a=mul(a,sq(sinc(by(w,64*j*j),imag)));
  const x=by(w,64*j0*j0),x2=sq(x),q=by(x2,9);
  ck(q[1]<S,'log-sinc tail convergence');
  let p=imag?neg(x2):x2,acc=zero;
  const y=p;
  for(let m=1;m<=M;m++){acc=add(acc,mul(mul(l[m],pows[m-1]),p));if(m<M)p=mul(p,y);}
  const err=div(times(power(q,M+1),4*j0),times(sub(one,q),(M+1)*(4*M+3)))[1];
  const res=mul(a,exp(neg(widen(acc,err))));
  return imag?[max(S,res[0]),res[1]]:[max(0n,res[0]),min(S,res[1])];
 }
 function tailEnvelope(K,rr,R0){
  const wK=times(div(pi,R0),K),C4=mul(add(CE,R(2)),power(mul(R(16),div(R0,pi)),4)),C=add(R(4,5),log(add(one,div(wK,R(5,2)))));let bestP=null,bestA=null,mP=0,mA=0,f=one;
  for(let m=0;m<=20;m++){
   if(m)f=mul(f,sq(div(R(64*m*m),wK)));
   const p=mul(f,sqrtI(div(times(mul(rr,sq(C4)),2),R(BigInt(5+4*m)*BigInt(K)**5n))));
   const a=mul(f,div(times(mul(C4,add(by(C,3+2*m),R(1,(3+2*m)**2))),2),R(BigInt(K)**3n)));
   if(bestP===null||p[1]<bestP){bestP=p[1];mP=m;}
   if(bestA===null||a[1]<bestA){bestA=a[1];mA=m;}
  }
  return {primeUpper:bestP,archUpper:bestA,mP,mA};
 }
 ck(input.schema==='ATD-21-coefficients/v1'&&input.R[0]===16*input.T+9&&input.R[1]===16&&[16,32,64,128,256,512].includes(mesh),'input period contract');
 const T=R(input.T),R0=R(input.R[0],16),L=times(R0,2),freq=div(pi,R0),K=input.K,ellS=R(9,16);
 const coefficients=[],multiplier=[],tailRows=[];
 let maxWidth=0n,maxMultWidth=0n;
 for(let k=0;k<=K;k++){
  const w=times(freq,k),sm=smooth(w),c=input.coeff[k].map(BigInt),b=mul(c,sm);
  ck(sm[0]<=sm[1]&&sm[0]>=0n&&sm[1]<=S,'multiplier enclosure');
  if([0,1,7,31,127,512,1024,2048,4096,8192].includes(k)){
   const other=smooth(w,false,2*J,alt);ck(sm[0]<=other[1]&&other[0]<=sm[1],'independent prefix overlap');
  }
  maxWidth=max(maxWidth,b[1]-b[0]);maxMultWidth=max(maxMultWidth,sm[1]-sm[0]);
  coefficients.push(b);multiplier.push(sm);
  const row=input.tails.find(t=>t.K===k);
  if(row){const tail=tailEnvelope(k,row.residualEnergy.map(BigInt),R0),sumUpper=tail.primeUpper+tail.archUpper;
   tailRows.push({K:k,...tail,sumUpper,pointUpper:div(I(sumUpper),L)[1],traceUpper:div(mul(T,I(sumUpper)),L)[1]});}
 }
 const P=(16*input.T+9)*mesh/8,N=input.T*mesh,groups=Array(P/2+1).fill(zero),cos=[];
 for(let k=0;k<=K;k++){const u=k%P,i=Math.min(u,P-u);groups[i]=add(groups[i],coefficients[k]);}
 for(let j=0;j<=P/2;j++)cos.push(trig(by(times(pi,2*j),P)));
 const getCos=(i,j)=>{const u=(i*j)%P;return cos[Math.min(u,P-u)];};
 const aliasTerms=[];
 for(let j=0;j<3;j++){
  const rr=R(4*j+5,2),x=by(rr,16),b=by(rr,4);
  const hj=power(sinc(x,true),4),cj=mul(hj,sub(add(exp(b),exp(neg(b))),CE)),sm=smooth(rr,true);
  const other=smooth(rr,true,2*J,alt);ck(sm[0]<=other[1]&&other[0]<=sm[1],'imaginary prefix overlap');
  aliasTerms.push({rr,c:div(mul(cj,sm),sub(one,exp(neg(mul(rr,L)))))});
 }
 const gap=sub(sub(L,T),ellS),r3=R(17,2);
 const aliasRemainder=div(times(exp(neg(mul(r3,gap))),2),mul(sub(one,exp(neg(mul(r3,L)))),sub(one,exp(neg(times(gap,2))))))[1];
 const r0=R(5,2),aliasTrace=div(exp(neg(mul(r0,gap))),mul(mul(r0,sub(one,exp(neg(mul(r0,L))))),sub(one,exp(neg(times(gap,2))))))[1];
 const samples=[],periodic=[],aliasAt=[],last=tailRows.at(-1);
 let maxSampleWidth=0n,maxPeriodicWidth=0n;
 for(let j=0;j<=N;j++){
  let v=zero;for(let i=0;i<groups.length;i++)v=add(v,mul(groups[i],getCos(i,j)));v=div(v,L);
  if([0,1,mesh/2,mesh,Math.floor(N/2),N].includes(j)){
   let direct=zero;for(let k=0;k<=K;k++)direct=add(direct,mul(coefficients[k],getCos(k%P,j)));direct=div(direct,L);
   ck(v[0]<=direct[1]&&direct[0]<=v[1],'direct synthesis overlap');
  }
  const t=R(j,mesh);let a=zero;
  for(const {rr,c} of aliasTerms)a=add(a,mul(c,add(exp(neg(mul(rr,sub(L,t)))),exp(neg(mul(rr,add(L,t)))))));
  a=add(a,[0n,aliasRemainder]);const b=widen(sub(v,a),last.pointUpper);
  maxSampleWidth=max(maxSampleWidth,b[1]-b[0]);maxPeriodicWidth=max(maxPeriodicWidth,v[1]-v[0]);
  periodic.push(v);aliasAt.push(a);samples.push(b);if(prior){const q=prior.B[j].map(BigInt);ck(b[0]<=q[1]&&q[0]<=b[1],'ATD-18 full lag overlap '+j);}
 }
 return {schema:'ATD-21-smoother/v1',aliasTerms,digits:input.digits,checks:checks(),scale:S,T:input.T,R:input.R,K,step_denominator:mesh,prefix:J,logTerms:M,emOrder:E,coefficients,multiplier,tailRows,aliasTrace,aliasRemainder,maxWidth,maxMultWidth,maxSampleWidth,maxPeriodicWidth,periodic,aliasAt,B:samples,scope:'Arithmetic enclosures for the infinite ATD-17 compact product smoothing, including Fourier and background-alias tails.'};
}
