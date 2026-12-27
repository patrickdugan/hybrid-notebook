// Exact consistency audit of abstract serial linear-map families.
// Real integer numerators over a shared denominator 5 per stage.
const ck=(p,m)=>{if(!p)throw Error(m)};
let seed=0x1727d9;
const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
function shuffle(n){const a=Array.from({length:n},(_,i)=>i);for(let j=n-1;j>0;j--){const k=rnd(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
const zero=(r,c)=>Array.from({length:r},()=>Array(c).fill(0n));
function family(input,output,Z){
 const F=Array.from({length:Z},()=>[]);
 for(const s of [3n,4n]){
  const cols=shuffle(input);
  for(let start=0;start<input;start+=output){
   const T=zero(output,input),rows=shuffle(output);
   for(let i=0;i<output&&start+i<input;i++)T[rows[i]][cols[start+i]]=rnd(2)?s:-s;
   F[rnd(Z)].push(T);
  }
 }
 return F;
}
function mul(A,B){return A.map(row=>B[0].map((_,j)=>row.reduce((s,v,i)=>s+v*B[i][j],0n)))}
function gramCheck(F,D,scale){
 let count=0;
 for(let i=0;i<D;i++)for(let j=0;j<D;j++){
  const v=F.reduce((s,A)=>s+A.reduce((t,row)=>t+row[i]*row[j],0n),0n);
  ck(v===(i===j?scale:0n),"Gram mismatch");count++;
 }
 return count;
}
function energy(A){return A.reduce((s,row)=>s+row.reduce((t,x)=>t+x*x,0n),0n)}
const trace=A=>A.reduce((s,row,i)=>s+row[i],0n);
const traceW=(A,L)=>A.reduce((s,row,i)=>s+L[i]*row[i],0n);
const min=(a,b)=>a<b?a:b;
let cases=0,gramEntries=0,branches=0,cutChecks=0,weightedChecks=0,firstTighter=0,secondTighter=0,ties=0,zeroPrefixes=0;
let prefixChecks=0,spectrumChecks=0,ledgerChecks=0,strictLedger=0,weightedZeroPrefixes=0;
const scale=15625n;
for(let D=1;D<=5;D++)for(let m=1;m<=5;m++)for(let n=1;n<=5;n++)
for(let Z=1;Z<=3;Z++)for(let Y=1;Y<=3;Y++)for(let rep=0;rep<2;rep++){
 const A=family(D,m,Z),C=Array.from({length:Z},()=>family(m,n,Y)),
  B=Array.from({length:Z},()=>Array.from({length:Y},()=>family(n,D,1)[0]));
 gramEntries+=gramCheck(A.flat(),D,25n);
 const early=[],late=[];
 for(let z=0;z<Z;z++){
  gramEntries+=gramCheck(C[z].flat(),m,25n);
  early[z]=[];
  late[z]=[];
  for(let y=0;y<Y;y++){
   gramEntries+=gramCheck(B[z][y],n,25n);
   for(const c of C[z][y])for(const b of B[z][y])early[z].push(mul(b,c));
   late[z][y]=[];
   for(const a of A[z])for(const c of C[z][y])late[z][y].push(mul(c,a));
   if(!late[z][y].length)zeroPrefixes++;
  }
  gramEntries+=gramCheck(early[z],m,625n);
 }
 gramEntries+=gramCheck(late.flat(2),D,625n);
 let N1=0n,N2=0n;
 const L=Array.from({length:D},(_,i)=>BigInt(D-i)),S=L.reduce((a,b)=>a+b,0n);
 let W1=0n,W2=0n;
 for(let z=0;z<Z;z++){
  for(const a of A[z])for(const d of early[z]){
   const T=mul(d,a),t=trace(T),w=traceW(T,L);
   N1+=t*t;W1+=w*w;branches++;
  }
  for(let y=0;y<Y;y++)for(const e of late[z][y])for(const b of B[z][y]){
   const T=mul(b,e),t=trace(T),w=traceW(T,L);N2+=t*t;W2+=w*w;
  }
 }
 ck(N1===N2&&W1===W2,"cut regrouping mismatch");
 const cap=(d,z)=>scale*min(BigInt(D*Math.min(D,d)),BigInt(z*d*d));
 const c1=cap(m,Z),c2=cap(n,Z*Y);
 ck(N1<=c1&&N1<=c2,"two-cut necessary bound");cutChecks+=2;
 if(c1<c2)firstTighter++;else if(c2<c1)secondTighter++;else ties++;
 const wcap=(d,z)=>{const l=L.slice(0,Math.min(d,D)).reduce((a,b)=>a+b,0n);return scale*min(l*S,BigInt(z)*l*l)};
 ck(W1<=wcap(m,Z)&&W1<=wcap(n,Z*Y),"weighted two-cut bound");weightedChecks+=2;
 // Audit the full public-prefix probability ledger on the very same maps.
 for(const L2 of [L,Array.from({length:D},()=>1n),Array.from({length:D},(_,i)=>i===0?1n:0n)]){
   const S2=L2.reduce((a,b)=>a+b,0n);
   const R=d=>L2.slice(0,Math.min(d,D)).reduce((a,b)=>a+b,0n);
   const mass=F=>F.reduce((u,T)=>u+T.reduce((v,row)=>v+row.reduce((w,x,i)=>w+L2[i]*x*x,0n),0n),0n);
   const numer=F=>F.reduce((v,T)=>{const t=traceW(T,L2);return v+t*t},0n);
   let P=0n,Q=0n,E1=0n,E2=0n,F1=0n,F2=0n;
   for(let z=0;z<Z;z++){
     const p=mass(A[z]);E1+=p;let qsum=0n;
     const ov=numer(A[z].flatMap(a=>early[z].map(d=>mul(d,a))));F1+=ov;
     const pcap=min(625n*R(m)*p,scale*R(m)**2n);
     ck(ov<=pcap,"early weighted ledger");ledgerChecks++;P+=pcap;
     for(let y=0;y<Y;y++){
       const q=mass(late[z][y]);qsum+=q;E2+=q;
       const ov2=numer(late[z][y].flatMap(a=>B[z][y].map(d=>mul(d,a))));F2+=ov2;
       const qcap=min(25n*R(n)*q,scale*R(n)**2n);
       ck(ov2<=qcap,"late weighted ledger");ledgerChecks++;Q+=qcap;
       if(q===0n){ck(ov2===0n,"zero prefix");weightedZeroPrefixes++}
     }
     ck(qsum===25n*p,"prefix mass marginal");prefixChecks++;
   }
   ck(E1===25n*S2&&E2===625n*S2,"mass normalization");
   ck(F1===F2&&F1<=min(P,Q),"overlap and ledger consistency");
   const aggregate=d=>scale*R(d)*S2;
   const global=min(min(aggregate(m),scale*BigInt(Z)*R(m)**2n),
                    min(aggregate(n),scale*BigInt(Z*Y)*R(n)**2n));
   ck(min(P,Q)<=global,"ledger versus aggregate");
   if(min(P,Q)<global)strictLedger++;
   spectrumChecks++;
 }
 cases++;
}
// Local overlap is not multiplicative under serial composition.
const P=[[1n,0n],[0n,-1n]],Q=mul(P,P);
ck(trace(P)===0n&&trace(Q)===2n,"phase cancellation control");
console.log(JSON.stringify({status:"PASS",scope:"abstract serial linear-map normalization and cut consistency",cases,gramEntries,branches,cutChecks,weightedChecks,firstTighter,secondTighter,ties,zeroPrefixes,prefixChecks,spectrumChecks,ledgerChecks,strictLedger,weightedZeroPrefixes,localFidelityProductCounterexample:{local:[0,0],joint:1},lean:"SEPARATE_STRICT_CI"},null,2));
