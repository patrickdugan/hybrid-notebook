'use strict';
// Exact centered Lagrange contraction certificates, no symbolic dependencies.
const fact=n=>{let z=1n;for(let i=2;i<=n;i++)z*=BigInt(i);return z;};
const choose=(n,k)=>k<0||k>n?0n:fact(n)/(fact(k)*fact(n-k));
const add=(a,b)=>Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0n)+(b[i]||0n));
const scale=(a,c)=>a.map(x=>x*c);
function mul(a,b){let r=Array(a.length+b.length-1).fill(0n);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)r[i+j]+=a[i]*b[j];return r;}
const evalPoly=(a,x)=>a.reduceRight((u,v)=>u*x+v,0n);
function lagrange(nodes){
 const d=nodes.length-1,step=BigInt(nodes[1]-nodes[0]),F=fact(d)*step**BigInt(d);
 const P=nodes.map((a,i)=>{
  let p=[1n],den=1n;
  for(let j=0;j<nodes.length;j++)if(j!==i){p=mul(p,[-BigInt(nodes[j]),1n]);den*=BigInt(a-nodes[j]);}
  if(F%den)throw Error('nonuniform nodes');
  return scale(p,F/den);
 });
 return {F,P};
}
function bernsteinNumerators(p,n){
 const D=fact(n);
 return Array.from({length:n+1},(_,j)=>{
  let z=0n;for(let i=0;i<=j&&i<p.length;i++)z+=p[i]*choose(j,i)*(D/choose(n,i));return z;
 });
}
function run(){
 let checks=0;const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const rows=[];
 for(let m=0;m<=5;m++){
  const d=2*m+1,nodes=Array.from({length:d+1},(_,j)=>j-m),{F,P}=lagrange(nodes);
  for(let i=0;i<=d;i++)for(let j=0;j<=d;j++)ck(evalPoly(P[i],BigInt(nodes[j]))===(i===j?F:0n),'cardinal identity');
  const C=[[1n],[1n,-2n]];
  for(let j=2;j<=d;j++)C.push(add(scale(mul([1n,-2n],C[j-1]),2n),scale(C[j-2],-1n)));
  // Q[k] is coefficient of z^k in F^2(1-|g|^2), z=sin(theta/2)^2.
  const Q=Array.from({length:d+1},()=>Array(2*d+1).fill(0n));Q[0][0]=F*F;
  for(let i=0;i<=d;i++)for(let j=0;j<=d;j++){
   const p=mul(P[i],P[j]),c=C[Math.abs(i-j)];
   for(let k=0;k<c.length;k++)for(let h=0;h<p.length;h++)Q[k][h]-=p[h]*c[k];
  }
  let positive=0,zero=0;
  const coeff=[];
  for(let k=0;k<=d;k++){
   if(k<m+1)ck(Q[k].every(x=>!x),'low-order cancellation');
   const b=bernsteinNumerators(Q[k],2*d);
   for(const x of b){ck(x>=0n,'Bernstein contraction');if(x)positive++;else zero++;}
   coeff.push(b);
  }
  // The Lagrange factors have constant signs on the open cell (0,1).
  // Determine sign at 1/2 using 2^d P(1/2), then certify sum |w| <= 3.
  let sum=[0n];for(const p of P){const mid=p.reduce((a,x,i)=>a+x*2n**BigInt(d-i),0n);ck(mid!==0n,'weight sign');sum=add(sum,scale(p,mid>0n?1n:-1n));}
  const leb=bernsteinNumerators(add([3n*F],scale(sum,-1n)),d);
  for(const x of leb)ck(x>=0n,'Lebesgue <=3');
  // Match centered half-cell interpolation polynomials to the same nodes.
  const half=lagrange(nodes.map(x=>2*x-1));
  for(let i=0;i<=d;i++)for(let j=0;j<=d;j++)ck(evalPoly(half.P[i],BigInt(2*nodes[j]-1))===(i===j?half.F:0n),'half-cell cardinal');
  rows.push({degree:d,scale:F,bernsteinScale:fact(2*d),positive,zero,contractionBernstein:coeff,lebesgueNumerators:leb,halfCell:half});
 }
 // One-sided cubic extrapolation-like stencil is not contractive even on
 // its first cell: theta=pi/2 and v=1/2 gives norm squared 37/32.
 const w=[5n,15n,-5n,1n];ck((w[0]-w[2])**2n+(w[1]-w[3])**2n===296n,'one-sided control');ck(296n>256n,'noncontractive control');
 return {schema:'ATD-17-stencils/v1',checks,rows,scope:'Exact polynomial Bernstein certificates for centered odd degrees 1,3,5,7,9,11; unit contraction at every real frequency; common Lebesgue bound 3.'};
}
const serialize=o=>JSON.stringify(o,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n';
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(run()));
if(typeof module!=='undefined')module.exports={lagrange,run,serialize};
