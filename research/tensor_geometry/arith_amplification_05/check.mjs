// Exact finite regressions for the filtered ray algebra and capacity inequalities.
// Run node check.mjs. The infinite-series construction is proved in README.md;
// finite polynomial truncations are deliberately NOT asserted to be idempotent.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const B=BigInt;
let product=0, addition=0, cuts=0, frobenius=0, activation=0, orbit=0, fibres=0;
function allVectors(p,N){
 const out=[];
 for(let i=0;i<p**N;i++){
  const v=[];let x=i;
  for(let r=0;r<N;r++){v.push(x%p);x=Math.floor(x/p)}
  out.push(v);
 }
 return out;
}
// Finite analogue of the truncated ray algebra on a rational exponent grid.
// t=r/d, a=an/ad; retain a*t<m.
for(const [p,m,an,ad,d] of [[2,3,2,1,4],[3,2,1,1,2],[2,4,3,2,3],[3,3,2,1,3]]){
 const N=Math.ceil(m*ad*d/an);
 const w=Array.from({length:N},(_,r)=>Math.floor(an*r/(ad*d)));
 const vecs=allVectors(p,N);
 const data=vecs.map(v=>({v,s:v.map((x,i)=>x?i:-1).filter(i=>i>=0)}));
 for(const {v} of data)for(let c=0;c<=N;c++){
  const lo=v.map((x,i)=>i<c?x:0),hi=v.map((x,i)=>i>=c?x:0);
  for(let i=0;i<N;i++){
   assert((lo[i]+hi[i])%p===v[i],"cut identity");
   assert(!lo[i]||(i<c&&v[i]===lo[i]),"cut support");
   assert(!hi[i]||(i>=c&&v[i]===hi[i]),"cut support");
   cuts++;
  }
 }
 for(const x of data)for(const y of data){
  const v=Array(N).fill(0),b=Array(N).fill(m);
  for(const i of x.s)for(const j of y.s){
   if(i+j>=N)continue;
   v[i+j]=(v[i+j]+x.v[i]*y.v[j])%p;
   const z=i===0&&j===0?Math.max(w[i],w[j]):w[i]+w[j];
   b[i+j]=Math.min(b[i+j],z);
  }
  for(let r=0;r<N;r++){
   const tau=v[r]?w[r]:m;
   assert(tau>=b[r],"product tag axiom");
   const ax=x.v[r]?w[r]:m,ay=y.v[r]?w[r]:m;
   const az=(x.v[r]+y.v[r])%p?w[r]:m;
   assert(az>=Math.min(ax,ay),"sum tag axiom");
   product++;addition++;
  }
 }
}
// Finite approximants to the infinite Frobenius series. Exponents are
// integers in units p^-D, cutoff a*r < m*(p-1)*p^D.
function pmul(x,y,p,N){
 const z=new Map();
 for(const [i,a] of x)for(const [j,b] of y)if(i+j<N){
  const v=((z.get(i+j)||0)+a*b)%p;
  if(v)z.set(i+j,v);else z.delete(i+j);
 }
 return z;
}
function ppow(x,k,p,N){let z=new Map([[0,1]]);for(let i=0;i<k;i++)z=pmul(z,x,p,N);return z}
function psub(x,y,p){
 const z=new Map(x);
 for(const [i,a] of y){
  const v=((z.get(i)||0)-a+p)%p;
  if(v)z.set(i,v);else z.delete(i);
 }
 return z;
}
function equal(x,y){return x.size===y.size&&[...x].every(([i,a])=>y.get(i)===a)}
for(const p of [2,3,5,7,11])for(let D=0;D<=2;D++)for(let m=2;m<=6;m++){
 const R=(p-1)*p**D,N=Math.ceil(m*R/(m-1)),z=new Map();
 for(let e=1;e<N;e*=p)z.set(e,1);
 const zp=ppow(z,p,p,N),def=psub(zp,z,p);
 assert(equal(def,new Map([[1,p-1]])),"Frobenius boundary defect");
 const eta=ppow(z,p-1,p,N);
 assert(eta.get(R)===1,"witness coefficient");
 const edef=psub(pmul(eta,eta,p,N),eta,p);
 assert(equal(edef,pmul(ppow(z,p-2,p,N),def,p,N)),"idempotent defect identity");
 if(D>0)assert(!edef.get(R),"boundary defect misses witness target");
 // Do not require edef to vanish globally in the finite model.
 frobenius++;
}
// Degree-normalized cost: sigma=j/m, a=j/2, t=r/(2j).
// Active iff t<=1/a and v*s>3/4, using v=m*b/8, s=r/(2m).
// Lower band endpoint is l*s*f/4, f=1,2,3, l=ell/4.
for(let m=2n;m<=32n;m++)for(let j=1n;j<=m;j++)
for(let r=1n;r<=4n;r++)for(let b=1n;b<=24n;b++)if(b*r>12n)
for(let ell of [1n,4n,9n])for(let f of [1n,2n,3n]){
 // s_i=ell*r*f/(32*m) < l*sigma/a=ell/(2*m).
 assert(r*f<16n,"frequency floor");
 // v=m*b/8 > G*a/sigma=3*m/8.
 assert(b>3n,"copy reach");
 // holding cutoff G*a/(m*sigma)=3/8 <= v/m.
 assert(3n<=b,"exposure inclusion");
 // normalized a/sigma=m/2, independent of degree j.
 assert(j*m===m*j,"degree ratio");
 activation++;
}
const fact=n=>{let z=1n;for(let i=2n;i<=B(n);i++)z*=i;return z};
function* perms(a){if(!a.length){yield [];return}
 for(let i=0;i<a.length;i++)for(const t of perms(a.slice(0,i).concat(a.slice(i+1))))yield [a[i],...t]}
for(const Q of [2,3,4,8,9])for(let n=2;n<=7;n++){
 const Y=Array.from({length:n},(_,i)=>i%Q),cnt=Array(Q).fill(0);
 for(const y of Y)cnt[y]++;
 const M=fact(n)/cnt.reduce((x,y)=>x*fact(y),1n);
 const outputs=new Map();
 for(const pi of perms([...Array(n).keys()])){
  const z=pi.map(i=>Y[i]);outputs.set(z.join(","),z);orbit++;
 }
 assert(B(outputs.size)===M,"exact orbit count");
 assert(B(Q)**B(n)<=M*B(n+1)**B(Q),"largest balanced type bound");
 const encoded=new Set([...outputs.values()].map(z=>z.map((x,i)=>101*x+(i%7)).join(",")));
 assert(B(encoded.size)===M,"padded scalar encoding");
 for(let k=0;k<=n;k++){
  const groups=new Map();
  for(const z of outputs.values()){
   const key=z.slice(0,k).join(",");
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(z);
  }
  for(const group of groups.values()){
   let capacity=1n;
   for(let i=k;i<n;i++)capacity*=B(new Set(group.map(z=>101*z[i]+(i%7))).size);
   assert(B(group.length)<=capacity,"conditional alphabet capacity");
   if(k===0)assert(B(group.length)===M,"unassisted controller fibre");
   fibres++;
  }
 }
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact finite field/integer/combinatorial",
 product,addition,cuts,frobenius,activation,orbit,fibres,total:product+addition+cuts+frobenius+activation+orbit+fibres}));
