"use strict";
// Exact carry-reflection spectral decimation and one-sided history checks.
// Node >=18, standard library. No stationary fixed-point solves.
const check=(x,m)=>{if(!x)throw Error(m)};
const gcd=(a,b)=>b?gcd(b,a%b):a<0n?-a:a;
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);check(b>0n,"positive denominator");let g=gcd(a,b);return [a/g,b/g]}
const add=(x,y)=>Q(x[0]*y[1]+y[0]*x[1],x[1]*y[1]);
const mul=(x,y)=>Q(x[0]*y[0],x[1]*y[1]);
const eq=(x,y)=>x[0]*y[1]===x[1]*y[0],le=(x,y)=>x[0]*y[1]<=x[1]*y[0];
const fmt=x=>x[1]===1n?String(x[0]):x[0]+"/"+x[1];
function choose(n,k){if(k<0||k>n)return 0n;k=Math.min(k,n-k);let r=1n;for(let j=1;j<=k;j++)r=r*BigInt(n-j+1)/BigInt(j);return r}
const central=m=>Q(choose(2*m,m),4n**BigInt(m));
const parity=x=>{let p=0;for(;x;x&=x-1)p^=1;return p};
const mat=(d,f)=>Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>BigInt(f(i,j))));
const eye=d=>mat(d,(i,j)=>i===j?1:0),zero=d=>mat(d,()=>0);
const tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const trace=A=>A.reduce((s,r,i)=>s+r[i],0n);
const mm=(A,B)=>{
  const C=zero(A.length);
  for(let i=0;i<A.length;i++)for(let k=0;k<B.length;k++)if(A[i][k]){
    const a=A[i][k];for(let j=0;j<B[0].length;j++)if(B[k][j])C[i][j]+=a*B[k][j];
  }return C
};
const scale=(A,a)=>A.map(r=>r.map(x=>x*a));
const same=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
const dot=(A,B)=>A.reduce((s,r,i)=>s+r.reduce((z,x,j)=>z+x*B[i][j],0n),0n);
function power(A,k){let T=eye(A.length);while(k){if(k&1)T=mm(A,T);k>>=1;if(k)A=mm(A,A)}return T}
function xy(i,n){let x=0,y=0;for(let k=0;k<n;k++){x|=((i>>(2*k))&1)<<k;y|=((i>>(2*k+1))&1)<<k}return [x,y]}
function word(x,y,n){let i=0;for(let k=0;k<n;k++){i|=((x>>k)&1)<<(2*k);i|=((y>>k)&1)<<(2*k+1)}return i}
const walsh=d=>mat(d,(i,j)=>parity(i&j)?-1:1);
function reflection(n,t){let d=4**n,R=2**n;return Array.from({length:d},(_,i)=>{let [x,y]=xy(i,n);return BigInt((t===0?y<x:x+y>=R)?-1:1)})}
function diag(a){return mat(a.length,(i,j)=>i===j?a[i]:0)}
function productReflection(n,a,b){let d=4**n,H=walsh(d);return mm(mm(diag(reflection(n,a)),H),mm(diag(reflection(n,b)),H))}
function moment(n,k){
 if(k===0)return Q(1);
 let a=Math.abs(k),v=0;while(a%3===0){v++;a/=3}
 let s=0n;for(let j=0;j<=Math.min(n,v);j++)s+=choose(n,j)*3n**BigInt(j);
 return Q(s,4n**BigInt(n))
}
function bell(n){let d=4**(n-1);
 const B=[[1,1,0,0],[0,0,1,1],[0,0,1,-1],[1,-1,0,0]];
 return mat(4*d,(i,j)=>i%d===j%d?B[Math.floor(i/d)][Math.floor(j/d)]:0)
}
function blockMonomial(n,perm,blocks){
 let d=4**(n-1),A=zero(4*d);
 for(let s=0;s<4;s++)for(let i=0;i<d;i++)for(let j=0;j<d;j++)A[perm[s]*d+i][s*d+j]=blocks[s][i][j];
 return A
}
function decimation(){
 let blockChecks=0,powerChecks=0,reflectionChecks=0,rows=[];
 for(let n=1;n<=3;n++){
   const d=4**n,q=d/4,H=walsh(d),H0=walsh(q),B=bell(n),I=eye(q),N=scale(I,-1n);
   check(same(mm(tr(B),B),scale(eye(d),2n)),"Bell basis normalization");
   for(let a=0;a<2;a++)for(let b=0;b<2;b++){
     const R=diag(reflection(n,a)),S=mm(mm(H,diag(reflection(n,b))),H);
     const P=diag(reflection(n-1,a)),Q0=mm(mm(H0,diag(reflection(n-1,b))),H0);
     const rp=a===0?[0,1,3,2]:[1,0,2,3],rb=a===0?[P,P,N,N]:[I,I,P,P];
     const sp=b===0?[0,3,2,1]:[2,1,0,3],bI=scale(I,BigInt(q));
     const sb=b===0?[Q0,bI,Q0,bI]:[bI,Q0,bI,Q0];
     const Rb=blockMonomial(n,rp,rb),Sb=blockMonomial(n,sp,sb);
     check(same(mm(mm(tr(B),R),B),scale(Rb,2n)),"first Bell reflection");
     check(same(mm(mm(tr(B),S),B),scale(Sb,8n)),"second Bell reflection");
     const perm=sp.map(i=>rp[i]),fixed=perm.map((i,j)=>i===j?j:-1).filter(i=>i>=0);
     check(fixed.length===1,"one fixed Bell label");
     const start=[0,1,2,3].find(i=>i!==fixed[0]),cycle=[start,perm[start],perm[perm[start]]];
     check(new Set(cycle).size===3&&perm[cycle[2]]===start,"three-cycle");
     const M=productReflection(n,a,b);
     check(same(mm(mm(tr(B),M),B),scale(mm(Rb,Sb),8n)),"Bell block product");
     // All block matrices in the transformed product carry denominator q.
     const T=mm(Rb,Sb),get=s=>T.slice(perm[s]*q,(perm[s]+1)*q).map(r=>r.slice(s*q,(s+1)*q));
     check(same(get(fixed[0]),mm(P,Q0)),"fixed holonomy");
     let hol=eye(q);for(let s of cycle)hol=mm(get(s),hol);
     check(same(hol,scale(mm(P,Q0),BigInt(q*q)))||same(hol,scale(mm(Q0,P),BigInt(q*q))),"cycle holonomy");
     blockChecks++;
     const ks=[...new Set([0,1,2,3,4,6,9,3**n])].sort((x,y)=>x-y);
     for(let k of ks){
       const U=power(M,k),den=BigInt(d)**BigInt(k+1);
       check(eq(Q(trace(U),den),moment(n,k)),"direct Fourier moment");
       check(eq(Q(trace(mm(R,U)),den),Q(1,2**n)),"reflection Fourier moment");
       powerChecks++;reflectionChecks++;
       if(k===3**n)check(same(U,scale(eye(d),BigInt(d)**BigInt(k))),"exact order upper");
     }
     // Trace at 3^(n-1) below one proves exact order 3^n.
     check(!eq(moment(n,3**(n-1)),Q(1)),"exact order lower");
   }
   rows.push({bits:n,physical_dimension:d,order:3**n,first_moment:fmt(moment(n,1)),third_moment:fmt(moment(n,3)),trace_at_previous_order:fmt(moment(n,3**(n-1)))});
 }
 return {block_checks:blockChecks,direct_power_checks:powerChecks,reflection_trace_checks:reflectionChecks,rows}
}
function lowerBound(n,L){
 // This is an UPPER bound on lower-history purity.
 let m=Math.floor(L/2),a=Q(0);
 for(let k=-m;k<=m;k++)a=add(a,mul(Q(choose(2*m,m+k),4n**BigInt(m)),mul(moment(n,k),moment(n,k))));
 return mul(Q(1,2),add(a,Q(1,4n**BigInt(n))))
}
function upperBound(n,L){
 let a=0n;for(let k=-L;k<=L;k++)if(k%(2**n)===0)a+=choose(2*L,L+k);
 return Q(a,4n**BigInt(L))
}
function oneStep(n,s,upper){
 const d=4**n,R=2**n,H=walsh(d);
 return [0,1].map(c=>{
   const A=zero(d);
   for(let i=0;i<d;i++){
     const [x,y]=xy(i,n),z=y+s*(x+(upper?c:0)),out=word(x,((z%R)+R)%R,n);
     const carry=s===1?+(z>=R):+(z<0);
     if(upper||carry===c)A[out]=H[i].slice();
   }
   return A
 })
}
function histPurity(n,signs,upper){
 const d=4**n,L=signs.length,R=2**n;
 let M=[eye(d)];
 for(let s of signs){let B=oneStep(n,s,upper);M=M.flatMap(A=>B.map(T=>mm(T,A)))}
 let numerator=0n,traceNumerator=0n;
 for(let A of M){traceNumerator+=dot(A,A);for(let B of M){let x=dot(A,B);numerator+=x*x}}
 const den=BigInt(d)*BigInt(R)**BigInt(2*L)*(upper?2n**BigInt(L):1n);
 check(traceNumerator===den,"history trace normalization");
 return Q(numerator,den*den)
}
function histories(){
 let fixtures=0,upperChecks=0,lowerChecks=0,rows=[];
 for(let n of [1,2])for(let L=1;L<=4;L++){
   let lo=lowerBound(n,L),hi=upperBound(n,L);
   for(let i=0;i<2**L;i++){
     const signs=Array.from({length:L},(_,j)=>(i>>j)&1?-1:1);
     const g=histPurity(n,signs,false),h=histPurity(n,signs,true);
     check(le(g,lo),"finite lower-history purity bound");lowerChecks++;
     check(le(h,hi),"finite upper-history purity bound");upperChecks++;
     if(L===2)check(eq(g,lo),"two-step lower equality");
     if(i===0)rows.push({bits:n,L,lower_history_purity:fmt(g),lower_bound_on_entropy_purity_upper:fmt(lo),upper_history_purity:fmt(h),upper_purity_upper:fmt(hi)});
     fixtures++;
   }
 }
 return {sign_word_fixtures:fixtures,lower_checks:lowerChecks,upper_checks:upperChecks,rows}
}
function stationary(){
 const rows=[];
 for(let L of [1,2,4,8,16,32,64,128,256,1024]){
   let g=mul(Q(1,2),central(Math.floor(L/2))),h=central(L);
   const ceil=x=>(x[0]+x[1]-1n)/x[1];
   const rankG=ceil(Q(g[1],g[0])),rankH=ceil(Q(h[1],h[0]));
   rows.push({L,lower_history_purity_upper:fmt(g),upper_history_purity_upper:fmt(h),exact_rank_lower_G:String(rankG),exact_rank_lower_H:String(rankH)});
 }
 // Check the elementary central-binomial inequality, not an extrapolation.
 for(let m=0;m<=1024;m++){
   const a=central(m);
   check(a[0]*a[0]*BigInt(m+1)<=a[1]*a[1],"central binomial bound");
 }
 return {rows,central_binomial_checks:1025}
}
function run(){return {status:"PASS_EXACT_REFLECTION_DECIMATION",parent:"2c9262ce6c558674f78a7d8e4ecd04144c0e623c",decimation:decimation(),histories:histories(),stationary:stationary(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
