"use strict";
// Exact integer regressions for shifted-cut operator leakage.
// Node >=18; no dependencies, no stationary Gram solve.
const ck=(v,m)=>{if(!v)throw Error(m)};
const abs=x=>x<0n?-x:x;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a}
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"denominator");if(b<0n){a=-a;b=-b}let g=gcd(a,b);return [a/g,b/g]}
const Z=Q(0),I=Q(1),add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]),sub=(a,b)=>add(a,[-b[0],b[1]]),div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]),pow=(a,n)=>n<0?pow(Q(a[1],a[0]),-n):Q(a[0]**BigInt(n),a[1]**BigInt(n)),eq=(a,b)=>a[0]*b[1]===b[0]*a[1],le=(a,b)=>a[0]*b[1]<=b[0]*a[1],fmt=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const mat=(n,f)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(f(i,j))));
const zero=n=>mat(n,()=>0),eye=n=>mat(n,(i,j)=>i===j?1:0),tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const mm=(A,B)=>{let C=zero(A.length);for(let i=0;i<A.length;i++)for(let k=0;k<A.length;k++)if(A[i][k])for(let j=0;j<A.length;j++)if(B[k][j])C[i][j]+=A[i][k]*B[k][j];return C};
const norm2=A=>A.reduce((s,r)=>s+r.reduce((t,x)=>t+x*x,0n),0n);
function parity(n){let p=0;for(;n;n&=n-1)p^=1;return p}
function xy(w,m){let x=0,y=0;for(let j=0;j<m;j++){x|=((w>>(2*j))&1)<<j;y|=((w>>(2*j+1))&1)<<j}return [x,y]}
function word(x,y,m){let w=0;for(let j=0;j<m;j++)w|=((x>>j)&1)<<(2*j)|((y>>j)&1)<<(2*j+1);return w}
function adder(m,s){const d=4**m,R=2**m;let A=zero(d);for(let w=0;w<d;w++){let [x,y]=xy(w,m);A[word(x,((y+s*x)%R+R)%R,m)][w]=1n}return A}
function step(m,s){const d=4**m,H=mat(d,(i,j)=>parity(i&j)?-1:1);return mm(adder(m,s),H)}
function embed(A,d){const a=A.length;return mat(d,(i,j)=>Math.floor(i/a)===Math.floor(j/a)?A[i%a][j%a]:0n)}
function projectNorm(A,r){ // projection onto low r-dimensional physical space, normalized HS.
 const d=A.length,h=d/r;let x=0n;
 for(let i=0;i<r;i++)for(let j=0;j<r;j++){let a=0n;for(let k=0;k<h;k++)a+=A[i+r*k][j+r*k];x+=a*a}
 return Q(x,BigInt(r*h*h));
}
function leakChecks(){
 let equalities=0,terminal=0,fixtures=0,rows=[];
 for(let m=2;m<=3;m++)for(let l=1;l<m;l++)for(let s of [1,-1])for(let inv of [false,true]){
   const d=4**m,low=4**l,W=step(m,s),U=inv?tr(W):W;
   for(let c=0;c<5;c++){
      const X=mat(low,(i,j)=>c===0?+(i===j):((i*7+j*13+c*5+i*j)%11)-5);
      const V=mm(mm(U,embed(X,d)),tr(U));
      const N=Q(norm2(V),d),base=sub(N,projectNorm(V,low));
      ck(eq(N,mul(Q(d*d),Q(norm2(X),low))),"norm conservation with integer Walsh scale");
      ck(base[0]>=0n,"nonnegative leakage");
      for(let b=0;b<m-l;b++){
         const tail=sub(N,projectNorm(V,4**(l+b)));
         ck(eq(tail,mul(pow(Q(1,2),b),base)),"exact geometric leakage");
         equalities++;
         if(b+1<m-l){
            const band=sub(projectNorm(V,4**(l+b+1)),projectNorm(V,4**(l+b)));
            ck(eq(band,mul(pow(Q(1,2),b+1),base)),"orthogonal shell mass");
            equalities++;
         }
      }
      ck(eq(projectNorm(V,d),N),"terminal shell");terminal++;fixtures++;
   }
 }
 return {fixtures,geometric_equalities:equalities,terminal};
}
function denseChoiPurity(U,l,j,den){
 const d=U.length,a=4**l,b=4**j,r=a*b,c=(d/a)*(d/b),F=Array.from({length:r},()=>Array(c).fill(0n));
 for(let o=0;o<d;o++)for(let i=0;i<d;i++)F[(o%b)*a+(i%a)][Math.floor(o/b)*(d/a)+Math.floor(i/a)]=U[o][i];
 let v=0n;for(let i=0;i<r;i++)for(let j=0;j<r;j++){
   let x=F[i].reduce((z,a,k)=>z+a*F[j][k],0n);v+=x*x;
 }
 return Q(v,BigInt(d*d)*den**2n);
}
function pauliSpread(U,l,j,den){
 const d=U.length,a=4**l,b=4**j;
 let s=Z;
 for(let x=0;x<a;x++)for(let z=0;z<a;z++){
   // Real signed X^x Z^z is an orthonormal unitary operator basis.
   let V=zero(d);
   for(let i=0;i<d;i++)for(let k=0;k<d;k++){
      let t=U[i][k^x]*(parity(k&z)?-1n:1n);
      if(t)for(let h=0;h<d;h++)if(U[h][k])V[i][h]+=t*U[h][k];
   }
   s=add(s,projectNorm(V,b));
 }
 return div(s,Q(BigInt(a*a)*den**2n));
}
function choiChecks(){
 let checks=0,monotone=0,reverse=0,rows=[];
 // 1 input paired site: 16 operators, full finite widths 2,3.
 for(let m of [2,3])for(let s of [1,-1]){
   const d=4**m,V=step(m,s);let U=eye(d);
   for(let k=0;k<=2;k++){
      let den=BigInt(d)**BigInt(k),F=[];
      for(let l=0;l<=m;l++){
        const p=denseChoiPurity(U,1,l,den),f=pauliSpread(U,1,l,den);
        ck(eq(f,mul(pow(Q(4),l-1),p)),"independent Choi / operator-algebra projection");checks++;
        ck(le(f,I)&&le(f,pow(Q(16),l-1>0?0:l-1)),"dimension bounds");
        if(l>0){ck(le(F.at(-1),f),"cumulative monotonicity");monotone++}
        const reverseP=denseChoiPurity(tr(U),l,1,den);
        ck(eq(p,reverseP),"reverse adjoint input-output symmetry");reverse++;
        F.push(f);
      }
      ck(eq(F.at(-1),I),"right terminal probability one");
      if(m===3&&s===1)rows.push({m,depth:k,input_sites:1,cumulative:F.map(fmt)});
      U=mm(V,U);
   }
 }
 return {checks,monotone,reverse,rows};
}
function constants(){
 const w=Q(5,4),r=Q(5,7),a=mul(r,w),b=div(r,w);
 ck(le(Q(1,2),mul(r,r))&&le(Q(2),Q(9,4)),"rational norm majorants");
 const C=add(I,mul(Q(3,2),sub(div(a,sub(I,a)),div(b,sub(I,b)))));
 ck(eq(C,Q(23,2)),"tilt constant");
 const rate=pow(div(C,pow(w,12)),2);
 ck(le(rate,Q(2,3))&&!eq(rate,Q(2,3)),"twelve sites per step cone");
 // Exact first-step moment at spatial momentum zero: sum_j 4^-|j|(1-2^-|j|-1).
 const poisson=r=>div(add(I,r),sub(I,r));
 const g0=poisson(Q(1,4)),g1=sub(g0,mul(Q(1,2),poisson(Q(1,8))));
 ck(eq(div(g1,g0),Q(43,70)),"known exact zero momentum first moment");
 // Convex bound 4x/3 + 1/(3x) <=5/3 on x in [1/4,1].
 ck(eq(add(mul(Q(4,3),Q(1,4)),div(Q(1,3),Q(1,4))),Q(5,3))&&eq(add(Q(4,3),Q(1,3)),Q(5,3)),"endpoint constant");
 // Direct exact geometric-split regressions with P chosen as rational square.
 let splitChecks=0;
 for(let n=1;n<=64;n++)for(let j=0;j<=8;j++){
   const x=Q(n,64*4**j),P=pow(x,2);let N=0;
   while(le(mul(pow(Q(4),N+1),x),I))N++;
   const side=add(mul(P,div(sub(pow(Q(4),N+1),Q(4)),Q(3))),div(pow(Q(1,4),N),Q(3)));
   const normalized=mul(Q(3,5),add(P,mul(Q(2),side)));
   ck(le(normalized,sub(mul(Q(2),x),P)),"zero momentum envelope");splitChecks++;
 }
 return {w:fmt(w),tilted_norm_upper:fmt(C),cone_rate:fmt(rate),cone_rate_upper:"2/3",zero_momentum_first_moment:fmt(div(g1,g0)),geometric_split_checks:splitChecks};
}
function run(){return {status:"PASS_EXACT_SHIFTED_CUT_TRANSPORT",baseline:"83d570939ddc82b1d27e5bf06ff4c323ebc80785",leakage:leakChecks(),choi:choiChecks(),constants:constants(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
