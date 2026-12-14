"use strict";
// Exact low-to-high transfer for three-time carry-reflection correlations.
// Node >=18. No external packages, stationary Gram solves, or depth sweeps.
const ck=(x,m)=>{if(!x)throw Error(m)};
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a}
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"division");if(b<0n){a=-a;b=-b}let g=gcd(a,b);return [a/g,b/g]}
const add=(x,y)=>Q(x[0]*y[1]+y[0]*x[1],x[1]*y[1]),mul=(x,y)=>Q(x[0]*y[0],x[1]*y[1]),neg=x=>[-x[0],x[1]],sub=(x,y)=>add(x,neg(y)),eq=(x,y)=>x[0]*y[1]===x[1]*y[0],fmt=x=>x[1]===1n?String(x[0]):x[0]+"/"+x[1];
const sq=x=>mul(x,x),sum=x=>x.reduce(add,Q(0)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0n);
const zmat=n=>Array.from({length:n},()=>Array(n).fill(0n));
const eye=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(i===j)));
const tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
function mm(A,B){let C=zmat(A.length);for(let i=0;i<A.length;i++)for(let k=0;k<B.length;k++)if(A[i][k])for(let j=0;j<B[0].length;j++)if(B[k][j])C[i][j]+=A[i][k]*B[k][j];return C}
const mvec=(A,x)=>A.map(r=>dot(r,x)),frobPair=(A,B)=>A.reduce((s,r,i)=>s+dot(r,B[i]),0n);
function parity(n){let p=0;for(;n;n&=n-1)p^=1;return p}
function bits(i,n){return Array.from({length:n},(_,j)=>(i>>(n-1-j))&1)}
function index(a){return a.reduce((s,x)=>2*s+x,0)}
// a=0 is output comparison y<x, a=1 is input comparison x+y>=R.
function ft(a,d){
 return [[2*+(d===0),+(d===1)+(a?1:-1)*+(d===2)],
         [0,+(d===0)+(a?-1:1)*+(d===3)]];
}
function update(a,r,x,y){return a?(x!==y?r:x):(x===y?r:+(x>y))}
function transfer(a,b,s,e){
 const N=2**(4+e),M=zmat(N),u=[],v=[];
 for(let i=0;i<N;i++){
   const [c,c2,p,q,...f]=bits(i,4+e);
   u[i]=BigInt(c===0&&c2===0&&f.every(x=>x===0));
   v[i]=p===1&&q===1?(f.reduce((a,b)=>a+b,0)%2?-1n:1n):0n;
   for(let k=0;k<16;k++){
     const [x,y,X,Y]=bits(k,4),z=y+s*(x+c),Z=Y+s*(X+c2);
     const c1=(z>>1)&1,c21=(Z>>1)&1,d=(x^X)+2*(y^Y),g=(x^X)+2*((z&1)^(Z&1));
     const P=ft(a,d),R=ft(b,g),f1=f.map((r,j)=>update(s===1?1:0,r,j?X:x,j?Y:y));
     for(let p1=0;p1<2;p1++)for(let q1=0;q1<2;q1++)M[i][index([c1,c21,p1,q1,...f1])]+=BigInt(P[p][p1]*R[q][q1]);
   }
 }
 return {M,u,v};
}
// Rational generating functions P(z)/Q(z), ascending coefficients.
// Denominators are left with their integer constant coefficients.
function candidate(a,b,e){
 if(a!==b){
   if(e===0)return [[16,-16,-4],[16,-16,-1,1],[1,4,-4]];
   if(e===1)return [[16,-10],[16,-10,1],[2,8]];
   return [[16,-12,-5],[16,-16,-1,1],[1,4,-4]];
 }
 if(e===0)return [a===0?[-8,6,1]:[-8,14,-7],[-8,14,-7,1],[1,2,4]];
 if(e===1)return [a===0?[-64,24,2]:[-64,56,-14],[-64,56,-14,1],[2,4,8]];
 return [[-4],[-4,1],[4]];
}
function polyMul(a,b){let c=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>c[i+j]+=x*y));return c}
const expectedLimit=(a,b,e)=>e===1?Q(0):e===2?(a!==b?Q(-1,15):Q(0)):(a!==b?Q(-4,15):Q(1,3));
function certifiedTransfer(){
 let rows=[],recurrenceChecks=0,lookup=new Map();
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let s of [1,-1])for(let e=0;e<3;e++){
   let {M,u,v}=transfer(a,b,s,e),[p,q,roots]=candidate(a,b,e),d=q.length-1,N=M.length;
   ck(JSON.stringify(roots.reduce((a,r)=>polyMul(a,[-r,1]),[1]))===JSON.stringify(q),"denominator factors");
   ck(p.length<=q.length-1&&q[0]!==0,"proper fraction");
   let x=v,nums=[];
   for(let n=0;n<=d+N-1;n++){nums.push(dot(u,x));x=mvec(M,x)}
   // For n>=d the residual equals u M^(n-d) v' /16^n.
   // N consecutive zeros suffice by Cayley-Hamilton.
   for(let n=0;n<nums.length;n++){
     let z=0n;for(let j=0;j<=Math.min(n,d);j++)z+=BigInt(q[j])*16n**BigInt(j)*nums[n-j];
     ck(z===BigInt(p[n]||0)*16n**BigInt(n),"generating function certificate");recurrenceChecks++;
   }
   let limit=roots.includes(1)?Q(-p.reduce((a,b)=>a+b,0),q.reduce((a,b,i)=>a+i*b,0)):Q(0);
   ck(eq(limit,expectedLimit(a,b,e)),"exact rational limit");
   const key=[a,b,s,e].join(",");
   lookup.set(key,nums.slice(0,4).map((x,n)=>Q(x,16n**BigInt(n))));
   rows.push({first_type:a,last_type:b,middle_sign:s,middle_insertions:e,dimension:N,numerator:p,denominator:q,poles:roots,limit:fmt(limit),checked_coefficients:nums.length,first_values:lookup.get(key).map(fmt)});
 }
 return {rows,recurrenceChecks,lookup};
}
function xy(i,n){let x=0,y=0;for(let k=0;k<n;k++){x|=((i>>(2*k))&1)<<k;y|=((i>>(2*k+1))&1)<<k}return [x,y]}
function word(x,y,n){let i=0;for(let k=0;k<n;k++){i|=((x>>k)&1)<<(2*k);i|=((y>>k)&1)<<(2*k+1)}return i}
function signedStep(n,s,e){
 const d=4**n,R=2**n,H=Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>BigInt(parity(i&j)?-1:1))),A=zmat(d);
 for(let i=0;i<d;i++){
   const [x,y]=xy(i,n),z=y+s*x,carry=s===1?+(z>=R):+(z<0),o=word(x,((z%R)+R)%R,n);
   A[o]=H[i].map(x=>e&&carry?-x:x);
 }
 return A;
}
function predicted(n,signs,e,f,lookup){
 const a0=(e^f)&1,a2=((e^f)>>2)&1,b1=(e>>1)&1,b2=(f>>1)&1,mid=b1^b2;
 if(!a0||!a2){
   const len=a0+a2+mid;
   return Q(1,2n**BigInt(n*len));
 }
 const type0=+(signs[0]===-1),type2=+(signs[2]===1);
 const k=[type0,type2,signs[1],b1+b2].join(",");
 return lookup.get(k)[n];
}
function independent(lookup){
 let fixtures=0,gramEntries=0,products=0;
 for(let n=1;n<=3;n++)for(let code=0;code<8;code++){
   const signs=Array.from({length:3},(_,i)=>code>>i&1?-1:1),d=4**n,R=2**n;
   const V=signs.map(s=>[signedStep(n,s,0),signedStep(n,s,1)]),U=[];
   for(let e=0;e<8;e++){let A=eye(d);for(let j=0;j<3;j++)A=mm(V[j][e>>j&1],A);U.push(A);products++}
   let norm=BigInt(d)*BigInt(R)**6n;
   for(let e=0;e<8;e++)for(let f=0;f<8;f++){
     const t=Q(frobPair(U[e],U[f]),norm);
     ck(eq(t,predicted(n,signs,e,f,lookup)),"direct independent Walsh-history Gram");gramEntries++;
   }
   fixtures++;
 }
 return {fixtures,gramEntries,products};
}
function stationarySpectra(){
 let rows=[];
 for(let code=0;code<8;code++){
   const s=Array.from({length:3},(_,i)=>code>>i&1?-1:1),a=+(s[0]===-1),b=+(s[2]===1),c=expectedLimit(a,b,0),d=expectedLimit(a,b,2);
   const M=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>i===j?Q(1,8):((i^j)===5?mul((i&2)?d:c,Q(1,8)):Q(0))));
   const eig=[c,d].flatMap(t=>[1,-1].flatMap(k=>Array(2).fill(mul(add(Q(1),mul(Q(k),t)),Q(1,8)))));
   ck(eq(sum(eig),Q(1))&&eig.every(x=>x[0]>0n),"exact positive triple spectrum");
   const p=sum(eig.map(sq));ck(eq(p,sum(M.flat().map(sq))),"purity by entries");
   ck(eq(p,s[0]===s[2]?Q(467,3600):Q(19,144)),"closed purity");
   // Both adjacent reductions are I/4 by direct trace over endpoint.
   for(let bit of [0,2])for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const ins=(x,a)=>bit===0?2*x+a:x+4*a;
     ck(eq(add(M[ins(i,0)][ins(j,0)],M[ins(i,1)][ins(j,1)]),Q(i===j?1:0,4)),"adjacent maximally mixed");
   }
   const classical=Array.from({length:8},(_,w)=>{
     let p=Q(0);
     for(let i=0;i<8;i++)for(let j=0;j<8;j++)p=add(p,mul(M[i][j],Q(parity((i^j)&w)?-1:1,8)));
     ck(eq(p,Q(6-s[0]*s[2]*(parity(w&5)?-1:1),48)),"exact computational record distribution");
     return p;
   });
   const parityMean=sum(classical.map((p,w)=>mul(p,Q(parity(w&5)?-1:1))));
   ck(eq(parityMean,Q(-s[0]*s[2],6)),"next-nearest parity mean");
   rows.push({signs:s,correlation:fmt(c),conjugated_correlation:fmt(d),spectrum:eig.map(fmt),purity:fmt(p),adjacent_reductions:"I/4",computational_probabilities:classical.map(fmt),record_parity_mean:fmt(parityMean)});
 }
 // e^(7/10)>2 by the first four Taylor terms, giving ln2<7/10.
 ck(6000n+4200n+1470n+343n>12000n,"ln2 rational upper");
 return {rows,uniform_entropy_deficit_lower:"17/630",adjacent_reduction_entries:256,computational_probability_checks:64};
}
function uniformParity(){
 let reconstructed=0,signWords=0;
 for(let L=3;L<=8;L++)for(let s=0;s<2**L;s++){
   const counts=Array(2**(L-2)).fill(0);
   for(let w=0;w<2**L;w++){
     let y=0;
     for(let i=0;i<L-2;i++)y|=((w>>i^w>>(i+2)^s>>i^s>>(i+2)^1)&1)<<i;
     // Given the first two record bits and the signed edge bits,
     // reconstruct all remaining bits in increasing temporal order.
     let z=w&3;
     for(let i=0;i<L-2;i++)z|=(((y>>i)^(z>>i)^(s>>i)^(s>>(i+2))^1)&1)<<(i+2);
     ck(w===z,"signed path reconstruction");
     counts[y]++;reconstructed++;
   }
   ck(counts.every(x=>x===4),"uniform signed edge bits");
   signWords++;
 }
 // With mean 1/6, threshold 1/12, bounded score <=1,
 // weight >= (1/6-1/12)/(1-1/12)=1/11.
 ck(eq(mul(Q(1,11),sub(Q(1),Q(1,12))),sub(Q(1,6),Q(1,12))),"mass bound");
 ck(eq(mul(Q(1,2),sq(Q(1,12))),Q(1,288)),"Chernoff exponent");
 return {signWords,reconstructed,threshold:"1/12",mass_lower:"1/11",uniform_log_fraction_upper_per_edge:"-1/288"};
}
function run(){
 const c=certifiedTransfer();
 return {status:"PASS_EXACT_THREE_TIME_CARRY_LAW",parent:"d442a99c5d13fb4ba43f521ab60f58c4490b0a83",transfers:c.rows,recurrenceChecks:c.recurrenceChecks,independent:independent(c.lookup),stationary:stationarySpectra(),uniformParity:uniformParity(),qpu_seconds:0,native_compilations:0};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
