"use strict";
// Exact signed carry gauge, reverse-cut covariance and Hankel obstruction.
// Node >=18. Only finite integer/rational fixtures; no stationary solve.
const ck=(p,m)=>{if(!p)throw Error(m)};
const abs=a=>a<0n?-a:a;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a}
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"denominator");if(b<0n){a=-a;b=-b}let g=gcd(a,b);return [a/g,b/g]}
const add=(x,y)=>Q(x[0]*y[1]+y[0]*x[1],x[1]*y[1]),neg=x=>[-x[0],x[1]],sub=(x,y)=>add(x,neg(y)),mul=(x,y)=>Q(x[0]*y[0],x[1]*y[1]),div=(x,y)=>Q(x[0]*y[1],x[1]*y[0]);
const eq=(x,y)=>x[0]*y[1]===x[1]*y[0],lt=(x,y)=>x[0]*y[1]<x[1]*y[0],fmt=x=>x[1]===1n?String(x[0]):x[0]+"/"+x[1],sum=x=>x.reduce(add,Q(0));
const parse=s=>Q(...s.split("/")),Z0=Q(0),ONE=Q(1),sq=x=>mul(x,x);
const pow=(x,n)=>n<0?pow(Q(x[1],x[0]),-n):Q(x[0]**BigInt(n),x[1]**BigInt(n));
function parity(x){let p=0;for(;x;x&=x-1)p^=1;return p}
function rev(x,k){let y=0;for(let i=0;i<k;i++)y=2*y+((x>>i)&1);return y}
const mat=(n,f)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(f(i,j))));
const eye=n=>mat(n,(i,j)=>i===j?1:0),zero=n=>mat(n,()=>0),tr=A=>A[0].map((_,i)=>A.map(r=>r[i]));
const same=(A,B)=>A.length===B.length&&A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
const ma=(A,B)=>A.map((r,i)=>r.map((x,j)=>x+B[i][j])),scale=(A,s)=>A.map(r=>r.map(x=>x*s));
function mm(A,B){let C=zero(A.length);for(let i=0;i<A.length;i++)for(let k=0;k<A.length;k++)if(A[i][k])for(let j=0;j<A.length;j++)C[i][j]+=A[i][k]*B[k][j];return C}
const conj=(R,A)=>mm(mm(R,A),tr(R));
const kron=(A,B)=>mat(A.length*B.length,(i,j)=>A[Math.floor(i/B.length)][Math.floor(j/B.length)]*B[i%B.length][j%B.length]);
const perm=(A,p)=>mat(A.length,(i,j)=>A[p(i)][p(j)]);
const W=mat(4,(i,j)=>parity(i&j)?-1:1),X=mat(4,(i,j)=>i===(j^1)?1:0),Z=mat(4,(i,j)=>i===j?(i&1?-1:1):0),I4=eye(4);
function local(s,c,d){
 let A=zero(4);
 for(let i=0;i<4;i++){let x=i&1,y=i>>1,z=y+s*(x+c);if(((z>>1)&1)===d)A[x+2*(z&1)][i]=1n}
 return A;
}
const B=[1,-1].map(s=>[0,1].map(c=>[0,1].map(d=>mm(local(s,c,d),W))));
function basic(){
 let checks=0;for(let s of [1,-1])for(let c of [0,1])for(let d of [0,1]){
   const A=local(s,c,d);
   ck(same(conj(X,A),local(-s,1-c,1-d)),"complement carry gauge");
   ck(same(conj(Z,A),A),"x phase commutes");
   ck(same(tr(A),local(-s,c,d)),"adjoint signed local partial permutation");
   checks+=3;
 }
 ck(same(mm(W,X),mm(Z,W))&&same(mm(W,Z),mm(X,W))&&same(mm(W,W),scale(I4,4n)),"integer Walsh frames");
 return checks+3;
}
// The temporal mask is one of the four period-two masks. Chronological
// layer j is bit j-1, with boundary frames at j=0 and j=k.
function masks(k){
 let odd=0,even=0;for(let j=1;j<=k;j++)if(j&1)odd|=1<<(j-1);else even|=1<<(j-1);
 return [0,odd,even,odd|even];
}
function frame(kind,j){
 const odd=(j&1)?X:Z,even=(j&1)?Z:X;
 return kind===0?I4:kind===1?odd:kind===2?even:mm(even,odd);
}
function tensor(k,sign){
 const D=1<<k,M=Array.from({length:4},()=>Array.from({length:4},()=>zero(D))),products=[];
 for(let c=0;c<D;c++)for(let d=0;d<D;d++){
   let U=I4;for(let j=0;j<k;j++)U=mm(B[sign>>j&1][c>>j&1][d>>j&1],U);
   products.push(U);for(let o=0;o<4;o++)for(let i=0;i<4;i++)M[o][i][c][d]=U[o][i];
 }
 return {M,products};
}
function phi(M,Y,adjoint){
 return M.flat().reduce((A,B)=>ma(A,adjoint?mm(mm(tr(B),Y),B):mm(mm(B,Y),tr(B))),zero(Y.length));
}
function mixed(M,negative){
 const D=M[0][0].length**2,get=(o,i)=>negative?M[i][o]:M[o][i],L=[];
 for(let o=0;o<4;o++)for(let p=0;p<4;p++){
   let A=zero(D);for(let i=0;i<4;i++)A=ma(A,kron(get(o,i),get(p,i)));L.push(A);
 }
 // This is the common integer mixed-map numerator, without a normalization.
 return L;
}
function CP(L,Y){return L.reduce((A,B)=>ma(A,mm(mm(B,Y),tr(B))),zero(Y.length))}
function gauges(){
 let temporalEntries=0,adjointEntries=0,physicalProducts=0,mapChecks=0,mixedChecks=0,homogeneousChecks=0,rows=[];
 for(let k=1;k<=4;k++){
   const D=1<<k,mk=masks(k),all=Array.from({length:D},(_,s)=>tensor(k,s));
   const Y=mat(D,(i,j)=>(i%3-1)*(j%3-1)+(i===j?2:0));
   const YY=mat(D*D,(i,j)=>(i%5-2)*(j%5-2)+(i===j?3:0));
   let steps=0;
   for(let s=0;s<D;s++){
     const T=all[s];
     for(let kind=0;kind<4;kind++){
       const m=mk[kind],U=all[s^m],Rl=frame(kind,k),R0=frame(kind,0),p=i=>i^m;
       for(let c=0;c<D;c++)for(let d=0;d<D;d++){
         ck(same(U.products[(c^m)*D+(d^m)],mm(mm(Rl,T.products[c*D+d]),tr(R0))),"all-history temporal gauge");
         temporalEntries+=16;physicalProducts++;steps++;
       }
       if(k<=3)for(let adj of [false,true]){
         ck(same(phi(U.M,perm(Y,p),adj),perm(phi(T.M,Y,adj),p)),"ordinary map covariance");
         mapChecks++;
       }
       if(k<=2){
         const pp=i=>((Math.floor(i/D)^m)*D+((i%D)^m));
         for(let neg of [false,true]){
           ck(same(CP(mixed(U.M,neg),perm(YY,pp)),perm(CP(mixed(T.M,neg),YY),pp)),"mixed map parity covariance");
           mixedChecks++;
         }
       }
     }
     const sdag=(D-1)^rev(s,k),U=all[sdag],p=i=>rev(i,k);
     for(let c=0;c<D;c++)for(let d=0;d<D;d++){
       ck(same(scale(U.products[p(c)*D+p(d)],4n),mm(mm(W,tr(T.products[c*D+d])),W)),"adjoint temporal product and reversal");
       adjointEntries+=16;
     }
     if(k<=3)for(let adj of [false,true]){
       ck(same(phi(U.M,perm(Y,p),adj),perm(phi(T.M,Y,adj),p)),"ordinary map adjoint covariance");mapChecks++;
     }
     if(k<=2){
       const pp=i=>p(Math.floor(i/D))*D+p(i%D);
       for(let neg of [false,true]){
         ck(same(CP(mixed(U.M,!neg),perm(YY,pp)),perm(CP(mixed(T.M,neg),YY),pp)),"mixed map exchanges input and output");mixedChecks++;
       }
     }
   }
   // For homogeneous chains, reverse followed by complement intertwines
   // the two spatial orientations within the same arithmetic word.
   if(k<=3)for(let s of [0,D-1]){
     const T=all[s],p=i=>(D-1)^rev(i,k),pp=i=>p(Math.floor(i/D))*D+p(i%D);
     ck(same(phi(T.M,perm(Y,p),false),perm(phi(T.M,Y,false),p)),"homogeneous ordinary complement-reversal symmetry");
     ck(same(CP(mixed(T.M,true),perm(YY,pp)),perm(CP(mixed(T.M,false),YY),pp)),"homogeneous mixed orientation similarity");
     homogeneousChecks+=2;
   }
   rows.push({k,sign_words:D,temporal_product_checks:steps});
 }
 return {temporalEntries,adjointEntries,physicalProducts,mapChecks,mixedChecks,homogeneousChecks,rows};
}
// Independent full finite-register steps with prescribed incoming bits.
// Extra Walsh at each layer; factor 2^m per step, equal on both sides.
function globalStep(m,s,c){
 const R=2**m,d=4**m,H=mat(d,(i,j)=>parity(i&j)?-1:1),A=zero(d);
 for(let i=0;i<d;i++){
   let x=0,y=0;for(let j=0;j<m;j++){x|=((i>>(2*j))&1)<<j;y|=((i>>(2*j+1))&1)<<j}
   let z=((y+s*(x+c))%R+R)%R,o=0;
   for(let j=0;j<m;j++)o|=((x>>j&1)<<(2*j))|((z>>j&1)<<(2*j+1));
   A[o]=H[i].slice();
 }return A;
}
function globalProduct(m,k,s,c){
 let U=eye(4**m);
 for(let j=0;j<k;j++)U=mm(globalStep(m,s>>j&1?-1:1,c>>j&1),U);
 return U;
}
function siteFrame(m,A){let R=[[1n]];for(let i=0;i<m;i++)R=kron(R,A);return R}
function shiftedPurity(U,l,r,den){
 const d=U.length,a=4**l,b=4**r,n=a*b,c=d*d/n;
 let F=Array.from({length:n},()=>Array(c).fill(0n));
 for(let i=0;i<d;i++)for(let o=0;o<d;o++)F[(o%b)*a+(i%a)][Math.floor(o/b)*(d/a)+Math.floor(i/a)]=U[o][i];
 if(n>c)F=tr(F);
 let p=0n;for(let i=0;i<F.length;i++)for(let j=0;j<F.length;j++){
   let x=F[i].reduce((z,a,h)=>z+a*F[j][h],0n);p+=x*x;
 }
 return Q(p,BigInt(d*d)*den*den);
}
function finite(){
 let matrixChecks=0,purityChecks=0,adjointChecks=0;
 for(let m of [2,3])for(let k=1;k<=(m===2?3:2);k++){
   const D=1<<k,den=BigInt(4**m)**BigInt(k);
   // The larger box uses two different input/output cuts; the smaller
   // also checks zero-width prefixes, with arbitrary incoming histories.
   const cutPairs=m===3?[[1,2],[2,1]]:[[0,1],[1,2],[1,1]];
   for(let s=0;s<D;s++)for(let c of [0,D-1]){
     const U=globalProduct(m,k,s,c),base=cutPairs.map(([l,r])=>shiftedPurity(U,l,r,den));
     for(let kind=1;kind<4;kind++){
       const p=masks(k)[kind],V=globalProduct(m,k,s^p,c^p);
       ck(same(V,mm(mm(siteFrame(m,frame(kind,k)),U),tr(siteFrame(m,frame(kind,0))))),"full finite prescribed-carry gauge");matrixChecks++;
       for(let i=0;i<cutPairs.length;i++){
         const [l,r]=cutPairs[i];ck(eq(shiftedPurity(V,l,r,den),base[i]),"finite unequal cut purity invariance");purityChecks++;
       }
     }
     const V=globalProduct(m,k,(D-1)^rev(s,k),rev(c,k));
     for(let i=0;i<cutPairs.length;i++){
       const [l,r]=cutPairs[i];ck(eq(shiftedPurity(V,r,l,den),base[i]),"full adjoint unequal-cut reversal");adjointChecks++;
     }
   }
 }
 return {matrixChecks,purityChecks,adjointChecks};
}
function hankel(input){
 const P=input.purities.map(parse);
 ck(P.length===5&&eq(P[0],ONE)&&eq(P[1],Q(1,2))&&eq(P[2],Q(121,450))&&eq(P[3],Q(12152089,80372250)),"pinned exact moment prefix");
 const H=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>P[i+j]));
 const det2=sub(mul(H[0][0],H[1][1]),sq(H[0][1]));
 ck(eq(det2,Q(17,900)),"positive leading two-minor");
 const det3=add(sub(mul(H[0][0],sub(mul(H[1][1],H[2][2]),sq(H[1][2]))),mul(H[0][1],sub(mul(H[1][0],H[2][2]),mul(H[1][2],H[2][0])))),mul(H[0][2],sub(mul(H[1][0],H[2][1]),mul(H[1][1],H[2][0]))));
 ck(lt(det3,Q(-15,1000000)),"negative three-minor with strict margin");
 const v=[10,-54,63],q=sum(v.flatMap((a,i)=>v.map((b,j)=>mul(Q(a*b),H[i][j]))));
 ck(lt(q,Q(-319,100)),"explicit negative polynomial square functional");
 const error=div(neg(q),Q(v.reduce((s,a)=>s+Math.abs(a),0)**2));
 ck(lt(Q(19,100000),error),"uniform real relaxation error exceeds 0.00019");
 return {witness:v,quadratic_form:fmt(q),det2:fmt(det2),det3:fmt(det3),uniform_error_lower_exact:fmt(error),uniform_error_strict_lower:"19/100000"};
}
function fluctuation(){
 // Check the derived identities on rational self-reversed displacement
 // laws of various support sizes, including mass zero at the origin.
 let fixtures=0;
 for(let n=1;n<=12;n++)for(let b=0;b<5;b++){
   const a=Array.from({length:n+1},(_,j)=>BigInt((j*13+b*7+j*j)%19+(j===0?0:1)));
   const total=a.reduce((x,y)=>x+y,0n),A=a.map(x=>Q(x,total)),q=new Map([[0,A[0]]]);
   for(let j=1;j<=n;j++){const r=pow(Q(1,16),j);q.set(j,div(A[j],add(ONE,r)));q.set(-j,mul(r,q.get(j)))}
   ck(eq(sum([...q.values()]),ONE),"normalized shell pair");
   const P=sum([...q].map(([j,x])=>lt(x,q.get(-j))?x:q.get(-j)));
   const M=sum([...q].map(([j,x])=>mul(pow(Q(1,4),j),x)));
   ck(eq(P,sum(A.map((x,j)=>mul(x,div(Q(2),add(ONE,pow(Q(16),j))))))),"radial purity");
   ck(eq(M,sum(A.map((x,j)=>mul(x,div(mul(Q(2),pow(Q(4),j)),add(ONE,pow(Q(16),j))))))),"radial affinity");
   for(let r=0;r<=n;r++){
     const c=sum([...q].filter(([j])=>j<=r).map(x=>x[1]));
     ck(!lt(mul(pow(Q(16),r),P),c)&&!lt(add(c,pow(Q(1,16),r+1)),P),"front quantile sandwich");
   }
   fixtures++;
 }return {fixtures};
}
function run(input){return {status:"PASS_EXACT_SIGN_GAUGE_AND_REAL_RELAXATION_OBSTRUCTION",baseline:input.baseline,basic:basic(),gauges:gauges(),finite:finite(),hankel:hankel(input),fluctuation:fluctuation(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module){
 const input=JSON.parse(require("fs").readFileSync(require("path").join(__dirname,"carry_sign_gauge_inputs.json"),"utf8"));
 console.log(JSON.stringify(run(input),null,2));
}
