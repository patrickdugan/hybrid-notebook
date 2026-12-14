"use strict";
// Exact weighted-angle and cutoff certificate. Node >=18; no dependencies.
// Finite regressions for the analytic infinite-row and defect estimates.
const ck=(p,m)=>{if(!p)throw Error(m)};
const abs=a=>a<0n?-a:a;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a}
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"denominator");if(b<0n){a=-a;b=-b}const g=gcd(a,b);return [a/g,b/g]}
const add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const neg=a=>[-a[0],a[1]],sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]);
const sq=a=>mul(a,a),eq=(a,b)=>a[0]*b[1]===b[0]*a[1],le=(a,b)=>a[0]*b[1]<=b[0]*a[1];
const ab=a=>[abs(a[0]),a[1]],fmt=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const Z=Q(0),ONE=Q(1);
function rootFloor(x,n){
 let l=0n,r=1n;while(r**BigInt(n)<=x)r*=2n;
 while(r-l>1n){const m=(l+r)/2n;if(m**BigInt(n)<=x)l=m;else r=m}return l;
}
const scale=1n<<24n, weightCache=new Map();
// Bounds on |k|^(2/5) using exact fifth roots.
function weight(k,p){
 const key=Math.abs(k)+","+p;if(weightCache.has(key))return weightCache.get(key);
 const x=BigInt(Math.abs(k))**BigInt(p)*scale**5n,a=rootFloor(x,5);
 const v=[Q(a,scale),Q(a**5n===x?a:a+1n,scale)];weightCache.set(key,v);return v;
}
// Infinite overlap from the exact previous recurrence, with exceptional
// base values obtained as limits of the finite recurrence.
const cache=new Map();
function C(k,l){
 const key=k+","+l;if(cache.has(key))return cache.get(key);
 let x;
 if(k===0||l===0)x=k===0&&l===0?ONE:Z;
 else if(Math.abs(k)===1&&Math.abs(l)===1)x=k===l?Q(-1,5):Q(1,3);
 else if((k&1)!==(l&1))x=Z;
 else if(!(k&1))x=C(k/2,l/2);
 else{
   const a=(k-1)/2,b=(l-1)/2;
   x=mul(Q(-1,4),add(sub(sub(C(a+1,b+1),C(a+1,b)),C(a,b+1)),C(a,b)));
 }
 cache.set(key,x);return x;
}
function rowChecks(){
 let entries=0,symmetries=0,tree=0,rows=0,maxU=Z,maxRatio=Z;
 const sample=[...Array.from({length:48},(_,i)=>i+1),63,64,65,95,96,97,127,128,129,255,256,257];
 for(const k of sample){
   let a=Z,b=Z;
   for(let l=-384;l<=384;l++){
     const v=C(k,l);entries++;
     ck(eq(v,C(l,k))&&eq(v,C(-k,-l)),"infinite symmetry");symmetries++;
     if(!l)ck(eq(v,Z),"zero mode decouples");
     if(l&&v[0]){
       a=add(a,ab(v));b=add(b,mul(ab(v),weight(l,2)[1]));
     }
   }
   ck(le(a,Q(4,5))&&le(b,mul(Q(6,5),weight(k,2)[0])),"weighted row bound");
   if(le(maxU,a))maxU=a;
   let ratio=mul(b,Q(weight(k,2)[0][1],weight(k,2)[0][0]));
   if(le(maxRatio,ratio))maxRatio=ratio;
   rows++;
 }
 for(let l=-1023;l<=1023;l+=2){
   if(Math.abs(l)<=1)continue;
   const a=(l-1)/2,b=a+1,p=(a&1)?a:b;
   ck(Math.abs(p)<Math.abs(l)&&eq(ab(C(1,l)),mul(Q(1,4),ab(C(1,p)))),"unique odd parent");tree++;
 }
 ck(8n*2n**5n>3n**5n,"2^(-3/5) < 2/3");
 ck(eq(mul(Q(4,5),Q(6,5)),Q(24,25))&&le(Q(24,25),sq(Q(49,50))),"weighted Schur contraction");
 ck(2n*2n**5n<3n**5n,"2*2^(1/5)<3");
 ck(1+5*50===251,"alternating series bound");
 ck((251+2*(20*251+1))*400+2<4200000,"four-step constant");
 return {rows,entries,symmetries,tree,unweighted_partial_max:fmt(maxU),weighted_partial_ratio_upper:fmt(maxRatio),
   schur_squared_upper:"24/25",schur_norm_upper:"49/50"};
}
function finiteChecks(){
 let A=[[1n]],fixtures=0,comparison=0;
 for(let n=1;n<=8;n++){
   const d=A.length,R=d*2,B=Array.from({length:R},()=>Array(R).fill(0n));
   for(let a=0;a<d;a++)for(let b=0;b<d;b++){
     B[2*a][2*b]=4n*A[a][b];
     B[2*a+1][2*b+1]=-A[(a+1)%d][(b+1)%d]+A[(a+1)%d][b]+A[a][(b+1)%d]-A[a][b];
   }
   let kmax=Math.min(16,Math.floor(R/4));
   for(let k=-kmax;k<=kmax;k++)for(let l=-kmax;l<=kmax;l++){
     const u=Q(B[(k+R)%R][(l+R)%R],BigInt(R*R)),v=C(k,l);
     ck(le(sq(sub(u,v)),Q(4*(Math.abs(k)+Math.abs(l)),R)),"finite to infinite shift-trace bound");
     comparison++;
   }
   A=B;fixtures++;
 }
 return {fixtures,comparison};
}
function wrapChecks(){
 // Direct finite-ambient shift differences for the cutoff proof.
 let pairs=0,fixtures=0,cutoffs=0,checks=0;
 for(let n=1;n<=6;n++){
   const r=2**n,R=4*r,ks=Array.from({length:r-1},(_,i)=>i-r/2+1).filter(k=>k!==0);
   const mod=(i,m)=>(i%m+m)%m;
   const diffs=ks.map(k=>Array.from({length:R},(_,j)=>{
     const a=mod(j+k,R),b=j-j%r+mod(j%r+k,r);return [a,b];
   }));
   for(let i=0;i<ks.length;i++)for(let j=0;j<ks.length;j++){
     let s=0;for(let t=0;t<R;t++){
       const [a,b]=diffs[i][t],[c,d]=diffs[j][t];
       s+=+(a===c)-+(a===d)-+(b===c)+ +(b===d);
     }
     ck(eq(Q(s,R),i===j?Q(2*Math.abs(ks[i]),r):Z),"orthogonal truncation errors");pairs++;
   }
   for(let trial=0;trial<7;trial++){
     // Sum of the squared norms of the low-mode error and removed high
     // modes; their cross term is NOT assumed zero in the proof.
     let actual=Z,Wlo=Z,Whi=Z;
     for(let k=-r;k<=r;k++)if(k){
       const a=BigInt(((k*k+13*k+17*trial+29)%17+17)%17-8);
       const [lo]=weight(k,2);
       if(Math.abs(k)<r/2){
         actual=add(actual,Q(2n*BigInt(Math.abs(k))*a*a,BigInt(r)));
         Wlo=add(Wlo,mul(Q(a*a),lo));
       }else{
         actual=add(actual,Q(a*a));Whi=add(Whi,mul(Q(a*a),lo));
       }
     }
     const up=weight(r/2,2)[1];
     const bound=mul(add(Wlo,Whi),Q(up[1],up[0]));
     ck(le(actual,bound),"weighted sum of squared cutoff errors");checks++;fixtures++;
   }
   cutoffs++;
 }
 return {cutoffs,orthogonal_wrap_pairs:pairs,fixtures,weighted_cutoff_checks:checks};
}
function run(){return {status:"PASS_EXACT_WEIGHTED_SHIFT_ANGLE",parent:"a7065d0731b38f1bcaab2f6960f88512c89ac633",infinite:rowChecks(),finite:finiteChecks(),cutoffs:wrapChecks(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
