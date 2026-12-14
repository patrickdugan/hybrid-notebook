// Weighted extension of the generic exact regression fixtures.
// Every matrix has a common denominator 5. No circuit primitives.
const ck=(p,m)=>{if(!p)throw Error(m)};
const zero=()=>[0n,0n],add=([a,b],[c,d])=>[a+c,b+d],mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c],
 conj=([a,b])=>[a,-b],norm=([a,b])=>a*a+b*b,eq=([a,b],[c,d])=>a===c&&b===d;
const phases=[[1n,0n],[-1n,0n],[0n,1n],[0n,-1n]];
const min=(a,b)=>a<b?a:b;
let seed=0x51a3e22;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
function shuffle(n){const a=Array.from({length:n},(_,i)=>i);for(let j=n-1;j>0;j--){const k=rnd(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
const blank=(r,c)=>Array.from({length:r},()=>Array.from({length:c},zero));
function gram(f,c){const G=blank(c,c);for(const A of f)for(const row of A)for(let i=0;i<c;i++)for(let j=0;j<c;j++)G[i][j]=add(G[i][j],mul(conj(row[i]),row[j]));return G}
function energy(f){let e=0n;for(const A of f)for(const row of A)for(const x of row)e+=norm(x);return e}
function tr(A,B){let s=zero();for(let i=0;i<A[0].length;i++)for(let j=0;j<A.length;j++)s=add(s,mul(B[i][j],A[j][i]));return s}
function AB(A,B){return A.map(row=>B[0].map((_,j)=>row.reduce((s,x,k)=>add(s,mul(x,B[k][j])),zero())))}
function overlap(A,B){let e=0n;for(const a of A)for(const b of B)e+=norm(tr(a,b));return e}
let families=0,gramEntries=0,encoderChecks=0,decoderChecks=0,privatePairs=0,perLabelChecks=0,
 rankChecks=0,traceChecks=0,globalChecks=0,ledgerStrict=0,zeroLabels=0,maxPrivate=0;
let spectra=0,weightedLabelChecks=0,weightedGlobalChecks=0,ledgerSharper=0,weightedZeroMass=0,strictVsPeakEigenvalue=0;
for(let D=1;D<=8;D++)for(let d=1;d<=6;d++)for(let Z=1;Z<=5;Z++)for(let rep=0;rep<4;rep++){
 const A=Array.from({length:Z},()=>[]),B=Array.from({length:Z},()=>[]);
 // Generic randomized signed rectangular arrays with exact norm conservation.
 for(const weight of [3n,4n]){
  const order=shuffle(D);
  for(let i=0;i<D;i+=d){
   const a=blank(d,D),j=rnd(Z);
   for(let k=0;k<d&&i+k<D;k++)a[k][order[i+k]]=mul([weight,0n],phases[rnd(4)]);
   A[j].push(a);
  }
 }
 for(let z=0;z<Z;z++)for(const weight of [3n,4n]){
  const order=shuffle(d),rows=shuffle(D);
  for(let i=0;i<d;i+=D){
   const b=blank(D,d);
   for(let k=0;k<D&&i+k<d;k++)b[rows[k]][order[i+k]]=mul([weight,0n],phases[rnd(4)]);
   B[z].push(b);
  }
 }
 const g=gram(A.flat(),D);
 for(let i=0;i<D;i++)for(let j=0;j<D;j++){ck(eq(g[i][j],[i===j?25n:0n,0n]),"encoder TP");gramEntries++}
 encoderChecks++;
 let total=0n,ledger=0n,esum=0n;
 for(let z=0;z<Z;z++){
  const h=gram(B[z],d);
  for(let i=0;i<d;i++)for(let j=0;j<d;j++){ck(eq(h[i][j],[i===j?25n:0n,0n]),"decoder TP");gramEntries++}
  decoderChecks++;
  const o=overlap(A[z],B[z]),e=energy(A[z]),rb=BigInt(Math.min(D,d))*e*25n,cb=BigInt(d*d)*625n;
  ck(o<=rb,"rank cap");ck(o<=cb,"label cap");rankChecks++;perLabelChecks++;
  for(const a of A[z])for(const b of B[z]){
   const t=tr(a,b),ab=AB(a,b);
   const t2=ab.reduce((s,row,i)=>add(s,row[i]),zero());
   ck(eq(t,t2),"rectangular trace cycle");
   ck(norm(t)<=BigInt(d)*energy([ab]),"trace-energy bound");traceChecks++;privatePairs++;
  }
  if(!A[z].length){ck(o===0n,"zero label");zeroLabels++}
  total+=o;esum+=e;ledger+=min(rb,cb);maxPrivate=Math.max(maxPrivate,A[z].length*B[z].length);
 }
 ck(esum===BigInt(D)*25n,"energy total");
 const global=min(BigInt(Math.min(D,d)*D)*625n,BigInt(Z*d*d)*625n);
 ck(total<=ledger&&ledger<=global,"joint ledger");globalChecks++;if(ledger<global)ledgerStrict++;
 families++;
 const weightings=[
   Array.from({length:D},()=>1n),
   Array.from({length:D},(_,i)=>BigInt(D-i)),
   Array.from({length:D},(_,i)=>i===0?1n:0n),
   Array.from({length:D},(_,i)=>BigInt((i*i+3*i+rep+2)%11+1))
 ];
 for(const L of weightings){
  const S=L.reduce((x,y)=>x+y,0n);
  const ordered=[...L].sort((a,b)=>a>b?-1:a<b?1:0);
  const R=ordered.slice(0,Math.min(D,d)).reduce((x,y)=>x+y,0n);
  let total=0n,ledger=0n,eTotal=0n;
  for(let z=0;z<Z;z++){
   let e=0n,o=0n;
   for(const a of A[z]){
    for(const row of a)for(let i=0;i<D;i++)e+=L[i]*norm(row[i]);
    for(const b of B[z]){
     let t=zero();
     for(let i=0;i<D;i++)for(let k=0;k<d;k++)t=add(t,mul([L[i],0n],mul(b[i][k],a[k][i])));
     o+=norm(t);
    }
   }
   const rank=25n*R*e,cap=625n*R*R;
   ck(o<=rank&&o<=cap,"weighted label bound");weightedLabelChecks++;
   if(e===0n){ck(o===0n,"weighted zero mass");weightedZeroMass++}
   total+=o;ledger+=min(rank,cap);eTotal+=e;
  }
  ck(eTotal===25n*S,"weighted probability total");
  const aggregate=min(625n*R*S,625n*BigInt(Z)*R*R);
  ck(total<=ledger&&ledger<=aggregate,"weighted global bound");
  if(ledger<aggregate)ledgerSharper++;
  if(R<BigInt(d)*ordered[0])strictVsPeakEigenvalue++;
  spectra++;weightedGlobalChecks++;
 }
}

console.log(JSON.stringify({status:"PASS",scope:"generic weighted complex arrays",families,spectra,weightedLabelChecks,weightedGlobalChecks,ledgerSharper,weightedZeroMass,strictVsPeakEigenvalue,proof:"ANALYTIC",lean:"NOT_FORMALIZED"},null,2));
