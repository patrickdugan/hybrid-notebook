'use strict';
// ATD-05: continuous Sonin projection via Nystrom, semilocal Mellin transport.
// Binary64 quadrature, not certified intervals.
function main(){
 const PI=Math.PI,period=64,a=1/8,C=[1.45,2,3,4,6,8],W=[.22,.3,.35,.35,.4,.4],d=C.length;
 const sets=[[],[2],[2,3],[2,3,5],[2,3,5,7,11]];
 const refs=[[0,.20693106356016266],[.125,-.04060836177930982],[.25,-.18268702509920298],[.375,.1063251805537781],[.5,.1332611950893089],[.55,.01564997724777495],[Math.log(2),-.18116005129980217],[1,.001958888537881842],[2,-.1882869995739025],[3,.0014030019107931224],[5,.0034323935452356125],[6,-.18427568845351772],[10,-.19253596634260361],[12,.19718989364093886]];
 const times=refs.map(x=>x[0]).concat([16,20,24]);let checks=0;
 const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const sinc=x=>Math.abs(x)<1e-8?1-x*x/6:Math.sin(x)/x;
 const h=r=>sinc(a*r)**4;
 const seed=(k,x)=>Math.max(0,1-Math.abs(x-C[k])/W[k]);
 const b=(k,y)=>2*W[k]*sinc(PI*W[k]*y)**2*Math.cos(2*PI*C[k]*y);
 const kernel=(y,z)=>2*(sinc(2*PI*(y-z))+sinc(2*PI*(y+z)));
 function gauss(n){
  let x=[],w=[];for(let i=0;i<n;i++){
   let z=Math.cos(PI*(i+.75)/(n+.5)),p,dp;
   for(let it=0;it<30;it++){let p0=1,p1=z;for(let j=2;j<=n;j++){let p2=((2*j-1)*z*p1-(j-1)*p0)/j;p0=p1;p1=p2;}p=p1;dp=n*(z*p1-p0)/(z*z-1);if(Math.abs(p/dp)<2e-16)break;z-=p/dp;}
   x.push((1+z)/2);w.push(1/((1-z*z)*dp*dp));
  }return {x,w};
 }
 function solve(A,B){
  let n=A.length,M=A.map((r,i)=>r.concat(B[i])),m=B[0].length,min=Infinity;
  for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];let v=M[i][i];min=Math.min(min,Math.abs(v));if(Math.abs(v)<1e-13)throw Error('singular core');for(let j=i+1;j<n;j++){let s=M[j][i]/v;for(let l=i;l<n+m;l++)M[j][l]-=s*M[i][l];}}
  let X=Array.from({length:n},()=>Array(m).fill(0));for(let i=n-1;i>=0;i--)for(let k=0;k<m;k++){let v=M[i][n+k];for(let j=i+1;j<n;j++)v-=M[i][j]*X[j][k];X[i][k]=v/M[i][i];}return {X,min};
 }
 function fft(re,im){
  const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
  for(let len=2;len<=n;len*=2){let m=len/2,ang=-2*PI/len;for(let j=0;j<m;j++){let c=Math.cos(ang*j),s=Math.sin(ang*j);for(let i=j;i<n;i+=len){let k=i+m,u=re[k]*c-im[k]*s,v=re[k]*s+im[k]*c;re[k]=re[i]-u;im[k]=im[i]-v;re[i]+=u;im[i]+=v;}}}
 }
 function chol(G){let L=G.map(r=>r.map(()=>0));for(let i=0;i<G.length;i++)for(let j=0;j<=i;j++){let s=G[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];if(i===j){if(!(s>0))throw Error('nonpositive Gram');L[i][j]=Math.sqrt(s);}else L[i][j]=s/L[j][j];}return L;}
 function coreSolve(core){
  const q=gauss(core),A=q.x.map((y,i)=>q.x.map((z,j)=>(i===j?1:0)-kernel(y,z)*q.w[j])),B=q.x.map(y=>C.map((_,k)=>b(k,y)));
  const sol=solve(A,B),V=sol.X;
  const extend=y=>C.map((_,k)=>b(k,y)+q.x.reduce((s,z,j)=>s+kernel(y,z)*q.w[j]*V[j][k],0));
  const G=C.map((_,i)=>C.map((_,j)=>(i===j?2*W[i]/3:0)-q.x.reduce((s,y,k)=>s+q.w[k]*b(i,y)*V[k][j],0)));
  return {extend,G,pivot:sol.min};
 }
 function config(core,quad,X,dy){
  const {extend,G:gramCore,pivot}=coreSolve(core),Q=gauss(quad),ww=Q.x.map(extend);let gap=0;
  for(let j=0;j<=40;j++){let y=j/40,v=extend(y);for(let k=0;k<d;k++){let r=v[k]-b(k,y)-Q.x.reduce((s,z,i)=>s+kernel(y,z)*Q.w[i]*ww[i][k],0);gap=Math.max(gap,Math.abs(r));}}
  ck(gap<1e-7,'independent core residual '+gap);
  const n=Math.round(period/dy),nr=Math.floor(Math.log(X)/dy),dr=2*PI/period,F=C.map(()=>new Float64Array(n)),J=C.map(()=>new Float64Array(n));
  const m=16*X,mesh=Array.from({length:m+1},(_,j)=>j/m),coef=mesh.map((y,j)=>extend(y).map(v=>2*v*(j===0||j===m?1:j%2?4:2)/(3*m)));
  for(let l=0;l<nr;l++){const x=Math.exp((l+.5)*dy),s=C.map((_,k)=>seed(k,x));for(let j=0;j<=m;j++){let z=Math.cos(2*PI*x*mesh[j]);for(let k=0;k<d;k++)s[k]-=z*coef[j][k];}for(let k=0;k<d;k++)F[k][l]=Math.sqrt(x)*s[k];}
  const sampleGram=C.map((_,i)=>C.map((_,j)=>{let z=0;for(let l=0;l<nr;l++)z+=F[i][l]*F[j][l]*dy;return z;}));
  let gramErr=0;for(let i=0;i<d;i++)for(let j=0;j<d;j++)gramErr=Math.max(gramErr,Math.abs(sampleGram[i][j]-gramCore[i][j]));ck(gramErr<.001,'truncated norm '+gramErr);
  for(let k=0;k<d;k++)fft(F[k],J[k]);const scale=dy/Math.sqrt(period);for(let i=0;i<d;i++)for(let k=0;k<=n/2;k++){F[i][k]*=scale;J[i][k]*=scale;}
  function runSet(ps){
   const weight=new Float64Array(n/2+1),G=C.map(()=>Array(d).fill(0));let lo=1,hi=1,observedLo=Infinity,observedHi=0;
   for(const p of ps){lo*=(1-1/Math.sqrt(p))**2;hi*=(1+1/Math.sqrt(p))**2;}
   for(let k=0;k<=n/2;k++){let r=k*dr,w=1;for(const p of ps)w*=1+1/p-2/Math.sqrt(p)*Math.cos(r*Math.log(p));observedLo=Math.min(observedLo,w);observedHi=Math.max(observedHi,w);let z=w*(k===0||k===n/2?1:2);weight[k]=z;for(let i=0;i<d;i++)for(let j=0;j<=i;j++)G[i][j]+=z*(F[i][k]*F[j][k]+J[i][k]*J[j][k]);}
   ck(observedLo>=lo-1e-12&&observedHi<=hi+1e-10,'Euler bounds');
   for(let i=0;i<d;i++)for(let j=0;j<i;j++)G[j][i]=G[i][j];
   if(!ps.length){let e=0;for(let i=0;i<d;i++)for(let j=0;j<d;j++)e=Math.max(e,Math.abs(G[i][j]-sampleGram[i][j]));ck(e<1e-9,'Parseval '+e);}
   const L=chol(G),ranks=[2,4,6],rows=ranks.map(rank=>({rank,mass:0,values:times.map(t=>({t,value:0})),orthogonality_max_error:0})),ortho=C.map(()=>Array(d).fill(0));
   for(let k=0;k<=n/2;k++){const r=k*dr,w=weight[k],u=[],v=[];let mass=0;
    for(let i=0;i<d;i++){let x=F[i][k],y=J[i][k];for(let j=0;j<i;j++){x-=L[i][j]*u[j];y-=L[i][j]*v[j];}u[i]=x/L[i][i];v[i]=y/L[i][i];mass+=w*h(r)*(u[i]**2+v[i]**2);
     if(ranks.includes(i+1)){let row=rows[ranks.indexOf(i+1)];row.mass+=mass;for(const o of row.values)o.value+=mass*Math.cos(r*o.t);}}
    for(let i=0;i<d;i++)for(let j=0;j<=i;j++)ortho[i][j]+=w*(u[i]*u[j]+v[i]*v[j]);}
   for(const row of rows){let e=0;for(let i=0;i<row.rank;i++)for(let j=0;j<=i;j++)e=Math.max(e,Math.abs(ortho[i][j]-(i===j?1:0)));row.orthogonality_max_error=e;ck(e<1e-8,'orthogonal Gram');ck(row.mass>0&&row.mass<=row.rank+1e-8,'mass bound');ck(row.values.every(z=>Math.abs(z.value)<=row.mass+1e-9),'2x2 bounds');row.max_sample_global_error=Math.max(...refs.map(([t,v],i)=>Math.abs(v-row.values[i].value)));row.rmse_global=Math.sqrt(refs.reduce((s,[t,v],i)=>s+(v-row.values[i].value)**2,0)/refs.length);}
   return {ps,weight_bounds:[lo,hi],observed_weight_bounds:[observedLo,observedHi],condition_bound:hi/lo,gram_diagonal:G.map((r,i)=>r[i]),rows};
  }
  return {core,quad,X,dy,fft_length:n,core_min_pivot:pivot,constraint_residual:gap,truncated_gram_max_error:gramErr,gramCore,sets:sets.map(runSet)};
 }
 const undersampled=coreSolve(24).G,coarse=config(48,64,64,1/512),fine=config(64,80,256,1/2048);
 let undersampleError=0;for(let i=0;i<d;i++)for(let j=0;j<d;j++)undersampleError=Math.max(undersampleError,Math.abs(undersampled[i][j]-fine.gramCore[i][j]));ck(undersampleError>.01,'negative underresolved core control');
 ck(fine.truncated_gram_max_error<coarse.truncated_gram_max_error,'norm refinement');
 const compare=fine.sets.map((s,i)=>({ps:s.ps,rows:s.rows.map((row,j)=>({rank:row.rank,mass_change:row.mass-coarse.sets[i].rows[j].mass,max_lag_change:Math.max(...row.values.map((v,k)=>Math.abs(v.value-coarse.sets[i].rows[j].values[k].value)))}))}));
 return {schema:'ATD-05/v1',checks,reference:{commit:'246ce0566152d73a14ee5e44f425635b23ff03ca',ATD04_K0:refs},centers:C,widths:W,undersampled_core_max_gram_error:undersampleError,coarse,fine,compare,scope:'Continuous Sonin projection approximations, exact semilocal transport formula and discrete positive trace quadrature; no certified continuum convergence, no zeta zeros used in construction.'};
}
function serialize(v){return JSON.stringify(v,null,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
