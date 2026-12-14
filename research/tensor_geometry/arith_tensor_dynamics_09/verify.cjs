'use strict';
// ATD-09: second-width exact arithmetic and band-count filters.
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
 // g monotone on [0,infty), exact cubic endpoints in x=8|u|.
 function gp(u){let x=8n*abs(u);if(x>=2n*S)return zero;let p=x>=S?(2n*S-x)**3n:4n*S**3n-6n*x*x*S+3n*x**3n;return [fl(4n*p,3n*S*S),ce(4n*p,3n*S*S)];}
 function g(a){const b=absI(a);return [gp(b[1])[0],gp(b[0])[1]];}
 function hi(r){const x=by(r,16);return power(div(sub(exp(x),exp(neg(x))),times(x,2)),4);}
 const hp=hi(R(1,2)),CE=add(exp(R(1,8)),exp(R(-1,8)));
 // w(v)=v exp(-v/2)/(1-exp(-2v))=exp(v/2)/(2*sinh(v)/v).
 // Cauchy radius 2, sup <6, degree 80, remainder <=12/2^81 for 0<=v<=1.
 const M=80,fac=[1n];for(let j=1;j<=M+1;j++)fac.push(fac[j-1]*BigInt(j));
 const den=Array.from({length:M+1},(_,j)=>j%2?zero:R(2,fac[j+1])),w=[];
 for(let j=0;j<=M;j++){let v=R(1,(2n**BigInt(j))*fac[j]);for(let k=2;k<=j;k+=2)v=sub(v,mul(den[k],w[j-k]));w.push(by(v,2));}
 const cauchyError=ce(3072n*S,2n**81n);
 function polyMul(a,b){let c=Array.from({length:a.length+b.length-1},()=>zero);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)c[i+j]=add(c[i+j],mul(a[i],b[j]));return c;}
 function polyG(offset,mid){const u=mid+offset,sg=u<0n?-1n:1n,x=8n*abs(u);if(x>=2n*S)return [zero,zero,zero,zero];let p=[I(8n*sg*offset),R(8n*sg)];if(x>=S){p=[sub(R(2),p[0]),neg(p[1])];return polyMul(polyMul(p,p),p).map(a=>mul(a,R(4,3)));}const p2=polyMul(p,p),p3=polyMul(p2,p);return Array.from({length:4},(_,j)=>mul(sum([j===0?R(4):zero,j<p2.length?times(p2[j],-6):zero,times(p3[j],3)]),R(4,3)));}
 function archNear(t){
  const end=t+S/4n,g0=gp(t),pts=[0n,end];
  for(const k of [-S/4n,-S/8n,0n,S/8n,S/4n])for(const p of [t+k,-t+k])if(p>0n&&p<end)pts.push(p);
  const knots=[...new Set(pts)].sort((a,b)=>a<b?-1:a>b?1:0);let total=zero;
  for(let i=1;i<knots.length;i++){
   const l=knots[i-1],r=knots[i],mid=(l+r)/2n,p=polyG(-t,mid),q=polyG(t,mid),c=Array.from({length:4},(_,j)=>sub(j===0?times(g0,2):zero,add(p[j],q[j])));
   if(l===0n){ck(c[0][0]<=0n&&c[0][1]>=0n,'origin cancellation');c[0]=zero;}
   const lp=[one],rp=[one];for(let j=1;j<=M+3;j++){lp.push(mul(lp[j-1],I(l)));rp.push(mul(rp[j-1],I(r)));}
   const moment=[l>0n?log(div(I(r),I(l))):zero];for(let k=1;k<=M+3;k++)moment.push(by(sub(rp[k],lp[k]),k));
   for(let j=0;j<4;j++)for(let k=0;k<=M;k++){if(j===0&&k===0&&l===0n)continue;total=add(total,mul(mul(c[j],w[k]),moment[j+k]));}
  }
  if(g0[1]>0n){
   const ratio=exp(neg(times(I(end),2)));let E=exp(neg(by(I(end),2))),k=0,tail=zero,bound;
   for(;k<256;k++){tail=add(tail,div(E,R(4*k+1,2)));E=mul(E,ratio);bound=div(E,sub(one,ratio));if(bound[1]<S/10n**23n)break;}
   ck(k<256,'arch tail');total=add(total,times(mul(g0,add(tail,[0n,bound[1]])),2));
  }
  return add(mul(constant,g0),widen(total,cauchyError));
 }
 function trivial(t){
  const D=I(t-S/4n),ratio=exp(neg(times(D,2))),q=exp(R(-1,4));
  let E=exp(neg(mul(R(5,2),D))),A=exp(R(-5,16)),sumR=zero,k=1,tail;
  for(;k<4096;k++){const r=R(4*k+1,2),factor=div(sub(one,A),by(r,8));sumR=add(sumR,mul(E,power(factor,4)));E=mul(E,ratio);A=mul(A,q);tail=div(E,sub(one,ratio));if(tail[1]<S/10n**23n)break;}
  ck(k<4096,'trivial tail');return add(sumR,[0n,tail[1]]);
 }
 const step=S/32n,top=6n*S+S/4n,limit=Number(ce(exp(I(top+S/4n))[1],S));
 ck(Number.isSafeInteger(limit)&&limit>600&&limit<700,'sieve bound');
 const flag=new Uint8Array(limit+1),pr=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){for(let k=p*p;k<=limit;k+=p)flag[k]=1;const lp=log(R(p));for(let n=p,m=1;n<=limit;m++){pr.push({n,p,m,logn:times(lp,m),weight:div(lp,sqrtInt(n))});if(n>Math.floor(limit/p))break;n*=p;}}
 let C=[],A=[],P=[],B=[],maxWidth=0n;
 for(let t=0n;t<=top;t+=step){
  let prime=zero;for(const x of pr){const d=sub(x.logn,I(t));if(d[0]>=S/4n||d[1]<=-S/4n)continue;prime=add(prime,mul(x.weight,g(d)));}
  P.push(prime);
  if(t<=S/4n){let ar=archNear(t),pole=mul(hp,add(exp(by(I(t),2)),exp(neg(by(I(t),2)))));A.push(ar);C.push(sub(add(pole,ar),prime));}
  else{let tr=trivial(t),de=mul(hp,exp(neg(by(I(t),2))));A.push(neg(add(de,tr)));C.push(sub(sub(mul(hp,exp(by(I(t),2))),prime),tr));}
 }
 for(let j=0;j<=192;j++){const l=Math.abs(j-8),r=j+8,filter=x=>sub(sub(mul(CE,x[j]),x[l]),x[r]);B.push(sub(filter(A),filter(P)));const alt=filter(C);ck(B[j][0]<=alt[1]&&alt[0]<=B[j][1],'pole cancellation overlap');}
 for(const x of [...C,...B])maxWidth=max(maxWidth,x[1]-x[0]);
 ck(maxWidth<S/10n**18n,'max enclosure width < 1e-18: '+maxWidth);
 function bareiss(a){
  const n=a.length;let prev=1n;
  for(let k=0;k<n;k++){let p=a[k][k];if(p<=0n)return {passed:false,pivot_index:k};if(k===n-1)return {passed:true,pivots:n,det_bits:p.toString(2).length};for(let i=k+1;i<n;i++)for(let j=i;j<n;j++){let x=a[i][j]*p-a[i][k]*a[k][j];if(x%prev!==0n)throw Error('Bareiss division');a[i][j]=a[j][i]=x/prev;}prev=p;}
 }
 function cert(v,N,stride,lower,label){
  const entries=[],err=[];
  for(let k=0;k<N;k++){const x=v[k*stride],lo=fl(x[0],U),hi=ce(x[1],U),m=fl(lo+hi,2n);entries.push(m);err.push(max(m-lo,hi-m));}
  let row=0n;for(let i=0;i<N;i++){let s=0n;for(let j=0;j<N;j++)s+=err[Math.abs(i-j)];row=max(row,s);}
  const shift=lower+row,matrix=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>entries[Math.abs(i-j)]-(i===j?shift:0n)));
  const out=bareiss(matrix);ck(out.passed,label+' exact Sylvester gate');return {label,N,step_numerator:stride,step_denominator:32,lower_units:lower,row_error_units:row,quantization_scale:Q,entries,error_units:err,...out};
 }
 const certs=[];
 for(const [N,stride] of [[33,2],[65,2],[97,2],[65,1],[129,1]])for(const [label,v] of [['C',C],['B',B]])certs.push(cert(v,N,stride,Q/10n**8n,label));
 const toy=bareiss([[Q,2n*Q],[2n*Q,Q]]);ck(!toy.passed&&toy.pivot_index===1,'indefinite exact control');

 // Rigorous trigonometric polynomials. Reduce a point by an integer multiple of 2*pi;
 // the interval for pi makes the reduced argument an enclosure. Taylor on |x|<4.
 function cosI(a){
  const midpoint=fl(a[0]+a[1],2n),period=fl(pi[0]+pi[1],1n),k=fl(midpoint+period/2n,period);
  const x=sub(a,times(pi,2n*k));if(absI(x)[1]>4n*S)throw Error('cos range');
  let y=one,t=one,x2=neg(mul(x,x));for(let j=1;j<=48;j++){t=by(mul(t,x2),(2*j-1)*2*j);y=add(y,t);}
  return widen(y,1n);
 }
 function sincI(x){
  if(absI(x)[1]>4n*S)throw Error('sinc range');
  let y=one,t=one,x2=neg(mul(x,x));for(let j=1;j<=48;j++){t=by(mul(t,x2),2*j*(2*j+1));y=add(y,t);}
  return widen(y,1n);
 }
 const tailMoment=R(2,10n**18n); // absolute upper bound, see proof with verified height 3e12
 const Ctrue=C.map(x=>widen(x,tailMoment[1]));
 // K_m,q(theta)=(|sum_{l=0}^{m-1} exp(i l theta)|/m)^(2q).
 // Coefficient numerator is the q-fold convolution of triangle counts.
 function kernel(m,q){
  const base=Array.from({length:2*m-1},(_,j)=>BigInt(m-Math.abs(j-(m-1))));
  let v=[1n];for(let k=0;k<q;k++){const z=Array(v.length+base.length-1).fill(0n);for(let i=0;i<v.length;i++)for(let j=0;j<base.length;j++)z[i+j]+=v[i]*base[j];v=z;}
  const D=q*(m-1),den=BigInt(m)**BigInt(2*q);
  ck(v.reduce((a,b)=>a+b,0n)===den,'kernel coefficient normalization');
  return {v,D,den};
 }
 const kernels={};for(const [m,q] of [[16,2],[20,2],[24,2],[32,2],[40,2],[48,2],[64,2],[96,2],[32,3],[48,3],[64,3],[97,2],[65,3],[193,1]])kernels[m+','+q]=kernel(m,q);
 // Bands selected around earlier arithmetic spectral estimates, no reference zeros in filters.
 // d=3/4 or 1, choose all these windows before evaluating.
 const bands=[[14,1],[21,1],[25,1],[30.5,.75],[33,.75],[37.5,.75],[41,.75],[43.25,.5]];
 const countResults=[];
 for(const [center,radius] of bands){
  const c=R(Math.round(4*center),4),d=R(Math.round(4*radius),4),left=sub(c,d),right=add(c,d);
  ck(right[1]<45n*S&&left[0]>0n&&d[1]<=S,'alias contract');
  const ccos=Array.from({length:193},(_,j)=>cosI(by(times(c,j),32)));
  const cd=cosI(by(d,32)),gap=sub(one,cd);
  const wmin=power(sincI(by(right,16)),4),wmax=power(sincI(by(left,16)),4);
  ck(wmin[0]>0n&&wmax[0]>0n,'positive first-lobe weight');
  // Bound positive mass of all alias windows other than k=0.
  const alias=times(mul(wmax,power(by(right,155),4)),46);
  const evaluate=(k,shift)=>{
   // Integral K(theta) or cos(theta)K(theta) against positive verified-height measure.
   const {v,D,den}=k;
   let a=zero;
   for(let j=-D;j<=D;j++){
    let l=Math.abs(j+shift);
    if(l>=Ctrue.length)throw Error('lag cutoff');
    a=add(a,times(mul(Ctrue[l],ccos[l]),v[j+D]));
   }
   return div(a,R(den));
  };
  const low=[],upper=[];
  for(const [name,k] of Object.entries(kernels)){
   if(k.D>191)continue;
   const E=evaluate(k,0),Ecos=by(add(evaluate(k,1),evaluate(k,-1)),2),signed=sub(Ecos,mul(cd,E));
   // Lower bound: outside the arc polynomial <=0; inside <=gap.
   const lowMass=sub(div(signed,gap),alias);
   low.push({kernel:name,weighted_lower:lowMass,integer_lower:max(0n,ce(div(lowMass,wmax)[0],S))});
   // Upper bound: K >= sinc(m*d/(2*32))^(2q) on the target band.
   const [m,q]=name.split(',').map(Number);
   const kernelMin=power(sincI(by(times(d,m),64)),2*q);
   if(kernelMin[0]>0n){
    const bound=div(E,mul(wmin,kernelMin));
    upper.push({kernel:name,count_bound:bound,integer_upper:fl(bound[1],S)});
   }
  }
  let bestLow=low.reduce((a,b)=>a.weighted_lower[0]>b.weighted_lower[0]?a:b),
      bestHigh=upper.reduce((a,b)=>a.count_bound[1]<b.count_bound[1]?a:b);
  ck(bestLow.integer_lower<=bestHigh.integer_upper,'nonempty count interval');
  countResults.push({center,radius,left,right,weight_min:wmin,weight_max:wmax,alias_upper:alias,lower:bestLow,upper:bestHigh,all_lower:low,all_upper:upper});
 }

 // Gap coverage: tile the complement of the eight bands in [0,44]
 // into closed subintervals of width <=1/2, and use a nonnegative kernel
 // majorant. Each is checked independently, without assuming any counts.
 const gapResults=[];
 const cover=[0,...bands.flatMap(([c,d])=>[c-d,c+d]),44];
 for(let j=0;j<cover.length-1;j+=2){
  const start=Math.round(cover[j]*4),end=Math.round(cover[j+1]*4);
  for(let l=start;l<end;l+=2){
   const r=Math.min(l+2,end),c=R(l+r,8),d=R(r-l,8),right=R(r,4);
   const wmin=power(sincI(by(right,16)),4);
   ck(wmin[0]>0n,'gap positive weight');
   const cosines=Array.from({length:193},(_,k)=>cosI(by(times(c,k),32)));
   let best=null;
   for(const [name,k] of Object.entries(kernels)){
    const [m,q]=name.split(',').map(Number);
    if(k.D>192)continue;
    let z=zero;
    for(let j=-k.D;j<=k.D;j++){let u=Math.abs(j);z=add(z,times(mul(Ctrue[u],cosines[u]),k.v[j+k.D]));}
    const E=div(z,R(k.den)),kernelMin=power(sincI(by(times(d,m),64)),2*q),bound=div(E,mul(wmin,kernelMin));
    if(best===null||bound[1]<best.count_bound[1])best={kernel:name,count_bound:bound,integer_upper:fl(bound[1],S)};
   }
   gapResults.push({left:l/4,right:r/4,...best});
  }
 }
 ck(gapResults.every(r=>r.integer_upper>=0n),'nonnegative gap count upper');

 // Complete cutoff ladder and xi log-product enclosure. Derive D(2)
 // independently via zeta(2)=pi^2/6 and monotone integral tails of -zeta'(2).
 const completeThrough=43.75;
 ck(countResults.every(r=>r.lower.integer_lower===1n&&r.upper.integer_upper===1n),'eight singleton bands');
 ck(gapResults.filter(r=>r.right<=completeThrough).every(r=>r.integer_upper===0n),'complete gap coverage to cutoff');
 const dN=666;
 let ds=zero;
 for(let n=2;n<=dN;n++)ds=add(ds,div(log(R(n)),R(n*n)));
 const intTail=n=>div(add(log(R(n)),one),R(n));
 const zetaPrimeOverZeta=neg(div(times(add(ds,[intTail(dN+1)[0],intTail(dN)[1]]),6),power(pi,2)));
 const D2=add(sub(R(3,2),by(add(lnpi,gamma),2)),zetaPrimeOverZeta);
 ck(D2[0]>0n&&D2[1]<2n*S,'positive bounded xi log derivative');

 // Correlated enclosure for partial log minus a multiple of its D(2)
 // contribution. A derivative numerator with the cancellation performed
 // symbolically avoids interval dependency between the two summands.
 function combinedTerm(b,y2,c){
  const uL=power(b.left,2)[0],uR=power(b.right,2)[1],A=R(9,4),u=[uL,uR];
  const f=x=>sub(log(add(one,div(y2,x))),div(mul(c,y2),add(x,A)));
  const num=sub(add(mul(sub(c,one),power(u,2)),mul(sub(mul(c,y2),times(A,2)),u)),power(A,2));
  const deriv=div(mul(y2,num),mul(mul(u,add(u,y2)),power(add(u,A),2)));
  if(deriv[0]>=0n)return [f(I(uL))[0],f(I(uR))[1]];
  if(deriv[1]<=0n)return [f(I(uR))[0],f(I(uL))[1]];
  const mid=fl(uL+uR,2n),radius=max(mid-uL,uR-mid),err=mul(absI(deriv),I(radius))[1];
  return widen(f(I(mid)),err);
 }
 const productLadder=[];
 let usedD=zero;
 for(let j=0;j<countResults.length;j++){
  const b=countResults[j], rr=I(b.right[1]),rr2=power(rr,2),freq=[b.left[0],b.right[1]];
  usedD=add(usedD,div(R(3),add(R(9,4),power(freq,2))));
  let rem=sub(D2,usedD);
  ck(rem[1]>0n,'positive residual D2');
  rem=[max(0n,rem[0]),rem[1]];
  let values=[];
  for(const y of [1,5,10,20]){
   if(BigInt(2*y)*S>=rr[0])continue;
   const y2=R(y*y),q=div(y2,rr2);
   const fac=sub(sub(one,div(R(3,4),rr2)),div(q,times(sub(one,q),2)));
   ck(fac[0]>0n,'log-tail lower factor');
   const tailLo=mul(mul(fac,by(rem,3)),y2),tailHi=mul(mul(add(one,div(R(4),rr2)),by(rem,3)),y2);
   const tail=[tailLo[0],tailHi[1]];
   const partial=sum(countResults.slice(0,j+1).map(z=>log(add(one,div(y2,power([z.left[0],z.right[1]],2))))));
   const naive=add(partial,tail);
   const cLo=I(fac[0]),cHi=I(add(one,div(R(4),rr2))[1]);
   const corrLo=add(mul(mul(cLo,y2),by(D2,3)),sum(countResults.slice(0,j+1).map(z=>combinedTerm(z,y2,cLo))));
   const corrHi=add(mul(mul(cHi,y2),by(D2,3)),sum(countResults.slice(0,j+1).map(z=>combinedTerm(z,y2,cHi))));
   const full=[max(naive[0],corrLo[0]),min(naive[1],corrHi[1])];
   ck(full[0]<=full[1],'correlated log enclosure');
   values.push({y,partial_log:partial,tail_log:tail,naive_full_log:naive,correlated_log:[corrLo[0],corrHi[1]],full_log:full,full_ratio:exp(full)});
  }
  productLadder.push({cutoff:rr[0],count:j+1,residual_D2:rem,values});
 }
 const commonProduct=[];
 for(const y of [1,5,10,20]){
  const vals=productLadder.flatMap(r=>r.values.filter(v=>v.y===y).map(v=>v.full_log));
  const common=[max(...vals.map(v=>v[0])),min(...vals.map(v=>v[1]))];
  ck(common[0]<=common[1],'product ladder intersection');
  commonProduct.push({y,log_ratio:common,ratio:exp(common)});
 }
 return {schema:'ATD-09/v1',checks,scale:S,quantization_scale:Q,width_denominator:16,constants:{pi,gamma,ln2,lnpi,h_i_half:hp,pole_multiplier:CE},sieve_limit:limit,prime_powers:pr.length,step_denominator:32,max_interval_width_units:maxWidth,cauchy_error_units:cauchyError,C,B,certs,indefinite_control:toy,verified_height:'3000000000000',moment_tail_bound:tailMoment,countResults,gapResults,completeThrough,D2,dN,productLadder,commonProduct,scope:'Exact interval arithmetic; band counts use published partial RH verification to 3e12 and analytic tail and alias bounds. No global RH assumption or proof.'};
}

function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
