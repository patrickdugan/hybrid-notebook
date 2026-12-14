// ARITH-AMPLIFICATION-18: exact finite component regressions.
// Run node check.mjs. These are not numerical H/J evaluations or a
// test over all virtual spectral algebras.
const B=BigInt,assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,n)=>(x%n+n)%n,abs=x=>x<0n?-x:x;
const pos=x=>x>0n?x:0n,max=(...x)=>x.reduce((a,b)=>a>b?a:b),min=(...x)=>x.reduce((a,b)=>a<b?a:b);
const dot=(x,y)=>x[0]*y[0]+x[1]*y[1],add=(x,y)=>[x[0]+y[0],x[1]+y[1]];
const supp=(U,Q)=>max(0n,...U.map(x=>dot(x,Q)));
function rep(x,Q){const r=mod(x,Q);return 2n*r>=Q?r-Q:r}
let state=89561939n;
function rnd(n){state=(1664525n*state+1013904223n)%4294967296n;return mod(state,n)}
let cubeCases=0,indicatorProducts=0,partitions=0,identityCases=0,subsetSupport=0,forward=0,integerLabels=0,quadraticCases=0,quadraticLabels=0,
 tripleGeometry=0,doubleGeometry=0,pairCaps=0,signedCaps=0,clipping=0,clippingRates=0;
// Boolean Mobius transform, finite field coefficients represented by BigInt.
function coeff(v,b,p){
 const a=v.map(x=>mod(x,p));
 for(let i=0;i<b;i++)for(let s=0;s<a.length;s++)if(s&(1<<i))a[s]=mod(a[s]-a[s^(1<<i)],p);
 return a;
}
function terms(v,b,p){return coeff(v,b,p).map((x,i)=>[i,x]).filter(x=>x[1]!==0n)}
function product(a,b,p){
 const out=new Map();
 for(const [i,x] of a)for(const [j,y] of b){const k=i|j;out.set(k,mod((out.get(k)||0n)+x*y,p))}
 return [...out.entries()].filter(x=>x[1]!==0n);
}
function checkMaps(regs,b,p){
 const N=1<<b;
 // Every output tuple indicator is an exact product of individual
 // indicators. Its polynomial support is a subset of union patterns.
 const tuples=new Set(Array.from({length:N},(_,i)=>regs.map(r=>r[i]).join(",")));
 const witness=new Map(), allOut=Array(N).fill(0n);
 for(const tuple of tuples){
  const vals=tuple.split(",").map(BigInt);
  const ts=regs.map((r,j)=>terms(r.map(x=>x===vals[j]?1n:0n),b,p));
  const a=terms(Array.from({length:N},(_,i)=>regs.every((r,j)=>r[i]===vals[j])?1n:0n),b,p);
  const u=product(product(ts[0],ts[1],p),ts[2],p);
  assert(a.map(x=>x.join(":")).sort().join("|")===u.map(x=>x.join(":")).sort().join("|"),"Boolean indicator product identity");
  for(const [i,x] of ts[0])for(const [j,y] of ts[1])for(const [k,z] of ts[2]){
   assert(x*y*z!==0n,"nonzero monomial factors");
   const S=i|j|k;
   if(!witness.has(S))witness.set(S,[i,j,k]);
   indicatorProducts++;
  }
  const w=mod(vals[0]*vals[1]+vals[2]*vals[2]+3n*vals[0],p);
  for(let i=0;i<N;i++)if(regs.every((r,j)=>r[i]===vals[j]))allOut[i]=w;
 }
 const ac=coeff(allOut,b,p);
 for(let S=1;S<N;S++)if(ac[S]!==0n){
  assert(witness.has(S),"nonzero output monomial requires indicator union");
  const T=witness.get(S),u1=T[0],u2=T[1]&~u1,u3=T[2]&~(u1|u2);
  assert((u1|u2|u3)===S&&(u1&u2)===0&&(u1&u3)===0&&(u2&u3)===0,"disjoint assignment of arbitrary overlapping indicator monomials");
  const rays=Array.from({length:b},()=>[rnd(19n)-9n,rnd(23n)-11n]);
  function ps(mask){let Q=[0n,0n];for(let i=0;i<b;i++)if(mask&(1<<i))Q=add(Q,rays[i]);return Q}
  const parts=[u1,u2,u3].map(ps);
  assert(add(add(parts[0],parts[1]),parts[2]).join(",")===ps(S).join(","),"signed ray partition sum");
  for(let J=0;J<8;J++){
   let R=[0n,0n],K=0;
   for(let j=0;j<3;j++)if(J&(1<<j)){R=add(R,parts[j]);K|=[u1,u2,u3][j]}
   assert(R.join(",")===ps(K).join(",")&&(K&~S)===0,"every three-share corner is original partial sum");
   subsetSupport++;
  }
  partitions++;
 }
 // Verify coefficient equality for c=y-z-w when the z and share/carry
 // coefficients for that same subset vanish, with arbitrary nonlinear maps.
 const y=allOut,carry=Array.from({length:N},()=>rnd(p)),z=7n;
 const c=y.map((v,i)=>v-z-regs[0][i]-regs[1][i]-regs[2][i]-carry[i]);
 const cy=coeff(y,b,p),cc=coeff(c,b,p),other=[...regs,carry].map(v=>coeff(v,b,p));
 for(let S=1;S<N;S++)if(other.every(t=>t[S]===0n)){
  assert(cc[S]===cy[S],"mixed noise coefficient equals output");identityCases++;
 }
 cubeCases++;
}
// Exhaust all binary share maps on the two-bit cube; use other output
// laws via a nonlinear function of their full tuple.
for(let a=0;a<16;a++)for(let b=0;b<16;b++)for(let c=0;c<16;c++){
 const regs=[a,b,c].map(mask=>Array.from({length:4},(_,i)=>B((mask>>i)&1)));
 checkMaps(regs,2,5n);
}
// Deterministic nonlinear shared-register samples on larger cubes.
for(let b=1;b<=6;b++)for(let trial=0;trial<180;trial++){
 const N=1<<b,regs=Array.from({length:3},()=>Array.from({length:N},()=>rnd(4n)));
 checkMaps(regs,b,7n);
}
// Nonconstant exact sections have a nonzero cyclic forward difference
// of every fixed positive order. Check orders 2..6 and actual 8 labels.
function output(g,q,m,A){
 const P=q**B(m),Q=q**B(m+A),Q1=q**B(A),Y0=rep(g,P),Y1=rep((g-Y0)/P,Q1);
 const y=Y0+P*Y1;assert(mod(y,Q)===mod(g,Q),"injective section congruence");return y;
}
function diff(v,k){let a=v.slice();for(let j=0;j<k;j++)a=a.slice(1).map((x,i)=>x-a[i]);return a[0]}
for(const q of [2n,3n,5n,7n])for(let m=1;m<=3;m++)for(let A=1;A<=2;A++){
 const M=m+A,Q=q**B(M),R=M+5,QR=q**B(R),QH=QR/Q;
 let found3=null;
 for(let k=2;k<=6;k++){
  let g0=null;
  for(let g=0n;g<Q;g++)if(diff(Array.from({length:k+1},(_,i)=>output(g+B(i),q,m,A)),k)!==0n){g0=g;break}
  assert(g0!==null,"nonzero finite cyclic section difference");forward++;
  if(k===3)found3=g0;
 }
 const g0=found3,Y0=output(g0,q,m,A);
 for(const z of [-3n*Q,0n,4n*Q+5n])for(let i=0n;i<=1n;i++)for(let j=0n;j<=1n;j++)for(let k=0n;k<=1n;k++){
  const y=output(g0+i+j+k,q,m,A),c=y-Y0-i-j-k;
  assert(c%Q===0n&&rep(c/Q,QH)===c/Q,"allowed high noise for three-bit cube");
  const S1=Y0-z+i,S2=j,S3=k;
  assert(rep(S1,QR)===S1&&rep(S2,QR)===S2&&rep(S3,QR)===S3,"share widths");
  assert(S1+S2+S3===y-z-c,"eight-label exact zero-carry assembly");integerLabels++;
 }
}
// Quadratic split-prime ideal: alpha=3+sqrt(2), norm 7.
const za=(a,b)=>[a[0]+b[0],a[1]+b[1]],zs=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const zm=(a,b)=>[a[0]*b[0]+2n*a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const eq=(a,b)=>a.every((x,i)=>x===b[i]),zn=a=>a[0]*a[0]-2n*a[1]*a[1];
function pow(a,n){let v=[1n,0n];for(let i=0;i<n;i++)v=zm(v,a);return v}
function floorDiv(a,b){let q=a/b,r=a%b;return r<0n?q-1n:q}
function divNum(a,b){let d=zn(b),n=zm(a,[b[0],-b[1]]);if(d<0n){d=-d;n=n.map(x=>-x)}return {d,n}}
function zr(a,b){const {d,n}=divNum(a,b);return zs(a,zm(b,n.map(x=>floorDiv(2n*x+d,2n*d))))}
function zd(a,b){const {d,n}=divNum(a,b);assert(n.every(x=>x%d===0n),"integral ideal division");return n.map(x=>x/d)}
const alpha=[3n,1n],ui=[-1n,1n],beta=n=>zm(pow(alpha,n),pow(ui,Math.floor(3*n/5))),scale=(a,n)=>a.map(x=>x*n);
for(let m=1;m<=3;m++)for(let A=1;A<=2;A++){
 const M=m+A,Q=7n**B(M),bm=beta(m),ba=beta(A),bM=beta(M),bR=beta(M+20),bH=beta(20);
 assert(abs(zn(bM))===Q,"ideal norm");
 function Y(g){const y0=zr([g,0n],bm),y1=zr(zd(zs([g,0n],y0),bm),ba);return za(y0,zm(bm,y1))}
 let g0=null;
 for(let g=0n;g<Q;g++){
  const ys=[Y(g),Y(g+1n),Y(g+2n),Y(g+3n)];
  const D=za(zs(ys[3],scale(ys[2],3n)),zs(scale(ys[1],3n),ys[0]));
  if(!eq(D,[0n,0n])){g0=g;break}
 }
 assert(g0!==null,"nonzero cyclic third ideal-section difference");
 const Y0=Y(g0),d=zr([1n,0n],bM);quadraticCases++;
 for(const z of [[0n,0n],[17n,-29n],scale(bM,9n)])for(let i=0n;i<=1n;i++)for(let j=0n;j<=1n;j++)for(let k=0n;k<=1n;k++){
  const y=Y(g0+i+j+k),c=zs(zs(y,Y0),scale(d,i+j+k)),u=zd(c,bM);
  assert(eq(zr(u,bH),u),"bounded high ideal noise");
  const S1=za(zs(Y0,z),scale(d,i)),S2=scale(d,j),S3=scale(d,k);
  assert([S1,S2,S3].every(x=>eq(zr(x,bR),x)),"balanced ideal shares feasible");
  assert(eq(za(za(S1,S2),S3),zs(zs(y,z),c)),"eight-label ideal share identity");quadraticLabels++;
 }
}
// Exact rational geometry: scale Q by 8*L0 for the triple witness,
// 4*L0 for the two-bit witness. L and L0 are integers here.
function geom(L0,L,Q,den){
 const a=[2n*L0,-L0],b=[-3n*L0,L0],U=[[0n,0n],[a[0]+L,a[1]],[b[0]+L,b[1]]],E=[[1n,0n],[2n-a[0],-a[1]],[2n-b[0],-b[1]]];
 const total=Q.reduce(add,[0n,0n]);
 assert(total[0]===den&&2n*total[1]===5n*den,"central target");
 for(let j=0;j<3;j++)assert(4n*dot(E[j],Q[j])<=3n*den,"share support constraint");
 for(let mask=0;mask<8;mask++){
  const P=Q.filter((_,i)=>mask&(1<<i)).reduce(add,[0n,0n]);
  assert(4n*supp([a,b],P)<=3n*den,"output corner support");
  assert(4n*supp(U,P)<=3n*den,"noise corner support");
 }
}
for(let L0=20n;L0<=128n;L0++)for(let L=0n;L<=10n;L++){
 geom(L0,L,[[6n*L0,15n*L0],[L0,2n*L0+4n],[L0,3n*L0-4n]],8n*L0);tripleGeometry++;
 if(L<=4n){geom(L0,L,[[3n*L0,8n*L0-1n],[L0,2n*L0+1n],[0n,0n]],4n*L0);doubleGeometry++}
}
// Pairwise horizontal identities and sharp upper bounds, even when
// momenta have signed horizontal/vertical components.
for(let L=0n;L<=64n;L++){
 if(L>10n)assert(3n*(L+2n)+12n<4n*(L+2n),"three-share cap below target");
 if(L>4n){
  assert(3n*(L+2n)+6n<4n*(L+2n),"first-plus-endpoint cap below target");
  assert(12n<4n*(L+2n),"two endpoint cap below target");
 }
 pairCaps++;
 for(const L0 of [20n,100n,10000n])for(let s=-20n;s<=20n;s++)for(let t=-25n;t<=25n;t++){
  const den=16n,a=[2n*L0,-L0],b=[-3n*L0,L0],Q=[s,t];
  for(const x of [a,b]){
   const E=[2n-x[0],-x[1]],u=[x[0]+L,x[1]];
   assert(dot(E,Q)+dot(u,Q)===(L+2n)*s,"exact signed pair sum");
   if(4n*dot(E,Q)<=3n*den&&4n*dot(u,Q)<=3n*den)
    assert(4n*(L+2n)*s<=6n*den,"holding intersection horizontal cap");
   signedCaps++;
  }
 }
}
// Clipped high profile: use exact slopes t=k/den, 0<=s with s=1.
// F positive only on the aperture plus its collar. If g>0 it lies in
// one of the two thin endcap intervals, even when h_U is huge outside.
for(const L0 of [32n,64n,100n,1000n,10000n])for(const L of [11n,16n]){
 for(let den=1n;den<=120n;den++)for(let k=0n;k<=5n*den;k++){
  const F=min(den,pos(2n*den-L0*(2n*den-k)),pos(2n*den-L0*(k-3n*den)));
  const H=max(0n,L0*(2n*den-k)+L*den,L0*(k-3n*den)+L*den),g=min(F,H);
  assert(g>=0n&&g<=den,"clipped profile bounded by s");
  if(g>0n){
   assert(L0*(k-2n*den)>-2n*den&&L0*(k-3n*den)<2n*den,"original F collar");
   assert(L0*(k-2n*den)<L*den||L0*(3n*den-k)<L*den,"thin endcap support");
  }
  clipping++;
 }
}
for(let m=2n;m<=256n;m++){
 const L0=m**10n,R=m**3n;
 // Upper bound (R-M)*18/L0 <= 18/m^7 at R<=m^3.
 assert(R*18n*m**7n===18n*L0,"vanishing high capacity scale");
 clippingRates++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt, Boolean coefficient identities, rational geometry and quadratic ideal arithmetic",
 cubeCases,indicatorProducts,partitions,identityCases,subsetSupport,forward,integerLabels,quadraticCases,quadraticLabels,
 tripleGeometry,doubleGeometry,pairCaps,signedCaps,clipping,clippingRates,
 total:cubeCases+indicatorProducts+partitions+identityCases+subsetSupport+forward+integerLabels+quadraticCases+quadraticLabels+tripleGeometry+doubleGeometry+pairCaps+signedCaps+clipping+clippingRates}));
