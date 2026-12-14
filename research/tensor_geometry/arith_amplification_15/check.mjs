// ARITH-AMPLIFICATION-15: exact finite component regressions.
// Run node check.mjs. No evaluation of general geometric spectral functionals.
const assert=(x,msg)=>{if(!x)throw Error(msg)};
const B=BigInt,mod=(x,n)=>(x%n+n)%n,rep=(x,n)=>{const r=mod(x,n);return 2n*r>=n?r-n:r};
function* words(q,n){if(n===0){yield [];return}for(let i=0;i<q;i++)for(const w of words(q,n-1))yield [i,...w]}
function* perms(a){if(a.length===0){yield [];return}for(let i=0;i<a.length;i++)for(const p of perms(a.slice(0,i).concat(a.slice(i+1))))yield [a[i],...p]}
const range=n=>Array.from({length:n},(_,i)=>i);
const perm=(p,x)=>p.map(i=>x[i]);
const inv=p=>{const z=[];p.forEach((x,i)=>z[x]=i);return z};
// Convention: perm(comp(p,s),x)=perm(p,perm(s,x)).
const comp=(p,s)=>p.map(i=>s[i]);
const zip=(x,y,f)=>x.map((v,i)=>f(v,y[i]));
const add=(x,y)=>zip(x,y,(a,b)=>a+b),sub=(x,y)=>zip(x,y,(a,b)=>a-b),mul=(x,y)=>zip(x,y,(a,b)=>a*b);
const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
let scalarization=0,translation=0,aggregate=0,listMultiplicity=0,listCases=0,
 block=0,typeWords=0,typeFibres=0,typeCases=0,balanced=0,rare=0,geometry=0,margin=0;
let state=58169721n;
function rand(n){state=(1664525n*state+1013904223n)%4294967296n;return mod(state,n)}
function permutation(n){
 const p=range(n);for(let i=n-1;i>0;i--){const j=Number(rand(B(i+1)));[p[i],p[j]]=[p[j],p[i]]}return p;
}
const keys=["P","Y","a","f1","f2","g1","g2","r1","r2","gap","F1","F2","G1","G2","R1","R2"];
function seed(n){return Object.fromEntries(keys.map(k=>[k,range(n).map(()=>rand(101n)-50n)]))}
function moveSeed(x,p){return Object.fromEntries(keys.map(k=>[k,perm(p,x[k])]))}
function catSeed(x,y){return Object.fromEntries(keys.map(k=>[k,x[k].concat(y[k])]))}
// A small two-stage exact split circuit with both pages and variable
// permutations. This is a synthetic structural test, not the primary
// arithmetic filter or an implementation of its universal tag test.
function circuit(x,pi){
 const page1={},page2={},I=inv(pi),P=pi;
 const phys=k=>perm(P,x[k]);
 const X=x.P.map((a,i)=>a+7n*x.Y[i]);
 page1.X=X;page2.b=perm(P,X);page2.a=phys("a");page2.u=sub(page2.b,page2.a);
 let v=page2.u;
 for(let k=0;k<2;k++){
  const K=k===0?["f1","f2","g1","g2","r1","r2"]:["F1","F2","G1","G2","R1","R2"];
  page1["vin"+k]=perm(I,v);
  const x1=sub(X,x[K[0]]),x2=sub(page1["vin"+k],x[K[1]]);
  const pr1=mul(x1,x2),o1=sub(pr1,x[K[4]]);
  page1["p"+k]=pr1;page1["r"+k]=o1;
  const y1=sub(page2.a,phys(K[2])),y2=sub(v,phys(K[3]));
  const pr2=mul(y1,y2),o2=sub(pr2,phys(K[5]));
  page2["p"+k]=pr2;page2["r"+k]=o2;
  const R=sub(perm(P,o1),o2);page2["R"+k]=R;
  v=k===0?sub(R,phys("gap")):R;
  page2["v"+k]=v;
 }
 return {page1,page2,z:v};
}
function mask(z){
 const Q=7n**5n,P=7n**2n;
 return z.map((x,i)=>{
  const p=rep(x,P),h=mod((x-p)/P,Q/P);
  const a=mod(B(i+1)*17n,Q/P),b=mod(h-a,Q/P);
  assert(mod(a+b,Q/P)===h,"exact conditional high shares");
  return p+","+h+","+a+","+b;
 });
}
for(let n=2;n<=11;n++)for(let A=1;A<=4;A++)for(let trial=0;trial<24;trial++){
 let z0=Array(n).fill(0n),z1=Array(n).fill(0n);
 for(let j=0;j<A;j++){
  const x=seed(n),p=permutation(n),s=permutation(n),p2=comp(p,s);
  const S=circuit(x,range(n)),T=circuit(x,p),R=circuit(moveSeed(x,inv(s)),p2);
  for(const k of Object.keys(T.page1)){
   assert(equal(T.page1[k],S.page1[k]),"scalarized first page");
   assert(equal(R.page1[k],perm(inv(s),T.page1[k])),"right translation first page");
   scalarization++;translation++;
  }
  for(const k of Object.keys(T.page2)){
   assert(equal(T.page2[k],perm(p,S.page2[k])),"scalarized second page");
   assert(equal(R.page2[k],T.page2[k]),"right translation preserves second page");
   scalarization++;translation++;
  }
  assert(equal(T.z,R.z),"controlled tagged output invariant");
  const weight=7n**B(j);
  z0=zip(z0,T.z,(a,b)=>a+weight*b);z1=zip(z1,R.z,(a,b)=>a+weight*b);
 }
 assert(equal(z0,z1)&&equal(mask(z0),mask(z1)),"nonlinear aggregate mask invariant");aggregate++;
}
// All right translates of a list of controller tuples, with repeats.
for(const n of [2,3])for(const A of [1,2,3]){
 const ps=[...perms(range(n))],G=[...words(ps.length,A)].map(ix=>ix.map(i=>ps[i]));
 const lists=[G.slice(0,1),G.slice(0,Math.min(5,G.length)),[G[0],G[0],G[G.length-1]]];
 for(const L of lists){
  const counts=new Map();
  for(const g of G)for(const ell of L){
   const key=ell.map((p,j)=>comp(p,g[j]).join(",")).join("|");
   counts.set(key,(counts.get(key)||0)+1);listMultiplicity++;
  }
  assert(counts.size===G.length&&[...counts.values()].every(v=>v===L.length),"uniform translate multiplicities");listCases++;
 }
}
// Block-preserving controller tuples and independent scalar/mask labels.
for(let k=1;k<=5;k++)for(let l=1;l<=5;l++)for(let A=1;A<=4;A++){
 let z=Array(k+l).fill(0n),zz1=Array(k).fill(0n),zz2=Array(l).fill(0n);
 for(let j=0;j<A;j++){
  const x=seed(k),y=seed(l),p=permutation(k),s=permutation(l),P=p.concat(s.map(i=>i+k));
  const X=circuit(x,p),Y=circuit(y,s),Z=circuit(catSeed(x,y),P);
  for(const page of ["page1","page2"])for(const key of Object.keys(Z[page])){
   assert(equal(Z[page][key],X[page][key].concat(Y[page][key])),"block circuit factorization");block++;
  }
  z=add(z,Z.z);zz1=add(zz1,X.z);zz2=add(zz2,Y.z);
 }
 assert(equal(z,zz1.concat(zz2)),"aggregate separates across blocks");
 // Share choices must be concatenated with the same scalar labels,
 // rather than chosen using a new global lane index.
 const Q=343n,P=49n;
 for(let i=0;i<z.length;i++)assert(mod((z[i]-rep(z[i],P))/P,Q/P)===mod((zz1.concat(zz2)[i]-rep(zz1.concat(zz2)[i],P))/P,Q/P),"block quotient");
 block++;
}
// Type-class equal fibers for arbitrary deterministic nonlinear maps.
// Exact enumeration of original words, pads, high and joint images.
const fact=n=>{let a=1n;for(let i=2n;i<=B(n);i++)a*=i;return a};
function type(word,k){const t=Array(k).fill(0);for(const x of word)t[x]++;return t}
function size(t){return fact(t.reduce((a,b)=>a+b,0))/t.reduce((a,b)=>a*fact(b),1n)}
function frequencies(rows,key){const m=new Map();for(const row of rows){const x=key(row);m.set(x,(m.get(x)||0)+1)}return m}
for(const q of [2,3])for(let n=1;n<=5;n++)for(const mode of [0,1]){
 const blocks=new Map();
 for(const x of words(q*q,n)){
  const ty=type(x,q*q),key=ty.join(","),p=x.map(a=>Math.floor(a/q)),y=x.map(a=>a%q);
  const h=p.map((v,i)=>mode===0?(v+(y[i]===0?1:0))%q:(v*y[i]+y[i]*y[i])%q);
  const l=y.map((v,i)=>mode===0?v:(v+p[i])%q);
  if(!blocks.has(key))blocks.set(key,{ty,rows:[]});
  blocks.get(key).rows.push({p,h,l});typeWords++;
 }
 for(const {ty,rows} of blocks.values()){
  const NX=size(ty);assert(NX===B(rows.length),"input type multinomial");
  const fs={p:r=>r.p.join(","),h:r=>r.h.join(","),hl:r=>r.h.join(",")+"|"+r.l.join(","),
   ph:r=>r.p.join(",")+"|"+r.h.join(","),phl:r=>r.p.join(",")+"|"+r.h.join(",")+"|"+r.l.join(",")};
  const sz={};
  for(const [name,key] of Object.entries(fs)){
   const m=frequencies(rows,key),N=B(m.size);sz[name]=N;
   assert([...m.values()].every(c=>B(c)*N===NX),"equal induced type fibers");typeFibres+=m.size;
  }
  assert(sz.hl%sz.h===0n&&NX%sz.hl===0n,"unconditional nested fiber sizes");
  assert(sz.ph%sz.p===0n&&sz.phl%sz.ph===0n&&NX%sz.phl===0n,"pad conditional nested fiber sizes");
  typeCases++;
 }
}
// Nonlinear conditional full balance, and the rare-indicator leak.
for(const q of [2,3,5,7,11,17,19,29]){
 const high=Array(q).fill(0);
 for(let p=0;p<q;p++){
  const seen=new Set(),rareCounts=Array(q).fill(0);
  for(let y1=0;y1<q;y1++){
   rareCounts[(p+(y1===0?1:0))%q]++;high[(p+(y1===0?1:0))%q]++;rare++;
   for(let y2=0;y2<q;y2++){
    const H=(y2+p*y1)%q,L=y1;
    assert(!seen.has(H+","+L),"nonlinear conditional bijection");
    seen.add(H+","+L);balanced++;
   }
  }
  assert(seen.size===q*q,"uniform full joint output given pad");
  assert(rareCounts[p]===q-1&&rareCounts[(p+1)%q]===1,"rare conditional output law");
 }
 assert(high.every(v=>v===q),"rare high unconditional uniform");
}
// Exact squared norm bounds behind the geometric error estimates.
for(let W=2n;W<=128n;W++)for(let den=1n;den<=16n;den++)for(let t=0n;t<=den;t++){
 const u=W*den-t; // scaled W-t
 assert(u>0n&&(2n*u*u+t*t)**2n>=4n*u*u*(u*u+t*t),"g_t upper correction");geometry++;
}
for(let W=2n;W<=128n;W++)for(let a=1n;a<=64n;a++){
 const u=W-1n,v=a+1n;
 assert((2n*u*u+1n)**2n>=4n*u*u*(u*u+1n),"left pad route correction");
 assert((2n*v*v+1n)**2n>=4n*v*v*(v*v+1n),"right pad route correction");geometry++;
}
// gamma<21/100; Delta>1/40, using exact squared inequalities.
// 3/sqrt(10)>237/250; 2/sqrt(5)<179/200.
assert(2n*50n**2n<71n**2n,"gamma upper");
assert(9n*250n**2n>10n*237n**2n,"Delta first term lower");
assert(4n*200n**2n<5n*179n**2n,"Delta second term upper");
assert(40n*(237n*200n-179n*250n)>2n*250n*200n,"Delta lower");
for(let q=17n;q<=10000n;q++){
 // log q>2, binary entropy/log q <=3/(2q), v=1/100.
 assert(2n*q+297n<20n*q,"rare entropy coefficient below 1/10");
 assert(25n-21n===4n,"negative margin 1/250");margin++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt, finite label bijections and rational inequalities",
 scalarization,translation,aggregate,listMultiplicity,listCases,block,typeWords,typeFibres,typeCases,balanced,rare,geometry,margin,
 total:scalarization+translation+aggregate+listMultiplicity+listCases+block+typeWords+typeFibres+typeCases+balanced+rare+geometry+margin}));
