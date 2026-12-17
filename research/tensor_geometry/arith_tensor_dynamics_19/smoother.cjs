'use strict';
// ATD-19: certified infinite compact multiplier, arithmetic samples and tails.
function main(input,mesh=128,prior=null){
 const S=10n**32n,Q=10n**16n,U=S/Q;
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 const abs=x=>x<0n?-x:x,min=(...x)=>x.reduce((a,b)=>a<b?a:b),max=(...x)=>x.reduce((a,b)=>a>b?a:b);
 const fl=(a,b)=>{if(b<=0n)throw Error('den');return a>=0n?a/b:-((-a+b-1n)/b);};
 const ce=(a,b)=>-fl(-a,b);
 const R=(a,b=1n)=>{a=BigInt(a);b=BigInt(b);return [fl(a*S,b),ce(a*S,b)];};
 const I=x=>[x,x],zero=I(0n),one=I(S);
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],neg=a=>[-a[1],-a[0]],sub=(a,b)=>add(a,neg(b));
 const mul=(a,b)=>{const v=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return [fl(min(...v),S),ce(max(...v),S)];};
 const div=(a,b)=>{if(b[0]<=0n)throw Error('nonpositive denominator');const lo=[],hi=[];for(const x of a)for(const y of b){lo.push(fl(x*S,y));hi.push(ce(x*S,y));}return [min(...lo),max(...hi)];};
 const times=(a,k)=>mul(a,R(k)),by=(a,k)=>div(a,R(k)),widen=(a,e)=>[a[0]-e,a[1]+e];
 const power=(a,k)=>{let r=one;while(k){if(k%2)r=mul(r,a);k=Math.floor(k/2);if(k)a=mul(a,a);}return r;};
 const sum=a=>a.reduce(add,zero),absI=a=>a[0]>=0n?a:a[1]<=0n?neg(a):[0n,max(-a[0],a[1])];
 // exp on |x|<=1/2, degree 40. Taylor tail < 1/S. Repeated squaring.
 function exp(a){let b=a,k=0;while(absI(b)[1]>S/2n){b=by(b,2);k++;}let r=one,t=one;for(let i=1;i<=40;i++){t=by(mul(t,b),i);r=add(r,t);}r=widen(r,1n);while(k--)r=mul(r,r);return [max(0n,r[0]),r[1]];}
 // log via 64 atanh terms, |z|<=1/2, tail < 1/S.
 function logCore(a){const z=div(sub(a,one),add(a,one));if(absI(z)[1]>S/2n)throw Error('log range');let t=z,r=zero,z2=mul(z,z);for(let j=0;j<64;j++){r=add(r,by(t,2*j+1));t=mul(t,z2);}return widen(times(r,2),1n);}
 const ln2=logCore(R(2));
 function logPoint(x){if(x<=0n)throw Error('log domain');let a=I(x),k=0;while(a[0]>=2n*S){a=by(a,2);k++;}while(a[1]<S){a=times(a,2);k--;}return add(logCore(a),times(ln2,k));}
 const log=a=>[logPoint(a[0])[0],logPoint(a[1])[1]];
 function atanInv(k){let x=R(1,k),x2=mul(x,x),t=x,r=zero;for(let j=0;j<32;j++){r=add(r,by(t,2*j+1));t=neg(mul(t,x2));}return widen(r,1n);}
 const pi=sub(times(atanInv(5),16),times(atanInv(239),4)),lnpi=log(pi);
 let H=zero;for(let j=1;j<256;j++)H=add(H,R(1,j));
 let gamma=add(sub(H,log(R(256))),R(1,512));
 const bern=[[1,12],[-1,120],[1,252],[-1,240],[1,132],[-691,32760]];
 for(let j=0;j<bern.length;j++){const [a,b]=bern[j];gamma=add(gamma,R(a,BigInt(b)*256n**BigInt(2*j+2)));}
 gamma=widen(gamma,1n); // next EM term 1/(12*256^14) < 1/S
 const constant=neg(sum([gamma,by(pi,2),times(ln2,3),lnpi]));
 ck(pi[0]>R(314,100)[1]&&pi[1]<R(315,100)[0],'pi coarse sanity');
 ck(pi[1]-pi[0]<100000n&&gamma[1]-gamma[0]<100000n,'constant widths');
 function isqrt(x){if(x<2n)return x;let a=1n<<BigInt(Math.ceil(x.toString(2).length/2));for(;;){let b=(a+x/a)/2n;if(b>=a)return a;a=b;}}
 function sqrtInt(n){let x=BigInt(n)*S*S,y=isqrt(x);return [y,y*y===x?y:y+1n];}

 // Fixed a=1/16, b=1/4; F = exp(b/4) f - exp(-b/4) f(. - b),
 // f=b_a*b_a, supports touch. Length ell=b+4a=1/2.
 const kappa=neg(constant),c0=sub(R(2),by(kappa,2)),ell=S/2n;
 ck(c0[1]<0n&&kappa[0]>R(5)[1]&&kappa[1]<R(6)[0],'central renormalization');
 const CE=add(exp(R(1,8)),exp(R(-1,8)));
 const norm0=mul(CE,R(16,3)),norm2=times(CE,1024);
 // Outward sqrt of an arbitrary nonnegative fixed-point interval.
 const sqrtI=a=>{if(a[0]<0n)throw Error('sqrt interval');let l=isqrt(a[0]*S),u=isqrt(a[1]*S);return [l,u*u===a[1]*S?u:u+1n];};
 const norm1=sqrtI(mul(norm0,norm2));
 const minB=(a,b)=>a<b?a:b;
 function trig(a,isSin=false){
  const mid=fl(a[0]+a[1],2n),period=pi[0]+pi[1],k=fl(mid+period/2n,period);
  const x=sub(a,times(pi,2n*k));
  if(absI(x)[1]>4n*S)throw Error('trig range reduction');
  let term=isSin?x:one,r=term,x2=neg(mul(x,x));
  for(let j=1;j<=48;j++){term=by(mul(term,x2),isSin?2*j*(2*j+1):(2*j-1)*2*j);r=add(r,term);}
  const out=widen(r,1n);return [max(-S,out[0]),minB(S,out[1])];
 }
 function sq(a){const u=absI(a);return [fl(u[0]*u[0],S),ce(u[1]*u[1],S)];}

 const BERN=[[1,6],[-1,30],[1,42],[-1,30],[5,66],[-691,2730],[7,6],[-3617,510],[43867,798],[-174611,330],[854513,138],[-236364091,2730]];
 const fact=n=>{let z=1n;for(let i=2;i<=n;i++)z*=BigInt(i);return z;};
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
 const J=16,ts=table(J),alt=table(32);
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
  for(let m=0;m<=12;m++){
   if(m)f=mul(f,sq(div(R(64*m*m),wK)));
   const p=mul(f,sqrtI(div(times(mul(rr,sq(C4)),2),R(BigInt(5+4*m)*BigInt(K)**5n))));
   const a=mul(f,div(times(mul(C4,add(by(C,3+2*m),R(1,(3+2*m)**2))),2),R(BigInt(K)**3n)));
   if(bestP===null||p[1]<bestP){bestP=p[1];mP=m;}
   if(bestA===null||a[1]<bestA){bestA=a[1];mA=m;}
  }
  return {primeUpper:bestP,archUpper:bestA,mP,mA};
 }
 ck(input.schema==='ATD-19-coefficients/v1'&&input.R[0]===16*input.T+9&&input.R[1]===16&&Number.isSafeInteger(mesh)&&mesh>=16&&mesh%8===0,'input period contract');
 const T=R(input.T),R0=R(input.R[0],16),L=times(R0,2),freq=div(pi,R0),K=input.K,ellS=R(9,16);
 const coefficients=[],multiplier=[],tailRows=[];
 let maxWidth=0n,maxMultWidth=0n;
 for(let k=0;k<=K;k++){
  const w=times(freq,k),sm=smooth(w),c=input.coeff[k].map(BigInt),b=mul(c,sm);
  ck(sm[0]<=sm[1]&&sm[0]>=0n&&sm[1]<=S,'multiplier enclosure');
  if([0,1,7,31,127,512,1024,2048,4096,8192].includes(k)){
   const other=smooth(w,false,32,alt);ck(sm[0]<=other[1]&&other[0]<=sm[1],'independent prefix overlap');
  }
  maxWidth=max(maxWidth,b[1]-b[0]);maxMultWidth=max(maxMultWidth,sm[1]-sm[0]);
  coefficients.push(b);multiplier.push(sm);
  const row=input.tails.find(t=>t.K===k);
  if(row){const tail=tailEnvelope(k,row.residualEnergy.map(BigInt),R0),sumUpper=tail.primeUpper+tail.archUpper;
   tailRows.push({K:k,...tail,sumUpper,pointUpper:div(I(sumUpper),L)[1],traceUpper:div(mul(T,I(sumUpper)),L)[1]});}
 }
 // Exact arithmetic grid synthesis; integer Fourier aliases are grouped
 // BEFORE summing cosine intervals. Each real coefficient includes ±k.
 const P=(16*input.T+9)*mesh/8,N=input.T*mesh,groups=Array(P/2+1).fill(zero),cos=[];
 for(let k=0;k<=K;k++){const u=k%P,i=Math.min(u,P-u);groups[i]=add(groups[i],coefficients[k]);}
 for(let j=0;j<=P/2;j++)cos.push(trig(by(times(pi,2*j),P)));
 const getCos=(i,j)=>{const u=(i*j)%P;return cos[Math.min(u,P-u)];};
 const aliasTerms=[];
 for(let j=0;j<3;j++){
  const rr=R(4*j+5,2),x=by(rr,16),b=by(rr,4);
  const hj=power(sinc(x,true),4),cj=mul(hj,sub(add(exp(b),exp(neg(b))),CE)),sm=smooth(rr,true);
  const other=smooth(rr,true,32,alt);ck(sm[0]<=other[1]&&other[0]<=sm[1],'imaginary prefix overlap');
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
 return {schema:'ATD-19-smoother/v1',checks,scale:S,T:input.T,R:input.R,K,step_denominator:mesh,prefix:J,logTerms:M,emOrder:E,coefficients,multiplier,tailRows,aliasTrace,aliasRemainder,maxWidth,maxMultWidth,maxSampleWidth,maxPeriodicWidth,periodic,aliasAt,B:samples,scope:'Arithmetic enclosures for the infinite ATD-17 compact product smoothing, including Fourier and background-alias tails.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');const name=process.argv[2]||'coefficients12_K16384.json',mesh=Number(process.argv[3]||128),input=JSON.parse(fs.readFileSync(__dirname+'/'+name,'utf8')),prior=input.T===12&&mesh===128?JSON.parse(fs.readFileSync(__dirname+'/../arith_tensor_dynamics_18/smoother.json','utf8')):null;process.stdout.write(serialize(main(input,mesh,prior)));}
