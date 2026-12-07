"use strict";

function makeIX16(){
 const ok=(x,m)=>{if(!x)throw Error(m)};
 function parity(x){let p=0;while(x){x&=x-1;p^=1}return p}
 function fwht(a){a=a.slice();for(let s=1;s<a.length;s*=2)for(let j=0;j<a.length;j+=2*s)for(let i=j;i<j+s;i++){const u=a[i],v=a[i+s];a[i]=u+v;a[i+s]=u-v}return a}
 function partitionScore(n,M,labels){
  const N=2**n,parts=Array.from({length:M},()=>Array(N).fill(0));for(let x=0;x<N;x++)parts[labels[x]][x]=1;
  let S=0,used=0;for(const a of parts){const size=a.reduce((x,y)=>x+y,0);if(size){used++;const f=fwht(a);ok(f.reduce((x,y)=>x+y*y,0)===N*size,"Parseval");S+=f.reduce((x,y)=>x+Math.abs(y),0)}}
  ok(S*S<=used*N**3,"communication bound");
  return {S,used,successNumerator:N*N+S,successDenominator:2*N*N};
 }
 function rowReduce(n,eq){
  const rows=eq.map(([mask,rhs])=>({mask,rhs}));let k=0,xors=0;const piv=[];
  for(let j=0;j<n;j++){
   let i=k;while(i<rows.length&&!(rows[i].mask&(1<<j)))i++;
   if(i===rows.length)continue;[rows[i],rows[k]]=[rows[k],rows[i]];
   for(let i=0;i<rows.length;i++)if(i!==k&&(rows[i].mask&(1<<j))){rows[i].mask^=rows[k].mask;rows[i].rhs^=rows[k].rhs;xors++}
   piv.push(j);k++;
  }
  if(rows.some(r=>r.mask===0&&r.rhs))return {inconsistent:true,rank:k,xors};
  const free=Array.from({length:n},(_,i)=>i).filter(i=>!piv.includes(i)),rref=rows.slice(0,k).map((r,i)=>({pivot:piv[i],...r}));
  return {inconsistent:false,rank:k,free,rref,xors};
 }
 function decode(c,t){
  let x=0;for(let i=0;i<c.free.length;i++)x|=((t>>i)&1)<<c.free[i];
  for(const r of c.rref)x|=(r.rhs^parity(x&r.mask))<<r.pivot;
  return x;
 }
 function checkMap(n,eq,c){
  const actual=Array.from({length:2**n},(_,x)=>x).filter(x=>eq.every(([mask,rhs])=>parity(mask&x)===rhs));
  if(c.inconsistent){ok(!actual.length,"false inconsistency");return []}
  const map=Array.from({length:2**c.free.length},(_,t)=>decode(c,t));
  ok(new Set(map).size===map.length&&map.length===actual.length&&map.every(x=>actual.includes(x)),"affine mapping");
  return map;
 }
 function optimal(N,t){
  if(t===0||t===N)return 0;
  return Math.max(0,Math.round(Math.PI/(4*Math.asin(Math.sqrt(t/N)))-.5));
 }
 function state(n,active,marked,k){
  const N=2**n,M=active.length;ok(M>0&&Number.isInteger(Math.log2(M)),"active size");
  const allowed=new Set(active),marks=new Set(marked);ok(marked.every(x=>allowed.has(x)),"mark outside support");
  let a=Array.from({length:N},(_,i)=>allowed.has(i)?1n:0n);
  let den=BigInt(M);
  for(let j=0;j<k;j++){
   for(const i of marks)a[i]=-a[i];
   const s=active.reduce((v,i)=>v+a[i],0n);
   a=a.map((v,i)=>allowed.has(i)?2n*s-BigInt(M)*v:-BigInt(M)*v);
   den*=BigInt(M)**2n;
   ok(a.reduce((s,x)=>s+x*x,0n)===den,"norm");
  }
  const num=marked.reduce((s,i)=>s+a[i]*a[i],0n);
  const expected=Math.sin((2*k+1)*Math.asin(Math.sqrt(marked.length/M)))**2;
  ok(Math.abs(Number(num)/Number(den)-expected)<1e-12,"Grover formula");
  return {a,num,den,p:Number(num)/Number(den),k};
 }
 function summary(z){return {iterations:z.k,markedMassNumerator:String(z.num),denominator:String(z.den),idealSuccess:z.p}}
 function classicalBudget(N,t){
  if(!t)return null;
  let fail=1;for(let k=0;k<=N;k++){if(fail<=1/3)return k;fail*=Math.max(0,N-t-k)/(N-k)}
  throw Error("classical budget");
 }
 function instance(n,eq,labels,oracleSeed){
  const c=rowReduce(n,eq),map=checkMap(n,eq,c);ok(!c.inconsistent,"unexpected inconsistent");
  const N=2**n,M=map.length,d=c.free.length;ok(new Set(labels).size===labels.length&&labels.every(t=>t>=0&&t<M),"labels");
  let rng=oracleSeed>>>0;const table=Array.from({length:N},()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return (rng>>>29)&1});
  const labelSet=new Set(labels);map.forEach((x,t)=>table[x]=Number(labelSet.has(t)));
  const fullMarks=Array.from({length:N},(_,i)=>i).filter(i=>table[i]&&eq.every(([mask,rhs])=>parity(mask&i)===rhs));
  ok(fullMarks.length===labels.length&&labels.every(t=>fullMarks.includes(map[t])),"full vs reduced marks");
  const k=optimal(N,labels.length),h=optimal(M,labels.length);
  const full=state(n,Array.from({length:N},(_,i)=>i),fullMarks,k);
  const lift=state(n,map,fullMarks,h),reduced=state(d,Array.from({length:M},(_,i)=>i),labels,h);
  ok(lift.den===reduced.den&&lift.num===reduced.num&&map.every((x,i)=>lift.a[x]===reduced.a[i]),"isometry disagreement");
  ok(lift.a.every((v,x)=>map.includes(x)||v===0n),"leakage");
  return {n,d,rank:c.rank,eq,rref:c.rref,free:c.free,rowXors:c.xors,originalSize:N,reducedSize:M,marks:labels.length,markedLabels:labels,markedFull:fullMarks,oracleSeed,explicitOracleTable:table,full:summary(full),lifted:summary(lift),reduced:summary(reduced),classicalFullTwoThirds:classicalBudget(N,labels.length),classicalReducedTwoThirds:classicalBudget(M,labels.length)};
 }
 function residual(c,rows,scale){
  const R=c.reduce((s,x)=>s+Math.abs(x),0),D=rows[0].length,B=8;
  ok(R>0&&rows.length===c.length&&rows.every(x=>x.length===D&&x.every(y=>Math.abs(y)<=B)),"residual parameters");
  const direct=c.reduce((s,x,i)=>s+x*rows[i].reduce((a,b)=>a+b,0),0);
  // Weighted preparation chooses j with |c_j|/R and then one of D samples.
  // Flag probability is (B+sgn(c_j)*value)/(2B).
  const flag=c.reduce((s,x,i)=>s+Math.abs(x)*rows[i].reduce((a,b)=>a+B+Math.sign(x)*b,0),0);
  const den=2*B*D*R;
  ok(2*flag-den===2*direct,"signed flag encoding");
  return {coefficients:c,rows,scale,normalizationNumerator:R,normalizationDenominator:scale,directResidualNumerator:direct,directResidualDenominator:B*D*scale,flagNumerator:flag,flagDenominator:den};
 }
 function campaign(){
  const r={schema:"ix16-notebook-hybrid-v1",scope:"Information-interface theorems; synthetic affine-constrained Boolean search; ideal CPU simulation. No cryptographic inputs or hardware submission.",lowerBound:[],residual:[],search:[],filterControls:[],hardwareFixtures:[]};
  let seed=16061206;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
  let partitions=0,orthogonalityChecks=0;
  for(let n=1;n<=8;n++){
   const N=2**n;
   for(let x=0;x<N;x++){const a=Array.from({length:N},(_,y)=>parity(x&y)?-1:1),f=fwht(a);ok(f.every((z,y)=>z===(x===y?N:0)),"Hadamard orthogonality");orthogonalityChecks+=N}
   const cases=n<=3?[1,2,3]:[1,2,4,8,Math.min(N,16)];
   for(const M of cases){
    let checks=0,best=0;
    if(n<=3){for(let k=0;k<M**N;k++){let z=k;const labels=Array.from({length:N},()=>{const a=z%M;z=Math.floor(z/M);return a});const p=partitionScore(n,M,labels);best=Math.max(best,p.S);checks++}}
    else{for(let k=0;k<24;k++){const labels=Array.from({length:N},()=>rnd(M));const p=partitionScore(n,M,labels);best=Math.max(best,p.S);checks++}}
    partitions+=checks;r.lowerBound.push({n,M,checks,bestUniformSuccessNumerator:N*N+best,bestUniformSuccessDenominator:2*N*N});
   }
  }
  for(let i=0;i<64;i++){
   const c=Array.from({length:1+rnd(7)},()=>rnd(17)-8);if(c.every(x=>!x))c[0]=1;
   const rows=c.map(()=>Array.from({length:8},()=>rnd(17)-8));
   r.residual.push(residual(c,rows,16));
  }
  r.residual.push(residual([64,-64],[[8,8,8,8],[8,8,8,8]],1));
  // A coupling with disagreement probability gamma: conditional signed correction.
  for(let m=2;m<=10;m++){
   const N=2**m,D=1<<(Math.floor(m/2)),signs=Array.from({length:D},(_,i)=>i===D-1?-1:1);
   const direct=signs.reduce((a,b)=>a+b,0);
   ok(Math.abs(direct)<=D,"coupling bound");
   r.filterControls.push({kind:"coupled residual",N,disagreements:D,differenceNumerator:direct,differenceDenominator:N,conditionalMeanNumerator:direct,conditionalMeanDenominator:D,normalization:[D,N]});
  }
  for(const n of [4,6,8,10]){
   for(const rank of [...new Set([1,Math.floor(n/2),n-2])]){
    let eq=[],rhsSeed=rnd(2**n);
    while(rowReduce(n,eq).rank<rank){const mask=1+rnd(2**n-1),z=[...eq,[mask,parity(mask&rhsSeed)]];if(rowReduce(n,z).rank>rowReduce(n,eq).rank)eq=z}
    // One redundant equation must not change the affine dimension.
    eq.push(eq[0].slice());const c=rowReduce(n,eq),M=2**c.free.length;
    for(const count of [1,Math.min(3,M)]){
     const labels=[];while(labels.length<count){const t=rnd(M);if(!labels.includes(t))labels.push(t)}
     r.search.push(instance(n,eq,labels,rnd(2**30)));
    }
   }
  }
  const eq=[[21,1],[26,0]],c=rowReduce(5,eq),M=2**c.free.length;
  for(const [name,labels] of [["single",[5]],["double",[1,6]],["zero",[]],["all",Array.from({length:M},(_,i)=>i)]]){
   const x=instance(5,eq,labels,123456);r.hardwareFixtures.push({name,...x});r.search.push(x);
  }
  const bad=[[1,0],[1,1]],bc=rowReduce(3,bad);ok(bc.inconsistent&&checkMap(3,bad,bc).length===0,"inconsistent filter");
  r.filterControls.push({kind:"inconsistent affine constraint",n:3,eq:bad,detected:true});
  for(const n of [4,8,12,16]){
   const N=2**n;
   // Delete the single marked point from the uniform preparation. The TV distance is 1/N.
   r.filterControls.push({kind:"approximate support loses unique solution",n,total:N,excluded:1,totalVariation:[1,N],originalMarkedProbability:[1,N],filteredMarkedProbability:0});
  }
  r.summary={partitionChecks:partitions,orthogonalityChecks,residualChecks:r.residual.length,searchInstances:r.search.length,idealArms:3*r.search.length,affineEmbeddingChecks:r.search.length,filterControls:r.filterControls.length,hardwareFixtures:r.hardwareFixtures.map(x=>({name:x.name,n:x.n,d:x.d,markedLabels:x.markedLabels,markedFull:x.markedFull,fullIterations:x.full.iterations,fullIdealSuccess:x.full.idealSuccess,reducedIterations:x.reduced.iterations,reducedIdealSuccess:x.reduced.idealSuccess,classicalFullTwoThirds:x.classicalFullTwoThirds,classicalReducedTwoThirds:x.classicalReducedTwoThirds}))};
  return r;
 }
 return {campaign,rowReduce,decode};
}

module.exports={makeIX16};
if(require.main===module){const fs=require("node:fs"),path=require("node:path");const r=makeIX16().campaign();if(process.argv.includes("--check")){const old=JSON.parse(fs.readFileSync(path.join(__dirname,"results.json"),"utf8"));if(JSON.stringify(old)!==JSON.stringify(r))throw Error("receipt mismatch");}console.log(JSON.stringify(r.summary,null,2));}
