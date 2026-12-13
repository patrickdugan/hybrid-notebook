'use strict';
// ATD-04 numerical cross-checks; not interval certification.
function main(){
 const a=1/8,L=4*a,PI=Math.PI,EULER=.5772156649015328606;
 const g=u=>{let x=Math.abs(u)/(2*a);return x>=2?0:(x>=1?(2-x)**3:4-6*x*x+3*x*x*x)/(12*a);};
 const h=r=>r===0?1:(Math.sin(a*r)/(a*r))**4;
 const hi=r=>r===0?1:(Math.sinh(a*r)/(a*r))**4;
 const dh=(r,t)=>Math.exp(-r*(t-L))*(-Math.expm1(-2*a*r)/(2*a*r))**4;
 let checks=0;
 const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const near=(x,y,tol,s)=>ck(Math.abs(x-y)<=tol,s+' diff='+Math.abs(x-y));
 function simpson(f,l,r,tol){
  if(r===l)return 0;
  let m=(l+r)/2,fl=f(l),fm=f(m),fr=f(r),S=(r-l)*(fl+4*fm+fr)/6;
  function go(l,r,fl,fm,fr,S,tol,depth){
   let m=(l+r)/2,u=(l+m)/2,v=(m+r)/2,fu=f(u),fv=f(v);
   let s1=(m-l)*(fl+4*fu+fm)/6,s2=(r-m)*(fm+4*fv+fr)/6,D=s1+s2-S;
   if(Math.abs(D)<=15*tol)return s1+s2+D/15;
   if(!depth)throw Error('quadrature exhausted');
   return go(l,m,fl,fu,fm,s1,tol/2,depth-1)+go(m,r,fm,fv,fr,s2,tol/2,depth-1);
  }
  return go(l,r,fl,fm,fr,S,tol,24);
 }
 function knots(f,t,end,tol=3e-11){
  let pts=[0,end];
  for(const x of [-L,-2*a,0,2*a,L])for(const y of [t+x,-t+x])if(y>0&&y<end)pts.push(y);
  pts=[...new Set(pts)].sort((x,y)=>x-y);
  let s=0;for(let i=1;i<pts.length;i++)s+=simpson(f,pts[i-1],pts[i],tol/pts.length);return s;
 }
 const sieveLimit=Math.ceil(Math.exp(12+L)),flag=new Uint8Array(sieveLimit+1),powers=[];
 for(let p=2;p<=sieveLimit;p++)if(!flag[p]){
  for(let n=p*p;n<=sieveLimit;n+=p)flag[n]=1;
  for(let n=p;n<=sieveLimit;){powers.push({p,n,u:Math.log(n),logp:Math.log(p)});if(n>sieveLimit/p)break;n*=p;}
 }
 powers.sort((a,b)=>a.n-b.n);
 function prime(c,t,cutoff=Infinity,baseCutoff=false){
  let sum=0;
  for(const {p,n,u,logp} of powers){
   if(u>t+L)break;
   if((baseCutoff?p:n)>cutoff)continue;
   sum+=logp*Math.exp(-(.5+c)*u)*(g(u-t)+g(u+t));
  }
  return sum;
 }
 function arithmetic(c,t){
  t=Math.abs(t);let end=t+L,g0=g(t);
  const phi=v=>Math.exp(-c*Math.abs(v))*(g(v-t)+g(v+t))/2;
  const f1=v=>v===0?(c-1.5)*g0:(2*g0*Math.exp(-2*v)-2*phi(v)*Math.exp(-v/2))/(-Math.expm1(-2*v));
  const f2=v=>v===0?c*g0:2*Math.exp(-v/2)*(g0-phi(v))/(-Math.expm1(-2*v));
  const q1=knots(f1,t,end),q2=knots(f2,t,end);
  let tail=0;
  for(let k=0;k<200;k++){const r=2*k+.5;tail+=2*g0*Math.exp(-r*end)/r;}
  const A1=(-EULER-Math.log(PI))*g0+q1-g0*Math.log1p(-Math.exp(-2*end));
  const A2=(-EULER-PI/2-3*Math.log(2)-Math.log(PI))*g0+q2+tail;
  near(A1,A2,5e-8,'gamma real-space forms');
  const P=knots(v=>4*phi(v)*Math.cosh(v/2),t,end),S=prime(c,t),K=P+A1-S;
  let outside=null;
  if(t>L+.04){
   let R=0,k=1,bound;
   for(;k<1000;k++){
    const r=c+2*k+.5;R+=dh(r,t);
    bound=Math.exp(-(c+2*k+2.5)*(t-L))/(-Math.expm1(-2*(t-L)));
    if(bound<1e-13)break;
   }
   ck(bound<1e-13,'analytic trivial-zero tail');
   let x=hi(c-.5)*Math.exp((.5-c)*t)-S-R;
   near(K,x,5e-8,'outside support');
   outside={value:x,tail_bound:bound,terms:k};
  }
  return {c,t,pole:P,arch:A1,prime:S,K,outside};
 }
 const cases=[],times=[0,.125,.25,.375,.5,.55,Math.log(2),1,2,3,5,6,10,12];
 for(const c of [0,.1,.25,.5,.75,1.5]){
  const rows=times.map(t=>arithmetic(c,t)),m=rows[0].K;
  ck(m>0,'positive sampled diagonal');
  if(c>=.5)for(const r of rows)ck(Math.abs(r.K)<=m+1e-8,'known positive regime sample');
  cases.push({c,mass:m,rows});
 }
 const old=cases[0].rows;
 for(const [t,x] of [[0,.2069310635601591],[1,.0019588885378838405],[5,.003432393545237389],[10,-.19253596634260361]])near(old.find(r=>r.t===t).K,x,5e-8,'ATD-03 continuity');
 const bern=[1/6,-1/30,1/42,-1/30,5/66,-691/2730,7/6,-3617/510];
 const cmul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
 const recip=(x,y)=>[x/(x*x+y*y),-y/(x*x+y*y)];
 function psiRe(x,y){
  let v=0;
  while(x<16){v-=x/(x*x+y*y);x++;}
  let z=recip(x,y),z2=cmul(z,z),p=z2;
  v+=Math.log(Math.hypot(x,y))-.5*z[0];
  for(let k=0;k<bern.length;k++){v-=bern[k]*p[0]/(2*k+2);p=cmul(p,z2);}
  return v;
 }
 const N=4096,c=1.5,sigma=2,B=(Math.log(N)+1)/N;
 const dirichlet=powers.filter(p=>p.n<=N).map(p=>[p.u,p.logp/(p.n*p.n)]);
 function density(r){
  let z=0;for(const [u,w] of dirichlet)z+=w*Math.cos(u*r);
  return sigma/(sigma*sigma+r*r)+(sigma-1)/((sigma-1)**2+r*r)-.5*Math.log(PI)+.5*psiRe(sigma/2,r/2)-z;
 }
 const ftTimes=[0,.125,.25,.375,.5,.55,Math.log(2),1,2,3,5,6];
 function fourier(R,step){
  let n=Math.round(R/step),s=ftTimes.map(()=>0),min=Infinity;
  for(let j=0;j<=n;j++){
   let r=j*step,D=density(r);min=Math.min(min,D);
   let w=(j===0||j===n?1:j%2===1?4:2)*h(r)*D;
   for(let k=0;k<s.length;k++)s[k]+=w*Math.cos(r*ftTimes[k]);
  }
  return {min,values:s.map(x=>x*2*step/(3*PI))};
 }
 const fine=fourier(512,1/32),coarse=fourier(256,1/16);
 const raw=cases.at(-1).rows;
 const cross=ftTimes.map((t,i)=>{
  ck(Math.exp(t+L)<N,'prime cutoff contains compact support');
  const v=raw.find(r=>r.t===t).K,err=fine.values[i]-v;
  near(fine.values[i],v,3e-5,'Euler Fourier vs real space');
  near(coarse.values[i],fine.values[i],3e-4,'spectral refinement');
  return {t,real_space:v,frequency_raw:fine.values[i],difference:err,coarse_difference:coarse.values[i]-fine.values[i],positive_offset_kernel:v+2*B*g(t)};
 });
 ck(fine.min+B>0,'offset density positive on grid');
 const cutoffRows=[];
 for(const c of [0,.25,.5,1.5])for(const t of [6,8,10,12]){
  const b=.1,Nt=Math.exp(t+b),scale=Math.exp((.5-c)*t);
  const target=simpson(u=>Math.exp((.5-c)*u)*g(u),b,L,1e-12);
  const full=prime(c,t),byIndex=(full-prime(c,t,Nt))/scale,byPrime=(full-prime(c,t,Nt,true))/scale;
  const lower=(full-prime(c,t,Math.exp(.8*t),true))/scale;
  ck(byIndex>0&&byPrime>=0&&lower>=byPrime-1e-12,'positive omission');
  cutoffRows.push({c,t,b,normalized_by_index:byIndex,normalized_by_base_prime:byPrime,normalized_base_prime_exp_point8t:lower,PNT_fixed_b_limit:target,PNT_all_window_limit:hi(c-.5)});
 }
 const gamma=14,d=.2,period=2*PI/gamma;
 function toy(c,t){
  const f=u=>g(u)*(Math.exp(-(c-d)*Math.abs(t-u))+Math.exp(-(c+d)*Math.abs(t-u)))*2*Math.cos(gamma*(t-u));
  const pts=[-L,-2*a,0,2*a,L];if(t>-L&&t<L)pts.push(t);
  const p=[...new Set(pts)].sort((a,b)=>a-b);let s=0;
  for(let i=1;i<p.length;i++)s+=simpson(f,p[i-1],p[i],1e-9);return s;
 }
 const toyRows=[];
 for(const c of [.1,.2,.3]){
  const m=toy(c,0),rows=[0,1,5,10,20,40,80,160].map(k=>({t:k*period,K:toy(c,k*period)}));
  ck(m>0,'toy diagonal');
  if(c>=d)for(const r of rows)ck(Math.abs(r.K)<=m+1e-8,'toy PD pair');
  else ck(Math.abs(rows.at(-1).K)>m,'toy violates bound');
  toyRows.push({c,m,rows});
 }
 return {schema:'ATD-04/v1',checks,a,L,sieveLimit,prime_powers:powers.length,cases,frequency_crosscheck:{sigma,N,R:512,step:1/32,min_grid_raw_density_without_pi_or_h:fine.min,analytic_dirichlet_tail_bound:B,uniform_offset_kernel_error_bound:4*g(0)*B,rows:cross},cutoffRows,toy:{gamma,displacement:d,rows:toyRows},scope:'Numerical diagnostic only; analytical lemmas in README. Floating point and quadrature not certified; no RH proof.'};
}
function serialize(x){return JSON.stringify(x,null,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
