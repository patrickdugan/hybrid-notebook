"use strict";
function makeCompiler(){
 const ok=(b,m)=>{if(!b)throw Error(m)};
 const bit=i=>1n<<BigInt(i);
 const degree=x=>{let k=0;while(x){x&=x-1n;k++}return k};
 const maskList=x=>{const a=[];let i=0;while(x){if(x&1n)a.push(i);x>>=1n;i++}return a};
 const sort=a=>[...a].sort((a,b)=>a<b?-1:a>b?1:0);
 const serial=a=>sort(a).map(String);
 const from=a=>new Set(a.map(BigInt));
 const toggle=(a,x)=>{if(a.has(x))a.delete(x);else a.add(x)};
 function compile(n,d,graph,residual,budget={terms:4096,products:200000}){
  ok(Number.isInteger(n)&&Number.isInteger(d)&&d>=1&&n>=d&&n<=128&&graph.length===n-d,"dimensions");
  const lim=bit(d),ambient=bit(n),p=n-d;
  const stats={products:0,peakTerms:0,substitutionTerms:0};
  const fail=message=>{const e=Error(message);e.cap=true;throw e};
  function validate(a,l){ok(a instanceof Set&&[...a].every(x=>typeof x==="bigint"&&x>=0n&&x<l),"invalid ANF")}
  graph.forEach(a=>validate(a,lim));validate(residual,ambient);
  function check(a){stats.peakTerms=Math.max(stats.peakTerms,a.size);if(a.size>budget.terms)fail("term_cap");return a}
  function plus(a,b){const z=new Set(a);for(const x of b)toggle(z,x);return check(z)}
  function times(a,b){const z=new Set();for(const x of a)for(const y of b){if(++stats.products>budget.products)fail("product_cap");toggle(z,x|y);check(z)}return z}
  let reduced,full;
  try{
   const sub=[...graph,...Array.from({length:d},(_,i)=>new Set([bit(i)]))];let z=new Set();
   for(const m of sort(residual)){let t=new Set([0n]);for(const i of maskList(m))t=times(t,sub[i]);z=plus(z,t);stats.substitutionTerms++}
   reduced=z;
  }catch(e){if(e.cap)return {status:e.message,stage:"reduced",stats};throw e}
  const reducedStats={...stats};
  try{
   let f=new Set([0n]);
   for(let i=0;i<p;i++){
    const eq=plus(new Set([0n,bit(i)]),new Set([...graph[i]].map(x=>x<<BigInt(p))));
    f=times(f,eq);
   }
   full=times(f,residual);
  }catch(e){if(e.cap)return {status:"reduced_only",fullStatus:e.message,reduced:serial(reduced),reducedStats,stats};throw e}
  const metric=a=>({terms:a.size,degree:Math.max(0,...[...a].map(degree)),nonconstantTerms:[...a].filter(x=>x!==0n).length,phaseByArity:Object.fromEntries(Array.from({length:n},(_,i)=>[i+1,[...a].filter(x=>degree(x)===i+1).length]).filter(x=>x[1]))});
  const encoder=graph.reduce((z,f)=>z+f.size,0);
  return {status:"exact",reduced:serial(reduced),full:serial(full),residual:serial(residual),metrics:{reduced:metric(reduced),full:metric(full),lifted:metric(residual),encoderMonomialToggles:encoder},reducedStats,stats};
 }
 function evalPoly(a,x){let y=0;for(const t of a)if((t&x)===t)y^=1;return y}
 function encode(n,d,g,t){let x=t<<BigInt(n-d);for(let i=0;i<g.length;i++)if(evalPoly(g[i],t))x|=bit(i);return x}
 function iterations(N,k){return !k||k===N?0:Math.max(0,Math.round(Math.PI/(4*Math.asin(Math.sqrt(k/N)))-.5))}
 function exactGrover(N,active,marks,k){
  const A=new Set(active),G=new Set(marks),M=BigInt(A.size);
  let a=Array.from({length:N},(_,i)=>A.has(i)?1n:0n),den=M;
  for(let i=0;i<k;i++){
   for(const x of G)a[x]=-a[x];
   let s=0n;for(const x of A)s+=a[x];
   a=a.map((v,x)=>A.has(x)?2n*s-M*v:-M*v);den*=M*M;
   ok(a.reduce((z,x)=>z+x*x,0n)===den,"normalization");
  }
  const hit=marks.reduce((s,x)=>s+a[x]*a[x],0n);
  const expected=Math.sin((2*k+1)*Math.asin(Math.sqrt(marks.length/active.length)))**2;
  ok(Math.abs(Number(hit)/Number(den)-expected)<1e-11,"Grover analytical probability");
  return {a,den,hit,k,p:Number(hit)/Number(den)};
 }
 function verify(n,d,graph,g){
  const c=compile(n,d,graph,g);ok(c.status==="exact","small cap "+JSON.stringify(c));
  const r=from(c.reduced),f=from(c.full),N=2**n,M=2**d,encoded=Array.from({length:M},(_,i)=>Number(encode(n,d,graph,BigInt(i))));
  ok(new Set(encoded).size===M,"injective");
  const valid=new Set(encoded),marks=[],ambient=[];
  for(let t=0;t<M;t++){
   const x=encoded[t],v=evalPoly(g,BigInt(x));ok(v===evalPoly(r,BigInt(t)),"pullback mismatch");if(v)marks.push(t);
  }
  for(let x=0;x<N;x++){
   const v=Number(valid.has(x))&evalPoly(g,BigInt(x));ok(v===evalPoly(f,BigInt(x)),"full filter mismatch");if(v)ambient.push(x);
  }
  ok(ambient.length===marks.length,"mark count");
  const k=iterations(M,marks.length),h=iterations(N,marks.length);
  const reduced=exactGrover(M,Array.from({length:M},(_,i)=>i),marks,k);
  const lifted=exactGrover(N,encoded,marks.map(t=>encoded[t]),k);
  const full=exactGrover(N,Array.from({length:N},(_,i)=>i),ambient,h);
  ok(lifted.den===reduced.den&&lifted.hit===reduced.hit&&encoded.every((x,t)=>lifted.a[x]===reduced.a[t]),"lifted/reduced isometry");
  ok(lifted.a.every((v,x)=>valid.has(x)||v===0n),"leakage");
  const result=z=>({iterations:z.k,numerator:String(z.hit),denominator:String(z.den),success:z.p});
  return {n,d,graph:graph.map(serial),residual:serial(g),compiler:c,truthChecks:N+M,encoded,marks,full:{...result(full)},lifted:{...result(lifted)},reduced:{...result(reduced)}};
 }
 function campaign(){
  const out={schema:"ix21-nonlinear-graph-v1",scope:"Synthetic Boolean graph filters with explicit ANF residual predicates. No cryptographic inputs, hardware submission or speedup claim.",cases:[],caps:[],hardwareFixtures:[]};
  let seed=21061206;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
  // x0=t0*t1 XOR t2; x1=t1*t2 XOR t0.
  const graph=[from([3,4]),from([6,1])];
  // (x0 XOR x2*x3)(x1 XOR x3*x4) = x0*x1 + x0*x3*x4 + x1*x2*x3 + x2*x3*x4
  const g=from([3,25,14,28]);
  const fixture=verify(5,3,graph,g);
  ok(JSON.stringify(fixture.compiler.reduced)===JSON.stringify(["5"])&&fixture.marks.length===2,"structured simplification");
  out.hardwareFixtures.push({name:"quadratic_graph_two_mark",...fixture});out.cases.push(fixture);
  // Further cancellation: multiply the previous residual by (t1 XOR 1).
  const unique=new Set();for(const m of g){toggle(unique,m);toggle(unique,m|8n)}
  const single=verify(5,3,graph,unique);ok(single.marks.length===1,"unique fixture");
  out.hardwareFixtures.push({name:"quadratic_graph_single_mark",...single});out.cases.push(single);
  for(const p of [from([]),from([0])])out.cases.push(verify(5,3,graph,p));
  for(let i=0;i<72;i++){
   const d=3+rnd(4),p=1+rnd(3),n=d+p;
   const g=Array.from({length:p},()=>{const q=new Set();for(let j=0;j<1+rnd(5);j++){let m=0n;for(let k=0;k<1+rnd(2);k++)m|=bit(rnd(d));toggle(q,m)}return q});
   const h=new Set();for(let j=0;j<1+rnd(8);j++){let m=0n;for(let k=0;k<1+rnd(3);k++)m|=bit(rnd(n));toggle(h,m)}
   out.cases.push(verify(n,d,g,h));
  }
  // Algebraic support can explode: product of k disjoint sums (t_2i + t_2i+1).
  // No truth-table construction for these cap controls.
  for(const k of [4,8,10,12,16,24]){
   const graph=Array.from({length:k},(_,i)=>from([bit(2*i),bit(2*i+1)]));
   const res=from([bit(k)-1n]);
   const c=compile(3*k,2*k,graph,res,{terms:4096,products:200000});
   if(c.reduced)ok(c.reduced.length===2**k,"expansion size");else ok(k>=12,"unexpected cap");
   out.caps.push({k,n:3*k,d:2*k,expectedReducedTerms:String(bit(k)),status:c.status,fullStatus:c.fullStatus??null,stage:c.stage??null,reducedTerms:c.reduced?.length??null,stats:c.stats});
  }
  out.summary={instances:out.cases.length,truthChecks:out.cases.reduce((s,x)=>s+x.truthChecks,0),idealArms:3*out.cases.length,strictTermReductions:out.cases.filter(x=>x.compiler.metrics.reduced.terms<x.compiler.metrics.lifted.terms).length,termGrowth:out.cases.filter(x=>x.compiler.metrics.reduced.terms>x.compiler.metrics.lifted.terms).length,ties:out.cases.filter(x=>x.compiler.metrics.reduced.terms===x.compiler.metrics.lifted.terms).length,capControls:out.caps.length,hardwareFixtures:out.hardwareFixtures.map(x=>({name:x.name,marks:x.marks,fullMarks:x.marks.map(t=>x.encoded[t]),reducedANF:x.compiler.reduced,metrics:x.compiler.metrics,full:x.full,reduced:x.reduced}))};
  return out;
 }
 return {compile,verify,campaign};
}
module.exports={makeCompiler};
if(require.main===module){const fs=require("node:fs"),path=require("node:path");const r=makeCompiler().campaign();if(process.argv.includes("--check")&&JSON.stringify(r)!==JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,"results.json"),"utf8"))))throw Error("receipt mismatch");console.log(JSON.stringify(r.summary,null,2));}
