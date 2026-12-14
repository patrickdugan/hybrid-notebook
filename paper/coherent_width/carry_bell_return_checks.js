"use strict";
// Exact ordinary one-copy Bell return: local carry traces versus dense partial traces.
// Node >=18, no dependencies. BigInt tensor contractions and guarded integer dense sums.
const ck=(x,m)=>{if(!x)throw Error(m)};
function gcd(a,b){if(a<0n)a=-a;if(b<0n)b=-b;while(b){let r=a%b;a=b;b=r}return a}
class Q{
 constructor(n,d=1n){n=BigInt(n);d=BigInt(d);ck(d!==0n,"denominator");if(d<0n){n=-n;d=-d}let g=gcd(n,d);this.n=n/g;this.d=d/g}
 eq(x){return this.n===x.n&&this.d===x.d}
 str(){return this.d===1n?String(this.n):this.n+"/"+String(this.d)}
}
const q=(n,d=1)=>new Q(n,d);
function parity(x){let p=0;for(;x;x&=x-1)p^=1;return p}
function perm(w,m,s){let R=1<<m,x=w&(R-1),y=w>>m;return x+R*((y+s*x)&(R-1))}
function tensor(k,s){
 const D=1<<k,T=Array.from({length:16},()=>Array.from({length:D},()=>Array(D).fill(0n)));
 for(let c=0;c<D;c++)for(let i=0;i<4;i++){
  let v=new Int32Array(4*D);v[i]=1;
  for(let j=0;j<k;j++){
   const w=new Int32Array(4*D);
   for(let z=0;z<(1<<j);z++)for(let a=0;a<4;a++)for(let t=0;t<4;t++){
    let x=t&1,y=t>>1,n=y+s*(x+((c>>j)&1)),o=x+2*(n&1),d=z+(((n>>1)&1)<<j);
    w[4*d+o]+=(parity(a&t)?-1:1)*v[4*z+a]
   }v=w
  }
  for(let d=0;d<D;d++)for(let o=0;o<4;o++)T[4*o+i][c][d]=BigInt(v[4*d+o])
 }
 return T
}
const tr=A=>A.reduce((a,r,i)=>a+r[i],0n);
function zmat(D){return Array.from({length:D},()=>Array(D).fill(0n))}
function ident(D){let X=zmat(D);for(let i=0;i<D;i++)X[i][i]=1n;return X}
function trans(A){return A[0].map((_,j)=>A.map(r=>r[j]))}
function add(A,B){return A.map((r,i)=>r.map((v,j)=>v+B[i][j]))}
function mul(A,B){return A.map(r=>B[0].map((_,j)=>r.reduce((s,v,i)=>s+v*B[i][j],0n)))}
function scale(A,c){return A.map(r=>r.map(x=>c*x))}
function same(A,B){return A.every((r,i)=>r.every((x,j)=>x===B[i][j]))}
function advance(X,T,reverse){let D=X.length,Y=zmat(D);for(const A of T)Y=add(Y,reverse?mul(mul(A,X),trans(A)):mul(mul(trans(A),X),A));return Y}
function Bof(T){return [0,5,10,15].map(i=>T[i]).reduce(add)}
function finiteTransfer(k,l,j,u,s){
 let T=tensor(k,s),D=1<<k,G=zmat(D),H=Array.from({length:D},()=>Array(D).fill(1n));G[0][0]=1n;
 for(let a=0;a<l;a++)G=advance(G,T,false);
 for(let a=0;a<u;a++)H=advance(H,T,true);
 let B=Bof(T),P=ident(D);for(let a=0;a<j;a++)P=mul(P,B);
 return q(tr(mul(mul(mul(G,P),H),trans(P))),1n<<BigInt(2*(k+1)*(l+u)+2*(k+2)*j))
}
function fixedRows(){
 let rows=[],checks=0;
 for(let s of [-1,1]){
  let T=tensor(1,s),B=Bof(T),G=ident(2),H=ident(2);
  ck(same(B,[[-1n,-1n],[1n,1n]])&&same(mul(B,B),zmat(2)),"nilpotent first trace tensor");
  ck(same(advance(G,T,false),scale(G,16n))&&same(advance(H,T,true),scale(H,16n)),"first stationary grams");
  ck(q(tr(mul(mul(mul(G,B),H),trans(B))),2n*64n).eq(q(1,32)),"first fidelity");
  rows.push({sign:s,depth:1,B:B.map(r=>r.map(String)),F_j1:"1/32",F_jge2:"0"});
  T=tensor(2,s);B=Bof(T);G=ident(4);H=scale(ident(4),15n);
  H[0][3]=H[3][0]=5n;H[1][2]=H[2][1]=-3n;
  ck(same(advance(G,T,false),scale(G,64n))&&same(advance(H,T,true),scale(H,64n)),"second stationary grams");
  let N=B.map((r,i)=>r.map((v,j)=>v-(i===j?4n:0n)));
  ck(same(N,Array.from({length:4},()=>[1n,-1n,-1n,1n]))&&same(mul(N,N),zmat(4)),"second trace tensor nilpotent part");
  let a=q(tr(mul(mul(G,N),H))+tr(mul(mul(G,H),trans(N))),4n*60n);
  let b=q(tr(mul(mul(mul(G,N),H),trans(N))),16n*60n);
  ck(a.eq(q(2,15))&&b.eq(q(4,15)),"second polynomial coefficients");
  let P=ident(4),examples=[];
  for(let j=0;j<=16;j++){
   let value=q(tr(mul(mul(mul(G,P),H),trans(P))),60n*(256n**BigInt(j)));
   ck(value.eq(q(15+2*j+4*j*j,15n*16n**BigInt(j))),"second closed formula");checks++;
   if(j<=4)examples.push({sites:j,fidelity:value.str()});P=mul(P,B)
  }
  rows.push({sign:s,depth:2,B:B.map(r=>r.map(String)),linear:a.str(),quadratic:b.str(),examples})
 }
 return {rows,polynomial_checks:checks}
}
function hleft(U,d){let Z=U.slice();for(let h=1;h<d;h*=2)for(let b=0;b<d;b+=2*h)for(let j=0;j<h;j++)for(let i=0;i<d;i++){let p=(b+j)*d+i,r=p+h*d,x=Z[p],y=Z[r];Z[p]=x+y;Z[r]=x-y}return Z}
function aleft(U,m,s){let d=4**m,V=new Float64Array(d*d);for(let w=0;w<d;w++)V.set(U.subarray(w*d,(w+1)*d),perm(w,m,s)*d);return V}
function extract(x,mask,m){let a=0,b=1;for(let i=0;i<m;i++)if(mask&(1<<i)){if(x&(1<<i))a|=b;b<<=1}return a}
function direct(U,m,l,j,k){
 const d=4**m,R=1<<m,a=4**j,b=d/a,mask=(((1<<j)-1)<<l)*(1+R),other=(d-1)^mask;
 const local=Array.from({length:d},(_,w)=>extract(w,mask,2*m)),ex=Array.from({length:d},(_,w)=>extract(w,other,2*m));
 let X=new Float64Array(b*b),M=0;for(const v of U){ck(Number.isSafeInteger(v),"integral amplitude");M=Math.max(M,Math.abs(v))}
 ck(d*d*M*M<2**53,"integer dot safety");
 for(let o=0;o<d;o++)for(let i=0;i<d;i++)if(local[o]===local[i])X[ex[o]*b+ex[i]]+=U[o*d+i];
 let z=0n;for(const v of X){ck(Number.isSafeInteger(v),"partial trace");z+=BigInt(v)**2n}
 return {value:q(z,BigInt(a*a*b)*(1n<<BigInt(2*k*m))),numerator:z}
}
function pauliTrace(U,m,l,j){
 let d=4**m,R=1<<m,a=4**j,mask=(((1<<j)-1)<<l)*(1+R),masks=[];
 for(let z=0;z<a;z++){let v=0,b=1;for(let i=0;i<2*m;i++)if(mask&(1<<i)){if(z&b)v|=1<<i;b<<=1}masks.push(v)}
 let sum=0n,terms=0;
 for(const x of masks)for(const z of masks){let v=0;for(let o=0;o<d;o++)for(let i=0;i<d;i++){v+=(parity((o^i)&z)?-1:1)*U[o*d+i]*U[(o^x)*d+(i^x)];terms++}ck(Number.isSafeInteger(v),"Pauli trace integer");sum+=BigInt(v)}
 return {sum,terms}
}
function finite(){
 let rows=[],checks=0,pauliChecks=0,terms=0;
 for(const [l,j,u] of [[1,1,1],[2,1,1],[1,2,1],[1,1,2]])for(let s of [-1,1]){
  const m=l+j+u,d=4**m;let U=new Float64Array(d*d);for(let i=0;i<d;i++)U[i*d+i]=1;
  let values=[];
  for(let k=1;k<=4;k++){U=aleft(hleft(U,d),m,s);let z=direct(U,m,l,j,k),f=finiteTransfer(k,l,j,u,s);ck(z.value.eq(f),"dense partial trace / carry transfer");if(k===1)ck(f.eq(j===1?q(1,32):q(0)),"first return");checks++;values.push(f.str());if(j===1){let p=pauliTrace(U,m,l,j);ck(p.sum===BigInt(4**j)*z.numerator,"Pauli supertrace / Bell return");pauliChecks++;terms+=p.terms}}
  rows.push({low:l,middle:j,high:u,sign:s,values})
 }
 return {dense_transfer_checks:checks,pauli_supertrace_checks:pauliChecks,pauli_matrix_terms:terms,rows}
}
function period(){
 const lo=[1000000,500000,268888,151197,86337,49645,28749,16918,10083,6025,3620],hi=[1000000,500000,268889,151198,86338,49646,28751,16932,10085,6027,3630];
 for(let k=1;k<=10;k++)ck(hi[k]<lo[k-1],"strict prefix decrease");
 for(let n=1;n<20;n++){let bad=false;for(let k=0;k<=10;k++)for(let l=0;l<k;l++)if((k-l)%n===0||(k+l)%n===0)if(hi[k]<lo[l])bad=true;ck(bad,"period excluded")}
 return {certified_prefix_lower:lo,certified_prefix_upper:hi,excluded_periods:[1,19],necessary_period_lower:20}
}
console.log(JSON.stringify({status:"PASS_EXACT_BELL_RETURN_CERTIFICATES",stationary:fixedRows(),finite:finite(),period:period()},null,2));
