"use strict";
function makeStudy(){
 const ok=(p,m)=>{if(!p)throw Error(m)};
 const bit=i=>1n<<BigInt(i);
 const wt=x=>{let n=0;while(x){x&=x-1n;n++}return n};
 const par=x=>wt(x)&1;
 const indices=x=>{const a=[];for(let i=0;x;i++,x>>=1n)if(x&1n)a.push(i);return a};
 const sort=a=>[...a].sort((x,y)=>x<y?-1:x>y?1:0);
 const toggle=(s,x)=>{if(s.has(x))s.delete(x);else s.add(x)};
 const anf=a=>new Set(a.map(BigInt));
 const ev=(p,x)=>{let y=0;for(const m of p)if((m&x)===m)y^=1;return y};
 const ser=a=>Array.from(a,String);
 function reduce(n,rows){
  const a=rows.slice();let r=0,xors=0;const piv=[];
  for(let j=0;j<n;j++){
   let k=r;while(k<a.length&&!(a[k]&bit(j)))k++;
   if(k===a.length)continue;[a[k],a[r]]=[a[r],a[k]];
   for(let i=0;i<a.length;i++)if(i!==r&&(a[i]&bit(j))){a[i]^=a[r];xors++}
   piv.push(j);r++;
  }
  const free=Array.from({length:n},(_,i)=>i).filter(i=>!piv.includes(i));
  const kernel=free.map(j=>{let z=bit(j);for(let i=0;i<r;i++)if(a[i]&bit(j))z|=bit(piv[i]);return z});
  ok(kernel.every(x=>rows.every(y=>!par(x&y))),"nullspace");
  return {rank:r,rows:a.slice(0,r),piv,free,kernel,xors};
 }
 function complete(n,kernel){
  const rows=kernel.slice(),active=[];let rank=reduce(n,rows).rank;
  ok(rank===rows.length,"dependent kernel");
  let rankTests=0,xors=0;
  for(let i=0;i<n&&rank<n;i++){
   const rr=reduce(n,[...rows,bit(i)]);rankTests++;xors+=rr.xors;
   if(rr.rank>rank){rows.push(bit(i));active.push(bit(i));rank++}
  }
  ok(rank===n,"complement");
  return {active,rankTests,xors};
 }
 function quadraticKernel(n,p){
  const polar=Array(n).fill(0n),linear=[];
  for(const m of p){const w=wt(m);ok(w<=2,"quadratic only");if(w===2){const [i,j]=indices(m);polar[i]^=bit(j);polar[j]^=bit(i)}else if(w===1)linear.push(m)}
  const rad=reduce(n,polar),c=ev(p,0n),values=rad.kernel.map(v=>ev(p,v)^c);
  const a=values.indexOf(1),kernel=rad.kernel.flatMap((v,i)=>i===a?[]:[values[i]?v^rad.kernel[a]:v]);
  ok(kernel.every(v=>!polar.some(row=>par(row&v))&&ev(p,v)===c),"quadratic period basis");
  return {kernel,polarRank:rad.rank,radicalDimension:rad.kernel.length,radicalLinearNonzero:a>=0,rowXors:rad.xors};
 }
 function substitute(n,p,active){
  const forms=Array(n).fill(null).map(()=>new Set());
  for(let j=0;j<active.length;j++)for(const i of indices(active[j]))forms[i].add(bit(j));
  const out=new Set();let products=0;
  for(const m of p){let z=new Set([0n]);for(const i of indices(m)){const a=new Set();for(const u of z)for(const v of forms[i]){toggle(a,u|v);products++;}z=a}for(const u of z)toggle(out,u)}
  return {out,products};
 }
 function decode(z,basis){let x=0n;for(let i=0;i<basis.length;i++)if(z&bit(i))x^=basis[i];return x}
 function exhaustivePeriods(n,p){const N=2**n,values=Array.from({length:N},(_,x)=>ev(p,BigInt(x)));const out=[];for(let v=0;v<N;v++)if(values.every((w,x)=>w===values[x^v]))out.push(BigInt(v));return out}
 function grover(n,p,k){
  const N=2**n;let a=Array(N).fill(1n),den=BigInt(N);
  const good=Array.from({length:N},(_,x)=>ev(p,BigInt(x)));
  for(let j=0;j<k;j++){
   for(let x=0;x<N;x++)if(good[x])a[x]=-a[x];
   const s=a.reduce((v,x)=>v+x,0n);
   a=a.map(x=>2n*s-BigInt(N)*x);den*=BigInt(N)**2n;
   ok(a.reduce((s,x)=>s+x*x,0n)===den,"normalization");
  }
  return {a,den,marks:good.reduce((a,b)=>a+b,0)};
 }
 function verify(n,p,source){
  const deg=Math.max(0,...[...p].map(wt)),support=[...p].reduce((a,b)=>a|b,0n);
  let kinfo,method;
  if(deg<=2){kinfo=quadraticKernel(n,p);method="quadratic_exact"}
  else{kinfo={kernel:Array.from({length:n},(_,i)=>bit(i)).filter(x=>!(x&support))};method="syntactic_only"}
  const {active,rankTests,xors}=complete(n,kinfo.kernel),d=active.length,basis=[...active,...kinfo.kernel];
  const q=substitute(n,p,active),N=2**n,M=2**d,K=2**(n-d);
  const periods=exhaustivePeriods(n,p),all=new Set(periods.map(String));
  ok(kinfo.kernel.every(x=>all.has(String(x))),"false period");
  if(deg<=2)ok(periods.length===K,"incomplete quadratic period basis");
  const image=new Set();
  for(let i=0;i<N;i++){
   const t=decode(BigInt(i),basis);
   ok(!image.has(String(t)),"noninjective");image.add(String(t));
   ok(ev(p,t)===ev(q.out,BigInt(i%M)),"quotient Boolean identity");
  }
  let probabilityChecks=0;
  for(const k of [0,1,2,3]){
   const a=grover(n,p,k),b=grover(d,q.out,k);
   ok(a.marks===K*b.marks,"mark count");
   for(let i=0;i<N;i++){
    const x=Number(decode(BigInt(i),basis)),z=i%M;
    // Full amplitude probability equals reduced probability divided by K.
    ok(a.a[x]**2n*b.den*BigInt(K)===b.a[z]**2n*a.den,"factorized Grover law");
    probabilityChecks++;
   }
  }
  return {source,n,degree:deg,syntacticVariables:wt(support),activeDimension:d,exactDiagnosticDimension:n-Math.log2(periods.length),method,kernel:ser(kinfo.kernel),active:ser(active),polarRank:kinfo.polarRank??null,radicalLinearNonzero:kinfo.radicalLinearNonzero??null,terms:p.size,quotientTerms:q.out.size,quotient:ser(sort(q.out)),rankTests,rowXors:(kinfo.rowXors??0)+xors,substitutionProducts:q.products,truthChecks:N,probabilityChecks};
 }
 function formFamily(n,forms,kind,seed){
  const rr=reduce(n,forms),co=complete(n,rr.kernel);
  const basis=[...co.active,...rr.kernel],d=co.active.length;
  ok(d===rr.rank&&rr.kernel.length+d===n,"rank dimensions");
  const quotientForms=forms.map(a=>co.active.reduce((m,v,i)=>par(a&v)?m|bit(i):m,0n));
  ok(forms.every(a=>rr.kernel.every(v=>!par(a&v))),"linear invariance");
  let s=seed>>>0;const rng=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return BigInt(s)};
  const randBits=k=>{let r=0n;for(let i=0;i<k;i+=32)r|=rng()<<BigInt(i);return r&(bit(k)-1n)};
  let checks=0;
  for(let j=0;j<128;j++){
   const z=randBits(d),w=randBits(n-d),x=decode(z|(w<<BigInt(d)),basis);
   ok(forms.every((a,i)=>par(a&x)===par(quotientForms[i]&z)),"linear form quotient");
   checks+=forms.length;
  }
  return {kind,n,linearForms:forms.length,rank:rr.rank,activeDimension:d,spectatorDimension:n-d,linearFormChecks:checks,rowXors:rr.xors+co.xors,rankTests:co.rankTests,quotientForms:ser(quotientForms),kernel:ser(rr.kernel),active:ser(co.active)};
 }
 function campaign(input){
  const r={schema:"ix23-linear-quotient-v1",scope:"Known synthetic Boolean predicates and explicit GF(2) coordinate maps; ideal CPU only",prior:[],quadratic:[],forms:[],controls:[]};
  for(let i=0;i<input.cases.length;i++){const x=input.cases[i];r.prior.push(verify(x.d,anf(x.compiler.reduced),i))}
  let seed=23061206;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
  for(let n=1;n<=7;n++){
   const terms=[0n,...Array.from({length:n},(_,i)=>bit(i))];
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)terms.push(bit(i)|bit(j));
   const count=n<=3?2**terms.length:48;
   for(let i=0;i<count;i++){const p=new Set(terms.filter((_,j)=>n<=3?((i>>j)&1):rng(2)));r.quadratic.push(verify(n,p,`q${n}:${i}`))}
  }
  for(const [name,n,terms] of [["all-variables parity",6,[1,2,4,8,16,32]],["quadratic hidden spectators",6,[9,17,33,10,18,34,12,20,36]],["constant",4,[0]],["cubic certificate conservative",6,[7,11,19,35]],["linear phase sign is not a period",3,[1]]])r.controls.push({name,...verify(n,anf(terms),name)});
  for(const k of [4,8,16,24,32,64]){
   const forms=Array.from({length:k},(_,i)=>bit(2*i)|bit(2*i+1));
   const x=formFamily(2*k,forms,"disjoint-sum product",seed+k);
   ok(x.rank===k&&x.quotientForms.every((f,i)=>f===String(bit(i))),"pair coordinate transform");
   r.forms.push({...x,k,expandedTerms:String(bit(k)),dagNodes:3*k+1,quotientPredicate:"AND of k independent bits; exactly one active marked label; trivially solvable classically"});
  }
  for(const n of [8,16,32,64,128]){
   const k=n/2,forms=Array.from({length:k},(_,i)=>bit(i)|bit(k+i));
   const extra=Array.from({length:k},(_,i)=>forms[i]^forms[(i+1)%k]);
   const z=formFamily(n,[...forms,...extra],"dependent linear form network",seed+n);
   ok(z.rank===k,"dependent forms rank");r.forms.push(z);
  }
  const cases=[...r.prior,...r.quadratic,...r.controls];
  r.summary={priorCases:r.prior.length,quadraticCases:r.quadratic.length,controls:r.controls.length,truthChecks:cases.reduce((a,b)=>a+b.truthChecks,0),probabilityChecks:cases.reduce((a,b)=>a+b.probabilityChecks,0),priorWithSpectators:r.prior.filter(x=>x.activeDimension<x.n).length,priorBeyondSyntactic:r.prior.filter(x=>x.activeDimension<x.syntacticVariables).length,priorQuadraticExact:r.prior.filter(x=>x.method==="quadratic_exact").length,priorConservativeGap:r.prior.filter(x=>x.activeDimension>x.exactDiagnosticDimension).length,linearFormChecks:r.forms.reduce((a,b)=>a+b.linearFormChecks,0),largestStress:r.forms.filter(x=>x.kind==="disjoint-sum product").at(-1)};
  return r;
 }
 return {campaign};
}
const fs=require("node:fs"),path=require("node:path");const load=p=>JSON.parse(fs.readFileSync(path.join(__dirname,p),"utf8"));const r=makeStudy().campaign(load("../ix21_nonlinear_notebook/results.json"));if(process.argv.includes("--check")&&JSON.stringify(r)!==JSON.stringify(load("results.json")))throw Error("receipt mismatch");console.log(JSON.stringify(r.summary,null,2));
