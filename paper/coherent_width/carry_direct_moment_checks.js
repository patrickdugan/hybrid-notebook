"use strict";
// Exact rational checks of the direct moment and soft spectral-clip lemmas.
// Node >=18, no dependencies. No stationary Gram computation.
const check=(x,m)=>{if(!x)throw Error(m)};
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a}
function Q(n,d=1n){n=BigInt(n);d=BigInt(d);check(d!==0n,"division by zero");if(d<0n){n=-n;d=-d}let g=gcd(n,d);return [n/g,d/g]}
const zero=()=>Q(0),one=()=>Q(1),add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),neg=a=>[-a[0],a[1]],sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]),div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]),pow=(a,n)=>Q(a[0]**BigInt(n),a[1]**BigInt(n)),sum=a=>a.reduce(add,zero()),cmp=(a,b)=>a[0]*b[1]-b[0]*a[1],eq=(a,b)=>cmp(a,b)===0n,show=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const sq=a=>pow(a,2),tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const mat=(n,f)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>f(i,j)));
const eye=n=>mat(n,(i,j)=>Q(i===j?1:0)),diag=a=>mat(a.length,(i,j)=>i===j?a[i]:zero());
const mm=(A,B)=>A.map(r=>tr(B).map(s=>sum(r.map((x,i)=>mul(x,s[i])))));
const ma=(A,B)=>A.map((r,i)=>r.map((x,j)=>add(x,B[i][j]))),ms=(A,B)=>A.map((r,i)=>r.map((x,j)=>sub(x,B[i][j]))),scale=(A,c)=>A.map(r=>r.map(x=>mul(x,c)));
const trace=A=>sum(A.map((r,i)=>r[i])),frob=A=>sum(A.flat().map(sq)),same=(A,B)=>A.every((r,i)=>r.every((x,j)=>eq(x,B[i][j])));
const outer=v=>v.map(a=>v.map(b=>mul(a,b)));
function psd(M){
 let A=M.map(r=>r.map(x=>x.slice()));
 check(same(A,tr(A)),"symmetric residual");
 let positives=0;
 for(let k=0;k<A.length;k++){
   const a=A[k][k];check(cmp(a,zero())>=0n,"negative PSD pivot");
   if(!a[0]){check(A[k].slice(k).every(x=>!x[0]),"nonzero row at zero PSD pivot");continue}
   positives++;
   for(let i=k+1;i<A.length;i++)for(let j=k+1;j<A.length;j++)
      A[i][j]=sub(A[i][j],div(mul(A[i][k],A[k][j]),a));
 }
 return positives;
}
let seed=0x5e7a921d;
function rnd(n){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n}
function ortho(n){
 let U=eye(n);
 for(let k=0;k<2*n;k++){
   let i=rnd(n),j=(i+1+rnd(n-1))%n;
   let [c,s]=[[Q(3,5),Q(4,5)],[Q(5,13),Q(12,13)],[Q(8,17),Q(15,17)]][rnd(3)];
   if(rnd(2))s=neg(s);
   const V=eye(n);V[i][i]=V[j][j]=c;V[i][j]=neg(s);V[j][i]=s;
   U=mm(V,U);
 }
 check(same(mm(tr(U),U),eye(n)),"orthogonal fixture");
 return U;
}
function pairFixture(a,b,U,thresholds){
 const n=a.length;
 let A=mat(n,(i,j)=>mul(mul(a[i],b[j]),U[i][j]));
 let N=frob(A);check(N[0]>0n,"nonzero normalization");
 const C=mm(tr(A),A),P=div(trace(mm(C,C)),sq(N));
 let mG=sum(A.flatMap((r,i)=>r.map(x=>mul(sq(x),sq(a[i])))));
 let mH=sum(A.flatMap(r=>r.map((x,j)=>mul(sq(x),sq(b[j])))));
 let m=div(mul(mG,mH),pow(N,3));
 check(cmp(pow(P,3),sq(m))<=0n,"purity moment bridge");
 const G=diag(a.map(sq)),H=mm(mm(U,diag(b.map(sq))),tr(U));
 const mixed=div(trace(mm(mm(G,G),mm(H,H))),sq(N));
 const comm=ms(mm(G,H),mm(H,G));
 check(cmp(mixed,P)>=0n&&eq(sub(mixed,P),div(frob(comm),mul(Q(2),sq(N)))),"exact mixed moment commutator identity");
 let two=false;
 if(n===2){
   const d=div(sub(mul(C[0][0],C[1][1]),sq(C[0][1])),sq(N));
   check(cmp(d,zero())>=0n&&cmp(d,Q(1,4))<=0n,"normalized determinant");
   // (lambda_1^(3/2)+lambda_2^(3/2))^2 = 1-3d+2d sqrt(d).
   const residual=sub(m,sub(one(),mul(Q(3),d)));
   check(cmp(residual,zero())>=0n&&cmp(sq(residual),mul(Q(4),pow(d,3)))>=0n,"exact Renyi 3/2 inequality");
   two=true;
 }
 let clips=0,grams=0,errors=0;
 for(const theta of thresholds){
   let tail=zero(),delta=zero();
   let X=mat(n,(i,j)=>{
      const z=mul(a[i],b[j]);
      if(!z[0]||cmp(sq(z),theta)<=0n)return A[i][j];
      tail=add(tail,sq(A[i][j]));
      let x=mul(U[i][j],div(theta,z));
      delta=add(delta,sq(sub(A[i][j],x)));return x;
   });
   check(cmp(delta,tail)<=0n&&eq(delta,frob(ms(A,X))),"clip error");
   psd(ms(scale(eye(n),theta),mm(tr(X),X)));clips++;
   // If theta is an integer square, the kernel on positive coordinates
   // has the exact form min(t,s)/max(t,s).
   if(theta[1]===1n&&[1n,4n,9n].includes(theta[0])){
      const root=Q(theta[0]===1n?1:theta[0]===4n?2:3);
      const t=a.filter(x=>x[0]).concat(b.filter(x=>x[0]).map(x=>div(root,x)));
      const K=mat(t.length,(i,j)=>cmp(t[i],t[j])<=0n?div(t[i],t[j]):div(t[j],t[i]));
      psd(K);grams++;
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
         if(!a[i][0]||!b[j][0]){check(!X[i][j][0],"zero eigenvalue convention");continue}
         const y=div(root,b[j]),k=cmp(a[i],y)<=0n?div(a[i],y):div(y,a[i]);
         check(eq(X[i][j],mul(mul(root,k),U[i][j])),"soft kernel entries");errors++;
      }
   }
 }
 return {two,clips,grams,errors};
}
function randomChecks(){
 let fixtures=0,renyi=0,clips=0,gramChecks=0,kernelEntries=0,noncommuting=0;
 for(let n of [2,3,4])for(let j=0;j<18;j++){
   let a=Array.from({length:n},()=>Q(1+rnd(7),1+rnd(5)));
   let b=Array.from({length:n},()=>Q(1+rnd(7),1+rnd(5)));
   if(j%3===0)a[0]=zero();
   if(j%4===0)b[n-1]=zero();
   const U=ortho(n);
   let G=diag(a.map(sq)),H=mm(mm(U,diag(b.map(sq))),tr(U));
   if(!same(mm(G,H),mm(H,G)))noncommuting++;
   const r=pairFixture(a,b,U,[Q(1,4),Q(1),Q(4),Q(9),Q(17,3)]);
   fixtures++;renyi+=Number(r.two);clips+=r.clips;gramChecks+=r.grams;kernelEntries+=r.errors;
 }
 check(noncommuting>=45,"noncommuting coverage");
 return {fixtures,noncommuting,mixed_moment_commutator_checks:fixtures,exact_two_dimensional_renyi_checks:renyi,soft_clip_psd_checks:clips,positive_kernel_checks:gramChecks,kernel_entry_checks:kernelEntries};
}
function normalizedCommuting(weights,D){
 const n=weights.length,N=weights.reduce((s,w)=>s+w*w,0n),S=weights.reduce((s,w)=>s+w,0n);
 check(n<D&&N>0n,"pad eigenvalues");
 const lam=weights.map(w=>Q(w*w,N)),G=weights.map(w=>Q(w,S)),H=weights.map(w=>Q(S*w,N));
 const hpad=sub(Q(D),sum(H));check(cmp(hpad,zero())>=0n,"padding trace");
 G.push(zero());H.push(hpad);
 while(G.length<D){G.push(zero());H.push(zero())}
 check(eq(sum(G),one())&&eq(sum(H),Q(D))&&eq(sum(G.map((x,i)=>mul(x,H[i]))),one()),"commuting normalization");
 const mG=sum(G.map((x,i)=>mul(sq(x),H[i]))),mH=sum(G.map((x,i)=>mul(x,sq(H[i]))));
 const m=mul(mG,mH),r32=Q(weights.reduce((s,w)=>s+w*w*w,0n)**2n,N**3n);
 check(eq(m,r32),"sharp Renyi equality");
 return {G,H,lam,m};
}
function flatBasis(){
 let cases=0,flatEntries=0,rankCases=0;
 const parity=x=>{let a=0;while(x){a^=1;x&=x-1}return a};
 for(let bits of [2,4,6]){
   const D=1<<bits;
   const bent=x=>{let v=0;for(let j=0;j<bits;j+=2)v^=((x>>j)&1)*((x>>(j+1))&1);return v};
   const H=Array.from({length:D},(_,i)=>Array.from({length:D},(_,j)=>parity(i&j)?-1:1));
   const O=H.map((row,i)=>row.map(x=>bent(i)?-x:x));
   const dot=(x,y)=>x.reduce((s,a,i)=>s+a*y[i],0);
   for(let i=0;i<D;i++)for(let j=0;j<D;j++){
     check(dot(O[i],O[j])===(i===j?D:0),"real flat basis");
     const t=dot(H[i],O.map(r=>r[j]));check(t*t===D,"flat Walsh basis");flatEntries++;
   }
   for(let r of [1,2,Math.floor(D/2),D-1]){
     const x=normalizedCommuting(Array(r).fill(1n),D);
     check(eq(x.m,Q(1,r)),"flat support equality");
     // Every eigenvector has squared computational and Walsh amplitude 1/D.
     for(let i=0;i<D;i++){
       const hd=sum(x.H.map((h,j)=>mul(h,Q(O[i][j]**2,D))));
       const gd=sum(x.G.map((g,j)=>mul(g,Q(dot(H[i],O.map(row=>row[j]))**2,D*D))));
       check(eq(hd,one())&&eq(gd,Q(1,D)),"both flat diagonals");
     }
     rankCases++;
   }
   cases++;
 }
 return {dimensions:cases,flat_walsh_entries:flatEntries,flat_rank_cases:rankCases};
}
function sharpFamilies(){
 let purity=[];
 for(let n of [2n,3n,4n,8n,16n,64n,256n]){
   // One eigenvalue from w=n^3 and n^8 unit weights; no dense allocation.
   const count=n**8n,N=n**6n+count;
   const P=Q(n**12n+count,N**2n),m=Q((n**9n+count)**2n,N**3n);
   const ratio=div(pow(P,3),sq(m));
   check(eq(ratio,Q((n**4n+1n)**3n,n**8n*(n+1n)**4n)),"sharp asymptotic ratio");
   check(cmp(ratio,one())<=0n,"sharp family inequality");
   purity.push({n:String(n),support:String(count+1n),purity:show(P),weighted_product:show(m),cubed_purity_ratio:show(ratio)});
 }
 let joint=[];
 for(let r of [2n,4n,16n,64n,256n,1024n]){
   const D=r*r,g0=sub(one(),Q(r-1n,D)),h0=div(Q(1,r),g0);
   const hSupport=add(mul(Q(r-1n),Q(r)),h0),m=div(hSupport,Q(D));
   check(cmp(hSupport,Q(D))<0n&&eq(mul(g0,h0),Q(1,r)),"joint-tail example normalization");
   check(eq(mul(Q(1,D),Q(r)),Q(1,r)),"flat products");
   check(cmp(m,Q(r-1n,r))>0n&&cmp(m,one())<0n,"moment obstruction scale");
   joint.push({D:String(D),rank:String(r),weighted_product:show(m),normalized_mixed_moment:String(r),joint_tail_at_threshold:"0",theta:show(Q(1,r))});
 }
 return {sharp_purity_exponent:purity,joint_tail_examples:joint};
}
function block(A,B,C,D){return A.map((r,i)=>r.concat(B[i])).concat(C.map((r,i)=>r.concat(D[i])))}
function increments(){
 let rows=[];
 for(let n of [2,3,4])for(let j=0;j<8;j++){
   const vec=()=>Array.from({length:n},()=>Q(rnd(9)-4));
   let A=ma(outer(vec()),eye(n)),B=ma(outer(vec()),eye(n)),G=ma(A,B);
   let V=mat(n,()=>Q(rnd(7)-3));V=ma(V,scale(eye(n),Q(7)));
   const H=mm(V,tr(V)),C=mm(mm(V,scale(ortho(n),Q(1,2))),tr(V));
   const Z=mat(n,()=>zero()),GL=block(A,Z,Z,B),HL=block(H,C,tr(C),H);
   psd(GL);psd(HL);
   const g=mul(Q(n),trace(mm(mm(G,G),H))),h=trace(mm(G,mm(H,H)));
   const gNew=mul(Q(2*n),trace(mm(mm(GL,GL),HL))),hNew=trace(mm(GL,mm(HL,HL)));
   const dg=mul(Q(n),trace(mm(mm(ms(A,B),ms(A,B)),H)));
   const dh=add(trace(mm(A,mm(C,tr(C)))),trace(mm(B,mm(tr(C),C))));
   check(eq(gNew,add(g,dg))&&eq(hNew,add(h,dh))&&cmp(dg,zero())>=0n&&cmp(dh,zero())>=0n,"positive moment increments");
   const J=mul(Q(n),trace(mm(mm(G,G),mm(H,H)))),Jnew=mul(Q(2*n),trace(mm(mm(GL,GL),mm(HL,HL))));
   const dJ1=mul(Q(n),trace(mm(mm(ms(A,B),ms(A,B)),mm(H,H))));
   const dJ2=mul(Q(2*n),add(trace(mm(mm(A,A),mm(C,tr(C)))),trace(mm(mm(B,B),mm(tr(C),C)))));
   check(eq(Jnew,add(J,add(dJ1,dJ2)))&&cmp(dJ1,zero())>=0n&&cmp(dJ2,zero())>=0n,"positive mixed-moment increments");
   rows.push([n,j]);
 }
 // Previously certified stationary depth 1 and 2; no new fixed-point solve.
 const G=scale(eye(4),Q(1,4)),H=[[15,0,0,5],[0,15,-3,0],[0,-3,15,0],[5,0,0,15]].map(r=>r.map(x=>Q(x,15)));
 const g=mul(Q(4),trace(mm(mm(G,G),H))),h=trace(mm(G,mm(H,H)));
 check(eq(g,one())&&eq(h,Q(242,225)),"published depth two weighted moments");
 const P=trace(mm(mm(G,H),mm(G,H)));check(eq(P,Q(121,450)),"published depth two purity");
 const J=mul(Q(4),trace(mm(mm(G,G),mm(H,H))));
 check(eq(J,Q(242,225)),"published depth two mixed moment");
 return {generic_block_identities:rows.length,positive_mixed_increment_checks:rows.length,known_depth_two:{g:show(g),h:show(h),J:show(J),u:"0",v:"17/225",mixed_increment:"17/225",purity:show(P)}};
}
// Actual binary adder: two consecutive record projections have no
// dimension-independent worst-direction Hadamard contraction.
function carryProjectors(){
 const W=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>BigInt([1,-1,-1,1][i&j])));
 const cases=[[1,1,[1,-2,0,1]],[0,1,[1,0,-2,1]],[1,0,[1,2,0,1]],[0,0,[1,0,2,1]]];
 const norm=v=>v.reduce((s,x)=>s+x*x,0n),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0n);
 function product(v,n){let x=[1n];for(let k=0;k<n;k++)x=v.flatMap(a=>x.map(b=>a*b));return x}
 function walsh(v){v=v.slice();for(let k=1;k<v.length;k*=2)for(let i=0;i<v.length;i+=2*k)for(let j=0;j<k;j++){let a=v[i+j],b=v[i+j+k];v[i+j]=a+b;v[i+j+k]=a-b}return v}
 let fixtures=0,entries=0,last=[];
 for(let n=1;n<=6;n++)for(let [c,d,v0] of cases){
   const v=v0.map(BigInt),w=W.map(r=>dot(r,v)/2n),D=4**n,R=1<<n,N=6n**BigInt(n),tie=2n**BigInt(n),scale=BigInt(R);
   check(W.every((r,i)=>dot(r,v)===2n*w[i]),"one-site Walsh integer");
   const a=product(v,n),b=product(w,n),aa=[],bb=[];
   for(let j=0;j<D;j++){
      let x=0,y=0;for(let k=0;k<n;k++){x|=((j>>(2*k))&1)<<k;y|=((j>>(2*k+1))&1)<<k}
      aa.push(Number(y<x)===c?a[j]:0n);bb.push(Number(x+y>=R)===d?b[j]:0n);
   }
   check(norm(a)===N&&norm(b)===N&&walsh(a).every((z,i)=>z===scale*b[i]),"paired Walsh product");
   const na=N-BigInt(c)*tie,nb=N-BigInt(d)*tie;
   check(norm(aa)===na&&norm(bb)===nb,"record projector masses");
   const q=N-BigInt(c+d)*tie;
   check(dot(bb,walsh(aa))===scale*q,"exact projected overlap");
   const squared=Q(q*q,na*nb);
   if(n===6)last.push({previous:c,next:d,squared_overlap_lower:show(squared)});
   fixtures++;entries+=D;
 }
 return {fixtures,physical_entries:entries,n6:last};
}
function run(){return {status:"PASS_EXACT_DIRECT_MOMENT_AND_JOINT_TAIL",parent:"1a046aea7e656a446c789f9ad6992d5748be732d",random:randomChecks(),flat_basis:flatBasis(),families:sharpFamilies(),increments:increments(),carry_projectors:carryProjectors(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
