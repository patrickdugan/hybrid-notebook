'use strict';
// Certified fixed-precision Schur recursion for strict Toeplitz positivity.
// Midpoints are dyadic; a single exact integer error radius encloses every
// coefficient of both numerator and denominator throughout the recursion.
const abs=x=>x<0n?-x:x,max=(a,b)=>a>b?a:b,min=(a,b)=>a<b?a:b;
const floor=(a,b)=>a>=0n?a/b:-((-a+b-1n)/b),ceil=(a,b)=>-floor(-a,b);
function schur(t,bits,save=false){
 const B=BigInt(bits),F=1n<<B,mask=F-1n,up=x=>(x+mask)>>B;
 if(t[0]<=0n)return {passed:false,reason:'nonpositive diagonal',steps:0};
 let N=t.slice(1).map(x=>x<<B),D=t.slice(0,-1).map(x=>x<<B),E=0n,steps=0,updates=0;
 let minGap=F,minDen=t[0]<<B,maxErrorBits=0;
 const pivots=[];
 while(N.length){
  const d=D[0],n=N[0];
  if(d<=E)return {passed:false,reason:'denominator not certified positive',steps,updates};
  const k=(n*F)/d;
  const er=ceil(abs(n*F-k*d)+E*(F+abs(k)),d-E);
  const gap=F-abs(k)-er;
  if(gap<=0n)return {passed:false,reason:'reflection coefficient not certified inside unit disk',steps,updates,strictOutside:abs(k)-er>F};
  minGap=min(minGap,gap);minDen=min(minDen,d-E);maxErrorBits=Math.max(maxErrorBits,E.toString(2).length);
  if(save)pivots.push({step:steps+1,reflectionLower:floor((k-er)*10n**12n,F),reflectionUpper:ceil((k+er)*10n**12n,F),denominatorLower:(d-E)>>B,errorBits:E.toString(2).length});
  steps++;
  if(N.length===1)break;
  let M=0n;
  for(let i=0;i<N.length;i++)M=max(M,max(abs(N[i]),abs(D[i])));
  const nn=new Array(N.length-1),dd=new Array(N.length-1);
  for(let i=0;i<nn.length;i++){
   nn[i]=N[i+1]-((k*D[i+1])>>B);
   dd[i]=D[i]-((k*N[i])>>B);
  }
  // Exact error propagation: use old approximate multiplier and old
  // coefficient errors, plus true coefficient magnitude times multiplier
  // error, plus <1 unit of product rounding.
  E=up(E*(F+abs(k))+(M+E)*er)+1n;
  updates+=2*nn.length;N=nn;D=dd;
 }
 return {passed:true,steps,updates,bits,minReflectionGapLower:(minGap*10n**12n)>>B,minDenominatorLower:minDen>>B,maxErrorBits,pivots};
}
function exactPD(t){
 const n=t.length,A=t.map((_,i)=>t.map((_,j)=>t[Math.abs(i-j)]));let prev=1n;
 for(let k=0;k<n;k++){
  const p=A[k][k];if(p<=0n)return false;
  for(let i=k+1;i<n;i++)for(let j=i;j<n;j++){
   const z=A[i][j]*p-A[i][k]*A[k][j];if(z%prev)throw Error('dense control nonexact');
   A[i][j]=A[j][i]=z/prev;
  }prev=p;
 }return true;
}
function run(sample,prior){
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 let pos=0,fail=0;
 for(let a=-2;a<=3;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++)for(let d=-2;d<=2;d++){
  const t=[a,b,c,d].map(BigInt),p=exactPD(t),z=schur(t,128);
  ck(z.passed===p,'small exact dense PD comparison');if(p)pos++;else fail++;
 }
 ck(sample.schema==='ATD-17-sampler/v1'&&sample.B.length===1537&&sample.step_denominator===128,'sample contract');
 ck(prior.schema==='ATD-15-sampler/v1'&&prior.B.length===769,'prior sample contract');
 for(let i=0;i<prior.B.length;i++){
  const [a,b]=prior.B[i].map(BigInt),[c,d]=sample.B[2*i].map(BigInt);
  ck(a<=d&&c<=b,'nested grid overlap');
 }
 const Q=10n**18n,S=BigInt(sample.scale);ck(S%Q===0n,'scale divisibility');
 const t=[],e=[],U=S/Q;
 for(const p of sample.B){
  const [a,b]=p.map(BigInt),lo=floor(a,U),hi=ceil(b,U),c=floor(lo+hi,2n);
  t.push(c);e.push(max(c-lo,hi-c));
 }
 const prefix=[0n];for(let j=1;j<e.length;j++)prefix.push(prefix.at(-1)+e[j]);
 let row=0n;for(let j=0;j<e.length;j++)row=max(row,e[0]+prefix[j]+prefix[e.length-1-j]);
 const margin=10000n,shifted=t.slice();shifted[0]-=row+margin;
 const cert=schur(shifted,3072,true);
 ck(cert.passed,'refined grid strict positive certificate');
 return {schema:'ATD-17-schur/v1',checks,smallControls:{pos,fail},N:t.length,step_denominator:128,scale:Q,rowError:row,margin,certificate:cert,scope:'Strict positivity by exact dyadic error-enclosed Schur parameters on a row-error-shifted rational Toeplitz section.'};
}
const serialize=o=>JSON.stringify(o,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n';
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){
 const fs=require('fs'),read=p=>JSON.parse(fs.readFileSync(__dirname+'/'+p,'utf8'));process.stdout.write(serialize(run(read('samples.json'),read('../arith_tensor_dynamics_15/samples.json'))));
}
if(typeof module!=='undefined')module.exports={schur,run,serialize};
