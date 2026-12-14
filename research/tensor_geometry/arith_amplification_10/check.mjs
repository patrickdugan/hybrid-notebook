// ARITH-AMPLIFICATION-10: dependency-free exact component regressions.
// Run node check.mjs. No numerical evaluation of the primary spectral functionals.
const assert=(x,msg)=>{if(!x)throw Error(msg)};
const mod=(x,n)=>(x%n+n)%n;
const rep=(x,Q)=>{const r=mod(x,Q);return 2n*r>=Q?r-Q:r};
const max=(...xs)=>xs.reduce((a,b)=>a>b?a:b), min=(...xs)=>xs.reduce((a,b)=>a<b?a:b);
const pos=x=>x>0n?x:0n, abs=x=>x<0n?-x:x;
let fan=0,gap=0,nominal=0,overlap=0,localSplit=0,translation=0,factorFibres=0,models=0,assignments=0,repairLedger=0;
function geometry(hU,hA,hB,s){
  const hQ=pos(s);
  assert(max(hU,hA,hB)>=hQ,"union hull contains D");
  const hUprime=max(hU,hQ);
  assert(max(hU,hA,hB)===max(hUprime,hA,hB),"same nominal hull support");nominal++;
  const orig=pos(min(hA,hB)-hU),aug=pos(min(hA,hB)-hUprime);
  assert(aug<=orig,"overlap integrand nonincrease");overlap++;
}
// Normals and tangents for fan walls use integer directions, including
// non-axis orientations. L>=2*D0, D0=1 in normalized units.
for(let a=-3n;a<=3n;a++)for(let b=-3n;b<=3n;b++){
 if(a===0n&&b===0n)continue;
 const N=a*a+b*b;
 for(let s=-12n;s<=12n;s++)for(let t=-12n;t<=12n;t++){
  const nr=a*s+b*t,tr=-b*s+a*t;
  for(const L of [2n,5n,16n]){
   const hA=pos(-L*nr+2n*abs(tr)),hB=pos(L*nr+2n*abs(tr));
   const cover=max(hA,hB);
   assert(cover*cover>=N*(s*s+t*t),"fan walls cover D0 norm");
   geometry(max(0n,2n*s+t,-s+3n*t),hA,hB,s);fan++;
  }
 }
}
for(let s=-24n;s<=24n;s++)for(let t=-24n;t<=24n;t++)for(const scale of [1n,3n,11n]){
 const hA=pos(3n*scale*s-1024n*t),hB=pos(3n*scale*s+1024n*t);
 geometry(max(0n,s-t,-s+2n*t),hA,hB,s);gap++;
}
// Exact split label sets are unchanged by copying at Q: for fixed
// x, the new outputs are a deterministic copy of a fresh box pair.
// The whole pair, not a formal unfiltered power, is retained here.
for(let L=1n;L<=24n;L++)for(let x=-20n;x<=20n;x++){
 const labels=new Set();
 for(let r=0n;r<L;r++){
  const A=r,B=x-r;
  assert(A+B===x,"exact split");
  const C=3n*A-2n*B,D=C*B+A;
  assert(C===5n*r-2n*x&&D===(5n*r-2n*x)*(x-r)+r,"local gate identities");
  const t=mod(A,L),u=mod(B,L);
  assert(mod(t+u,L)===mod(x,L),"modular split");
  labels.add(t+","+u);localSplit++;
 }
 assert(BigInt(labels.size)===L,"fresh modular pair bijection");
}
// Repaired mask and carry relabeling, with large positive/negative z.
// The full first-share translation is invertible for each other share.
for(const q of [2n,3n,5n])for(let k=1;k<=3;k++){
 const Q=q**BigInt(k),beta=k%2?-Q:Q;
 for(const y of [-Q-2n,-1n,0n,1n,Q+7n])
 for(const z of [-Q*Q-3n,-Q-1n,0n,Q+1n,Q*Q+5n]){
  const out=new Set();
  for(let a=0n;a<min(Q,20n);a++)for(let b=0n;b<Q;b++){
   const U1=rep(a,Q),U2=rep(b,Q),U3=rep(y-z-U1-U2,Q);
   const diff=y-z-U1-U2-U3;
   assert(diff%beta===0n,"original carry integral");
   const C=diff/beta,U1p=rep(U1+z,Q),diffp=z+U1-U1p;
   assert(diffp%beta===0n,"translation quotient integral");
   const Cp=C+diffp/beta;
   assert(U1p+U2+U3+beta*Cp===y,"y-only exact share identity");
   assert(rep(U1p-z,Q)===U1&&Cp+(U1p-z-U1)/beta===C,"inverse local map");
   out.add(U1p+","+U2);translation++;
  }
  assert(BigInt(out.size)===min(Q,20n)*Q,"bijection on tested share fibre");factorFibres++;
 }
}
// Exact two-site prices reduce to alphabet cardinalities. No entropy
// average over cut ranks or unknown spectral point is used.
function tuples(rows,fields){return BigInt(new Set(rows.map(row=>fields.map(k=>row[k]).join(","))).size)}
for(let q=2n;q<=23n;q++){
 const R=q**3n;
 for(const arm of [0n,1n]){
  const rows=[],prefixFibre=new Map();
  for(let p=0n;p<q;p++)for(let x=0n;x<q;x++)for(let y=0n;y<q;y++){
   const z=x+arm*q*p,w=y-z,prefix=mod(w,q),full=mod(w,R);
   rows.push({p,x,y,z,w,prefix,full});
   const key=p+","+x;
   if(!prefixFibre.has(key))prefixFibre.set(key,new Set());
   prefixFibre.get(key).add(prefix);
   assert(mod(y-prefix,q)===x,"J prefix recovers x given y");assignments++;
  }
  assert([...prefixFibre.values()].every(set=>BigInt(set.size)===q),"H uniform prefix on each input fibre");
  const full=arm===0n?2n*q-1n:q*q+q-1n;
  assert(tuples(rows,["w"])===full&&tuples(rows,["full"])===full,"exact full mask alphabet");
  assert(tuples(rows,["prefix"])===q,"H prefix price");
  assert(tuples(rows,["p","y"])===q*q,"J base price");
  assert(tuples(rows,["p","y","prefix"])===q**3n,"J prefix price");
  assert(tuples(rows,["p","y","full"])===q**3n,"J full price");
  assert(tuples(rows,["p","x","z"])===q*q,"H unconditional repair");
  assert(tuples(rows,["p","y","x","z"])===q**3n,"J unconditional repair");
  assert(tuples(rows,["prefix","p","x","z"])===q**3n,"H prefix repair");
  assert(tuples(rows,["full","p","x","z"])===q**3n,"H full repair");
  assert(tuples(rows,["p","y","prefix","x","z"])===q**3n,"J prefix repair");
  assert(tuples(rows,["p","y","full","x","z"])===q**3n,"J full repair");
  // e=log(q^2/full). Check sign via integers and the repair-gap identity
  // after exponentiating: exp(rho_H-rho_J-L_in)=(q^3/full)/q.
  assert((q*q>full)===(arm===0n),"opposite signs with identical prefix");
  assert(tuples(rows,["full","p","x","z"])===q*(q*q),"exponentiated repair ledger");repairLedger++;
  models++;
 }
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt and finite-ring/label counts",fan,gap,nominal,overlap,localSplit,translation,factorFibres,models,assignments,repairLedger,total:fan+gap+nominal+overlap+localSplit+translation+factorFibres+models+assignments+repairLedger}));
