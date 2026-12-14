"use strict";
// Exact carry-trace growth, transfer normalization, and sparse Bell tests.
// Node >=18; no dependencies. BigInt for matrix certificates and accumulated traces.
const ck=(x,m)=>{if(!x)throw Error(m)};
function gcd(a,b){if(a<0n)a=-a;if(b<0n)b=-b;while(b){let r=a%b;a=b;b=r}return a}
function frac(a,b){a=BigInt(a);b=BigInt(b);let g=gcd(a,b);return String(a/g)+"/"+String(b/g)}
function parity(x){let p=0;for(;x;x&=x-1)p^=1;return p}
const W=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>BigInt(parity(i&j)?-1:1)));
const u=[0,1,-1,1,1,-1,1,1,-1,1,0,-1,0,1,-1,0];
const v=[0,-1,1,2,-1,1,0,-1,0,0,1,1,0,-1,0,0];
function zero(D){return Array.from({length:D},()=>Array(D).fill(0n))}
function eye(D){let a=zero(D);for(let i=0;i<D;i++)a[i][i]=1n;return a}
function add(A,B){return A.map((r,i)=>r.map((x,j)=>x+B[i][j]))}
function scale(A,s){return A.map(r=>r.map(x=>x*s))}
function mul(A,B){return A.map(r=>B[0].map((_,j)=>r.reduce((z,x,i)=>z+x*B[i][j],0n)))}
function trans(A){return A[0].map((_,j)=>A.map(r=>r[j]))}
function tr(A){return A.reduce((s,r,i)=>s+r[i],0n)}
function eq(A,B){return A.every((r,i)=>r.every((x,j)=>x===B[i][j]))}
function bitrev(x,k){let y=0;for(let i=0;i<k;i++)y=(y<<1)|((x>>i)&1);return y}
function local(s){
 let A=Array.from({length:2},()=>Array.from({length:2},()=>zero(4)));
 for(let c=0;c<2;c++)for(let i=0;i<4;i++){
  let x=i&1,y=i>>1,z=y+s*(x+c),d=(z>>1)&1,o=x+2*(z&1);A[c][d][o][i]=1n
 }return A
}
function block(){
 const A=local(1),C=local(-1);
 for(let c=0;c<2;c++)for(let d=0;d<2;d++)ck(eq(C[c][d],trans(A[c][d])),"local inverse");
 let M=zero(4);
 for(let c=0;c<16;c++)for(let d=0;d<16;d++){
  let w=BigInt(u[c]*v[d]);if(!w)continue;let X=eye(4);
  for(let j=0;j<4;j++)X=mul(mul(A[(c>>j)&1][(d>>j)&1],W),X);
  M=add(M,scale(X,w))
 }
 ck(u.reduce((a,b)=>a+b*b,0)===12&&v.reduce((a,b)=>a+b*b,0)===12,"carry trial normalization");
 ck(eq(M,[[-58n,60n,32n,-22n],[20n,-30n,-62n,0n],[24n,-62n,-166n,92n],[30n,44n,0n,-22n]]),"exact physical block");
 let ts=[4n],P=eye(4),coeff=[1n];
 for(let j=1;j<=4;j++){P=mul(P,M);ts.push(tr(P));let x=0n;for(let i=1;i<=j;i++)x+=coeff[j-i]*ts[i];ck(x%BigInt(j)===0n,"Newton divisibility");coeff.push(-x/BigInt(j))}
 ck(coeff.join(",")==="1,276,16784,515776,21504000","characteristic coefficients");
 const p=x=>coeff.reduce((z,a)=>z*x+a,0n);
 const signs=[-204n,-203n,-67n,-66n].map(x=>[String(x),String(p(x))]);
 ck(p(-204n)>0n&&p(-203n)<0n&&p(-67n)<0n&&p(-66n)>0n,"two disjoint real-root brackets");
 ck(21504000n>1500n*204n*67n&&21504000n<41n**2n*203n*66n,"remaining conjugate modulus");
 ck(49n<4n*1500n&&2n*(67n**2n+2n*41n**2n)<203n**2n,"dominance for all r>=2");
 ck(203n**40n>8n*192n**40n,"depth-160 norm exceeds one");
 const sample=[];
 for(let r of [2,20,40,64,100]){const a=203n**BigInt(r),b=8n*192n**BigInt(r);sample.push({depth:4*r,lower_millionths:String(a*1000000n/b)})}
 return {M,receipt:{u,v,norm_square:12,normalizing_denominator:192,integer_matrix:M.map(r=>r.map(String)),characteristic_coefficients:coeff.map(String),root_signs:signs,dominant_root_bracket:[-204,-203],second_root_bracket:[-67,-66],remaining_modulus_upper:41,norm_lower_samples:sample}}
}
function tensor(k,s){
 ck(k<=8&&4**k<2**31,"local accumulator bound");
 const D=1<<k,C=Array.from({length:16},()=>Array.from({length:D},()=>new Int32Array(D)));
 for(let c=0;c<D;c++)for(let i=0;i<4;i++){
  let a=new Int32Array(4*D);a[i]=1;
  for(let j=0;j<k;j++){
   const b=new Int32Array(4*D);
   for(let h=0;h<(1<<j);h++)for(let p=0;p<4;p++)for(let t=0;t<4;t++){
    let x=t&1,y=t>>1,z=y+s*(x+((c>>j)&1)),o=x+2*(z&1),d=h+(((z>>1)&1)<<j);
    b[4*d+o]+=(parity(p&t)?-1:1)*a[4*h+p]
   }a=b
  }
  for(let d=0;d<D;d++)for(let o=0;o<4;o++)C[4*o+i][c][d]=a[4*d+o]
 }return C
}
function traceTensor(C){const D=C[0].length;return Array.from({length:D},(_,i)=>Int32Array.from({length:D},(_,j)=>C[0][i][j]+C[5][i][j]+C[10][i][j]+C[15][i][j]))}
function kronword(a,x,r,reverse){let y=1;for(let j=0;j<r;j++){let b=(x>>(4*j))&15;y*=a[reverse?bitrev(b,4):b]}return y}
function cpCheck(C,k){
 const D=1<<k,A=C.map(T=>T.map(r=>Array.from(r,BigInt))),R=[];
 for(let i=0;i<16;i++)if(i%5!==0)R.push(scale(A[i],2n));
 for(let z=0;z<4;z++){let X=zero(D);for(let i=0;i<4;i++)X=add(X,scale(A[5*i],parity(z&i)?-1n:1n));R.push(X)}
 const F=(X,mat)=>mat.reduce((Z,T)=>add(Z,mul(mul(T,X),trans(T))),zero(D));
 let X=Array.from({length:D},(_,i)=>Array.from({length:D},(_,j)=>BigInt((i%3-1)*(j%3-1)+(i===j))));
 ck(eq(F(X,R),scale(F(X,A),4n)),"exact Bell Kraus rotation");
 const den=1n<<BigInt(2*(k+1));X=eye(D);
 for(let h=1;h<=3;h++){X=F(X,A);ck(tr(X)===BigInt(D)*den**BigInt(h),"uniform transfer trace power")}
 return 4
}
function rankMod(A,p,shift){
 let D=A.length,M=A.map((row,i)=>Int32Array.from(row,(x,j)=>((x-(i===j?shift:0))%p+p)%p)),h=0;
 const inv=a=>{let x=1,b=p-2;while(b){if(b&1)x=x*a%p;a=a*a%p;b>>=1}return x};
 for(let j=0;j<D;j++){let i=h;while(i<D&&!M[i][j])i++;if(i===D)continue;[M[i],M[h]]=[M[h],M[i]];let z=inv(M[h][j]);for(let l=j;l<D;l++)M[h][l]=M[h][l]*z%p;
  for(let i=h+1;i<D;i++)if(M[i][j]){let z=M[i][j];for(let l=j;l<D;l++)M[i][l]=(M[i][l]-z*M[h][l]+p*p)%p}if(++h===D)break
 }return h
}
function transfers(M){
 let checks=0,reverseEntries=0,repeated=[],cp=0,period=[];
 for(let k=1;k<=8;k++){
  const C=tensor(k,1),N=tensor(k,-1),D=1<<k,B=traceTensor(C),Bminus=traceTensor(N);
  for(let i=0;i<D;i++)for(let j=0;j<D;j++){ck(Bminus[i][j]===B[bitrev(i,k)][bitrev(j,k)],"trace sign reversal");reverseEntries++}
  if(k<=4)for(const X of [C,N])cp+=cpCheck(X,k);
  for(let sg of [-1,1]){
   let found=null;for(const p of [1009,1013,1019]){
    let prime=true;for(let d=2;d*d<=p;d++)if(p%d===0)prime=false;ck(prime,"modular field");
    if(rankMod(B,p,sg*(1<<(k+2)))===D){found=p;break}
   }ck(found!==null,"full modular period-exclusion rank");period.push({depth:k,eigenvalue_sign:sg,prime:found,rank:D})
  }
  if(k%4===0){
   let r=k/4,P=eye(4);for(let h=0;h<r;h++)P=mul(P,M);const expected=tr(P);
   for(let s of [1,-1]){
    const T=s===1?B:Bminus;let x=0n;for(let i=0;i<D;i++)for(let j=0;j<D;j++)x+=BigInt(kronword(u,i,r,s<0))*BigInt(T[i][j])*BigInt(kronword(v,j,r,s<0));
    ck(x===expected,"independent full trace tensor / repeated block");repeated.push({depth:k,sign:s,unnormalized_contraction:String(x),normalized_overlap:frac(x,4n*192n**BigInt(r))});checks++
   }
  }
 }return {reversal_entries:reverseEntries,repeated_block_checks:checks,repeated,exact_cp_and_trace_checks:cp,modular_period_checks:period}
}
function perm(w,m,s){let R=1<<m,x=w&(R-1),y=w>>m;return x+R*((y+s*x)&(R-1))}
function hleft(U,d){let V=U.slice();for(let h=1;h<d;h*=2)for(let b=0;b<d;b+=2*h)for(let j=0;j<h;j++)for(let i=0;i<d;i++){let p=(b+j)*d+i,q=p+h*d,x=V[p],y=V[q];V[p]=x+y;V[q]=x-y}return V}
function step(U,m,s){const d=4**m,H=hleft(U,d),V=new Float64Array(d*d);for(let w=0;w<d;w++)V.set(H.subarray(w*d,(w+1)*d),perm(w,m,s)*d);return V}
function ident(d){let U=new Float64Array(d*d);for(let i=0;i<d;i++)U[i*d+i]=1;return U}
function extract(w,mask,n){let x=0,b=1;for(let i=0;i<n;i++)if(mask&(1<<i)){if(w&(1<<i))x|=b;b<<=1}return x}
function siteMask(m,sites){let x=0;for(const i of sites)x|=(1<<i)|(1<<(m+i));return x}
function maxabs(U){let a=0;for(let x of U){ck(Number.isSafeInteger(x),"integral amplitude");a=Math.max(a,Math.abs(x))}return a}
function bell(U,m,sites,k){
 const d=4**m,a=4**sites.length,b=d/a,mask=siteMask(m,sites),other=(d-1)^mask;
 const L=Array.from({length:d},(_,w)=>extract(w,mask,2*m)),R=Array.from({length:d},(_,w)=>extract(w,other,2*m)),X=new Float64Array(b*b);
 ck(d*d*maxabs(U)**2<2**53,"integer dot safety");
 for(let o=0;o<d;o++)for(let i=0;i<d;i++)if(L[o]===L[i])X[R[o]*b+R[i]]+=U[o*d+i];
 let z=0n;for(const x of X)z+=BigInt(x)**2n;return [z,BigInt(a*a*b)*(1n<<BigInt(2*m*k))]
}
function pauli(U,m,sites,k){
 const d=4**m,mask=siteMask(m,sites),masks=[];ck(d*d*maxabs(U)**2<2**53,"Pauli integer bound");
 for(let w=0;w<d;w++)if((w&mask)===w)masks.push(w);let sum=0n,terms=0;
 for(let x of masks)for(let z of masks){let s=0;for(let o=0;o<d;o++)for(let i=0;i<d;i++){s+=(parity((o^i)&z)?-1:1)*U[o*d+i]*U[(o^x)*d+(i^x)];terms++}ck(Number.isSafeInteger(s),"Pauli supertrace integer");sum+=BigInt(s)}
 return [sum,BigInt(masks.length**2*d)*(1n<<BigInt(2*m*k)),terms]
}
function probEq(x,y){return x[0]*y[1]===x[1]*y[0]}
function productCircuit(L,R,m,l){
 const d=4**m,a=4**l,b=d/a,mask=siteMask(m,Array.from({length:l},(_,i)=>i)),other=(d-1)^mask,V=new Float64Array(d*d);
 const p=Array.from({length:d},(_,x)=>extract(x,mask,2*m)),q=Array.from({length:d},(_,x)=>extract(x,other,2*m));
 for(let o=0;o<d;o++)for(let i=0;i<d;i++)V[o*d+i]=L[p[o]*a+p[i]]*R[q[o]*b+q[i]];return V
}
function graph(){
 let checks=0,terms=0,productChecks=0,rows=[];
 for(const s of [-1,1]){let U=ident(64),L=ident(4),R=ident(16);
  for(let k=1;k<=3;k++){
   U=step(U,3,s);L=step(L,1,s);R=step(R,2,s);const subset=bell(U,3,[0,2],k),p=pauli(U,3,[0,2],k);
   ck(probEq(subset,p),"noncontiguous Bell / Pauli");
   for(let i of [0,2]){let f=bell(U,3,[i],k);ck(subset[0]*f[1]<=f[0]*subset[1],"joint event monotonicity")}
   checks++;terms+=p[2];const V=productCircuit(L,R,3,1),f=bell(V,3,[0,2],k),a=bell(L,1,[0],k),b=bell(R,2,[1],k);
   ck(probEq(f,[a[0]*b[0],a[1]*b[1]]),"independent block graph factorization");productChecks++;
   rows.push({sign:s,depth:k,full_sparse_bell:frac(...subset),product_bell:frac(...f)})
  }
 }return {noncontiguous_pauli_checks:checks,integer_terms:terms,independent_block_checks:productChecks,rows}
}
function packing(){
 const out=[];
 for(let k of [1,10,100])for(let den of [2,4]){
  let r=1;while(200n*BigInt(den-1)**BigInt(r)>BigInt(den)**BigInt(r))r++;
  let b=2;while(1600n*BigInt(r*k)>(1n<<BigInt(b/2)))b+=2;
  ck(200n*BigInt(den-1)**BigInt(r)<=BigInt(den)**BigInt(r)&&1600n*BigInt(r*k)<=(1n<<BigInt(b/2)),"packing error budget");
  out.push({depth:k,assumed_failure_at_least:"1/"+den,target_fidelity:"1/100",tests:r,buffer:b,interval_sites:1+(r-1)*(2*k*b+1)})
 }return out
}
const b=block();
console.log(JSON.stringify({status:"PASS_TRACE_NORM_AND_SPARSE_BELL_CERTIFICATES",block:b.receipt,transfers:transfers(b.M),graph:graph(),conditional_packing_schedules:packing()},null,2));
