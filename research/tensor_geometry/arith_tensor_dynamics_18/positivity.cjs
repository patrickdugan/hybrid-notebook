'use strict';
// ATD-18: finite periodic positivity repairs and exact sample leading-section tests.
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
  if(a>b)throw Error('unordered sample');
  t.push(c);e.push(max(c-lo,hi-c));
 }
 const p=[0n];for(let j=1;j<n;j++)p.push(p.at(-1)+e[j]);
 let row=0n;for(let j=0;j<n;j++)row=max(row,e[0]+p[j]+p[n-1-j]);
 return {t,row};
}
function run(input,pad){
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 ck(input.schema==='ATD-18-smoother/v1'&&pad.schema==='ATD-18-padding/v1'&&pad.start===1537,'input contracts');
 const S=BigInt(input.scale),Q=10n**20n,all=input.periodic.concat(pad.extra),rows=[];
 for(const [stride,bits] of [[8,1536],[4,1536],[2,2560],[1,4608]]){
  const N=1536/stride,n=N+1,{t,row}=centers(all,stride,n,S,Q),attempts=[];
  let cert=null,chosen=null;
  for(const correction of [0n,100000n,10000000n,100000000n,10000000000n,1000000000000n]){
   const a=t.slice();a[0]+=correction-row;
   const z=schur(a,bits,false);
   attempts.push({correction,passed:z.passed,steps:z.steps,reason:z.reason??null,strictOutside:z.strictOutside??null});
   if(z.passed){cert=z;chosen=correction;break;}
  }
  ck(cert!==null,'finite periodic shifted positivity');
  // Full infinite smoothed kernel: row error includes the unevaluated tail.
  const trueGrid=centers(input.B,stride,N+1,S,Q),a=trueGrid.t.slice(),margin=1000000n;
  a[0]-=trueGrid.row+margin;
  const exact=schur(a,bits,false);
  ck(a[0]>0n,'positive initial diagonal');
  // Padded periodic extension is valid as a finite periodic kernel, but
  // its outer lags need not equal the target arithmetic kernel.
  const padded=centers(all,stride,n+10,S,Q),pc=100000000000n,pa=padded.t.slice();
  pa[0]+=pc-padded.row;const z=schur(pa,bits,false);
  rows.push({stride,meshDenominator:128/stride,periodicDimension:n,rowError:row,correction:chosen,attempts,certificate:cert,
    fullGrid:{dimension:N+1,rowError:trueGrid.row,margin,passed:exact.passed,certifiedLeadingDimension:exact.steps+1,reason:exact.reason??null,steps:exact.steps},
    paddingControl:{dimension:n+10,correction:pc,rowError:padded.row,passed:z.passed,steps:z.steps,reason:z.reason??null,strictOutside:z.strictOutside??null}});
 }
 return {schema:'ATD-18-positivity/v1',checks,scale:Q,rows,scope:'Certified diagonal repairs of the truncated periodic sample sections; separate strict-margin attempts on full infinite smoothed and padded periodic sample sections.'};
}
const serialize=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs'),read=p=>JSON.parse(fs.readFileSync(__dirname+'/'+p,'utf8'));process.stdout.write(serialize(run(read('smoother.json'),read('padding.json'))));}
