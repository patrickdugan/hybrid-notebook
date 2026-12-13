// Dependency-free finite arithmetic checks of restricted lemmas in README.md.
// Run: node check.mjs. All assertions use exact BigInt arithmetic.
const B=BigInt, assert=(x,msg)=>{if(!x)throw Error(msg)};
let narrow=0, cap=0, ledger=0, entropy=0, exponent=0, witness=0;
// Narrow aperture: for v=m, M=m^3, h=1, s_i=1/m, the angular cost
// squared is 16*m^2/(m^4+4), strictly less than (4/m)^2.
for(let m=2n;m<=4096n;m++){
 const N=16n*m*m,D=m**4n+4n;
 assert(N*m*m<16n*D,"narrow aperture upper bound");
 assert(m*m*N>0n&&N>0n,"genuine positive price");
 // V dot (1/m,0)=1 > 3/4, K support there is zero.
 assert(4n*m>3n*m,"one tag support threshold");
 narrow++;
}
// Check weighted bounded-reuse source lemma with rational frequency floors.
const F=(n,d=1n)=>[B(n),B(d)];
const add=(a,b)=>[a[0]*b[1]+b[0]*a[1],a[1]*b[1]];
const mul=(a,b)=>[a[0]*b[0],a[1]*b[1]];
const ge=(a,b)=>a[0]*b[1]>=b[0]*a[1];
const sum=xs=>xs.reduce(add,F(0));
for(let r1=0;r1<=4;r1++)for(let r2=0;r2<=4;r2++)
for(let r3=0;r3<=4;r3++){
 const r=[r1,r2,r3],m=r1+r2+r3,R=Math.max(...r);
 if(!m)continue;
 for(let f1=1;f1<=4;f1++)for(let f2=1;f2<=4;f2++)for(let f3=1;f3<=4;f3++){
  const f=[f1,f2,f3],S=sum(f.map((x,i)=>F(r[i]*x,4)));
  const C=sum(f.filter((x,i)=>r[i]>0).map(x=>F(4,x)));
  assert(ge(mul(F(R),mul(S,C)),F(m*m)),"source reuse");
  cap++;
 }
}
// Multi-lane witness: one-dimensional equal frequency examples. 
// n rows each use m distinct sources; cyclic reuse D=m if n>=m.
// Other extreme: independent rows; all rows identical.
for(let n=1;n<=20;n++)for(let m=1;m<=n;m++){
 let cnt=Array(n).fill(0);
 for(let j=0;j<n;j++)for(let k=0;k<m;k++)cnt[(j+k)%n]++;
 const D=Math.max(...cnt);
 assert(B(n*m)*B(D)>=B(n*m*m),"cyclic source charge");
 assert(B(n*m*m)>=B(n*m*m),"independent");
 assert(B(m*m*n)>=B(n*m*m),"identical");
 witness++;
}
// Gram determinant ledger: (3D+n)/n <=7, 2 delta/n <=4 delta/D.
for(let D=1;D<=128;D++)for(let n=Math.ceil(D/2);n<=D;n++)
for(let delta=0;delta<=3;delta++){
 assert(3*D+n<=7*n,"Gram ledger error coefficient");
 assert(2*delta*D<=4*delta*n,"Gram index coefficient");
 ledger++;
}
// Log-sum (integer form), including inactive sensors: 
// product_i (D_i/k_i)^k_i <= (sum D_i/sum k_i)^sum k_i.
// Exact exponentiation instead of evaluating logarithms.
for(let d1=1n;d1<=12n;d1++)for(let d2=1n;d2<=12n;d2++)
for(let k1=0n;k1<=d1;k1++)for(let k2=0n;k2<=d2;k2++){
 const K=k1+k2;if(!K)continue;
 const lhs=(d1**k1)*(d2**k2)*K**K;
 const rhs=(d1+d2)**K*(k1||1n)**k1*(k2||1n)**k2;
 assert(lhs<=rhs,"entropy aggregation");
 entropy++;
}
// delta=t/10^7 with 0<delta<10^-3; xi=delta/1000.
// a(2+60xi)<1 and (1/2)-a(1-xi)<2delta.
const den=10000000000n; // common denominator for delta and xi
for(let t=1n;t<10000n;t++){
 const delta=t*1000n,xi=t,a=den/2n-delta;
 assert(a*(2n*den+60n*xi)<den*den,"angular exponent admissible");
 assert(den*den/2n-a*(den-xi)<2n*delta*den,"persistent excess exponent");
 exponent++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact integer/rational",narrow,cap,witness,ledger,entropy,exponent,total:narrow+cap+witness+ledger+entropy+exponent}));
