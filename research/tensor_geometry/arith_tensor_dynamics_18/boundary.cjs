'use strict';
// ATD-18: exact one-sided boundary cardinal moments and certified tail cap.
function main(input,cert,stencils){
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

 const fact=n=>{let a=1n;for(let j=2;j<=n;j++)a*=BigInt(j);return a;};
 const choose=(n,k)=>fact(n)/(fact(k)*fact(n-k));
 const pmul=(a,b)=>{const p=Array(a.length+b.length-1).fill(0n);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)p[i+j]+=a[i]*b[j];return p;};
 const peval=(p,x)=>p.reduceRight((a,b)=>a*x+b,0n);
 function basis(nodes){
  const d=nodes.length-1,F=fact(d)*BigInt(nodes[1]-nodes[0])**BigInt(d);
  const P=nodes.map((x,i)=>{
   let p=[1n],den=1n;for(let j=0;j<nodes.length;j++)if(i!==j){p=pmul(p,[-BigInt(nodes[j]),1n]);den*=BigInt(x-nodes[j]);}
   ck(F%den===0n,'integer cardinal scale');return p.map(x=>x*(F/den));
  });
  for(let i=0;i<P.length;i++)for(let j=0;j<nodes.length;j++)ck(peval(P[i],BigInt(nodes[j]))===(i===j?F:0n),'cardinal values');
  return {F,P};
 }
 function boundary(d,j){
  const nodes=Array.from({length:d+1},(_,i)=>i-j),{F,P}=basis(nodes),a=Array(d+1).fill(0n);
  for(const p of P){
   const mid=p.reduce((s,x,k)=>s+x*2n**BigInt(d-k),0n);ck(mid!==0n,'weight sign');
   for(let k=0;k<=d;k++)a[k]+=(mid>0n?1n:-1n)*p[k];
  }
  let up=0n;const den=F*fact(d);
  for(let k=0;k<=d;k++){
   let z=0n;for(let h=0;h<=k;h++)z+=a[h]*choose(k,h)*(fact(d)/choose(d,h));up=max(up,z);
  }
  const half=nodes.map(x=>2*x-1),b=basis(half);
  return {d,j,lambda:R(up,den),nodes:half,P:b.P.map(p=>p.map(x=>R(x,b.F)))};
 }
 const bsets=[3,5,7,9,11].map(d=>({d,local:[boundary(d,0),boundary(d,1)]}));
 const N=1536,T=R(12),L=R(201,8),factor=div(T,L),freq=div(times(pi,2),L);
 for(const b of bsets)b.cap=by(add(R(N-4),times(add(sq(b.local[0].lambda),sq(b.local[1].lambda)),2)),N);
 function boundaryMoments(b,J,co,si){
  const d=b.d,re=Array(d+1).fill(zero),im=Array(d+1).fill(zero);
  for(let i=0;i<=d;i++){
   const r=b.nodes[i],k=(Math.abs(r)-1)/2,s=r<0?neg(si[k]):si[k],c=co[k];
   for(let j=0;j<=d;j++){re[j]=add(re[j],mul(b.P[i][j],c));im[j]=add(im[j],mul(b.P[i][j],s));}
  }
  let a=zero,s=zero;
  for(let i=0;i<=d;i++){
   s=add(s,mul(i%2?im[i]:re[i],J[i]));
   for(let j=i;j<=d;j+=2)a=add(a,by(times(add(mul(re[i],re[j]),mul(im[i],im[j])),i===j?1:2),i+j+1));
  }
  return {a,s};
 }
 function weightsB(t){
  const J=moments(t,11),co=[],si=[];
  for(let n=1;n<=21;n+=2){co.push(trig(times(t,n)));si.push(trig(times(t,n),true));}
  const loc=poly.map(({d,P})=>{
   const m=(d-1)/2,coeff=Array(d+1).fill(zero);
   for(let j=0;j<=m;j++)for(let i=0;i<=d;i++)coeff[i]=add(coeff[i],times(mul(P[m+1+j][i],i%2?si[j]:co[j]),2));
   let a=zero,s=zero;
   for(let i=0;i<=d;i++){s=add(s,mul(coeff[i],J[i]));for(let j=i;j<=d;j+=2)a=add(a,by(times(mul(coeff[i],coeff[j]),i===j?1:2),i+j+1));}
   return {a,s};
  });
  // Graded centered degrees 5,7,9 on one cell each at both ends,
  // degree 11 on all remaining interior cells.
  let a0=times(loc[4].a,N-10),s0=times(loc[4].s,N-10);
  for(let k=1;k<=3;k++){a0=add(a0,times(loc[k].a,2));s0=add(s0,times(loc[k].s,2));}
  return bsets.map(b=>{
   let a=a0,s=s0;
   for(const p of b.local){const v=boundaryMoments(p,J,co,si);a=add(a,times(v.a,2));s=add(s,times(v.s,2));}
   a=by(a,N);s=by(s,N);a=[max(0n,a[0]),minB(b.cap[1],a[1])];
   ck(a[0]<=a[1],'norm enclosure');
   const trace=sub(one,a),rad=sub(sq(add(one,a)),times(sq(s),4));
   ck(rad[1]>=0n,'rank two radicand');
   const dd=sqrtI(pos(rad)),positive=pos(by(sub(dd,trace),2)),negative=pos(by(add(dd,trace),2));
   return {positive:[positive[0],minB(b.cap[1],positive[1])],negative:[negative[0],minB(S,negative[1])]};
  });
 }
 ck(input.schema==='ATD-18-smoother/v1'&&cert.schema==='ATD-18-positivity/v1'&&input.K===8192,'input contract');
 const proof=cert.rows.find(x=>x.meshDenominator===128);
 ck(proof.certificate.passed&&proof.periodicDimension===N+1,'grid repair certificate');
 const shift=R(BigInt(proof.correction),BigInt(cert.scale)),alias=BigInt(input.aliasTrace),error=bsets.map(()=>zero),rows=[];
 for(let k=1;k<=4096;k++){
  const c=input.coefficients[k].map(BigInt),ws=weightsB(by(times(freq,k),256));
  for(let j=0;j<ws.length;j++){error[j]=add(error[j],add(mul(pos(c),ws[j].positive),mul(pos(neg(c)),ws[j].negative)));}
  const tailRow=input.tailRows.find(x=>x.K===k);
  if(tailRow&&k>=2048){
   const tail=I(BigInt(tailRow.traceUpper));
   rows.push({K:k,arms:bsets.map((b,j)=>{const low=mul(factor,error[j]),tailUpper=mul(tail,b.cap)[1],diag=mul(mul(T,shift),b.cap)[1];return {boundaryDegree:b.d,lambda:b.local.map(p=>p.lambda),cap:b.cap,oneSided:low,tailUpper,diagonalUpper:diag,repairUpper:low[1]+tailUpper+diag+alias};})});
  }
 }
 return {schema:'ATD-18-boundary/v1',checks,scale:S,T:12,meshDenominator:128,interiorDegree:11,rows,scope:'One-sided polynomial boundary control, finite evaluated residual plus capped Fourier tail, periodic-grid diagonal correction and alias.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs'),read=p=>JSON.parse(fs.readFileSync(__dirname+'/'+p,'utf8'));process.stdout.write(serialize(main(read('smoother.json'),read('positivity.json'),read('../arith_tensor_dynamics_17/stencils.json'))));}
