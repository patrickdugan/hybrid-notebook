'use strict';
// ATD-19: exact interval Schur certificates with background alias removed.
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

function centers(values,stride,n,S,Q){
 const t=[],e=[],U=S/Q;if(S%Q)throw Error('lattice scale');
 for(let i=0;i<n;i++){
  const [a,b]=values[i*stride].map(BigInt),lo=floor(a,U),hi=ceil(b,U),c=floor(lo+hi,2n);
  if(a>b)throw Error('unordered sample');t.push(c);e.push(max(c-lo,hi-c));
 }
 const p=[0n];for(let j=1;j<n;j++)p.push(p.at(-1)+e[j]);
 let row=0n;for(let j=0;j<n;j++)row=max(row,e[0]+p[j]+p[n-1-j]);
 return {t,row};
}
function run(input){
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 ck(input.schema==='ATD-19-smoother/v1','input contract');
 const S=BigInt(input.scale),Q=10n**22n,T=input.T,m=input.step_denominator,Lnum=BigInt(16*T+9);
 ck(S%Q===0n&&m%16===0,'grid contract');
 // These intervals include the exact infinite alias, but no Fourier tail.
 const truncated=input.periodic.map((x,j)=>{const [a,b]=x.map(BigInt),[c,d]=input.aliasAt[j].map(BigInt);return [a-d,b-c];});
 const negativeTail=ceil(8n*BigInt(input.tailRows.at(-1).primeUpper),Lnum);
 const rows=[];
 for(let mesh=16;mesh<=m;mesh*=2){
  const stride=m/mesh,n=T*mesh+1,bits=Math.max(1536,Math.ceil(3.2*n/256)*256);
  ck(Number.isInteger(stride)&&n<=input.B.length,'mesh section');
  const t0=centers(truncated,stride,n,S,Q),attempts=[];
  let chosen=null,cert=null;
  for(const a of [0n,10000n,1000000n,100000000n,10000000000n,1000000000000n]){
   const t=t0.t.slice();t[0]+=a-t0.row;
   const z=schur(t,bits,false);attempts.push({correction:a,passed:z.passed,steps:z.steps,reason:z.reason??null,strictOutside:z.strictOutside??null});
   if(z.passed){chosen=a;cert=z;break;}
  }
  ck(cert!==null,'alias corrected periodic certificate');
  const full=centers(input.B,stride,n,S,Q),margin=1000000n,t=full.t.slice();t[0]-=full.row+margin;
  const exact=schur(t,bits,false);
  // Positive Fourier tail of p contributes no repair. Bound negative tail
  // by the prime transport alone, using its signed real Fourier pairs.
  const weighted=ceil(BigInt(n)*(chosen*(S/Q)+negativeTail),BigInt(mesh));
  rows.push({mesh,n,bits,rowError:t0.row,chosen,attempts,certificate:cert,negativeTailPerNode:negativeTail,weightedNegativeTraceUpper:exact.passed?0n:weighted,
    full:{rowError:full.row,margin,passed:exact.passed,steps:exact.steps,leadingDimension:exact.steps+1,reason:exact.reason??null}});
 }
 return {schema:'ATD-19-finite/v1',checks,scale:S,correctionScale:Q,T,K:input.K,rows,scope:'Full infinite kernel finite repair bounds. Alias subtraction precedes Schur. The remaining negative Fourier tail is bounded by the prime tail alone.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');process.stdout.write(serialize(run(JSON.parse(fs.readFileSync(__dirname+'/'+(process.argv[2]||'smoother12_K16384.json'),'utf8')))));}
