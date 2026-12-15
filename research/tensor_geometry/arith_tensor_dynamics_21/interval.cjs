'use strict';
// ATD-21. Interval primitives adapted from ATD-19, with a variable decimal lattice.
function context(digits) {
 if (!Number.isInteger(digits)||digits<32||digits>40) throw Error('digits 32..40');
 const S=10n**BigInt(digits);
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
 // exp on |x|<=1/2, degree 44. Taylor tail < 1/S. Repeated squaring.
 function exp(a){let b=a,k=0;while(absI(b)[1]>S/2n){b=by(b,2);k++;}let r=one,t=one;for(let i=1;i<=44;i++){t=by(mul(t,b),i);r=add(r,t);}r=widen(r,1n);while(k--)r=mul(r,r);return [max(0n,r[0]),r[1]];}
 // log via 80 atanh terms, |z|<=1/2, tail < 1/S.
 function logCore(a){const z=div(sub(a,one),add(a,one));if(absI(z)[1]>S/2n)throw Error('log range');let t=z,r=zero,z2=mul(z,z);for(let j=0;j<80;j++){r=add(r,by(t,2*j+1));t=mul(t,z2);}return widen(times(r,2),1n);}
 const ln2=logCore(R(2));
 function logPoint(x){if(x<=0n)throw Error('log domain');let a=I(x),k=0;while(a[0]>=2n*S){a=by(a,2);k++;}while(a[1]<S){a=times(a,2);k--;}return add(logCore(a),times(ln2,k));}
 const log=a=>a[0]===a[1]?logPoint(a[0]):[logPoint(a[0])[0],logPoint(a[1])[1]];
 function atanInv(k){let x=R(1,k),x2=mul(x,x),t=x,r=zero;for(let j=0;j<40;j++){r=add(r,by(t,2*j+1));t=neg(mul(t,x2));}return widen(r,1n);}
 const pi=sub(times(atanInv(5),16),times(atanInv(239),4)),lnpi=log(pi);
 let H=zero;for(let j=1;j<512;j++)H=add(H,R(1,j));
 let gamma=add(sub(H,log(R(512))),R(1,1024));
 const bern=[[1,12],[-1,120],[1,252],[-1,240],[1,132],[-691,32760],[1,12]];
 for(let j=0;j<bern.length;j++){const [a,b]=bern[j];gamma=add(gamma,R(a,BigInt(b)*512n**BigInt(2*j+2)));}
 gamma=widen(gamma,1n); // next EM term 3617/(8160*512^16) < 1/S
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

 function plan(n){
  if(!Number.isSafeInteger(n)||n<8||n>2**22||(n&(n-1)))throw Error('FFT size');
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

  return {fft,mid,rad,twerr,stats:()=>({butterflies,fftCalls})};
 }
 return {S,ck,checks:()=>checks,abs,min,max,fl,ce,R,I,zero,one,add,neg,sub,mul,div,times,by,widen,power,sum,absI,exp,log,pi,isqrt,sqrtInt,sqrtI,kappa,c0,CE,trig,sq,Hsymbol,BERN,fact,bgPrecise,plan};
}
module.exports=context;
