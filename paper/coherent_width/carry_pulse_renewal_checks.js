"use strict";
// Pulse-count first-return renewal: exact rational regression checks.
// Node >=18; no dependencies, no stationary fixed-point solve.
const ck=(v,m)=>{if(!v)throw Error(m)};
const abs=a=>a<0n?-a:a;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a}
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"denominator");if(b<0n){a=-a;b=-b}const g=gcd(a,b);return [a/g,b/g]}
const Z=Q(0),I=Q(1),add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]),sub=(a,b)=>add(a,[-b[0],b[1]]),div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]),sq=a=>mul(a,a),pow=(a,n)=>Q(a[0]**BigInt(n),a[1]**BigInt(n)),eq=(a,b)=>a[0]*b[1]===b[0]*a[1],le=(a,b)=>a[0]*b[1]<=b[0]*a[1],fmt=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const sum=a=>a.reduce(add,Z);
const alpha=Q(10,13),lambda=Q(39,20),q=Q(3,2);
const pi=r=>mul(sub(I,alpha),pow(alpha,r-2));
const count=w=>[...w].filter(c=>c!=="0").length;
function words(n,k=4){return Array.from({length:k**n},(_,i)=>i.toString(k).padStart(n,"0").split("").reverse().join(""))}
function parity(x){let y=0;for(;x;x&=x-1)y^=1;return y}
function marginal(A){
 const d=A.length/2;
 return A.slice(0,d).map((r,i)=>r.slice(0,d).map((x,j)=>mul(Q(1,2),add(x,A[i+d][j+d]))));
}
function initial(){
 // Exact three-time marginals pinned in CARRY_FIRST_RETURN, Section 3.2.
 const X=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>Q(i===j?1:0)));
 const H=X.map(r=>r.slice());
 for(let i=0;i<8;i++){
   const z=(i&1)===(i>>2)?1:-1;
   X[i][i]=sub(X[i][i],Q(z,6));X[i][i^2]=Q(-z,10);
   for(let p of [3,6,5]){
      const same=(i&p)===0||(i&p)===p;
      H[i][i^p]=p===5?Q(same?-119:153,945):(same?Q(1,3):Q(-1,5));
   }
 }
 const xs=[X],hs=[H];for(let j=0;j<3;j++){xs.unshift(marginal(xs[0]));hs.unshift(marginal(hs[0]))}
 const a=new Map([["",I]]),b=new Map(),rows=[],nonzero=[];
 let checks=0;
 for(let n=1;n<=3;n++){
   const D=1<<n,gh=xs[n].map(r=>Array.from({length:D},(_,j)=>mul(Q(1,D),sum(r.map((x,i)=>mul(x,hs[n][i][j]))))));
   const E=Array(Math.max(1,n-1)).fill(Z);
   let J=Z,P=Z;
   for(let w of words(n)){
     const letters=[...w].map(Number),flip=letters.reduce((s,x,j)=>s+((x>>1)<<j),0),sign=letters.reduce((s,x,j)=>s+((x&1)<<j),0);
     let v=sum(gh.map((r,i)=>mul(Q(parity(i&sign)?-1:1),r[i^flip])));
     J=add(J,sq(v));P=add(P,mul(Q(parity(flip&sign)?-1:1,D),sq(v)));
     a.set(w,v);
     for(let j=1;j<n;j++)v=sub(v,mul(b.get(w.slice(0,j)),a.get(w.slice(j))));
     b.set(w,v);checks++;
     if(n===1)ck(eq(v,w==="0"?I:Z),"stationary first letter");
     if(n>1){
        if(w[0]==="0"||w.at(-1)==="0")ck(eq(v,Z),"first-return endpoints");
        if(v[0]){
           const k=count(w.slice(1,-1));E[k]=add(E[k],sq(v));
           if(n===3)nonzero.push({word:w,amplitude:fmt(v),interior_pulses:k});
        }
     }
   }
   rows.push({n,J:fmt(J),P:fmt(P),E:E.map(fmt)});
 }
 ck(rows[1].J==="242/225"&&rows[1].E[0]==="17/225","two-time pins");
 ck(rows[2].J==="244764326/200930625"&&rows[2].P==="12152089/80372250","three-time pins");
 const E0=Q(17,225),E10=Q(210002,4100625),E11=Q(353417,22325625);
 ck(rows[2].E[0]===fmt(E10)&&rows[2].E[1]===fmt(E11),"pulse decomposition");
 ck(eq(add(E10,E11),Q(13470851,200930625)),"old total");
 const init=add(E0,mul(Q(2,3),add(mul(alpha,E10),E11)));
 // Use the old finite-width coupling norm bound; weights <=1.
 const eps=Q(1,1000),root=Q(837,1000),tail=Q(7,10);
 ck(le(tail,sq(root)),"outward square root");
 ck(le(Q(54,53*6**8),sq(eps)),"pinned weighted error bound");
 const upper=add(init,mul(Q(4,9),sq(add(root,eps))));
 const threshold=mul(sub(lambda,I),sub(lambda,q));
 ck(eq(threshold,Q(171,400))&&le(upper,threshold)&&!eq(upper,threshold),"refined conditional tail budget");
 ck(eq(alpha,div(q,lambda)),"geometric pulse weights");
 ck(eq(div(Q(7,60),sub(I,Q(5,6))),tail),"pointwise tail envelope");
 return {checks,rows,nonzero_length_three_returns:nonzero,alpha:fmt(alpha),lambda:fmt(lambda),q:fmt(q),
         refined_initial:fmt(init),finite_tail_target:fmt(tail),conditional_upper:fmt(upper),threshold:fmt(threshold),infinite_tail_checked:false};
}
function parses(w){
 if(!w.length)return [[]];
 const out=[];
 if(w[0]==="0")for(const p of parses(w.slice(1)))out.push(["0",...p]);
 else for(let j=2;j<=w.length;j++)if(w[j-1]!=="0")for(const p of parses(w.slice(j)))out.push([w.slice(0,j),...p]);
 return out;
}
function parseWeight(p){return p.reduce((a,t)=>mul(a,t==="0"?I:pi(count(t))),I)}
function parseChecks(){
 let masks=0,tilings=0;
 const S=[I,Z];
 for(let k=2;k<=10;k++)S[k]=sum(Array.from({length:k-1},(_,j)=>mul(pi(j+2),S[k-j-2])));
 for(let n=0;n<=10;n++)for(let w of words(n,2)){
   // words(0) is normalized below to the empty word.
   if(n===0)w="";
   const ps=parses(w),K=count(w),s=sum(ps.map(parseWeight));
   ck(eq(s,S[K])&&le(s,I),"partition weight depends only on pulse count");
   masks++;tilings+=ps.length;
 }
 return {masks,tilings,partition_weights:S.map(fmt)};
}
function synthetic(){
 // A signed synthetic renewal series, with arbitrary internal zeros and
 // excursions of length 2..4, to check the wordwise and summed inequalities.
 function b(w){
   if(w.length===1)return w==="0"?I:Z;
   if(w.length>4||w[0]==="0"||w.at(-1)==="0")return Z;
   const t=[...w].reduce((s,c,j)=>s+(j+1)*Number(c),0)+w.length;
   return Q(t%7-3,12);
 }
 let checks=0,tilings=0,rows=[];
 const R=[I],d=[Z];
 for(let n=1;n<=6;n++){
   d[n]=sum(words(n).map(w=>n===1?sq(b(w)):(w[0]!=="0"&&w.at(-1)!=="0"?div(sq(b(w)),pi(count(w))):Z)));
   R[n]=sum(Array.from({length:n},(_,j)=>mul(d[j+1],R[n-j-1])));
   let J=Z,C=Z;
   for(let w of words(n)){
     const ps=parses(w),amp=p=>p.reduce((x,t)=>mul(x,b(t)),I);
     const a=sum(ps.map(amp)),bound=sum(ps.map(p=>div(sq(amp(p)),parseWeight(p))));
     ck(le(sq(a),bound),"wordwise weighted Cauchy-Schwarz");checks++;tilings+=ps.length;
     J=add(J,sq(a));C=add(C,bound);
   }
   ck(eq(C,R[n])&&le(J,R[n]),"summed nonnegative renewal");
   rows.push({n,J:fmt(J),majorant:fmt(R[n])});
 }
 return {checks,tilings,rows};
}
function gapResum(){
 // Noncommuting integer matrices: independently group all intermediate
 // words by zero gaps. The grouping is algebraic and preserves time order.
 const mm=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,x,i)=>s+x*B[i][j],0n)));
 const M0=[[1n,2n],[0n,1n]],M1=[[0n,1n],[1n,1n]],Id=[[1n,0n],[0n,1n]];
 const power=(A,k)=>{let z=Id;for(let j=0;j<k;j++)z=mm(A,z);return z};
 const zero=()=>[[0n,0n],[0n,0n]],plus=(A,B)=>A.map((r,i)=>r.map((x,j)=>x+B[i][j]));
 const same=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
 function comps(n,k){if(k===1)return [[n]];const a=[];for(let i=0;i<=n;i++)for(const r of comps(n-i,k-1))a.push([i,...r]);return a}
 let checks=0;
 for(let m=0;m<=9;m++)for(let k=0;k<=m;k++){
   let A=zero(),B=zero();
   for(let w0 of words(m,2)){
     let w=m?w0:"";if(count(w)!==k)continue;
     let t=Id;for(let c of w)t=mm(c==="0"?M0:M1,t);A=plus(A,t);
   }
   for(let gaps of comps(m-k,k+1)){
     let t=power(M0,gaps[0]);
     for(let i=1;i<=k;i++)t=mm(power(M0,gaps[i]),mm(M1,t));
     B=plus(B,t);
   }
   ck(same(A,B),"ordered gap resummation");checks++;
 }
 return {checks};
}
function run(){return {status:"PASS_EXACT_PULSE_COUNT_RENEWAL",parent:"d3df4c69e5b81914f9677b3f50b2d0cbace2cfb9",initial:initial(),parse:parseChecks(),synthetic:synthetic(),gap:gapResum(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
