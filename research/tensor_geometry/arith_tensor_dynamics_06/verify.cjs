'use strict';
// Pole-free explicit-formula spectral reconstruction; numerical diagnostics only.
function main(){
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
 function fft(re,im){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let x=re[i];re[i]=re[j];re[j]=x;x=im[i];im[i]=im[j];im[j]=x;}}
  for(let len=2;len<=n;len*=2){let m=len/2,ang=-2*PI/len;for(let j=0;j<m;j++){let c=Math.cos(ang*j),s=Math.sin(ang*j);for(let i=j;i<n;i+=len){let k=i+m,u=re[k]*c-im[k]*s,v=re[k]*s+im[k]*c;re[k]=re[i]-u;im[k]=im[i]-v;re[i]+=u;im[i]+=v;}}}
 }
 // DFT quadrature on the circle. For M>=2N the signed moments are exact in exact arithmetic.
 function spectrum(vals,step,T,M,peaks=true){
  const N=Math.round(T/step),dr=2*PI/(M*step);
  ck(M>=2*N&&vals.length>=N,'DFT moment support');
  let re=new Float64Array(M),im=new Float64Array(M);
  re[0]=vals[0];for(let k=1;k<N;k++)re[k]=re[M-k]=(1-k/N)*vals[k];
  fft(re,im);let pos=0,neg=0,maxIm=0,min=Infinity,max=0,mass=0;
  for(let j=0;j<M;j++){let w=re[j]/M;mass+=w;if(w>=0)pos+=w;else neg-=w;min=Math.min(min,w/dr);max=Math.max(max,w/dr);maxIm=Math.max(maxIm,Math.abs(im[j]/M));}
  near(mass,vals[0],1e-8*(1+pos+neg),'signed mass');ck(maxIm<1e-8*(1+pos+neg),'imaginary FFT residual');
  let momentError=0,clipError=0;
  for(const k of [...new Set([0,1,Math.floor(N/5),Math.floor(N/2),N-1])]){
   let signed=0,positive=0;for(let j=0;j<M;j++){let w=re[j]/M,u=Math.cos(2*PI*j*k/M);signed+=w*u;positive+=Math.max(0,w)*u;}
   const target=(1-k/N)*vals[k];
   momentError=Math.max(momentError,Math.abs(signed-target));
   clipError=Math.max(clipError,Math.abs(positive-target));
  }
  ck(momentError<1e-8*(1+pos+neg),'signed moment recovery');
  ck(clipError<=neg+1e-8*(1+pos+neg),'positive-part moment bound');
  let maxLower=0;
  for(let k=0;k<N;k++)maxLower=Math.max(maxLower,((1-k/N)*Math.abs(vals[k])-vals[0])/2);
  ck(neg>=maxLower-1e-8*(1+pos+neg),'negative mass lower bound');
  let found=[];
  if(peaks){
   const pool=[];for(let j=1;j<Math.min(M/2,Math.floor(100/dr));j++)if(re[j]>re[j-1]&&re[j]>=re[j+1])pool.push({r:j*dr,density:re[j]/M/dr});
   pool.sort((x,y)=>y.density-x.density);
   for(const v of pool)if(found.every(u=>Math.abs(u.r-v.r)>4*PI/T)){found.push(v);if(found.length===8)break;}
  }
  return {T,N,M,dr,mass,positive_mass:pos,negative_mass:neg,max_density:max,min_density:min,momentError,clipError,negative_mass_lower_bound:maxLower,peaks:found};
 }
 const coarse=grid(1/64),fine=grid(1/128);
 let gridDiff=0;
 for(let i=0;i<coarse.B.length;i++)gridDiff=Math.max(gridDiff,Math.abs(coarse.B[i]-fine.B[2*i]));
 near(gridDiff,0,1e-8,'grid agreement');
 const rows=[];
 for(const t of [4,8,12,14]){
  rows.push({T:t,unfiltered:spectrum(coarse.C,coarse.step,t,32768),pole_free:spectrum(coarse.B,coarse.step,t,32768)});
 }
 const refined={unfiltered:spectrum(fine.C,fine.step,14,65536),pole_free:spectrum(fine.B,fine.step,14,65536)};
 for(const label of ['unfiltered','pole_free']){
  near(refined[label].mass,rows.at(-1)[label].mass,1e-8,'mass refinement');
  near(refined[label].peaks[0].r,rows.at(-1)[label].peaks[0].r,.03,'peak refinement');
 }
 // Synthetic even spectral controls; weights are not actual zero data.
 const toy=[];
 for(const delta of [0,.2]){
  const T=128,step=1/16,vals=Float64Array.from({length:Math.round(T/step)},(_,k)=>Math.cos(14*k*step)*Math.cosh(delta*k*step));
  const rr=[4,8,16,32,64,128].map(t=>spectrum(vals,step,t,16384,false));
  if(delta===0)ck(rr.every(r=>r.negative_mass<1e-9),'real synthetic spectrum');
  else{ck(rr.at(-1).negative_mass>1e7,'off-axis spectral defect');ck(rr.at(-1).negative_mass>rr.at(-2).negative_mass,'growing defect');}
  toy.push({delta,rows:rr.map(r=>({...r,log1p_negative_mass_per_T:Math.log1p(r.negative_mass)/r.T}))});
 }
 // Reference ordinates are used ONLY after peak generation.
 const zs=[14.134725141734695,21.022039638771556,25.01085758014569,30.424876125859512,32.93506158773919,37.586178158825675,40.9187190121475,43.327073280915,48.00515088116716,49.7738324776723,52.970321477714464,56.44624769706339,59.34704400260235,60.83177852460981,65.1125440480816,67.07981052949417,69.54640171117398,72.0671576744819,75.70469069908393,77.1448400688748,79.33737502024934,82.91038085408603,84.73549298051705,87.42527461312523,88.80911120763446,92.49189927055849,94.65134404051989,95.87063422824531,98.83119421819369,101.31785100573138];
 for(const row of rows)for(const label of ['unfiltered','pole_free'])for(const v of row[label].peaks){let z=zs.reduce((u,x)=>Math.abs(x-v.r)<Math.abs(u-v.r)?x:u,zs[0]);v.nearest_reference=z;v.abs_error=Math.abs(z-v.r);}
 for(const label of ['unfiltered','pole_free'])for(const v of refined[label].peaks){let z=zs.reduce((u,x)=>Math.abs(x-v.r)<Math.abs(u-v.r)?x:u,zs[0]);v.nearest_reference=z;v.abs_error=Math.abs(z-v.r);}
 const meta=({step,maxDiff,poleResidual,maxTail,primeDirect,C,B})=>({step,maxDiff,poleResidual,maxTail,primeDirect,C0:C[0],B0:B[0],selected_lags:[0,.25,1,5,10,12,14].map(t=>({t,C:C[Math.round(t/step)],B:B[Math.round(t/step)]}))});
 return {schema:'ATD-06/v1',checks,a,b,L,sieveLimit:limit,prime_powers:powers.length,coarse:meta(coarse),fine:meta(fine),gridDiff,rows,refined,toy,scope:'Floating-point explicit formula and discrete Fejer reconstruction; no certified positivity, no zeros used in construction; known ordinates only used for post hoc peak comparison.'};
}
function serialize(x){return JSON.stringify(x,null,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
