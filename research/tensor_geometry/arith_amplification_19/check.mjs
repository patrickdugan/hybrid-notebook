// ARITH-AMPLIFICATION-19. Exact finite component regressions.
// Run node check.mjs. No numerical evaluation of general H/J functionals,
// primary proof certification, or exhaustive test of virtual algebras.
const B=BigInt,assert=(x,m)=>{if(!x)throw Error(m)};
const mod=(x,p)=>(x%p+p)%p,abs=x=>x<0n?-x:x;
const sum=x=>x.reduce((a,b)=>a+b,0n);
const range=n=>Array.from({length:n},(_,i)=>i);
function* words(q,n){if(!n){yield [];return}for(let i=0;i<q;i++)for(const t of words(q,n-1))yield [i,...t]}
let state=98361723n;
function rnd(n){state=(1664525n*state+1013904223n)%4294967296n;return mod(state,n)}
let digitSeparation=0,boundary=0,atomFill=0,wrapped=0,allocation=0,interpolation=0,
 decoderLabels=0,decoderCases=0,fanBounds=0,heldBounds=0,outside=0,scaleAudit=0,endcap=0,clipping=0;
// Powers of finite Frobenius approximants, with tick denominator p^K.
// Degree<=p-1 gives separated formal support by base-p digit sums.
// Do not use the approximants as exact F_p-valued coordinates.
function polyMul(a,b,p,cap){
 const out=new Map();
 for(const [x,c] of a)for(const [y,d] of b)if(x+y<=cap){
  const v=mod((out.get(x+y)||0n)+c*d,p);
  if(v===0n)out.delete(x+y);else out.set(x+y,v)
 }
 return out
}
function digits(x,p){let k=0n;while(x){k+=x%p;x/=p}return k}
for(const p of [2n,3n,5n,7n,11n])for(let K=1;K<=3;K++){
 const scale=p**B(K),cap=(p-1n)*scale,z=new Map();
 for(let a=0;a<=K;a++)z.set(p**B(a),1n);
 const ps=[new Map([[0n,1n]])],seen=new Map();
 for(let e=0n;e<=p;e++){
  if(e>0n)ps.push(polyMul(ps[Number(e)-1],z,p,cap));
  if(e===p)break;
  for(const [x,c] of ps[Number(e)]){
   assert(c!==0n&&digits(x,p)===e,"base-p digit sum separates reduced monomials");
   assert(!seen.has(x),"formal supports are disjoint");seen.set(x,e);digitSeparation++;
  }
  // All sums of e powers occur with nonzero coefficient: enough
  // to enumerate multisets, not permutations of their members.
  function enumerate(k,lo,t){
   if(!k){assert(ps[Number(e)].has(t),"all bounded multisets have nonzero coefficient");digitSeparation++;return}
   for(let j=lo;j<=K;j++)enumerate(k-1,j,t+p**B(j))
  }
  enumerate(Number(e),0,0n);
 }
 const zp=ps[Number(p)];
 for(const x of new Set([...zp.keys(),...z.keys()])){
  assert((zp.get(x)||0n)===(x===1n?0n:(z.get(x)||0n)),"finite Frobenius boundary defect");boundary++;
 }
 assert(z.has(1n)&&!zp.has(1n),"nonzero boundary defect");
 // Any subset of output atoms can be filled to any adequate
 // monomial capacity with tiny powers. The finite test keeps
 // selected exponents at their exact values and adds minimum ticks.
 for(let trial=0;trial<240;trial++){
  const e=1+Number(rnd(p-1n));
  const atoms=range(e).map(()=>p**rnd(B(K+1)));
  const chosen=atoms.filter(()=>rnd(2n)===1n),k=chosen.length+Number(rnd(p-B(chosen.length)));
  const x=sum(chosen)+B(k-chosen.length);
  assert(x<=cap&&ps[k].has(x),"filled partial atom set lies in coefficient support");atomFill++;
 }
}
// Reduced F_p polynomial interpolation and multiplication. Exponents
// are arrays in 0..p-1, with multiplication reduced by X^p=X.
function reducePower(e,p){return e===0?0:1+(e-1)%(p-1)}
function index(e,p){let z=0;for(const v of e)z=z*p+v;return z}
function inv(a,p){for(let i=1n;i<p;i++)if(mod(a*i,p)===1n)return i;throw Error("zero inverse")}
function vandermondeInverse(p){
 const q=Number(p),a=range(q).map(i=>range(q).map(j=>mod(B(i)**B(j),p)).concat(range(q).map(j=>i===j?1n:0n)));
 for(let j=0;j<q;j++){
  const k=a.findIndex((r,i)=>i>=j&&r[j]!==0n);assert(k>=j,"invertible finite Vandermonde");
  [a[j],a[k]]=[a[k],a[j]];
  const c=inv(a[j][j],p);a[j]=a[j].map(x=>mod(x*c,p));
  for(let i=0;i<q;i++)if(i!==j){const v=a[i][j];a[i]=a[i].map((x,k)=>mod(x-v*a[j][k],p))}
 }
 return a.map(r=>r.slice(q))
}
function coeff(values,p,d,V){
 const q=Number(p),pts=[...words(q,d)];let a=values.slice();
 for(let axis=0;axis<d;axis++){
  a=pts.map(x=>{
   let v=0n;for(let j=0;j<q;j++){const y=x.slice();y[axis]=j;v+=V[x[axis]][j]*a[index(y,q)]}
   return mod(v,p)
  })
 }
 return a
}
function evaluate(c,p,pts,x){
 let y=0n;
 for(let i=0;i<c.length;i++)if(c[i]!==0n){
  let v=c[i];for(let j=0;j<x.length;j++)v=mod(v*B(x[j])**B(pts[i][j]),p);
  y+=v;
 }
 return mod(y,p)
}
function mulReduced(a,b,p,pts){
 const out=Array(pts.length).fill(0n),witness=new Map();
 for(let i=0;i<a.length;i++)if(a[i]!==0n)for(let j=0;j<b.length;j++)if(b[j]!==0n){
  const e=pts[i].map((x,k)=>reducePower(x+pts[j][k],Number(p))),k=index(e,Number(p));
  out[k]=mod(out[k]+a[i]*b[j],p);
  if(!witness.has(k))witness.set(k,[i,j])
 }
 return {out,witness}
}
for(const p of [2n,3n,5n,7n])for(let d=1;d<=3;d++){
 const q=Number(p),pts=[...words(q,d)];if(pts.length>125)continue;
 const V=vandermondeInverse(p);
 for(let trial=0;trial<40;trial++){
  // Three nonlinear local labels: their tuple determines a nonlinear
  // output. Test its indicator product decomposition and allocations.
  const labels=range(3).map(()=>pts.map(()=>rnd(3n)));
  const vals=pts.map((_,i)=>mod(labels[0][i]**2n+labels[1][i]*labels[2][i]+2n*labels[2][i],p));
  const out=coeff(vals,p,d,V),acc=Array(pts.length).fill(0n),witness=new Map();
  for(let i=0;i<pts.length;i++){assert(evaluate(out,p,pts,pts[i])===vals[i],"finite interpolation identity");interpolation++}
  const tuples=new Map();
  for(let i=0;i<pts.length;i++){const v=labels.map(x=>x[i]);tuples.set(v.join(","),v)}
  for(const t of tuples.values()){
   const c=mod(t[0]**2n+t[1]*t[2]+2n*t[2],p);if(c===0n)continue;
   const cs=labels.map((v,j)=>coeff(v.map(x=>x===t[j]?1n:0n),p,d,V));
   const a=mulReduced(cs[0],cs[1],p,pts),b=mulReduced(a.out,cs[2],p,pts);
   for(let i=0;i<acc.length;i++)if(b.out[i]!==0n){
    acc[i]=mod(acc[i]+c*b.out[i],p);
    if(!witness.has(i)){const [l,r]=b.witness.get(i);const [j,k]=a.witness.get(l);witness.set(i,[pts[j],pts[k],pts[r]])}
   }
  }
  assert(acc.every((x,i)=>x===out[i]),"indicator product expansion");
  for(let i=0;i<out.length;i++)if(out[i]!==0n){
   const e=pts[i],f=witness.get(i);assert(f,"nonzero coefficient has a contributing product");
   // Allocate an arbitrary subcollection of the target coordinate
   // atoms to slots in the contributing factors.
   for(let axis=0;axis<d;axis++){
    const cap=f.map(a=>a[axis]),t=cap.reduce((a,b)=>a+b,0);
    assert(reducePower(t,q)===e[axis]&&t>=e[axis],"wrapped exponents preserve atom capacity");
    if(t>e[axis])wrapped++;
    const atoms=range(e[axis]).map(()=>[rnd(11n)-5n,rnd(13n)-6n]);
    const selected=atoms.filter(()=>rnd(2n)===1n);
    let pos=0;
    const groups=cap.map(k=>{const v=selected.slice(pos,pos+k);pos+=v.length;return v});
    assert(pos===selected.length&&groups.every((g,j)=>g.length<=cap[j]),"allocate subcollection to factor powers");
    for(let k=0;k<2;k++)assert(sum(groups.flat().map(a=>a[k]))===sum(selected.map(a=>a[k])),"signed atomic sum preserved");
    allocation++;
   }
  }
 }
}
// Exact synthetic varying-circuit decoder. Every original integer raw
// label is recovered from seed/controller, down gap children and all
// but one fan leaf at each fan. Includes variable controllers across
// all lanes. This is a small structural test, not the primary circuit.
const va=(a,b)=>a.map((x,i)=>x+b[i]),vs=(a,b)=>a.map((x,i)=>x-b[i]),vm=(a,b)=>a.map((x,i)=>x*b[i]);
const ve=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function permute(p,x){return p.map(i=>x[i])}
function invPerm(p){const a=[];p.forEach((x,i)=>a[x]=i);return a}
function permutation(n){const p=range(n);for(let i=n-1;i>0;i--){const j=Number(rnd(B(i+1)));[p[i],p[j]]=[p[j],p[i]]}return p}
const randomVec=n=>range(n).map(()=>rnd(201n)-100n);
function fan(x,nleaf){
 const leaves=[],raw=[];
 function rec(y,lo,hi){
  if(hi-lo===1){leaves[lo]=y;return}
  const mid=(lo+hi)>>1,f=randomVec(y.length),swap=Number(rnd(2n));
  raw.push({lo,hi,mid,swap,f});
  const a=swap?vs(y,f):f,b=swap?f:vs(y,f);
  rec(a,lo,mid);rec(b,mid,hi)
 }
 rec(x,0,nleaf);return {leaves,raw}
}
function recoverFan(x,F,omitted){
 const leaves=F.leaves.map((a,i)=>i===omitted?null:a);
 let remain=x;for(const a of leaves)if(a)remain=vs(remain,a);
 leaves[omitted]=remain;
 assert(leaves.every((a,i)=>ve(a,F.leaves[i])),"all-but-one leaf exact reconstruction");
 function subSum(lo,hi){return leaves.slice(lo,hi).reduce(va,Array(x.length).fill(0n))}
 for(const node of F.raw){
  const f=node.swap?subSum(node.mid,node.hi):subSum(node.lo,node.mid);
  assert(ve(f,node.f),"original independent fresh child reconstructed");decoderLabels++;
 }
 return leaves
}
for(let n=1;n<=8;n++)for(let bins=3;bins<=9;bins++)for(let trial=0;trial<12;trial++){
 const A=randomVec(n),Y=randomVec(n),pi=permutation(n),invpi=invPerm(pi);
 const X=va(A,Y.map(y=>7n*y)),b=permute(pi,X),down=randomVec(n),u=vs(b,down);
 // One original gap split: fresh side may be either child.
 const gapSide=Number(rnd(2n)),gapFresh=gapSide?down:u;
 const fY=fan(X,bins),fV=fan(permute(invpi,u),bins),fA=fan(down,bins),fU=fan(u,bins);
 const prod1=vm(fY.leaves[0],fV.leaves[1]),prod2=vm(fA.leaves[0],fU.leaves[1]);
 const f1=fan(prod1,bins),f2=fan(prod2,bins);
 const retained=F=>F.leaves.filter((_,i)=>i%2===0).reduce(va,Array(n).fill(0n));
 const z=vs(permute(pi,retained(f1)),retained(f2));
 for(let C=0;C<bins;C++){
  // Cellwise decoder knows only down, not the gap's original
  // fresh child or up child, until applying the split identity.
  const up=vs(permute(pi,X),down);
  assert(ve(gapSide?down:up,gapFresh),"gap fresh choice from down and input");decoderLabels++;
  const rY=recoverFan(X,fY,C),rV=recoverFan(permute(invpi,up),fV,C);
  const rA=recoverFan(down,fA,C),rU=recoverFan(up,fU,C);
  const r1=recoverFan(vm(rY[0],rV[1]),f1,C),r2=recoverFan(vm(rA[0],rU[1]),f2,C);
  const rr=vs(permute(pi,retained({leaves:r1})),retained({leaves:r2}));
  assert(ve(rr,z),"same raw circuit output after different cell decoder");decoderCases++;
 }
}
// Fan wall inequality on rational directions. Normal/tangent basis
// used without normalization; squared comparison tests the stated
// support bound off the open half-plane, including boundary rays.
for(let a=-5n;a<=5n;a++)for(let b=-5n;b<=5n;b++){
 if(a===0n&&b===0n)continue;
 const norm=a*a+b*b;
 for(let s=-12n;s<=12n;s++)for(let r=-12n;r<=12n;r++){
  const n=a*s+b*r,t=-b*s+a*r;
  const wA=-8n*n+2n*abs(t),wB=8n*n+2n*abs(t);
  if(n<=0n)assert(wA>=0n&&wA*wA>=norm*(s*s+r*r),"off-sector wall A");
  if(n>=0n)assert(wB>=0n&&wB*wB>=norm*(s*s+r*r),"off-sector wall B");
  fanBounds++;
 }
}
// Exact hereditary output constraints and outside-slope mass. For a
// fixed vertex, the maximal subset dot product is the sum of its
// positive evaluations. Scale atom momenta by den=128*L0.
for(let L0=4n;L0<=64n;L0+=4n)for(let trial=0;trial<400;trial++){
 const den=128n*L0,atoms=range(8).map(()=>[rnd(17n)-8n,rnd(53n)-20n]);
 const a=Q=>L0*(2n*Q[0]-Q[1]),b=Q=>L0*(Q[1]-3n*Q[0]);
 const ma=sum(atoms.map(x=>a(x)>0n?a(x):0n)),mb=sum(atoms.map(x=>b(x)>0n?b(x):0n));
 if(4n*ma>3n*den||4n*mb>3n*den)continue;
 const lo=atoms.filter(([s,r])=>s>0n&&r<s),hi=atoms.filter(([s,r])=>s>0n&&r>4n*s);
 assert(4n*L0*sum(lo.map(x=>x[0]))<=3n*den,"outside lower slope mass");
 assert(4n*L0*sum(hi.map(x=>x[0]))<=3n*den,"outside upper slope mass");
 outside++;
 // Enumerate all subset sums, verifying the exact support criterion.
 for(let mask=0;mask<(1<<atoms.length);mask++){
  const Q=[sum(atoms.filter((_,i)=>mask&(1<<i)).map(x=>x[0])),sum(atoms.filter((_,i)=>mask&(1<<i)).map(x=>x[1]))];
  assert(4n*a(Q)<=3n*den&&4n*b(Q)<=3n*den,"subset-sum output holding constraints");heldBounds++;
 }
}
// Symbolic scale audit with exact BigInt arithmetic at integer B.
// k<=B, source counts <=constant multiples of indicated powers;
// the checks test exponent compatibility, not empirical spectral cost.
for(let p=210;p<=280;p++){
 const errorExponent=p-394,cellExponent=252-p;
 assert((errorExponent<=-120&&cellExponent<0)===(p>252&&p<=274),"simultaneous error and decoder window");scaleAudit++;
}
for(const b of [2n,3n,5n,11n,17n,29n]){
 const W=b**5000n,controller=b**6000n,gap=b**270n,gapH=3n*b**70n;
 const cells=3n*b**250n+2n,fans=8n*b**1142n,gaps=b*b;
 assert(gapH<controller&&gap<controller,"strengthened up tip remains in S");
 assert(b**4n*b**270n*b**2n*b**124n===b**400n,"gap overlap error exponent");
 assert(b**270n*b**2n*b**228n===b**500n,"gap radius error exponent");
 assert(cells*gaps*b**18n<=5n*gap,"cellwise gap budget O(B^-18)");
 assert(cells*fans*b**3608n<=40n*W,"cellwise fan budget O(B^-3608)");
 assert(b**250n*b**6000n>b**250n,"controller width");
 scaleAudit+=7;
}
// Exact pairwise cap for any signed Q_j. Target L=16 has margin 1/12;
// an added raw horizontal contribution <=1/24 still cannot close it.
assert(3n*18n+12n===66n&&4n*18n===72n,"G+4G/(16+2)=11/12");
assert(22n+1n<24n,"uniform 1/24 error slack");
for(let L=11n;L<=100n;L++){
 assert(3n*(L+2n)+12n<4n*(L+2n),"constant endcap cap below one");endcap++;
}
for(const L0 of [32n,100n,1000n,10000n])for(let den=1n;den<=64n;den++)for(let r=0n;r<=5n*den;r++){
 const pos=x=>x>0n?x:0n;
 const F=[den,pos(2n*den-L0*(2n*den-r)),pos(2n*den-L0*(r-3n*den))].reduce((a,b)=>a<b?a:b);
 const U=[0n,L0*(2n*den-r)+16n*den,L0*(r-3n*den)+16n*den].reduce((a,b)=>a>b?a:b);
 const g=F<U?F:U;
 assert(g>=0n&&g<=den,"clipped high profile");
 if(g>0n)assert(L0*(r-2n*den)<16n*den||L0*(3n*den-r)<16n*den,"thin endcap");
 clipping++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt, finite-field reduced polynomials, atom allocations and structural integer decoders",
 digitSeparation,boundary,atomFill,wrapped,allocation,interpolation,decoderLabels,decoderCases,fanBounds,heldBounds,outside,scaleAudit,endcap,clipping,
 total:digitSeparation+boundary+atomFill+wrapped+allocation+interpolation+decoderLabels+decoderCases+fanBounds+heldBounds+outside+scaleAudit+endcap+clipping}));
