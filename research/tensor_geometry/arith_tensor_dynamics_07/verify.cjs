'use strict';
// Pole-free explicit-formula spectral reconstruction; numerical diagnostics only.
function arithmeticGrid(){
 const PI=Math.PI,a=1/8,L=4*a,b=2*a,CE=2*Math.cosh(b/2),EG=.5772156649015328606;
 const sinc=x=>Math.abs(x)<1e-8?1-x*x/6:Math.sin(x)/x;
 const h=x=>sinc(a*x)**4,hi=x=>x===0?1:(Math.sinh(a*x)/(a*x))**4;
 const g=u=>{let x=Math.abs(u)/(2*a);return x>=2?0:(x>=1?(2-x)**3:4-6*x*x+3*x*x*x)/(12*a);};
 const dh=(r,t)=>Math.exp(-r*(t-L))*(-Math.expm1(-2*a*r)/(2*a*r))**4;
 let checks=0;
 const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 const near=(x,y,e,s)=>ck(Math.abs(x-y)<=e,s+' diff='+Math.abs(x-y));
 function simp(f,l,r,tol){
  let m=(l+r)/2,fl=f(l),fm=f(m),fr=f(r),S=(r-l)*(fl+4*fm+fr)/6;
  function go(l,r,fl,fm,fr,S,tol,d){
   let m=(l+r)/2,u=(l+m)/2,v=(r+m)/2,fu=f(u),fv=f(v),s1=(m-l)*(fl+4*fu+fm)/6,s2=(r-m)*(fm+4*fv+fr)/6,D=s1+s2-S;
   if(Math.abs(D)<=15*tol)return s1+s2+D/15;
   if(!d)throw Error('quadrature depth');return go(l,m,fl,fu,fm,s1,tol/2,d-1)+go(m,r,fm,fv,fr,s2,tol/2,d-1);
  }return go(l,r,fl,fm,fr,S,tol,25);
 }
 function arch(t){
  const g0=g(t),end=t+L;
  const f=v=>v===0?-1.5*g0:(2*g0*Math.exp(-2*v)-Math.exp(-v/2)*(g(v-t)+g(v+t)))/(-Math.expm1(-2*v));
  let pts=[0,end];for(const x of [-L,-2*a,0,2*a,L])for(const y of [t+x,-t+x])if(y>0&&y<end)pts.push(y);
  pts=[...new Set(pts)].sort((x,y)=>x-y);let v=0;
  for(let i=1;i<pts.length;i++)v+=simp(f,pts[i-1],pts[i],2e-12/pts.length);
  return (-EG-Math.log(PI))*g0+v-g0*Math.log1p(-Math.exp(-2*end));
 }
 const TMAX=14,limit=Math.ceil(Math.exp(TMAX+b+L)),flag=new Uint8Array(limit+1),powers=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){
  for(let j=p*p;j<=limit;j+=p)flag[j]=1;
  for(let n=p;n<=limit;){powers.push([Math.log(n),Math.log(p)/Math.sqrt(n)]);if(n>limit/p)break;n*=p;}
 }
 powers.sort((x,y)=>x[0]-y[0]);
 function grid(step){
  const M=Math.round((TMAX+b)/step),P=new Float64Array(M+1),err=new Float64Array(M+1);
  // Local accumulation, compensated at each lag; no zero ordinates.
  for(const [u,w] of powers){
   const lo=Math.max(0,Math.ceil((u-L)/step)),hi=Math.min(M,Math.floor((u+L)/step));
   for(let j=lo;j<=hi;j++){let x=w*g(u-j*step)-err[j],s=P[j]+x;err[j]=(s-P[j])-x;P[j]=s;}
  }
  const C=new Float64Array(M+1),A=new Float64Array(M+1);
  let maxTail=0;
  for(let j=0;j<=M;j++){
   let t=j*step;
   if(t<=.55){A[j]=arch(t);C[j]=2*hi(.5)*Math.cosh(t/2)+A[j]-P[j];}
   else {
    let R=0,k=1,bound;
    for(;k<1000;k++){R+=dh(2*k+.5,t);bound=Math.exp(-(2*k+2.5)*(t-L))/(-Math.expm1(-2*(t-L)));if(bound<1e-14)break;}
    if(!(bound<1e-14))throw Error('tail bound');maxTail=Math.max(maxTail,bound);
    A[j]=-hi(.5)*Math.exp(-t/2)-R;
    C[j]=hi(.5)*Math.exp(t/2)-P[j]-R;
   }
  }
  const k=Math.round(b/step),B=new Float64Array(M-k+1);let maxDiff=0,primeDirect=0,poleResidual=0;
  for(let j=0;j<B.length;j++){
   const l=Math.abs(j-k),r=j+k,lp=CE*P[j]-P[l]-P[r],la=CE*A[j]-A[l]-A[r];
   B[j]=la-lp;
   maxDiff=Math.max(maxDiff,Math.abs(B[j]-(CE*C[j]-C[l]-C[r])));
   poleResidual=Math.max(poleResidual,Math.abs(hi(.5)*(2*CE*Math.cosh(j*step/2)-2*Math.cosh(l*step/2)-2*Math.cosh(r*step/2))));
  }
  ck(maxDiff<1e-8,'pole-free direct vs filtered full trace');ck(poleResidual<1e-8,'pole cancellation');
  for(const [t,v] of [[0,.20693106356016266],[.125,-.04060836177930982],[.25,-.18268702509920298],[.5,.1332611950893089],[1,.001958888537881842],[2,-.1882869995739025],[5,.0034323935452356125],[10,-.19253596634260361],[12,.19718989364093886]])near(C[Math.round(t/step)],v,1e-8,'pinned ATD04');
  // Independent direct prime sums at selected boundary/large lags.
  for(const t of [0,.25,1,5,10,12,14]){
   let s=0;for(const [u,w] of powers){if(u>t+L)break;s+=w*(g(u-t)+g(u+t));}
   primeDirect=Math.max(primeDirect,Math.abs(s-P[Math.round(t/step)]));
  }
  ck(primeDirect<1e-8,'independent prime enumeration');
  return {step,C,B,maxDiff,poleResidual,maxTail,primeDirect};
 }

 const q=grid(1/64);return {...q,checks,limit,prime_powers:powers.length};
}

// ATD-07: least-eigenvalue mass subtraction and real cosine quadrature.
// All eigenvalue computations and arithmetic samples use binary64.
function main(){
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 const ar=arithmeticGrid(),pi=Math.PI;
 const zeros=n=>Array.from({length:n},()=>new Float64Array(n));
 function eigen(A){
  const n=A.length,D=A.map(r=>Float64Array.from(r)),V=zeros(n);
  let scale=0;
  for(let i=0;i<n;i++){V[i][i]=1;for(let j=0;j<n;j++)scale=Math.max(scale,Math.abs(D[i][j]));}
  scale=Math.max(scale,1e-300);
  const tol=scale*3e-15;
  let sweep=0,off=0;
  for(;sweep<60;sweep++){
   off=0;for(let p=0;p<n;p++)for(let q=p+1;q<n;q++)off=Math.max(off,Math.abs(D[p][q]));
   if(off<=tol)break;
   const threshold=sweep<4?Math.max(tol,off/8):tol;
   for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
    const a=D[p][q];if(Math.abs(a)<=threshold)continue;
    const tau=(D[q][q]-D[p][p])/(2*a);
    const t=(tau<0?-1:1)/(Math.abs(tau)+Math.hypot(1,tau)),c=1/Math.hypot(1,t),s=t*c;
    for(let k=0;k<n;k++)if(k!==p&&k!==q){let x=D[k][p],y=D[k][q];D[k][p]=D[p][k]=c*x-s*y;D[k][q]=D[q][k]=s*x+c*y;}
    D[p][p]-=t*a;D[q][q]+=t*a;D[p][q]=D[q][p]=0;
    for(let k=0;k<n;k++){let x=V[k][p],y=V[k][q];V[k][p]=c*x-s*y;V[k][q]=s*x+c*y;}
   }
  }
  ck(off<=tol,'Jacobi convergence');
  const order=Array.from({length:n},(_,i)=>i).sort((i,j)=>D[i][i]-D[j][j]),vals=order.map(i=>D[i][i]),Q=V.map(r=>Float64Array.from(order.map(j=>r[j])));
  let residual=0,orth=0;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   let s=0,o=0;
   for(let k=0;k<n;k++){s+=A[i][k]*Q[k][j];o+=Q[k][i]*Q[k][j];}
   residual=Math.max(residual,Math.abs(s-Q[i][j]*vals[j]));
   orth=Math.max(orth,Math.abs(o-(i===j?1:0)));
  }
  ck(residual<=scale*2e-11*n&&orth<=2e-10*n,'eigensystem residual/orthogonality');
  return {vals,Q,sweep,relative_residual:residual/scale,orth};
 }
 const toep=(v,n)=>Array.from({length:n},(_,i)=>Float64Array.from({length:n},(_,j)=>v[Math.abs(i-j)]));
 function solve(v,N,step,label){
  const T=toep(v,N),e=eigen(T),lam=e.vals[0],mass=v[0]-lam,scale=Math.max(1,Math.abs(mass),Math.abs(e.vals.at(-1)));
  ck(mass>=-1e-12*scale,'nonnegative minimum mass');
  let pair=0;for(let i=1;i<N;i++)pair=Math.max(pair,Math.abs(v[i]));
  ck(mass>=pair-1e-10*scale,'pair lower bound');
  const repaired=Array.from(v.slice(0,N));repaired[0]=mass;
  const m=N-1,H=toep(repaired,m),he=eigen(H),cut=Math.max(1e-14,he.vals.at(-1)*1e-11),keep=[];
  for(let j=0;j<m;j++)if(he.vals[j]>cut)keep.push(j);
  ck(he.vals[0]>=-1e-10*scale,'repaired leading principal PSD');
  const r=keep.length;
  if(!r)throw Error('unexpected zero rank '+label);
  const J=zeros(m);
  for(let i=0;i<m;i++)for(let j=0;j<m;j++)J[i][j]=(repaired[Math.abs(i-j-1)]+repaired[Math.abs(i+1-j)])/2;
  const Q=he.Q,hs=he.vals, Z=Array.from({length:m},()=>new Float64Array(r));
  for(let i=0;i<m;i++)for(let j=0;j<r;j++){let z=0;for(let k=0;k<m;k++)z+=J[i][k]*Q[k][keep[j]];Z[i][j]=z;}
  const S=zeros(r);
  for(let i=0;i<r;i++)for(let j=0;j<=i;j++){let z=0;for(let k=0;k<m;k++)z+=Q[k][keep[i]]*Z[k][j];S[i][j]=S[j][i]=z/Math.sqrt(hs[keep[i]]*hs[keep[j]]);}
  const se=eigen(S),raw=[];
  let excursion=0;
  for(let j=0;j<r;j++){
   const x=se.vals[j];excursion=Math.max(excursion,Math.max(0,Math.abs(x)-1));
   let a=0;for(let k=0;k<r;k++)a+=se.Q[k][j]*Math.sqrt(hs[keep[k]])*Q[0][keep[k]];
   raw.push({freq:Math.acos(Math.min(1,Math.max(-1,x)))/step,weight:a*a});
  }
  raw.sort((a,b)=>a.freq-b.freq);
  const atoms=[];
  for(const x of raw){
   const p=atoms.at(-1);
   if(p&&Math.abs(p.freq-x.freq)<1e-5){const w=p.weight+x.weight;if(w>0)p.freq=(p.freq*p.weight+x.freq*x.weight)/w;p.weight=w;p.count++;}
   else atoms.push({...x,count:1});
  }
  const predict=k=>atoms.reduce((s,a)=>s+a.weight*Math.cos(a.freq*k*step),0);
  let err=0,offErr=0,holdSq=0,holdMax=0,holdCount=0;
  for(let k=0;k<N;k++){let v=Math.abs(predict(k)-repaired[k]);err=Math.max(err,v);if(k)offErr=Math.max(offErr,v);}
  for(let k=N;k<Math.min(v.length,2*N-1);k++){let z=predict(k)-v[k];holdSq+=z*z;holdMax=Math.max(holdMax,Math.abs(z));holdCount++;}
  const recovered=atoms.reduce((s,x)=>s+x.weight,0),qualified=excursion<1e-6&&err<=1e-7*Math.max(1,mass);
  ck(Math.abs(recovered-mass)<=1e-8*scale,'quadrature mass');
  // Off-diagonal equality and endpoint contraction are explicit acceptance gates.
  // A failing numerical section is retained with its measured residual.
  return {label,N,step,horizon:(N-1)*step,lambda_min:lam,lambda_max:e.vals.at(-1),eigen_residual:e.relative_residual,rank_threshold:cut,rank:r,dropped_leading_eigenvalues:m-r,minimum_mass:mass,added_mass:Math.max(0,-lam),removed_mass:Math.max(0,lam),max_pair_bound:pair,leading_min:he.vals[0],leading_smallest_retained:hs[keep[0]],contraction_excursion:excursion,fit_error:err,offdiag_error:offErr,qualified,holdout_count:holdCount,holdout_rmse:holdCount?Math.sqrt(holdSq/holdCount):null,holdout_max:holdCount?holdMax:null,atoms};
 }
 const arithmetic=[];
 // Different Nyquist cutoffs and horizons; no numerical zeros used here.
 for(const [step,N] of [[1/16,33],[1/16,65],[1/16,97],[1/32,33],[1/32,65],[1/32,129],[1/64,65],[1/64,129]]){
  for(const label of ['C','B']){
   const stride=Math.round(step/ar.step),v=Array.from({length:Math.floor((ar[label].length-1)/stride)+1},(_,k)=>ar[label][k*stride]);
   arithmetic.push(solve(v,N,step,label));
  }
 }
 // Independently prescribed finite positive spectrum, with true rank 5.
 const dt=1/16,known=[{freq:0,weight:.11},{freq:14.2,weight:.6},{freq:21.3,weight:.29}];
 const positive=Array.from({length:128},(_,k)=>known.reduce((s,a)=>s+a.weight*Math.cos(a.freq*k*dt),0));
 const toyPos=solve(positive,33,dt,'positive_toy');
 ck(toyPos.qualified&&toyPos.rank===5,'positive toy rank and fit');
 for(const a of known){const b=toyPos.atoms.reduce((u,v)=>Math.abs(u.freq-a.freq)<Math.abs(v.freq-a.freq)?u:v);ck(Math.abs(b.freq-a.freq)<1e-5&&Math.abs(b.weight-a.weight)<1e-8,'positive toy exact frequency/weight');}
 const alias=Array.from({length:128},(_,k)=>known.reduce((s,a)=>s+a.weight*Math.cos((a.freq+2*pi/dt)*k*dt),0));
 ck(Math.max(...alias.map((a,k)=>Math.abs(a-positive[k])))<1e-11,'mesh alias negative control');
 // Known indefinite quartet: repair cannot be avoided by self-adjoint realization.
 const toyNeg=[];
 for(const N of [17,33,65,129]){
  const step=1/8,v=Array.from({length:2*N},(_,k)=>Math.cos(14*k*step)*Math.cosh(.2*k*step));
  const row=solve(v,N,step,'offaxis_toy');
  ck(row.added_mass>0&&row.qualified,'off-axis repair fit');
  toyNeg.push(row);
 }
 ck(toyNeg.every((r,i)=>i===0||r.added_mass>toyNeg[i-1].added_mass),'off-axis mass growth');
 // Independent coarse integrated-kernel discretization on the toy: scale Toeplitz by step.
 const continuumToy=[];
 for(const T of [4,8,16,32]){
  const step=.25,N=Math.round(T/step)+1,v=Array.from({length:N},(_,k)=>Math.cos(14*k*step)*Math.cosh(.2*k*step));
  const ev=eigen(toep(v,N)),repair=Math.max(0,-step*ev.vals[0]);
  continuumToy.push({T,step,N,repair,log1p_per_T:Math.log1p(repair)/T});
 }
 ck(continuumToy.every((r,i)=>i===0||r.repair>continuumToy[i-1].repair),'continuum scaled toy growth');
 // Held-out reference ordinates appended only after all quadratures were computed.
 const zs=[14.134725141734695,21.022039638771556,25.01085758014569,30.424876125859512,32.93506158773919,37.586178158825675,40.9187190121475,43.327073280915,48.00515088116716,49.7738324776723,52.970321477714464,56.44624769706339,59.34704400260235,60.83177852460981,65.1125440480816,67.07981052949417,69.54640171117398,72.0671576744819,75.70469069908393,77.1448400688748,79.33737502024937,82.91038085408603,84.73549298051705,87.42527461312523,88.80911120763446,92.49189927055849,94.65134404051989,95.87063422824531,98.83119421819369];
 for(const r of arithmetic){
  r.top_atoms=r.atoms.slice().sort((a,b)=>b.weight-a.weight).slice(0,8).map(a=>{
   const z=zs.reduce((u,x)=>Math.abs(x-a.freq)<Math.abs(u-a.freq)?x:u,zs[0]);
   return {...a,nearest_reference:z,abs_error:Math.abs(z-a.freq)};
  });
 }
 return {schema:'ATD-07/v1',checks:checks+ar.checks,linear_algebra_checks:checks,sampler_checks:ar.checks,sieve_limit:ar.limit,prime_powers:ar.prime_powers,arithmetic,toy_positive:toyPos,toy_negative:toyNeg,continuum_toy:continuumToy,scope:'Binary64 eigensolvers and prime sums; moment residuals are diagnostics, not interval certificates. Reference zeros used only for post hoc comparison.'};
}
function serialize(x){return JSON.stringify(x,null,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
