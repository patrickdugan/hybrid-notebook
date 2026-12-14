"use strict";
// Exact joint-population obstruction. Every nonbase recursion node gets its
// own formal variable, and the eventual functional may couple all variables.
function must(x,m){if(!x)throw Error(m);}
function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
function orientations(p){
 const h=p.length/2,o=[];
 for(let a=0;a<2**h;a++){
   const P=[],Q=[];for(let i=0;i<h;i++){const u=(a>>i)&1;P.push(p[2*i+u]>>1);Q.push(p[2*i+1-u]>>1);}
   if(new Set(P).size===h&&new Set(Q).size===h)o.push({P,Q,a});
 }return o;
}
function cycleType(P,Q){
 const inv=Array(P.length),seen=Array(P.length).fill(false),c=[];Q.forEach((q,i)=>inv[q]=i);
 for(let i=0;i<P.length;i++)if(!seen[i]){let j=i,l=0;do{seen[j]=true;l++;j=inv[P[j]];}while(!seen[j]);c.push(l);}
 return c.sort((a,b)=>a-b);
}
function local(type){
 let a=[1n];for(const l of type){const b=Array(a.length+l).fill(0n);for(let i=0;i<a.length;i++){b[i]+=a[i];b[i+l]-=a[i];}a=b;}return a;
}
function kron(a,b){const c=[];for(const x of a)for(const y of b)c.push(x*y);return c;}
const cache=new Map();
function poly(p){
 const n=p.length;if(n===2)return [1n];const key=p.join();
 if(cache.has(key))return cache.get(key);
 const O=orientations(p),type=cycleType(O[0].P,O[0].Q),x=local(type);
 let a=null;for(const {P,Q} of O){must(cycleType(P,Q).join()===type.join(),"cycle type");const z=kron(poly(P),poly(Q));if(a===null)a=z;else for(let i=0;i<a.length;i++)a[i]+=z[i];}
 const z=kron(x,a);cache.set(key,z);return z;
}
// Fraction-free exact rank by primitive row elimination. We only need rank,
// not division over Q. Augmenting with 1 checks existence of ANY rational
// joint coefficient functional, not just dyadic weights.
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;}
function primitive(a){let g=0n;for(const x of a)g=gcd(g,x);return g?a.map(x=>x/g):a;}
function rank(A){
 A=A.map(x=>x.slice());let r=0;
 for(let j=0;j<A[0].length&&r<A.length;j++){
   let i=r;while(i<A.length&&A[i][j]===0n)i++;if(i===A.length)continue;
   [A[r],A[i]]=[A[i],A[r]];A[r]=primitive(A[r]);const p=A[r][j];
   for(let i=r+1;i<A.length;i++)if(A[i][j]){const q=A[i][j];A[i]=primitive(A[i].map((x,k)=>p*x-q*A[r][k]));}
   r++;
 }return r;
}
const relation=[
 {p:[0,1,4,5,2,3,6,7],w:1n},
 {p:[0,1,4,6,2,5,3,7],w:-16n},
 {p:[0,2,4,6,1,3,5,7],w:12n}
];
function rootCertificate(){
 const rows=relation.map(x=>({...x,poly:poly(x.p)})),child=[];
 for(const {p} of rows){
   const O=orientations(p),types=new Set();
   for(const {P,Q} of O)for(const x of [P,Q]){
     const o=orientations(x);types.add(cycleType(o[0].P,o[0].Q).join());
   }
   must(types.size===1&&types.has("2"),"same descendant cycle polynomial");
   child.push({permutation:p,orientations:O.length,root_type:cycleType(O[0].P,O[0].Q),child_types:[...types]});
 }
 const R=rows[0].poly.map((_,i)=>rows.reduce((z,x)=>z+x.w*x.poly[i],0n));
 must(R.every(x=>x===0n),"joint row relation");
 const rhs=rows.reduce((z,x)=>z+x.w,0n);must(rhs===-3n,"nonzero rhs");
 // Root identity is already a polynomial relation. The two children
 // may use arbitrary alphabets; their common factor cancels symbolically.
 const localRows=child.map(x=>local(x.root_type).map(v=>v*BigInt(x.orientations)));
 must(localRows[0].every((_,i)=>localRows.reduce((z,x,j)=>z+relation[j].w*x[i],0n)===0n),"root relation");
 return {rows:child,weights:relation.map(x=>String(x.w)),required_rhs:String(rhs),joint_zero_coefficients:R.length,root_polynomials:localRows.map(x=>x.map(String))};
}
function preflight(){
 const finite=[];
 for(const n of [4,8]){
   const M=new Map();let tested=0;
   for(const p of perms(n)){const a=poly(p),key=a.join();if(!M.has(key))M.set(key,{p,a});tested++;}
   const A=[...M.values()].map(x=>x.a);
   const r=rank(A),aug=rank(A.map(x=>[...x,1n]));must(n===4?r===2&&aug===2:r===11&&aug===12,"joint rank");
   finite.push({n,permutations:tested,distinct_rows:M.size,columns:A[0].length,rank:r,augmented_rank:aug});
 }
 // Lift the 8-wire obstruction by adjoining identity blocks. At n=16
 // verify it using a direct coefficient computation. At larger n use
 // the symbolic disjoint-block factorization described in the report.
 const n=16,R=relation.map(x=>poly([...x.p,...Array.from({length:n-8},(_,i)=>i+8)]));
 must(R[0].every((_,i)=>R.reduce((z,x,j)=>z+relation[j].w*x[i],0n)===0n),"16-wire lift");
 return {status:"JOINT_POPULATION_OBSTRUCTION_PASS",finite,certificate:rootCertificate(),lift16:{n,zero_coefficients:R[0].length,required_rhs:"-3"},
  scope:"Independent component colors at each node, with one shared positive/negative state at the root and arbitrary joint linear population weights. The finite rank audit uses 1|1 at every node. The lifted relation allows arbitrary descendant alphabets. No claim for position-specific cross-level weights or general coupled tensors."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight,poly,orientations,cycleType};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(preflight(),null,2));
