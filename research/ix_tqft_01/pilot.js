function run(){
"use strict";
const algebras=[
{id:"split-Q2-w1-2",m:[[1,0,0,1],[0,1,1,0]],d:[[3,1],[1,3],[1,3],[3,1]],de:3,eps:[3,-1],dn:1,en:3},
{id:"dual-numbers-Q",m:[[1,0,0,0],[0,1,1,0]],d:[[0,0],[1,0],[1,0],[0,1]],de:0,eps:[0,1],dn:2,en:1}];
const R=[[0,0,0,1],[1,0,0,0]],bits=[0,1],pow=n=>1n<<BigInt(n),abs=n=>n<0n?-n:n;
const dy=(n,e=0)=>{while(e>0&&n%2n===0n){n/=2n;e--}return [n,e]};
const add=(a,b)=>{const e=Math.max(a[1],b[1]);return dy(a[0]*pow(e-a[1])+b[0]*pow(e-b[1]),e)};
const sub=(a,b)=>add(a,[-b[0],b[1]]),mag=a=>[abs(a[0]),a[1]],eq=(a,b)=>sub(a,b)[0]===0n,le=(a,b)=>sub(a,b)[0]<=0n;
const show=a=>`${a[0]}/${pow(a[1])}`,num=a=>Number(a[0])/Number(pow(a[1]));
let assertions=0;const ok=(test,msg)=>{assertions++;if(!test)throw Error(msg)};
const sum=f=>f(0)+f(1),kr=(x,y)=>+(x===y);
function identities(A){
 const before=assertions,M=(a,b,c)=>A.m[c][a+2*b],D=(a,b,c)=>A.d[b+2*c][a];
 for(const a of bits)for(const b of bits){
  ok(M(0,a,b)===kr(a,b)&&M(a,0,b)===kr(a,b),"unit");
  ok(sum(t=>A.eps[t]*D(a,t,b))===2**A.de*kr(a,b)&&sum(t=>D(a,b,t)*A.eps[t])===2**A.de*kr(a,b),"counit");
  for(const c of bits){
   ok(M(a,b,c)===M(b,a,c),"commutativity");
   ok(D(a,b,c)===D(a,c,b),"cocommutativity");
   for(const j of bits){
    ok(sum(t=>M(a,b,t)*M(t,c,j))===sum(t=>M(b,c,t)*M(a,t,j)),"associativity");
    ok(sum(t=>D(a,t,j)*D(t,b,c))===sum(t=>D(a,b,t)*D(t,c,j)),"coassociativity");
    const f=sum(t=>M(a,b,t)*D(t,c,j));
    ok(f===sum(t=>D(b,t,j)*M(a,t,c))&&f===sum(t=>D(a,c,t)*M(t,b,j)),"Frobenius");
   }
  }
 }
 const l1=M=>Math.max(...M[0].map((_,j)=>M.reduce((s,r)=>s+Math.abs(r[j]),0)));
 ok(l1(A.m)===1&&l1(A.d)===A.dn*2**A.de&&l1(R)===1&&Math.max(...A.eps.map(Math.abs))===A.en,"norm bounds");
 const P=A.m.map((row,i)=>row.map((v,j)=>16*v+R[i][j])),PM=(a,b,c)=>P[c][a+2*b];
 ok(bits.some(c=>sum(t=>PM(0,0,t)*PM(t,1,c))!==sum(t=>PM(0,1,t)*PM(0,t,c))),"perturbation breaks associativity");
 return assertions-before;
}
function rng(seed){let x=seed>>>0;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%n}}
function trace(g,seed){
 const r=rng(seed);let w=1,s=0,m=0;const ops=[];
 while(s<g||m<g){
  const split=s<g&&(w===1||(w<5&&r(2)===0));
  if(split){ops.push(["s",r(w)]);s++;w++}
  else{let i=r(w),j=r(w-1);if(j>=i)j++;if(i>j)[i,j]=[j,i];ops.push(["m",i,j]);m++;w--}
 }return ops;
}
function inspect(ops){
 let w=1,g=0,peak=1;
 for(const op of ops){const [t,i,j]=op;
  if(!Number.isInteger(i)||i<0||i>=w)throw Error("invalid wire");
  if(t==="s"&&op.length===2)w++;
  else if(t==="m"&&op.length===3&&Number.isInteger(j)&&i<j&&j<w){w--;g++}
  else throw Error("invalid operation");
  if(w>5)throw Error("width cap");peak=Math.max(peak,w);
 }if(w!==1)throw Error("unclosed");return {g,peak};
}
function rejects(ops){try{inspect(ops);return false}catch{return true}}
ok(rejects([["m",0,1]])&&rejects([["s",0]])&&rejects([["s",1]])&&rejects([["s",0],["m",1,0]]),"malformed diagrams");
// Low-index wire = low bit. Split replaces a wire with two adjacent ones;
// merge replaces the first selected wire and deletes the second.
function apply(v,w,op,M){
 const [t,i,j]=op,split=t==="s",out=Array(1<<(w+(split?1:-1))).fill(0n);let work=0;
 for(let x=0;x<v.length;x++){
  if(v[x]===0n)continue;
  const col=split?((x>>i)&1):(((x>>i)&1)+2*((x>>j)&1));
  for(let z=0;z<M.length;z++){const a=M[z][col];if(a===0)continue;
   let y=0,k=0;
   for(let h=0;h<w;h++){if(!split&&h===j)continue;if(h===i){y|=z<<k;k+=split?2:1}else{y|=((x>>h)&1)<<k;k++}}
   out[y]+=v[x]*BigInt(a);work++;
  }
 }return {v:out,work};
}
function scalar(A,v,e){return dy(v[0]*BigInt(A.eps[0])+v[1]*BigInt(A.eps[1]),e)}
function evalTrace(A,ops,k=null,derivative=false){
 let v=[1n,0n],d=[0n,0n],e=0,w=1,work=0;
 for(const op of ops){const split=op[0]==="s",M=split?A.d:k===null?A.m:A.m.map((row,i)=>row.map((a,j)=>a*2**k+R[i][j]));
  if(derivative){const p=apply(d,w,op,M);work+=p.work;d=p.v;
   if(!split){const q=apply(v,w,op,R);work+=q.work;d=d.map((a,i)=>a+q.v[i])}}
  const p=apply(v,w,op,M);v=p.v;work+=p.work;e+=split?A.de:k===null?0:k;w+=split?1:-1;
 }return {value:scalar(A,v,e),derivative:scalar(A,d,e),work};
}
function oracle(A,g){
 // Split idempotent trace weights 1,2. Dual-number H(1)=2x, H(x)=0.
 if(A.id==="dual-numbers-Q")return dy(g===1?2n:0n);
 return g===0?dy(3n):dy(pow(g-1)+1n,g-1);
}
function bound(A,g,k){if(g===0)return dy(0n);const q=pow(k),G=BigInt(g);return dy(BigInt(A.en)*BigInt(A.dn)**G*((q+1n)**G-q**G-G*q**(G-1n)),k*g)}
const roots=[],genusMax=6,n=32;
for(let g=0;g<=genusMax;g++)for(let i=0;i<n;i++){
 const seed=(0x13579bdf+g*100003+i*27183)>>>0,ops=trace(g,seed);ok(inspect(ops).g===g,"generated genus");roots.push({g,seed,ops});
}
const queries=[...roots,...roots],summaries=[];
for(const A of algebras){
 const localChecks=identities(A),literal=new Map(),topo=new Map(),fingerprint=JSON.stringify([A.id,A.m,A.d,A.de,A.eps]);
 let uncachedWork=0,literalWork=0,topoWork=0,literalHits=0,topoHits=0,peak=1,canonicalizeSteps=0;
 for(const q of queries){
  const {g,peak:p}=inspect(q.ops);peak=Math.max(peak,p);canonicalizeSteps+=q.ops.length;
  const fresh=evalTrace(A,q.ops);uncachedWork+=fresh.work;const exact=oracle(A,g);ok(eq(fresh.value,exact),"closed form");
  const lk=JSON.stringify([fingerprint,q.ops]),tk=JSON.stringify([fingerprint,"connected-closed-oriented",g]);
  if(literal.has(lk))literalHits++;else{literal.set(lk,fresh.value);literalWork+=fresh.work}
  if(topo.has(tk))topoHits++;else{topo.set(tk,fresh.value);topoWork+=fresh.work}
  ok(eq(literal.get(lk),exact)&&eq(topo.get(tk),exact),"cache identity");
 }
 const perturbations=[];
 for(const k of [4,6]){
  let tighter=0,equal=0,worse=0,nonzero=0,maxBase=0,maxResidual=0,maxRatio=0,derivativeWork=0,perturbedWork=0;
  const firstByGenus=new Map();let collision=null;
  for(const q of roots){
   const {g,ops}=q,base=evalTrace(A,ops,null,true),pertRun=evalTrace(A,ops,k),pert=pertRun.value;derivativeWork+=base.work;perturbedWork+=pertRun.work;
   const correction=dy(base.derivative[0],base.derivative[1]+k),baseError=mag(sub(pert,base.value)),err=mag(sub(pert,add(base.value,correction))),B=bound(A,g,k);
   ok(le(err,B),"second order envelope");
   if(baseError[0]!==0n)nonzero++;
   if(le(err,baseError)&&!eq(err,baseError))tighter++;else if(eq(err,baseError))equal++;else worse++;
   maxBase=Math.max(maxBase,num(baseError));maxResidual=Math.max(maxResidual,num(err));if(B[0]!==0n)maxRatio=Math.max(maxRatio,num(err)/num(B));
   if(firstByGenus.has(g)){const p=firstByGenus.get(g);if(!collision&&!eq(p.value,pert))collision={genus:g,seed_a:p.seed,seed_b:q.seed,ops_a:p.ops,ops_b:ops,value_a:show(p.value),value_b:show(pert),gap:show(mag(sub(p.value,pert)))}}else firstByGenus.set(g,{seed:q.seed,ops,value:pert});
  }
  ok(collision!==null,"perturbed topology false-hit control");
  perturbations.push({delta:show(dy(1n,k)),cases:roots.length,bound_passes:roots.length,base_nonzero:nonzero,first_order_improved:tighter,first_order_equal:equal,first_order_worse:worse,max_base_error:maxBase,max_first_order_error:maxResidual,max_bound_fraction:maxRatio,derivative_kernel_work:derivativeWork,direct_perturbed_kernel_work:perturbedWork,collision});
 }
 summaries.push({algebra:A.id,local_identity_assertions:localChecks,queries:queries.length,distinct_literal:literal.size,distinct_topology:topo.size,literal_hits:literalHits,topology_hits:topoHits,uncached_work:uncachedWork,literal_cache_work:literalWork,topology_cache_work:topoWork,canonicalizer_wire_steps:canonicalizeSteps,peak_active_wires:peak,peak_tensor_entries:2**peak,direct_formula_queries:queries.length,perturbations});
}
return {experiment:"IX-TQFT-01",status:"EXACT_RESTRICTED_PILOT",seed_rule:"0x13579bdf + genus*100003 + root*27183; xorshift32",genera:[0,1,2,3,4,5,6],roots_per_genus:n,passes:2,algebras:summaries,assertions,work_unit:"nonzero scalar multiply-adds in local tensor kernels; excludes key creation, bookkeeping, final scalar, BigInt bit complexity and storage overhead"};
}

console.log(JSON.stringify(run(), null, 2));
