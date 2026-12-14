"use strict";
// Exact shell fluctuation identities and positive shifted-cut transfer.
// Node >=18, standard library; no stationary solves.
const ck=(v,m)=>{if(!v)throw Error(m)};
const abs=x=>x<0n?-x:x;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a}
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"denominator");if(b<0n){a=-a;b=-b}let g=gcd(a,b);return [a/g,b/g]}
const Z=Q(0),I=Q(1),add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),neg=a=>[-a[0],a[1]],sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]),div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]),pow=(a,n)=>n<0?pow(Q(a[1],a[0]),-n):Q(a[0]**BigInt(n),a[1]**BigInt(n)),eq=(a,b)=>a[0]*b[1]===b[0]*a[1],le=(a,b)=>a[0]*b[1]<=b[0]*a[1],fmt=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1],sum=a=>a.reduce(add,Z);
const mat=(n,f)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(f(i,j))));
const zero=n=>mat(n,()=>0),eye=n=>mat(n,(i,j)=>i===j?1:0),tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const ma=(A,B)=>A.map((r,i)=>r.map((x,j)=>x+B[i][j])),ms=(A,B)=>A.map((r,i)=>r.map((x,j)=>x-B[i][j])),scale=(A,s)=>A.map(r=>r.map(x=>x*s)),same=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
function mm(A,B){let C=zero(A.length);for(let i=0;i<A.length;i++)for(let k=0;k<A.length;k++)if(A[i][k])for(let j=0;j<A.length;j++)if(B[k][j])C[i][j]+=A[i][k]*B[k][j];return C}
const kron=(A,B)=>mat(A.length*B.length,(i,j)=>A[Math.floor(i/B.length)][Math.floor(j/B.length)]*B[i%B.length][j%B.length]);
const inner=(A,B)=>A.reduce((s,r,i)=>s+r.reduce((t,x,j)=>t+x*B[i][j],0n),0n);
const outer=x=>x.map(a=>x.map(b=>a*b));
const mv=(A,x)=>A.map(r=>r.reduce((s,a,i)=>s+a*x[i],0n));
const parity=x=>{let v=0;for(;x;x&=x-1)v^=1;return v};
const walsh=n=>mat(n,(i,j)=>parity(i&j)?-1:1);
function tensors(k,s){
 const D=1<<k,W=walsh(4),B=[0,1].map(c=>[0,1].map(d=>{
    let A=zero(4);for(let i=0;i<4;i++){let x=i&1,y=i>>1,z=y+s*(x+c);if(((z>>1)&1)===d)A[x+2*(z&1)][i]=1n}return mm(A,W);
 }));
 let C=Array.from({length:4},()=>Array.from({length:4},()=>zero(D)));
 for(let c=0;c<D;c++)for(let d=0;d<D;d++){
   let U=eye(4);for(let j=0;j<k;j++)U=mm(B[c>>j&1][d>>j&1],U);
   for(let o=0;o<4;o++)for(let i=0;i<4;i++)C[o][i][c][d]=U[o][i];
 }
 return C;
}
function mixed(C,reverse){
 const d=C[0][0].length**2,L=Array.from({length:4},()=>Array.from({length:4},()=>zero(d)));
 const get=(o,i)=>reverse?C[i][o]:C[o][i];
 for(let o=0;o<4;o++)for(let p=0;p<4;p++)for(let i=0;i<4;i++)L[o][p]=ma(L[o][p],kron(get(o,i),get(p,i)));
 return L;
}
function apply(L,X){return L.flat().reduce((A,B)=>ma(A,mm(mm(B,X),tr(B))),zero(X.length))}
function ordinary(C,X,adjoint){
 return C.flat().reduce((A,B)=>ma(A,adjoint?mm(mm(tr(B),X),B):mm(mm(B,X),tr(B))),zero(X.length))
}
function closed(k,j){
 if(k===1)return sub(I,pow(Q(1,2),j+1));
 return add(sub(I,mul(add(Q(1033,1350),Q(j,6)),pow(Q(1,2),j))),mul(Q(23,675),pow(Q(1,8),j)));
}
function profiles(){
 let vectorEntries=0,noiseEntries=0,profileChecks=0,ordinaryChecks=0,rows=[];
 for(let k of [1,2]){
   const D=1<<k,C=tensors(k,1),dM=2n**BigInt(2*k+2),den=dM*dM/4n;
   const G=eye(D),dg=BigInt(D);
   const H=k===1?eye(D):[[15n,0n,0n,5n],[0n,15n,-3n,0n],[0n,-3n,15n,0n],[5n,0n,0n,15n]];
   const dh=k===1?1n:15n,R=kron(G,G),v=H.flat(),seed=outer(v);
   ck(same(ordinary(C,G,true),scale(G,dM))&&same(ordinary(C,H,false),scale(H,dM)),"pinned stationary equations");ordinaryChecks+=2;
   for(let rev of [false,true]){
     const L=mixed(C,rev),n=D*D,LB=L.flat();
     // Kraus orthogonal rotation: four diagonal entries use normalized 4x4 Walsh.
     // The 12 off-diagonal entries are multiplied by 2 to clear the factor 1/2.
     const rotated=[];
     for(let a=0;a<4;a++)for(let b=0;b<4;b++)if(a!==b)rotated.push(scale(L[a][b],2n));
     const W=walsh(4),diag=[];
     for(let a=0;a<4;a++){let K=zero(n);for(let b=0;b<4;b++)K=ma(K,scale(L[b][b],W[a][b]));diag.push(K)}
     ck(mv(diag[0],v).every((x,i)=>x===dM*v[i]),"identity Bell Kraus fixed vector");
     const residual=ms(scale(apply(L,seed),4n),scale(seed,dM*dM));
     const noise=rotated.concat(diag.slice(1)).reduce((A,B)=>ma(A,outer(mv(B,v))),zero(n));
     ck(same(residual,noise),"exact positive Bell remainder");noiseEntries+=n*n;
     // Integer cyclic annihilator; no scalar recurrence extrapolation.
     const factors=k===1?[den,den/2n]:[0n,0n,den,den/2n,den/2n,den/4n,-den/4n,den/8n,-den/8n];
     let X=seed;for(let r of factors)X=ms(apply(L,X),scale(X,r));
     ck(X.every(row=>row.every(x=>!x)),"vector annihilator");vectorEntries+=n*n;
     // The closed form is killed by the same polynomial and equality on
     // its first degree values proves equality at every width.
     X=seed;let vals=[];
     for(let j=0;j<factors.length;j++){
       const f=Q(inner(R,X),dg*dg*dh*dh*den**BigInt(j));
       ck(eq(f,closed(k,j)),"initial cyclic profile");profileChecks++;
       vals.push(fmt(f));X=apply(L,X);
     }
     rows.push({k,orientation:rev?"negative":"positive",integer_denominator:String(den),annihilator_roots:factors.map(String),initial_profile:vals});
   }
 }
 return {vectorEntries,noiseEntries,profileChecks,ordinaryChecks,rows};
}
function xy(w,m){let x=0,y=0;for(let j=0;j<m;j++){x|=((w>>(2*j))&1)<<j;y|=((w>>(2*j+1))&1)<<j}return [x,y]}
function word(x,y,m){let w=0;for(let j=0;j<m;j++)w|=(((x>>j)&1)<<(2*j))|(((y>>j)&1)<<(2*j+1));return w}
function step(m,s){const d=4**m,R=2**m,H=walsh(d),U=zero(d);
 for(let i=0;i<d;i++){let [x,y]=xy(i,m);U[word(x,((y+s*x)%R+R)%R,m)]=H[i].slice()}return U
}
function purity(U,l,r,den){
 const d=U.length,a=4**l,b=4**r,n=a*b,c=d*d/n;
 let F=Array.from({length:n},()=>Array(c).fill(0n));
 for(let i=0;i<d;i++)for(let o=0;o<d;o++)F[(o%b)*a+(i%a)][Math.floor(o/b)*(d/a)+Math.floor(i/a)]=U[o][i];
 if(n>c)F=tr(F);
 let p=0n;for(let i=0;i<F.length;i++)for(let j=0;j<F.length;j++){
   let x=F[i].reduce((s,a,h)=>s+a*F[j][h],0n);p+=x*x;
 }
 return Q(p,BigInt(d*d)*den*den);
}
function finite(){
 let cpChecks=0,shellChecks=0,reciprocity=0,probabilityChecks=0;
 for(let m of [2,3])for(let sign of [1,-1]){
   let d=4**m,U=eye(d),V=step(m,sign);
   for(let k=1;k<=2;k++){
     U=mm(V,U);const den=BigInt(d)**BigInt(k),D=1<<k,C=tensors(k,sign),dM=2n**BigInt(2*k+2),dL=dM*dM/4n;
     // Independent Choi checks of CP contraction with one low and one high site.
     let t=1,u=1,j=m-2,G=zero(D);G[0][0]=1n;
     G=ordinary(C,G,true);let H=ordinary(C,mat(D,()=>1),false),R=kron(G,G);
     for(let rev of [false,true]){
       let X=outer(H.flat()),L=mixed(C,rev);
       for(let i=0;i<j;i++)X=apply(L,X);
       const f=Q(inner(R,X),dM**4n*dL**BigInt(j));
       const p=purity(U,rev?t+j:t,rev?t:t+j,den);
       ck(eq(f,mul(pow(Q(4),j),p)),"independent shifted Choi/CP transfer");cpChecks++;
     }
     let F=[],Frev=[];
     for(let l=0;l<=m;l++){
       F.push([]);Frev.push([]);
       for(let r=0;r<=m;r++){
         let p=purity(U,l,r,den);
         F[l].push(mul(pow(Q(4),r-l),p));
         Frev[l].push(mul(pow(Q(4),r-l),purity(tr(U),l,r,den)));
       }
     }
     const shell=(A,l,r)=>{
       const diff=(l,r)=>r===0?A[l][0]:sub(A[l][r],A[l][r-1]);
       return mul(Q(16,15),sub(diff(l,r),mul(Q(1,16),diff(l-1,r))));
     };
     for(let l=1;l<=m;l++){
       let a=Z;for(let r=0;r<=m;r++){
         const q=shell(F,l,r);ck(le(Z,q)&&le(q,I),"positive shell displacement");a=add(a,q);shellChecks++;
         if(r===0)ck(eq(q,Z),"no scalar leakage");
         else{
           ck(eq(shell(Frev,r,l),mul(pow(Q(16),l-r),q)),"finite shell reciprocity");reciprocity++;
         }
       }
       ck(eq(a,I),"shell probability one");probabilityChecks++;
     }
   }
 }
 return {cpChecks,shellChecks,reciprocity,probabilityChecks};
}
function geom(r){return div(r,sub(I,r))}
function geom1(r){return div(r,pow(sub(I,r),2))}
function geom2(r){return div(mul(r,add(I,r)),pow(sub(I,r),3))}
function laws(){
 let entries=0,rows=[];
 for(let k of [1,2]){
   // q(j)= (A+B*j)2^-j + C 8^-j for positive j,
   // with q(-j)=16^-j q(j); derive q(0) by normalization.
   const a=k===1?Q(31,60):Q(4462,10125),b=k===1?Z:Q(31,180),c=k===1?Z:Q(-20447,81000);
   const pos=j=>add(mul(add(a,mul(b,Q(j))),pow(Q(1,2),j)),mul(c,pow(Q(1,8),j)));
   const positiveAt=r=>add(add(mul(a,geom(mul(Q(1,2),r))),mul(b,geom1(mul(Q(1,2),r)))),mul(c,geom(mul(Q(1,8),r))));
   const zero=sub(I,add(positiveAt(I),positiveAt(Q(1,16))));
   const q=j=>j===0?zero:j>0?pos(j):mul(pow(Q(16),j),pos(-j));
   const F=j=>j>=0?closed(k,j):mul(pow(Q(16),j),closed(k,-j));
   for(let j=-40;j<=40;j++){
     let d=sub(F(j),F(j-1)),e=sub(F(j+1),F(j));
     ck(eq(q(j),mul(Q(16,15),sub(d,mul(Q(1,16),e))))&&le(Z,q(j)),"exact stationary shell formula");
     entries++;
   }
   const P=add(zero,mul(Q(2),positiveAt(Q(1,16))));
   const M=add(zero,mul(Q(2),positiveAt(Q(1,4))));
   ck(eq(P,closed(k,0)),"exact overlap");
   const meanAt=r=>add(add(mul(a,geom1(mul(Q(1,2),r))),mul(b,geom2(mul(Q(1,2),r)))),mul(c,geom1(mul(Q(1,8),r))));
   const mean=sub(meanAt(I),meanAt(Q(1,16)));
   ck(eq(M,k===1?Q(43,70):Q(454361,1139250)),"exact zero momentum");
   ck(eq(mean,k===1?Q(63,62):Q(713046091,384448050)),"exact mean");
   ck(le(P,M)&&le(pow(M,2),mul(P,sub(Q(2),P))),"Hellinger overlap bounds");
   rows.push({k,q0:fmt(zero),positive_coefficients:[a,b,c].map(fmt),purity:fmt(P),zero_momentum:fmt(M),mean_displacement:fmt(mean)});
 }
 const gap=sub(Q(454361,1139250),pow(Q(43,70),2));
 ck(eq(gap,Q(6991,325500))&&le(Q(1,50),gap),"nonconvolution gap");
 return {entries,rows,nonconvolution_gap:fmt(gap)};
}
function run(){return {status:"PASS_EXACT_SHELL_FLUCTUATION_AND_CP_PROFILE",baseline:"f971b29127efa2bac757d6f47b8d4f2fecf24f25",profiles:profiles(),finite:finite(),laws:laws(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
