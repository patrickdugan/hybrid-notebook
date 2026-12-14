'use strict';
// ATD-08: BigInt outward fixed-point intervals, exact integer Sylvester certificates.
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
 // g monotone on [0,infty), exact cubic endpoints in x=4|u|.
 function gp(u){let x=4n*abs(u);if(x>=2n*S)return zero;let p=x>=S?(2n*S-x)**3n:4n*S**3n-6n*x*x*S+3n*x**3n;return [fl(2n*p,3n*S*S),ce(2n*p,3n*S*S)];}
 function g(a){const b=absI(a);return [gp(b[1])[0],gp(b[0])[1]];}
 function hi(r){const x=by(r,8);return power(div(sub(exp(x),exp(neg(x))),times(x,2)),4);}
 const hp=hi(R(1,2)),CE=add(exp(R(1,8)),exp(R(-1,8)));
 // w(v)=v exp(-v/2)/(1-exp(-2v))=exp(v/2)/(2*sinh(v)/v).
 // Cauchy radius 2, sup <6, degree 80, remainder <=12/2^81 for 0<=v<=1.
 const M=80,fac=[1n];for(let j=1;j<=M+1;j++)fac.push(fac[j-1]*BigInt(j));
 const den=Array.from({length:M+1},(_,j)=>j%2?zero:R(2,fac[j+1])),w=[];
 for(let j=0;j<=M;j++){let v=R(1,(2n**BigInt(j))*fac[j]);for(let k=2;k<=j;k+=2)v=sub(v,mul(den[k],w[j-k]));w.push(by(v,2));}
 const cauchyError=ce(768n*S,2n**81n);
 function polyMul(a,b){let c=Array.from({length:a.length+b.length-1},()=>zero);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)c[i+j]=add(c[i+j],mul(a[i],b[j]));return c;}
 function polyG(offset,mid){const u=mid+offset,sg=u<0n?-1n:1n,x=4n*abs(u);if(x>=2n*S)return [zero,zero,zero,zero];let p=[I(4n*sg*offset),R(4n*sg)];if(x>=S){p=[sub(R(2),p[0]),neg(p[1])];return polyMul(polyMul(p,p),p).map(a=>mul(a,R(2,3)));}const p2=polyMul(p,p),p3=polyMul(p2,p);return Array.from({length:4},(_,j)=>mul(sum([j===0?R(4):zero,j<p2.length?times(p2[j],-6):zero,times(p3[j],3)]),R(2,3)));}
 function archNear(t){
  const end=t+S/2n,g0=gp(t),pts=[0n,end];
  for(const k of [-S/2n,-S/4n,0n,S/4n,S/2n])for(const p of [t+k,-t+k])if(p>0n&&p<end)pts.push(p);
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
  const D=I(t-S/2n),ratio=exp(neg(times(D,2))),q=exp(R(-1,2));
  let E=exp(neg(mul(R(5,2),D))),A=exp(R(-5,8)),sumR=zero,k=1,tail;
  for(;k<4096;k++){const r=R(4*k+1,2),factor=div(sub(one,A),by(r,4));sumR=add(sumR,mul(E,power(factor,4)));E=mul(E,ratio);A=mul(A,q);tail=div(E,sub(one,ratio));if(tail[1]<S/10n**23n)break;}
  ck(k<4096,'trivial tail');return add(sumR,[0n,tail[1]]);
 }
 const step=S/32n,top=6n*S+S/4n,limit=Number(ce(exp(I(top+S/2n))[1],S));
 ck(Number.isSafeInteger(limit)&&limit>800&&limit<900,'sieve bound');
 const flag=new Uint8Array(limit+1),pr=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){for(let k=p*p;k<=limit;k+=p)flag[k]=1;const lp=log(R(p));for(let n=p,m=1;n<=limit;m++){pr.push({n,p,m,logn:times(lp,m),weight:div(lp,sqrtInt(n))});if(n>Math.floor(limit/p))break;n*=p;}}
 let C=[],A=[],P=[],B=[],maxWidth=0n;
 for(let t=0n;t<=top;t+=step){
  let prime=zero;for(const x of pr){const d=sub(x.logn,I(t));if(d[0]>=S/2n||d[1]<=-S/2n)continue;prime=add(prime,mul(x.weight,g(d)));}
  P.push(prime);
  if(t<=S/2n){let ar=archNear(t),pole=mul(hp,add(exp(by(I(t),2)),exp(neg(by(I(t),2)))));A.push(ar);C.push(sub(add(pole,ar),prime));}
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
 return {schema:'ATD-08/v1',checks,scale:S,quantization_scale:Q,constants:{pi,gamma,ln2,lnpi,h_i_half:hp,pole_multiplier:CE},sieve_limit:limit,prime_powers:pr.length,step_denominator:32,max_interval_width_units:maxWidth,cauchy_error_units:cauchyError,C,B,certs,indefinite_control:toy,scope:'BigInt outward enclosures and exact determinant pivots; finite Toeplitz bounds only. Analytic hypotheses in README.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
