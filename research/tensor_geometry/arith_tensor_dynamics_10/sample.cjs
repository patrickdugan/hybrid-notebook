'use strict';
// ATD-10: third-width exact arithmetic, sparse prime accumulation.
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
 // g monotone on [0,infty), exact cubic endpoints in x=16|u|.
 function gp(u){let x=16n*abs(u);if(x>=2n*S)return zero;let p=x>=S?(2n*S-x)**3n:4n*S**3n-6n*x*x*S+3n*x**3n;return [fl(8n*p,3n*S*S),ce(8n*p,3n*S*S)];}
 function g(a){const b=absI(a);return [gp(b[1])[0],gp(b[0])[1]];}
 function hi(r){const x=by(r,32);return power(div(sub(exp(x),exp(neg(x))),times(x,2)),4);}
 const hp=hi(R(1,2)),CE=add(exp(R(1,8)),exp(R(-1,8)));
 // w(v)=v exp(-v/2)/(1-exp(-2v))=exp(v/2)/(2*sinh(v)/v).
 // Cauchy radius 2, sup <6, degree 80, remainder <=12/2^81 for 0<=v<=1.
 const M=80,fac=[1n];for(let j=1;j<=M+1;j++)fac.push(fac[j-1]*BigInt(j));
 const den=Array.from({length:M+1},(_,j)=>j%2?zero:R(2,fac[j+1])),w=[];
 for(let j=0;j<=M;j++){let v=R(1,(2n**BigInt(j))*fac[j]);for(let k=2;k<=j;k+=2)v=sub(v,mul(den[k],w[j-k]));w.push(by(v,2));}
 const cauchyError=ce(12288n*S,2n**81n);
 function polyMul(a,b){let c=Array.from({length:a.length+b.length-1},()=>zero);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)c[i+j]=add(c[i+j],mul(a[i],b[j]));return c;}
 function polyG(offset,mid){const u=mid+offset,sg=u<0n?-1n:1n,x=16n*abs(u);if(x>=2n*S)return [zero,zero,zero,zero];let p=[I(16n*sg*offset),R(16n*sg)];if(x>=S){p=[sub(R(2),p[0]),neg(p[1])];return polyMul(polyMul(p,p),p).map(a=>mul(a,R(8,3)));}const p2=polyMul(p,p),p3=polyMul(p2,p);return Array.from({length:4},(_,j)=>mul(sum([j===0?R(4):zero,j<p2.length?times(p2[j],-6):zero,times(p3[j],3)]),R(8,3)));}
 function archNear(t){
  const end=t+S/8n,g0=gp(t),pts=[0n,end];
  for(const k of [-S/8n,-S/16n,0n,S/16n,S/8n])for(const p of [t+k,-t+k])if(p>0n&&p<end)pts.push(p);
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
  const D=I(t-S/8n),ratio=exp(neg(times(D,2))),q=exp(R(-1,8));
  let E=exp(neg(mul(R(5,2),D))),A=exp(R(-5,32)),sumR=zero,k=1,tail;
  for(;k<4096;k++){const r=R(4*k+1,2),factor=div(sub(one,A),by(r,16));sumR=add(sumR,mul(E,power(factor,4)));E=mul(E,ratio);A=mul(A,q);tail=div(E,sub(one,ratio));if(tail[1]<S/10n**23n)break;}
  ck(k<4096,'trivial tail');return add(sumR,[0n,tail[1]]);
 }

 const step=S/128n,top=10n*S,steps=Number(top/step),L=S/8n;
 const limit=Number(ce(exp(I(top+L))[1],S));
 ck(Number.isSafeInteger(limit)&&limit>24000&&limit<26000,'sieve bound');
 const flag=new Uint8Array(limit+1),pr=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){
  for(let k=p*p;k<=limit;k+=p)flag[k]=1;
  const lp=log(R(p));
  for(let n=p,m=1;n<=limit;m++){
   pr.push({n,p,m,logn:times(lp,m),weight:div(lp,sqrtInt(n))});
   if(n>Math.floor(limit/p))break;n*=p;
  }
 }
 // Visit only lags that could lie within the compact support, including outward endpoints.
 const P=Array.from({length:steps+1},()=>zero);let visits=0;
 for(const x of pr){
  const lo=Number(max(0n,ce(x.logn[0]-L,step))),hi=Number(min(BigInt(steps),fl(x.logn[1]+L,step)));
  for(let j=lo;j<=hi;j++){
   const d=sub(x.logn,I(BigInt(j)*step));P[j]=add(P[j],mul(x.weight,g(d)));visits++;
  }
 }
 for(const j of [0,16,64,128,512,768,1024,1280]){
  let p=zero;for(const x of pr)p=add(p,mul(x.weight,g(sub(x.logn,I(BigInt(j)*step)))));
  ck(p[0]<=P[j][1]&&p[1]>=P[j][0],'sparse and full interval sums overlap');
 }
 let C=[],A=[],maxWidth=0n;
 for(let j=0;j<=steps;j++){
  const t=BigInt(j)*step,prime=P[j];
  if(t<=L){
   const ar=archNear(t),pole=mul(hp,add(exp(by(I(t),2)),exp(neg(by(I(t),2)))));
   A.push(ar);C.push(sub(add(pole,ar),prime));
  }else{
   const tr=trivial(t),de=mul(hp,exp(neg(by(I(t),2))));
   A.push(neg(add(de,tr)));C.push(sub(sub(mul(hp,exp(by(I(t),2))),prime),tr));
  }
  maxWidth=max(maxWidth,C.at(-1)[1]-C.at(-1)[0]);
 }
 ck(maxWidth<S/10n**18n,'enclosure width');
 // Published finite RH verification height; rigorous moment tail, not a global RH assumption.
 const tail=R(2,10n**16n);
 // 8*a^-4 exp(T/2)/H^2 < 2e-16, using H=3e12 and exp(5)<150.
 ck(8n*32n**4n*150n*10n**16n<2n*(3n*10n**12n)**2n,'moment tail bound');
 return {schema:'ATD-10-sampler/v1',checks,scale:S,step_denominator:128,width_denominator:32,horizon:10,sieve_limit:limit,prime_powers:pr.length,sparse_visits:visits,full_scan_visits:pr.length*(steps+1),max_interval_width_units:maxWidth,tail_moment_bound:tail,pi,C,scope:'Exact outward BigInt arithmetic. Count filters additionally rely on published finite RH verification.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
