"use strict";
// Exact finite certificates for the upper-half-chain regularity estimates.
// Node >=18. No dependencies, stationary solves, or rank sweeps.
const ck=(x,m)=>{if(!x)throw Error(m)};
const mod=(x,n)=>(x%n+n)%n;
const bits=x=>{let p=0;for(;x;x&=x-1)p^=1;return p};
const low=(x,n)=>x%(2**n);
function shift(x,k,n,N){const r=2**n;return x-low(x,n)+mod(low(x,n)+k,r)}
function shiftChecks(){
 let norms=0,orthogonalPairs=0,twirlEntries=0,multiplierEntries=0;
 for(let m=1;m<=4;m++)for(let n=m+1;n<=m+2;n++){
  const N=n+1,R=2**m,T=2**n,D=2**N;
  const K=Array.from({length:2*R-1},(_,j)=>j-R+1);
  for(let k of K){let z=0;for(let x=0;x<D;x++)z+=Number(shift(x,k,n,N)!==shift(x,k,N,N));
   ck(z*T===D*Math.abs(k),"exact wrap fraction");norms++;
  }
  // Every difference column has both possible outputs in the same
  // low-n residue class; distinct shift labels give disjoint entries.
  for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){
   let k=K[i],l=K[j];ck(mod(k-l,T)!==0,"distinct residue labels");
   for(let x=0;x<D;x++){
    let a=shift(x,k,n,N),b=shift(x,k,N,N),c=shift(x,l,n,N),d=shift(x,l,N,N);
    ck(a!==c&&a!==d&&b!==c&&b!==d,"difference support orthogonal");orthogonalPairs++;
   }
  }
  // On E_ab on the low m bits, full-cycle conjugation is S^(a-b)/R.
  for(let a=0;a<R;a++)for(let b=0;b<R;b++)for(let x=0;x<D;x++){
   let count=0;for(let j=0;j<R;j++){
    const z=shift(x,-j,N,N);
    if(z%R===b){ck(shift(z+a-b,j,N,N)===shift(x,a-b,N,N),"twirl target");count++}
   }
   ck(count===1,"twirl exactly one active term");twirlEntries++;
  }
  for(let sign of [-1,1])for(let a=0;a<R;a++)for(let b=0;b<R;b++){
   let bad=0,tot=0;
   for(let x=b;x<D;x+=R){let y=x+a-b;bad+=+(shift(y,sign,n,N)!==shift(y,sign,N,N));tot++;multiplierEntries++;}
   ck(bad*2**(n-m)<=tot,"localized multiplier wrap bound");
  }
 }
 return {norms,orthogonalPairs,twirlEntries,multiplierEntries};
}
// Paired site order: the x bits are the low n bits, y the upper n.
const xy=(i,n)=>[i%(2**n),Math.floor(i/(2**n))];
const idx=(x,y,n)=>x+(2**n)*y;
function perm(i,n,s,c=0){let [x,y]=xy(i,n);return idx(x,mod(y+s*(x+c),2**n),n)}
function carry(x,y,m,s){return s===1?+(x+y>=2**m):+(y<x)}
function conjugationChecks(){
 let cases=0,columns=0,carryControls=0;
 // For a low matrix unit, carry-controlled high shifts give the entire
 // difference between true and truncated adder conjugations.
 for(let m=1;m<=2;m++)for(let n=m;n<=m+2;n++)for(let s of [-1,1]){
  const N=n+1,R=2**m,T=2**(N-m),D=2**N,L=R*R;
  for(let a=0;a<L;a++)for(let b=0;b<L;b++){
   const [ax,ay]=xy(a,m),[bx,by]=xy(b,m),ca=carry(ax,ay,m,s),cb=carry(bx,by,m,s),delta=s*(ca-cb);
   const a0=perm(a,m,s),b0=perm(b,m,s),[ux,uy]=xy(a0,m),[vx,vy]=xy(b0,m);
   let mismatch=0;
   for(let X=0;X<T;X++)for(let Y=0;Y<T;Y++){
    // Choose the high original input so that the output high y of
    // the column indexed by b is Y. Use direct full permutations.
    const Y0=mod(Y-s*(X+cb),T);
    const aa=perm(idx(ax+R*X,ay+R*Y0,N),N,s);
    const bb=perm(idx(bx+R*X,by+R*Y0,N),N,s);
    const wantA=idx(ux+R*X,uy+R*mod(Y+delta,T),N);
    const wantB=idx(vx+R*X,vy+R*Y,N);
    ck(aa===wantA&&bb===wantB,"exact full adder matrix-unit factorization");
    const yt=shift(Y,delta,n-m,N-m);
    mismatch+=+(mod(Y+delta,T)!==yt);columns++;
   }
   ck(mismatch*2**(n-m)===Math.abs(delta)*T*T,"exact localized conjugation error");cases++;
  }
  // Carry-controlled shift can be applied before the base block adders.
  for(let x=0;x<D;x++)for(let y=0;y<D;y++){
   const c=carry(x%R,y%R,m,s),xx=Math.floor(x/R),yy=Math.floor(y/R);
   const zl=mod(y%R+s*(x%R),R),zu=mod(yy+s*(xx+c),T);
   ck(perm(idx(x,y,N),N,s)===idx(x,zl+R*zu,N),"controlled shift factorization");carryControls++;
  }
 }
 return {cases,columns,carryControls};
}
const zeros=n=>Array.from({length:n},()=>Array(n).fill(0n));
const mat=(n,f)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(f(i,j))));
const tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const add=(A,B)=>A.map((r,i)=>r.map((x,j)=>x+B[i][j]));
const sub=(A,B)=>A.map((r,i)=>r.map((x,j)=>x-B[i][j]));
const scale=(A,a)=>A.map(r=>r.map(x=>a*x));
const same=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
const norm=A=>A.reduce((s,r)=>s+r.reduce((t,x)=>t+x*x,0n),0n);
function mm(A,B){let C=zeros(A.length);for(let i=0;i<A.length;i++)for(let k=0;k<A.length;k++)if(A[i][k])for(let j=0;j<A.length;j++)if(B[k][j])C[i][j]+=A[i][k]*B[k][j];return C}
function conjPerm(A,f){const B=zeros(A.length);for(let i=0;i<A.length;i++)for(let j=0;j<A.length;j++)B[f(i)][f(j)]=A[i][j];return B}
function xPart(A,R){return Array.from({length:R},(_,i)=>Array.from({length:R},(_,j)=>{let z=0n;for(let y=0;y<R;y++)z+=A[i+R*y][j+R*y];return z}))}
function xOnly(A,R){return mat(R*R,(i,j)=>Math.floor(i/R)===Math.floor(j/R)?A[i%R][j%R]:0n)}
function channelChecks(){
 let lossEquations=0,commutatorEquations=0,xIdentities=0,words=0;
 for(let n=1;n<=2;n++){
  const R=2**n,D=R*R,W=mat(D,(i,j)=>bits(i&j)?-1:1),Wx=mat(R,(i,j)=>bits(i&j)?-1:1),den=BigInt(D);
  const Z=mat(R,(i,j)=>i===j?i:0),Off=mat(R,(i,j)=>i!==j?(i+1)*(j+1):0);
  for(let s of [-1,1]){
   // E_x a_s^{-1}(off-diagonal x-only test)=0 and
   // E_x a_s(centered diagonal x-only test)=0.
   const A=conjPerm(xOnly(Off,R),i=>perm(i,n,-s));
   ck(xPart(mm(mm(W,A),W),R).every(r=>r.every(x=>x===0n)),"inverse x dephasing");xIdentities++;
   const zc=mat(R,(i,j)=>i===j?2*i-(R-1):0),B=conjPerm(mm(mm(W,xOnly(zc,R)),W),i=>perm(i,n,s));
   ck(xPart(B,R).every(r=>r.every(x=>x===0n)),"Walsh centered diagonal dephasing");xIdentities++;
   // a_s^{-1}(S_y)=W(S_y), using unnormalized Walsh.
   const Sy=mat(D,(i,j)=>i===idx(j%R,mod(Math.floor(j/R)+1,R),n)?1:0);
   ck(same(conjPerm(Sy,i=>perm(i,n,-s)),Sy),"adder commutes with shift");commutatorEquations++;
  }
  for(let code=0;code<16;code++){
   let X=mat(D,(i,j)=>((i*13+j*7+code*3)%11)-5);
   for(let j=0;j<4;j++){
    const s=code>>j&1?-1:1,A=conjPerm(mm(mm(W,X),W),i=>perm(i,n,s));
    const B=conjPerm(A,i=>idx(i%R,mod(Math.floor(i/R)+s,R),n));
    const Y=add(A,B),diff=sub(A,B);
    ck(4n*den*den*norm(X)-norm(Y)===norm(diff),"exact averaged-unitary loss");lossEquations++;
    const DY=sub(Y,conjPerm(Y,i=>idx(i%R,mod(Math.floor(i/R)+s,R),n)));
    ck(norm(DY)<=4n*norm(diff),"propagated shift defect");commutatorEquations++;
    X=Y;
   }
   words++;
  }
 }
 return {words,lossEquations,commutatorEquations,xIdentities};
}
function constants(){
 // r=2^(-1/4)<6/7, giving sum of the geometric bounds <7 and <6.
 ck(7n**4n<2n*6n**4n,"quarter-power bound");
 ck(7+2*6<20&&7+3*6<32,"local regularity constants");
 // beta=(1/4) log(5/4)/log(25)>1/64.
 ck(5n**16n>25n*4n**16n,"certified defect power");
 ck(39*5<3*19*4,"alternating projection prefactor");
 ck(125*20*20+2<51000,"four-step dual constant");
 ck(2*32*32*20<2**16,"insertion regularity constant");
 return {regularity_exponent:"1/4",projection_and_automorphism_bound:20,multiplier_bound:32,defect_power:"1/64",averaged_correlation_power:"1/128",dual_constant:51000,insertion_bound:65536};
}
function run(){return {status:"PASS_EXACT_QUANTITATIVE_UPPER_HISTORY",parent:"9d027eae017b5ee07783125eb188aab8186ecbcf",shift:shiftChecks(),conjugation:conjugationChecks(),channels:channelChecks(),constants:constants(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
