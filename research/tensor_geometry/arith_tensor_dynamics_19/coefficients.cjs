'use strict';
// ATD-19: certified blocked nonuniform Fourier synthesis with Taylor moment FFTs.
function main(T0=12,K=8192,prior=null){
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
 ck(Number.isSafeInteger(T0)&&T0>=1&&T0<=15&&Number.isSafeInteger(K)&&K>=512&&(K&(K-1))===0,'campaign controls');
 const top=R(16*T0+9,16);

 const limit=Number(ce(exp(top)[1],S));
 ck(Number.isSafeInteger(limit)&&limit>0&&limit<6000000,'prime support ceiling');
 const flag=new Uint8Array(limit+1),atoms=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){
  for(let j=p*p;j<=limit;j+=p)flag[j]=1;
  const lp=log(R(p));
  for(let n=p,m=1;n<=limit;m++){const root=sqrtInt(n),x=times(lp,m);atoms.push({n,p,m,x,root,w:div(lp,root)});if(n>Math.floor(limit/p))break;n*=p;}
 }
 atoms.sort((a,b)=>a.n-b.n);
 const events=[];
 for(let j=0;j<=32*T0+18;j++){const x=R(j,32);events.push({x,root:exp(by(x,2)),w:null,kind:'grid',j});}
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

 // Digamma difference: Euler--Maclaurin applied to
 // f(x)=1/(x+5/4)-Re(1/(x+5/4+i*w/2)).
 const BERN=[[1,6],[-1,30],[1,42],[-1,30],[5,66],[-691,2730],[7,6],[-3617,510],[43867,798],[-174611,330],[854513,138],[-236364091,2730]];
 const fact=n=>{let z=1n;for(let i=2;i<=n;i++)z*=BigInt(i);return z;};
 function bgPrecise(w){
  const w2=sq(w),J=32,M=12;let val=zero;
  for(let j=0;j<J;j++){const r=R(4*j+5,2);val=add(val,div(times(w2,2),mul(r,add(sq(r),w2))));}
  const x=R(4*J+5,4),y=by(w,2),x2=sq(x),y2=sq(y),den=add(x2,y2),u=div(x,den),v=neg(div(y,den));
  const inv=div(one,x),inv2=sq(inv),re2=sub(sq(u),sq(v)),im2=times(mul(u,v),2);
  const f0=sub(inv,u);
  let tail=add(by(log(add(one,div(y2,x2))),2),by(f0,2));
  let a=re2,b=im2,p=inv2;
  for(let m=1;m<=M;m++){
   const [n,d]=BERN[m-1];tail=add(tail,mul(R(n,BigInt(d)*BigInt(2*m)),sub(p,a)));
   if(m<M){const aa=sub(mul(a,re2),mul(b,im2)),bb=add(mul(a,im2),mul(b,re2));a=aa;b=bb;p=mul(p,inv2);}
  }
  // |B_(2M)(u)|/(2M)! <= 4/6^(2M).
  // Integral of |f^(2M)| <= 2*(2M-1)!/x^(2M).
  const err=R(8n*fact(2*M-1)*4n**BigInt(2*M),(6n*BigInt(4*J+5))**BigInt(2*M))[1];
  const res=add(val,widen(tail,err)),coarse=bg(w);
  ck(res[0]<=coarse[1]&&coarse[0]<=res[1],'digamma enclosure overlap');
  return [max(0n,res[0],coarse[0]),min(res[1],coarse[1])];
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



 // Blocked nonuniform Fourier synthesis. Pack two real moment sequences
 // in each complex FFT. All butterfly errors are certified in integer units.
 function blockedSums(as,R0,K,degree=28){
  let n=1;while(n<2*K)n*=2;
  const N=BigInt(n),nbits=Math.log2(n),W=Array(n/2),rev=new Uint32Array(n);
  const twiddleStride=128;
  let twerr=0n,rootErr=0n,wr=0n,wi=0n,localErr=0n;
  const angle=by(times(pi,2),n),cr=trig(angle),ci=trig(angle,true);
  const mid=a=>fl(a[0]+a[1],2n),rad=(a,m)=>max(m-a[0],a[1]-m);
  const rootR=mid(cr),rootI=mid(ci);rootErr=rad(cr,rootR)+rad(ci,rootI);
  for(let j=0;j<n/2;j++){
   if(j%twiddleStride===0){
    const a=times(angle,j),c=trig(a),s=trig(a,true);
    wr=mid(c);wi=mid(s);localErr=rad(c,wr)+rad(s,wi);
   }else{
    ck(abs(wr)+abs(wi)<=2n*S,'twiddle recurrence magnitude');
    const rr=fl(wr*rootR-wi*rootI,S),ii=fl(wr*rootI+wi*rootR,S);
    wr=rr;wi=ii;localErr+=2n*rootErr+2n;
   }
   twerr=max(twerr,localErr);W[j]=[wr,wi];
  }
  for(const j of [...new Set([0,1,7,n/8,n/4,n/2-1].filter(x=>x>=0&&Number.isInteger(x)&&x<n/2))]){
   const a=times(angle,j),c=trig(a),s=trig(a,true),[x,y]=W[j];
   ck(c[0]<=x+twerr&&x-twerr<=c[1]&&s[0]<=y+twerr&&y-twerr<=s[1],'twiddle direct overlap');
  }
  for(let i=1;i<n;i++)rev[i]=(rev[i>>1]>>1)|((i&1)*(n>>1));
  let butterflies=0,fftCalls=0;
  function fft(re,im){
   fftCalls++;const a=new Array(n),b=new Array(n);for(let i=0;i<n;i++){a[rev[i]]=re[i];b[rev[i]]=im[i];}
   let E=Array(n).fill(0n);
   for(let len=2;len<=n;len*=2){
    const half=len/2,step=n/len,EE=new Array(n/len);
    for(let start=0;start<n;start+=len){
     let M=0n;
     for(let j=0;j<half;j++){
      const i=start+j,h=i+half,[c,s]=W[j*step],x=a[h],y=b[h],u=a[i],v=b[i];
      M=max(M,abs(x)+abs(y));
      const tr=fl(x*c-y*s,S),ti=fl(x*s+y*c,S);
      a[i]=u+tr;b[i]=v+ti;a[h]=u-tr;b[h]=v-ti;butterflies++;
     }
     const k=start/len;EE[k]=E[2*k]+E[2*k+1]+ce(M*twerr,S)+2n;
    }E=EE;
   }
   return {a,b,err:E[0]};
  }
  const lo=Array.from({length:degree+1},()=>Array(n).fill(0n)),hi=Array.from({length:degree+1},()=>Array(n).fill(0n));
  let mass=0n,maxPhase=0n,momentUpdates=0;
  const L=times(R0,2),binFreq=div(R(n),L),phaseScale=by(times(pi,2*K),n);
  for(const a of as){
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
  for(const k of [...new Set((T0>12?[0,127,K]:[0,1,7,31,127,512,Math.floor(K/2),K]).filter(k=>k<=K))]){
   let z=zero;for(const a of as)z=add(z,mul(a.w,trig(times(mul(freq,a.x),k))));
   ck(z[0]<=intervals[k][1]&&z[1]>=intervals[k][0],'blocked synthesis direct overlap '+k);
  }
  let width=0n;for(const x of intervals)width=max(width,x[1]-x[0]);
  return {intervals,stats:{n,nbits,degree,fftCalls,butterflies,momentUpdates,twiddleError:twerr,maxFFTError,maxBinError,maxPhase,taylorTail:tail,maxWidth:width,oldChebyshevUpdates:as.length*K}};
 }

 const T=R(T0),R0=top,L=times(R0,2),freq=div(pi,R0),end=data.length-1;
 ck(data[end].kind==='grid'&&data[end].x[0]===R0[0],'period endpoint');
 const as=data.slice(0,end+1).filter(x=>x.w),edge=data[end].leftD,totalW=data[end].prefix,expR=exp(by(R0,2));
 let dSq=zero;
 for(let j=1;j<=end;j++){
  const a=data[j-1],b=data[j],len=sub(b.x,a.x),c=add(a.prefix,by(kappa,2));
  const z=add(sub(mul(sq(c),len),times(mul(c,sub(b.root,a.root)),8)),times(sub(sq(b.root),sq(a.root)),4));
  ck(z[1]>=0n,'squared primitive integral');dSq=add(dSq,[max(0n,z[0]),z[1]]);
 }
 const energy=mul(L,times(dSq,2)),cs=blockedSums(as,R0,K);
 const variation=add(add(times(totalW,2),times(sub(expR,one),4)),times(add(absI(c0),absI(edge)),2));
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
 return {schema:'ATD-19-coefficients/v1',checks,scale:S,T:T0,R:[16*T0+9,16],period:[16*T0+9,8],K,primePowers:as.length,sieveLimit:limit,energy,variation,maxBgWidth,maxCoeffWidth,priorOverlap,blocked:cs.stats,coeff,tails};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs'),T=Number(process.argv[2]||12),K=Number(process.argv[3]||8192),prior=T===12?JSON.parse(fs.readFileSync(__dirname+'/../arith_tensor_dynamics_18/coefficients.json','utf8')):null;process.stdout.write(serialize(main(T,K,prior)));}
