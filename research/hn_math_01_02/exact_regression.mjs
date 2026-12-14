// Generic rational Hilbert-space and labeled-witness checks. Exact BigInt.
const ck=(p,m)=>{if(!p)throw Error(m)};
const abs=x=>x<0n?-x:x;
function gcd(a,b){a=abs(a);b=abs(b);while(b){const c=a%b;a=b;b=c}return a}
function q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"zero denominator");if(b<0n){a=-a;b=-b}const g=gcd(a,b);return[a/g,b/g]}
const plus=([a,b],[c,d])=>q(a*d+b*c,b*d),minus=([a,b],[c,d])=>q(a*d-b*c,b*d),times=([a,b],[c,d])=>q(a*c,b*d),div=([a,b],[c,d])=>q(a*d,b*c);
const eq=([a,b],[c,d])=>a===c&&b===d,le=([a,b],[c,d])=>a*d<=c*b;
const zero=q(0),one=q(1),two=q(2),sq=a=>times(a,a);
const rs=xs=>xs.reduce(plus,zero);
const Z=(a=zero,b=zero)=>[a,b],zr=a=>Z(a),zc=(a,b)=>Z(q(a),q(b));
const za=([a,b],[c,d])=>Z(plus(a,c),plus(b,d));
const zs=([a,b],[c,d])=>Z(minus(a,c),minus(b,d));
const zm=([a,b],[c,d])=>Z(minus(times(a,c),times(b,d)),plus(times(a,d),times(b,c)));
const conj=([a,b])=>Z(a,minus(zero,b));
const zn=([a,b])=>plus(sq(a),sq(b));
const ze=([a,b],[c,d])=>eq(a,c)&&eq(b,d);
const zsum=xs=>xs.reduce(za,Z());
const dot=(u,v)=>zsum(u.map((x,i)=>zm(conj(x),v[i])));
const vn=u=>rs(u.map(zn));
const va=(u,v)=>u.map((x,i)=>za(x,v[i]));
const vs=(u,v)=>u.map((x,i)=>zs(x,v[i]));
const vm=(c,u)=>u.map(x=>zm(c,x));
const ensembleNorm=v=>rs(v.map(vn));
const err=(u,v,w)=>rs(v.map((x,h)=>vn(vs(x,vm(w[h],u)))));
const angles=[[q(1),q(0)],[q(0),q(1)],[q(3,5),q(4,5)],[q(5,13),q(12,13)],[q(8,17),q(15,17)],[q(7,25),q(24,25)],[q(4,5),q(3,5)]];
const phases=[zc(1,0),zc(-1,0),zc(0,1),zc(0,-1)];
const unitVectors=angles.flatMap(([a,b])=>phases.map(p=>[zr(a),zm(p,zr(b))]));
let families=0,splitChecks=0,optimalChecks=0,zeroFidelity=0,phaseControls=0;
for(const u of unitVectors){
 const orth=[zm(zc(-1,0),conj(u[1])),conj(u[0])];
 ck(eq(vn(u),one)&&eq(vn(orth),one)&&ze(dot(u,orth),Z()),"orthonormal pair");
 for(const [r,s] of angles)for(const a of unitVectors)for(const b of unitVectors.slice(0,8)){
   const v=a.map((x,h)=>va(vm(zm(zr(r),x),u),vm(zm(zr(s),b[h]),orth)));
   const c=v.map(x=>dot(u,x));
   const residual=v.map((x,h)=>vs(x,vm(c[h],u)));
   ck(eq(ensembleNorm(v),one),"mass normalization");
   ck(eq(vn(c),sq(r))&&eq(ensembleNorm(residual),sq(s)),"mass split");
   families++;if(eq(r,zero))zeroFidelity++;
   const target=minus(two,times(two,r));
   ck(eq(err(u,v,a),target),"sharp optimum witness");optimalChecks++;
   for(const w of unitVectors.slice(0,4)){
     const e=err(u,v,w);
     ck(eq(e,plus(sq(s),vn(vs(c,w)))),"fixed-record split");splitChecks++;
     ck(le(target,e),"normalized error lower bound");
   }
   const w=a.map(x=>zm(zc(-1,0),x));
   if(eq(r,one)){ck(eq(err(u,v,w),q(4))&&eq(err(u,v,a),zero),"perfect fidelity phase gap");phaseControls++}
 }
}
// Signed/count moments of finite labeled multiplicities.
const key=xs=>xs.map(String).join(",");
function vectors(n,base){if(!n)return [[]];return vectors(n-1,base).flatMap(a=>Array.from({length:base},(_,i)=>[...a,BigInt(i)]))}
function moments(x,w){return x.map((_,k)=>w.reduce((a,v,j)=>a+v*x[j]**BigInt(k),0n))}
let ledgers=0,distinctSigned=0,distinctPaired=0,balancedCollisions=0,sharpness=0;
for(let n=1;n<=4;n++){
 const x=Array.from({length:n},(_,i)=>BigInt(i-2)),vec=vectors(n,3);
 const signedSeen=new Map,paired=new Map;
 for(const p of vec)for(const m of vec){
  const s=p.map((a,i)=>a-m[i]),c=p.map((a,i)=>a+m[i]);
  const ks=key(moments(x,s)),kc=key(moments(x,c)),id=key(p)+";"+key(m);
  if(signedSeen.has(ks))balancedCollisions++;
  else signedSeen.set(ks,id);
  const pair=ks+";"+kc;ck(!paired.has(pair),"paired ledger collision");paired.set(pair,id);ledgers++;
 }
 distinctSigned+=signedSeen.size;distinctPaired+=paired.size;
}
// A sharp n-label obstruction for fewer than n moments: barycentric weights
// annihilate degrees 0..n-2 and give 1 at degree n-1.
for(let n=2;n<=32;n++){
 const x=Array.from({length:n},(_,i)=>BigInt(i*i+3*i-19));
 const w=x.map((a,i)=>q(1n,x.reduce((z,b,j)=>i===j?z:z*(a-b),1n)));
 for(let k=0;k<n;k++){
  const m=rs(w.map((v,j)=>times(v,q(x[j]**BigInt(k)))));
  ck(eq(m,k===n-1?one:zero),"barycentric sharpness");sharpness++;
 }
}
console.log(JSON.stringify({status:"PASS",scope:"generic rational Hilbert-space geometry and finite multiplicity ledgers",stability:{families,splitChecks,optimalChecks,zeroFidelity,phaseControls},moments:{ledgers,distinctSigned,distinctPaired,balancedCollisions,sharpness},lean:"SEPARATE_STRICT_CI"},null,2));
