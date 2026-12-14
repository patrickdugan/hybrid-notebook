'use strict';
// ATD-13: periodic spectral transport, compensation and trace repair.
function main(){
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
 const rows=[],K=512,cutoffs=[64,128,256,512],aInv=R(16),hConst=add(CE,R(2));
 for(const T of horizons){
  const tt=R(T),R0=add(tt,I(ell)),L0=times(R0,2),freq=div(pi,R0),H0=R0[0];
  const end=data.findIndex(x=>x.kind==='grid'&&x.x[0]===H0);
  ck(end>0,'period endpoint');
  const as=data.slice(0,end+1).filter(x=>x.w);
  const edge=data[end].leftD;
  const totalW=data[end].prefix;
  const expR=exp(by(R0,2));
  // Exact L2 norm enclosure for the odd periodic first primitive, using
  // piecewise antiderivatives of (W+kappa/2-2 exp(u/2))^2.
  let dSq=zero,dSqCoarse=zero;
  for(let j=1;j<=end;j++){
   const a=data[j-1],b=data[j],len=sub(b.x,a.x),c=add(a.prefix,by(kappa,2));
   const z=add(sub(mul(sq(c),len),times(mul(c,sub(b.root,a.root)),8)),times(sub(sq(b.root),sq(a.root)),4));
   ck(z[1]>=0n,'squared primitive integral');
   dSq=add(dSq,[max(0n,z[0]),z[1]]);
   const bound=absI([b.leftD[0],a.rightD[1]]);
   dSqCoarse=add(dSqCoarse,mul(len,sq(bound)));
  }
  dSq=times(dSq,2);dSqCoarse=times(dSqCoarse,2);
  ck(dSq[0]<=dSqCoarse[1]&&dSq[1]>=dSqCoarse[0],'primitive L2 consistency');
  const cs=cosineSums(as,R0,K);
  const coeff=[],cumulativeAbs=zero,cumulativePos=zero;let absSum=cumulativeAbs,posSum=cumulativePos;
  for(let k=0;k<=K;k++){
   const w=times(freq,k),par=k%2?-1:1;
   const density=div(sub(times(expR,par),one),add(R(1,4),sq(w)));
   const nu=sub(sub(sub(times(cs.intervals[k],2),density),times(c0,2)),times(edge,2*par));
   if(k===0)ck(nu[0]<=0n&&nu[1]>=0n,'compensated mass zero');
   const v=k===0?zero:nu,hs=Hsymbol(w),p=k===0?zero:bg(w);
   const absPart=mul(hs,absI(v)),diff=sub(v,p),posPart=mul(hs,[max(0n,diff[0]),max(0n,diff[1])]);
   absSum=add(absSum,times(absPart,k===0?1:2));posSum=add(posSum,times(posPart,k===0?1:2));
   coeff.push({k,nu:v,background:p,H:hs,absPart,posPart,cumulativeAbs:absSum,cumulativePositive:posSum});
  }
  // A safe total variation bound for the compensated periodic measure.
  const variation=add(add(times(totalW,2),times(sub(expR,one),4)),times(add(absI(c0),absI(edge)),2));
  // Aliasing of P only. P(t) is a positive exponential series outside ell.
  const gap=sub(sub(L0,tt),I(ell)),r0=R(5,2);
  const alias=div(exp(neg(mul(r0,gap))),mul(mul(r0,sub(one,exp(neg(mul(r0,L0))))),sub(one,exp(neg(times(gap,2))))));
  const budgets=[];
  for(const k of cutoffs){
   // Parseval, since nu_per = derivative of the periodic odd primitive.
   // sum_{|j|>k} H(omega_j)^2 omega_j^2 <=
   // 2 (CE+2)^2 a^-8 (R/pi)^6 /(5 k^5).
   const rpi=div(R0,pi);
   const tailSquare=div(times(mul(mul(sq(hConst),power(aInv,8)),power(rpi,6)),2),R(5n*BigInt(k)**5n));
   const tailL2=sqrtI(nonnegative(mul(mul(L0,dSq),tailSquare)));
   // Alternative crude total variation tail.
   const tailTV=div(times(mul(mul(variation,hConst),power(mul(aInv,rpi),4)),2),R(3n*BigInt(k)**3n));
   const tail=[0n,minB(tailTV[1],tailL2[1])];
   const factor=div(tt,L0),dNorm=mul(factor,add(coeff[k].cumulativeAbs,tail));
   const repair=add(mul(factor,add(coeff[k].cumulativePositive,tail)),[0n,alias[1]]);
   budgets.push({k,omega_max:times(freq,k),tailL2,tailTV,tail,defect_upper:dNorm[1],repair_upper:repair[1],partial_defect:mul(factor,coeff[k].cumulativeAbs),partial_repair:mul(factor,coeff[k].cumulativePositive)});
  }
  rows.push({T,R:R0,period:L0,prime_powers:as.length,edge,compensated_variation:variation,primitive_l2_squared:dSq,primitive_l2_coarse:dSqCoarse,phase_error:{base:cs.baseErr,slope:cs.slopeErr},alias_upper:alias[1],budgets,coefficients:coeff.map(({k,nu,background,H,absPart,posPart})=>({k,nu,background,H,absPart,posPart}))});
 }
 return {schema:'ATD-13/v1',checks,scale:S,width_denominator:16,shift:[1,4],sieve_limit:limit,prime_powers:atoms.length,K,rows,scope:'Direct arithmetic periodic trace-repair upper bounds, exact BigInt outward arithmetic. No zero list, RH or verified-height theorem used. Upper bounds are not observed negativity.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
