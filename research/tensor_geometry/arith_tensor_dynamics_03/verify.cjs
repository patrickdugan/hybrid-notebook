'use strict';
// ATD-03: one fixed compact smoothing, independent numerical real-space checks.
// IEEE-754 arithmetic and quadrature: diagnostic, not certified intervals.
function main(){
 const a=1/8,L=4*a,PI=Math.PI,EULER=0.5772156649015328606;
 let checks=0;
 const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const near=(x,y,tol,s)=>ck(Math.abs(x-y)<=tol,s+' diff='+Math.abs(x-y));
 const g=u=>{const x=Math.abs(u)/(2*a);return x>=2?0:(x>=1?(2-x)**3:4-6*x*x+3*x*x*x)/(12*a);};
 const h=z=>z===0?1:(Math.sin(a*z)/(a*z))**4;
 const hImag=r=>r===0?1:(Math.sinh(a*r)/(a*r))**4;
 const timeTerm=(r,t)=>Math.exp(-r*(t-L))*(-Math.expm1(-2*a*r)/(2*a*r))**4;
 function simpson(f,l,r,tol){
  let m=(l+r)/2,fl=f(l),fm=f(m),fr=f(r);
  const S=(r-l)*(fl+4*fm+fr)/6;
  function go(l,r,fl,fm,fr,S,tol,depth){
   let m=(l+r)/2,u=(l+m)/2,v=(m+r)/2,fu=f(u),fv=f(v);
   let s1=(m-l)*(fl+4*fu+fm)/6,s2=(r-m)*(fm+4*fv+fr)/6,D=s1+s2-S;
   if(Math.abs(D)<=15*tol)return s1+s2+D/15;
   if(depth===0)throw Error('quadrature depth exhausted');
   return go(l,m,fl,fu,fm,s1,tol/2,depth-1)+go(m,r,fm,fv,fr,s2,tol/2,depth-1);
  }
  return go(l,r,fl,fm,fr,S,tol,25);
 }
 function integrateKnots(f,t,end,tol){
  const pts=[0,end];
  for(const k of [-L,-2*a,0,2*a,L])for(const x of [t+k,-t+k])if(x>0&&x<end)pts.push(x);
  const p=[...new Set(pts)].sort((x,y)=>x-y);
  let s=0;for(let j=1;j<p.length;j++)s+=simpson(f,p[j-1],p[j],tol/p.length);
  return s;
 }
 // Two algebraically equivalent digamma kernels, evaluated independently.
 function arch(t,tol,variant){
  const g0=g(t),end=t+L;
  const den=v=>-Math.expm1(-2*v);
  const f=v=>{
   if(v===0)return variant===1?-1.5*g0:0;
   const gs=g(v-t)+g(v+t);
   if(variant===1)return (2*g0*Math.exp(-2*v)-Math.exp(-v/2)*gs)/den(v);
   return Math.exp(-v/2)*(2*g0-gs)/den(v);
  };
  const q=integrateKnots(f,t,end,tol);
  if(variant===1)return (-EULER-Math.log(PI))*g0+q-g0*Math.log1p(-Math.exp(-2*end));
  // integral of 2*g0 exp(-v/2)/(1-exp(-2v)), v>=end.
  let tail=0;
  if(g0!==0)for(let k=0;k<160;k++){let r=2*k+0.5;tail+=2*g0*Math.exp(-r*end)/r;}
  return (-EULER-PI/2-3*Math.log(2)-Math.log(PI))*g0+q+tail;
 }
 const maxT=10,limit=Math.ceil(Math.exp(maxT+L)),flag=new Uint8Array(limit+1),powers=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){
  for(let j=p*p;j<=limit;j+=p)flag[j]=1;
  for(let n=p;n<=limit;){powers.push([n,p]);if(n>limit/p)break;n*=p;}
 }
 powers.sort((x,y)=>x[0]-y[0]);
 const weights=powers.map(([n,p])=>[Math.log(n),Math.log(p)/Math.sqrt(n),n,p]);
 function primeSum(t){
  let s=0,count=0;
  for(const [u,w] of weights){if(u>t+L)break;const v=g(u-t)+g(u+t);if(v){s+=w*v;count++;}}
  return {s,count};
 }
 function primeSumIndependent(t){
  let s=0;
  const lo=Math.max(2,Math.floor(Math.exp(Math.max(0,t-L)))),hi=Math.ceil(Math.exp(t+L));
  for(let n=lo;n<=hi;n++){
   let p=2;while(p*p<=n&&n%p)p++;
   if(p*p>n)p=n;
   let m=n;while(m%p===0)m/=p;
   if(m!==1)continue;
   const u=Math.log(n);
   s+=Math.log(p)/Math.sqrt(n)*(g(u-t)+g(u+t));
  }
  return s;
 }
 const zs=[14.134725141734695,21.022039638771556,25.01085758014569,30.424876125859512,32.93506158773919,37.586178158825675,40.9187190121475,43.327073280915,48.00515088116716,49.7738324776723,52.970321477714464,56.44624769706339,59.34704400260235,60.83177852460981,65.1125440480816,67.07981052949417,69.54640171117398,72.0671576744819,75.70469069908393,77.1448400688748,79.33737502024937,82.91038085408603,84.73549298051705,87.42527461312523,88.80911120763446,92.49189927055849,94.65134404051989,95.87063422824531,98.83119421819369,101.31785100573138,103.72553804047834,105.44662305232609,107.1686111842764,111.02953554316967,111.87465917699264,114.32022091545271,116.22668032085755,118.79078286597621,121.37012500242065,122.94682929355258];
 const spectral40=t=>2*zs.reduce((s,z)=>s+h(z)*Math.cos(t*z),0);
 const cache=new Map();
 function value(t){
  t=Math.abs(t);if(cache.has(t))return cache.get(t);
  const A=arch(t,2e-10,1),B=arch(t,1e-11,2),p=primeSum(t),P=2*hImag(.5)*Math.cosh(t/2),C=P+A-p.s;
  near(A,B,3e-8,'independent arch forms at '+t);
  near(p.s,primeSumIndependent(t),2e-10,'prime powers at '+t);
  let series=null;
  if(t>=L+.05-1e-14){
   let k=1,R=0,tail;
   for(;k<500;k++){
    let r=2*k+.5;R+=timeTerm(r,t);
    tail=Math.exp(-(2*(k+1)+.5)*(t-L))/(-Math.expm1(-2*(t-L)));
    if(tail<1e-12)break;
   }
   ck(tail<1e-12,'analytic tail bound');
   const Cseries=hImag(.5)*Math.exp(t/2)-p.s-R;
   near(Cseries,C,3e-8,'outside support exact series');
   series={trivial_zero_terms:k,analytic_tail_upper:tail,smoothed_prime_error:hImag(.5)*Math.exp(t/2)-p.s,trivial_zero_correction:R,series_value:Cseries};
  }
  const partial=spectral40(t);
  const out={t,pole:P,arch:A,prime_sum:p.s,prime_powers:p.count,C,first40_pairs:partial,partial_difference:C-partial,series};
  cache.set(t,out);return out;
 }
 near(simpson(g,-L,L,1e-12),1,1e-10,'normalized compact spline');
 near(g(L),0,1e-15,'support boundary');
 const c0=value(0).C;ck(c0>0,'positive diagonal diagnostic');
 const t2=Math.log(2),P2=value(t2).prime_sum;
 ck(value(0).prime_sum===0&&P2>0,'prime-only non-PSD 2x2');
 const sample=[];
 for(let j=0;j<=100;j++){
  const r=value(j/10);sample.push(r);
  ck(Math.abs(r.C)<=c0+1e-9,'2x2 positivity sample');
 }
 const extra=[.125,.25,.375,.5,.55,t2,Math.log(3),Math.log(5)].map(value);
 function gram(step,n){
  const lag=Array.from({length:n},(_,i)=>value(i*step).C);
  const D=[],M=Array.from({length:n},()=>Array(n).fill(0));
  for(let i=0;i<n;i++){
   let x=lag[0];for(let k=0;k<i;k++)x-=M[i][k]**2*D[k];
   ck(x>0,'numerical LDL pivot step='+step+' i='+i);
   D.push(x);M[i][i]=1;
   for(let j=i+1;j<n;j++){let y=lag[j-i];for(let k=0;k<i;k++)y-=M[j][k]*M[i][k]*D[k];M[j][i]=y/x;}
  }
  return {step,n,min_ldl_pivot:Math.min(...D),pivots:D};
 }
 const grids=[[.2,16],[.3,16],[.5,16],[.7,15],[1,11]].map(([s,n])=>gram(s,n));
 // Off-axis toy quartet, H(z)=sinc^4(a z); C=4 Re(H(x+iy) cos((x+iy)t)).
 // No zeta zeros claimed off axis. Explicit positive real half-plane Laplace pole.
 const x=14,y=.2;
 const cmul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
 const cdiv=([a,b],[c,d])=>[(a*c+b*d)/(c*c+d*d),(b*c-a*d)/(c*c+d*d)];
 let Hz=cdiv([Math.sin(a*x)*Math.cosh(a*y),Math.cos(a*x)*Math.sinh(a*y)],[a*x,a*y]);
 Hz=cmul(cmul(Hz,Hz),cmul(Hz,Hz));
 const toy=t=>4*cmul(Hz,[Math.cos(x*t)*Math.cosh(y*t),-Math.sin(x*t)*Math.sinh(y*t)])[0];
 const toyZero=toy(0),toyRows=[0,10,20,40,80].map(k=>{let t=k*2*PI/x;return {t,value:toy(t)};});
 ck(Math.hypot(...Hz)>0&&Math.abs(toyRows.at(-1).value)>Math.abs(toyZero),'off-axis toy detected');
 const maxPartial=Math.max(...[...cache.values()].map(r=>Math.abs(r.partial_difference)));
 ck(maxPartial<.003,'first 40 pairs sanity (heuristic threshold only)');
 return {schema:'ATD-03/v1',checks,a,L,prime_sieve_limit:limit,prime_power_table_size:powers.length,C0:c0,prime_only:{t:t2,offdiag:-P2,determinant:-P2*P2},sample,extra,grids,off_axis_toy:{x,y,H:Hz,rows:toyRows},max_first40_difference:maxPartial,zero_ordinates:zs,scope:'Numerical diagnostic only: no certified positivity, no RH inference, no interval arithmetic.'};
}
function serialize(x){return JSON.stringify(x,null,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
