'use strict';
// ATD-17: ATD-15 interval engine, certified graded centered Lagrange repair.
function focusMain(prev,cert,stencils,old){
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
 const horizons=[1,2,4,6,8,10,12],top=R(25,2);

 const limit=Number(ce(exp(top)[1],S));
 ck(Number.isSafeInteger(limit)&&limit>260000&&limit<270000,'prime support ceiling');
 const flag=new Uint8Array(limit+1),atoms=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){
  for(let j=p*p;j<=limit;j+=p)flag[j]=1;
  const lp=log(R(p));
  for(let n=p,m=1;n<=limit;m++){const root=sqrtInt(n),x=times(lp,m);atoms.push({n,p,m,x,root,w:div(lp,root)});if(n>Math.floor(limit/p))break;n*=p;}
 }
 atoms.sort((a,b)=>a.n-b.n);
 const events=[];
 for(let j=0;j<=400;j++){const x=R(j,32);events.push({x,root:exp(by(x,2)),w:null,kind:'grid',j});}
 for(const a of atoms){
  if(a.x[0]>top[1])continue;
  ck(a.x[1]<top[0],'support boundary separated');
  events.push({...a,kind:'prime'});
 }
 events.sort((a,b)=>a.x[0]<b.x[0]?-1:a.x[0]>b.x[0]?1:0);
 ck(events[0].x[0]===0n&&events.at(-1).x[0]===top[0],'event endpoints');
 for(let i=1;i<events.length;i++)ck(events[i-1].x[1]<events[i].x[0],'event order separated');
 const data=[];
 let W=zero,Z=zero;
 const E=(x,root)=>sub(sub(mul(add(W,by(kappa,2)),x),Z),times(sub(root,one),4));
 const D=root=>sub(add(W,by(kappa,2)),times(root,2));
 for(const e of events){
  const leftD=D(e.root),leftE=E(e.x,e.root);
  if(e.w){W=add(W,e.w);Z=add(Z,mul(e.w,e.x));}
  const rightD=D(e.root),rightE=E(e.x,e.root);
  ck(leftE[0]<=rightE[1]&&rightE[0]<=leftE[1],'E continuous across event');
  const eInterval=[max(leftE[0],rightE[0]),leftE[1]<rightE[1]?leftE[1]:rightE[1]];
  data.push({...e,leftD,rightD,E:eInterval,prefix:W});
 }
 const absUp=x=>absI(x)[1];
 const absLo=x=>absI(x)[0];
 const minB=(a,b)=>a<b?a:b;

 // All trig evaluations use outward Taylor intervals on [-4,4].
 function trig(a,isSin=false){
  const mid=fl(a[0]+a[1],2n),period=pi[0]+pi[1],k=fl(mid+period/2n,period);
  const x=sub(a,times(pi,2n*k));
  if(absI(x)[1]>4n*S)throw Error('trig range reduction');
  let term=isSin?x:one,r=term,x2=neg(mul(x,x));
  for(let j=1;j<=48;j++){term=by(mul(term,x2),isSin?2*j*(2*j+1):(2*j-1)*2*j);r=add(r,term);}
  const out=widen(r,1n);return [max(-S,out[0]),minB(S,out[1])];
 }
 function sq(a){const u=absI(a);return [fl(u[0]*u[0],S),ce(u[1]*u[1],S)];}
 function nonnegative(a){ck(a[1]>=0n,'nonnegative enclosure');return [max(0n,a[0]),a[1]];}
 function Hsymbol(w){
  const h=w[0]===0n&&w[1]===0n?one:sq(sq(div(trig(by(w,16),true),by(w,16))));
  return nonnegative(mul(h,sub(CE,times(trig(by(w,4)),2))));
 }
 // Digamma background via a finite sum plus a monotone integral enclosure.
 function bg(w){
  const w2=sq(w);let val=zero;
  const J=32;
  for(let j=0;j<J;j++){const r=R(4*j+5,2);val=add(val,div(times(w2,2),mul(r,add(sq(r),w2))));}
  const r=R(4*J+5,2),term=div(times(w2,2),mul(r,add(sq(r),w2)));
  const tail=by(log(add(one,div(w2,sq(r)))),2);
  return add(val,[tail[0],tail[1]+term[1]]);
 }
 // Stable rounded weighted Chebyshev recurrence. Midpoints are exact rational
 // numbers on the fixed-point lattice; propagation bound is k^2 times the
 // total base cosine error plus the accumulated rounding errors.
 function cosineSums(as,R0,K){
  const acc=Array(K+1).fill(0n);let baseErr=0n,slopeErr=0n,maxWeight=0n;
  const freq=div(pi,R0);
  for(const a of as){
   const c=trig(mul(freq,a.x)),cm=fl(c[0]+c[1],2n),wm=fl(a.w[0]+a.w[1],2n);
   ck(cm>=-S&&cm<=S&&wm>=0n,'Chebyshev midpoint range');
   const ec=max(cm-c[0],c[1]-cm),ew=max(wm-a.w[0],a.w[1]-wm);
   baseErr+=ew;slopeErr+=ce(wm*ec,S)+1n;maxWeight=max(maxWeight,wm);
   let y0=wm,y1=fl(wm*cm,S);
   acc[0]+=y0;if(K>=1)acc[1]+=y1;
   const c2=2n*cm;
   for(let k=2;k<=K;k++){
    const y=fl(c2*y1,S)-y0;acc[k]+=y;y0=y1;y1=y;
   }
  }
  const intervals=acc.map((x,k)=>widen(I(x),baseErr+BigInt(k)*BigInt(k)*slopeErr));
  // Independently evaluate selected coefficients using direct interval trig.
  for(const k of [0,1,7,31,127,K]){
   if(k>K)continue;let z=zero;
   for(const a of as)z=add(z,mul(a.w,trig(times(mul(freq,a.x),k))));
   ck(z[0]<=intervals[k][1]&&z[1]>=intervals[k][0],'weighted recurrence direct overlap '+k);
  }
  return {intervals,baseErr,slopeErr,maxWeight};
 }

 const pos=x=>[max(0n,x[0]),max(0n,x[1])],aInv=R(16),hConst=add(CE,R(2));
 function weights(theta,degree){
  const c=trig(theta),u=sub(one,c);let a,s;
  if(degree===1){
   a=by(add(R(2),c),3);s=div(times(u,2),sq(theta));
  }else{
   // Three equally spaced nodes at v=-1,0,1 on each two-cell panel:
   // g(v)=1+i sin(theta)v-(1-cos(theta))v², |g(v)|<=1.
   const si=trig(theta,true),t2=sq(theta),t3=mul(t2,theta);
   a=sub(one,mul(R(2,15),sq(u)));
   const i0=div(si,theta),i1=div(sub(si,mul(theta,c)),t2);
   const i2=div(sub(add(mul(t2,si),times(mul(theta,c),2)),times(si,2)),t3);
   s=add(sub(i0,mul(u,i2)),mul(si,i1));
  }
  a=[max(0n,a[0]),minB(S,a[1])];s=[max(-S,s[0]),minB(S,s[1])];
  const trace=sub(one,a),rad=sub(sq(add(one,a)),times(sq(s),4));
  ck(rad[1]>=0n,'rank-two norm radicand');
  const D=sqrtI(pos(rad)),positive=pos(by(sub(D,trace),2)),negative=pos(by(add(D,trace),2));
  ck(positive[0]<=S&&negative[0]<=S,'one-sided rank-one repair unit bound');
  return {positive:[positive[0],minB(S,positive[1])],negative:[negative[0],minB(S,negative[1])],trace,D};
 }


 // Whole-cell averages of u^n cos(tu) for even n and u^n sin(tu)
 // for odd n, on [-1,1]. Small arguments use outward Taylor series;
 // large arguments use integration by parts.
 function moments(t,d){
  const q=sq(t),out=[];
  if(t[1]<=S){
   let ec=one,os=t,even=[],odd=[];
   for(let k=0;k<24;k++){
    even.push(ec);odd.push(os);
    ec=neg(by(mul(ec,q),(2*k+1)*(2*k+2)));
    os=neg(by(mul(os,q),(2*k+2)*(2*k+3)));
   }
   // First omitted terms bounded by 1/48! and 1/49!, both < 1/S.
   for(let n=0;n<=d;n++){
    const terms=n%2?odd:even;let x=zero;
    for(let k=0;k<24;k++)x=add(x,by(terms[k],n+2*k+1+(n%2)));
    out.push(widen(x,1n));
   }
  }else{
   const sn=trig(t,true),co=trig(t);out.push(div(sn,t));
   for(let n=1;n<=d;n++)out.push(div(n%2?sub(times(out[n-1],n),co):sub(sn,times(out[n-1],n)),t));
  }
  return out;
 }
 ck(stencils.schema==='ATD-17-stencils/v1'&&stencils.rows.length===6,'stencil receipt contract');
 const poly=stencils.rows.slice(1).map(row=>{
  const d=row.degree,F=BigInt(row.halfCell.F),P=row.halfCell.P.map(p=>p.map(x=>R(BigInt(x),F)));
  ck(d===P.length-1&&row.contractionBernstein.flat().every(x=>BigInt(x)>=0n),'contraction certificate sign');
  ck(row.lebesgueNumerators.every(x=>BigInt(x)>=0n),'Lebesgue certificate sign');
  return {d,P};
 });
 function localMoments(t){
  const J=moments(t,11);
  const co=[],si=[];
  for(let n=1;n<=11;n+=2){co.push(trig(times(t,n)));si.push(trig(times(t,n),true));}
  return poly.map(({d,P})=>{
   const m=(d-1)/2,coeff=Array(d+1).fill(zero);
   // Pair nodes of opposite sign. Even coefficients are real; odd
   // coefficients are purely imaginary. Store the real amplitudes.
   for(let j=0;j<=m;j++)for(let i=0;i<=d;i++){
    const p=P[m+1+j][i];coeff[i]=add(coeff[i],times(mul(p,i%2?si[j]:co[j]),2));
   }
   let a=zero,s=zero;
   for(let i=0;i<=d;i++){
    s=add(s,mul(coeff[i],J[i]));
    for(let j=i;j<=d;j+=2)a=add(a,by(times(mul(coeff[i],coeff[j]),i===j?1:2),i+j+1));
   }
   return {a,s};
  });
 }
 function allWeights(theta,Ncells){
  ck(Ncells>=12&&Ncells%2===0,'graded grid');
  const J=moments(theta,2),c=trig(theta),u=sub(one,c),sn=trig(theta,true);
  const a2=sub(one,mul(R(2,15),sq(u))),s2=add(sub(J[0],mul(u,J[2])),mul(sn,J[1]));
  const loc=localMoments(by(theta,2));
  return loc.map((row,idx)=>{
   const m=idx+1;let a=times(a2,4),s=times(s2,4);
   for(let k=1;k<=m;k++){
    const count=k===m?Ncells-2*Math.max(2,m):k>=2?2:0;
    a=add(a,times(loc[k-1].a,count));s=add(s,times(loc[k-1].s,count));
   }
   a=by(a,Ncells);s=by(s,Ncells);
   a=[max(0n,a[0]),minB(S,a[1])];s=[max(-S,s[0]),minB(S,s[1])];
   ck(a[0]<=a[1]&&s[0]<=s[1],'graded moment interval');
   const trace=sub(one,a),rad=sub(sq(add(one,a)),times(sq(s),4));
   ck(rad[1]>=0n,'graded rank-two radicand');
   const dd=sqrtI(pos(rad)),positive=pos(by(sub(dd,trace),2)),negative=pos(by(add(dd,trace),2));
   ck(positive[0]<=S&&negative[0]<=S,'graded unit bound');
   return {positive:[positive[0],minB(S,positive[1])],negative:[negative[0],minB(S,negative[1])],D:dd};
  });
 }
 function alias(T,R0,period){
  const gap=sub(sub(period,T),R(1,2)),r0=R(5,2);
  ck(gap[0]>0n,'alias separation');
  return div(exp(neg(mul(r0,gap))),mul(mul(r0,sub(one,exp(neg(mul(r0,period))))),sub(one,exp(neg(times(gap,2))))));
 }
 function pTail(R0,K){
  const rpi=div(R0,pi),C4=mul(hConst,power(mul(aInv,rpi),4)),wK=times(div(pi,R0),K),r0=R(5,2);
  const C=add(div(R(2),r0),log(add(one,div(wK,r0))));
  ck(C[0]>S/4n,'monotone p tail envelope');
  return div(times(mul(C4,add(by(C,3),R(1,9))),2),R(BigInt(K)**3n));
 }

 ck(prev.schema==='ATD-13/v1'&&cert.schema==='ATD-15-toeplitz/v1','pinned contracts');
 const T=R(12),delta=R(1,64),N=4096,R0=add(T,I(ell)),period=times(R0,2),freq=div(pi,R0),factor=div(T,period);
 ck(cert.rows.some(r=>r.stride===1&&r.N===769&&r.certificate.passed),'positive cardinal grid');
 const end=data.findIndex(x=>x.kind==='grid'&&x.x[0]===R0[0]);
 ck(end>0,'support endpoint');
 const as=data.slice(0,end+1).filter(x=>x.w),edge=data[end].leftD,totalW=data[end].prefix,expR=exp(by(R0,2));
 let dSq=zero;
 for(let j=1;j<=end;j++){
  const a=data[j-1],b=data[j],len=sub(b.x,a.x),c=add(a.prefix,by(kappa,2));
  const z=add(sub(mul(sq(c),len),times(mul(c,sub(b.root,a.root)),8)),times(sub(sq(b.root),sq(a.root)),4));
  ck(z[1]>=0n,'squared primitive integral');dSq=add(dSq,[max(0n,z[0]),z[1]]);
 }
 dSq=times(dSq,2);
 const energy=mul(period,dSq),cs=cosineSums(as,R0,N),rpi=div(R0,pi),C4=mul(hConst,power(mul(aInv,rpi),4));
 const variation=add(add(times(totalW,2),times(sub(expR,one),4)),times(add(absI(c0),absI(edge)),2));
 const aliasPad=poly.map(({d})=>add(alias(T,R0,period),times(alias(add(T,times(delta,2*d)),R0,period),9)));
 let used=zero,error=poly.map(()=>zero),normError=poly.map(()=>zero);
 const rows=[],prior=prev.rows.find(r=>r.T===12);
 for(let k=0;k<=N;k++){
  const w=times(freq,k),par=k%2?-1:1,density=div(sub(times(expR,par),one),add(R(1,4),sq(w)));
  const nu=sub(sub(sub(times(cs.intervals[k],2),density),times(c0,2)),times(edge,2*par));
  if(k===0)ck(nu[0]<=0n&&nu[1]>=0n,'compensated mass zero');
  const v=k===0?zero:nu,hs=Hsymbol(w),p=k===0?zero:bg(w);
  if(k<=512){
   const ref=prior.coefficients[k].nu.map(BigInt);
   ck(v[0]<=ref[1]&&v[1]>=ref[0],'prior coefficient overlap');
  }
  if(k){
   used=add(used,times(div(sq(v),sq(w)),2));
   const signed=times(mul(hs,sub(p,v)),2),ww=allWeights(mul(w,delta),768);
   ww.forEach((ws,j)=>{error[j]=add(error[j],add(mul(pos(signed),ws.positive),mul(pos(neg(signed)),ws.negative)));normError[j]=add(normError[j],mul(absI(signed),ws.D));});
  }
  if(![512,1024,2048,4096].includes(k))continue;
  const rr=sub(energy,used);ck(rr[1]>=0n,'residual energy');
  const K=BigInt(k);
  const tailSq=div(times(mul(mul(sq(hConst),power(aInv,8)),power(rpi,6)),2),R(5n*K**5n));
  const tailL2=sqrtI(mul(pos(rr),tailSq)),tailTV=div(times(mul(variation,C4),2),R(3n*K**3n));
  const tailNu=minB(tailL2[1],tailTV[1]),tailArch=pTail(R0,k),tail=add(I(tailNu),[0n,tailArch[1]]);
  const tailScaled=mul(factor,tail),arms=poly.map(({d},j)=>{const low=mul(factor,error[j]),pad=aliasPad[j][1];return {degree:d,low_one_sided:low,alias_error_upper:pad,repair_upper:add(add(low,tailScaled),[0n,pad])[1],trace_norm_upper:add(add(mul(factor,normError[j]),times(tailScaled,2)),[0n,pad])[1]};});
  const ref=old.rows.find(x=>x.K===k).low_one_sided.map(BigInt);ck(arms[0].low_one_sided[0]<=ref[1]&&arms[0].low_one_sided[1]>=ref[0],'ATD-16 cubic interval overlap');
  rows.push({K:k,residual_energy:pos(rr),prime_tail_upper:tailNu,arch_tail:tailArch,tail_scaled:tailScaled,arms});
 }
 return {schema:'ATD-17-graded/v1',checks,scale:S,T:12,step_denominator:64,degrees:poly.map(x=>x.d),prime_powers:as.length,energy,rows,scope:'Independent extension of the ATD-13 compensated Fourier coefficients through 4096, exact positive-grid graded centered Lagrange interpolation bounds. No zero information.'};
}
function serializeFocus(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs'),read=p=>JSON.parse(fs.readFileSync(__dirname+'/'+p,'utf8'));process.stdout.write(serializeFocus(focusMain(read('../arith_tensor_dynamics_13/receipt.json'),read('../arith_tensor_dynamics_15/toeplitz.json'),read('stencils.json'),read('../arith_tensor_dynamics_16/cubic.json'))));}
