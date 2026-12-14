// ARITH-AMPLIFICATION-17: exact finite component regressions.
// Run node check.mjs. No general H/J spectral evaluation.
const B=BigInt,assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,n)=>(x%n+n)%n,abs=x=>x<0n?-x:x;
const pos=x=>x>0n?x:0n,max=(...a)=>a.reduce((x,y)=>x>y?x:y),min=(...a)=>a.reduce((x,y)=>x<y?x:y);
function rep(x,Q){const r=mod(x,Q);return 2n*r>=Q?r-Q:r}
function hi(x,P,Q){return mod((x-rep(x,P))/P,Q/P)}
let translation=0,fullUniform=0,highShift=0,maskLedger=0,profile=0,geometry=0,shape=0,mixedWitness=0,integerLabels=0,quadraticLabels=0,quadraticMixed=0,idempotentInterior=0,idempotentBoundary=0,mobius=0,margin=0;
for(const q of [2n,3n,5n])for(let R=1;R<=3;R++){
 const Q=q**B(R),beta=R%2?-Q:Q;
 for(const w of [-Q-3n,-1n,0n,1n,Q+5n])
 for(let c=-5n;c<=5n;c++)for(let a=0n;a<min(Q,12n);a++)for(let b=0n;b<Q;b++){
  const U1=rep(a,Q),U2=rep(b,Q),U3=rep(w-U1-U2,Q);
  const C=(w-U1-U2-U3)/beta,V1=rep(U1-c,Q),Vc=C+(U1-c-V1)/beta;
  assert(V1+U2+U3+beta*Vc===w-c,"exact translated carry");
  assert(rep(V1+c,Q)===U1&&Vc+(V1+c-U1)/beta===C,"reversible full label translation");translation++;
 }
 for(const z of [-2n*Q-11n,-1n,0n,4n,Q+1n]){
  const seen=new Set();for(let i=0n;i<Q;i++){
   const c=rep(i,Q),g=mod(z+c,Q);
   assert(rep(g-z,Q)===c,"uniform shift inverse");seen.add(g.toString());fullUniform++;
  }
  assert(B(seen.size)===Q,"uniform aggregate conditional on old label");
 }
 if(R>=2)for(let M=1;M<R;M++){
  const P=q**B(M),QH=Q/P;
  for(let z=-Q;z<=Q;z++)for(let u=0n;u<QH;u++){
   const c=P*rep(u,QH),Z=hi(z,P,Q);
   assert(mod(z+c,P)===mod(z,P),"high-only shift leaves prefix");
   assert(hi(z+c,P,Q)===mod(Z+u,QH),"high shift has no carry");highShift++;
  }
 }
}
// Two-site exact alphabet ledgers for the single ordinary copy.
function count(rows,fields){return B(new Set(rows.map(x=>fields.map(f=>x[f]).join("|"))).size)}
for(const q of [2n,3n,5n])for(const M of [1,2]){
 const R=M+1,Q=q**B(R),P=q**B(M),QH=Q/P;
 for(const arm of [0n,1n,2n,3n]){
  const rows=[],old=[];
  for(let p=0n;p<q;p++)for(let y=0n;y<q;y++){
   const z=(p+q*y)**2n+arm*p;
   old.push({p,Z:hi(z,P,Q),L:mod(z,P)});
   const seen=new Set();
   for(let i=0n;i<Q;i++){
    const c=rep(i,Q),g=mod(z+c,Q),H=hi(g,P,Q),L=mod(g,P);
    assert(!seen.has(H+","+L),"uniform conditional high/prefix pair");
    seen.add(H+","+L);rows.push({p,c,H,L,g});
   }
   assert(B(seen.size)===Q,"full joint alphabet");
  }
  const H=count(rows,["c","H"]),J=count(rows,["p","c","H"]),JP=count(rows,["p","c","H","L"]);
  const H0=count(rows,["H"]),J0=count(rows,["p","H"]),JP0=count(rows,["p","H","L"]);
  assert(H0===QH&&J0===q*QH&&JP0===q*Q,"pre-attachment factorization");
  assert(count(rows,["c"])===Q&&count(rows,["p","c"])===q*Q,"unconditional independent diagonal");
  // exp(surplus)=P*H0*JP/(H*JP0)=JP/(q*H).
  assert(P*H0*q===JP0,"independent mixed precision factor");
  const lhsNum=P*H0*JP,lhsDen=H*JP0,rhsNum=JP,rhsDen=q*H;
  assert(lhsNum*rhsDen===lhsDen*rhsNum,"one-copy signed ledger");
  const oldH=count(old,["Z"]),oldJ=count(old,["p","Z"]),oldJP=count(old,["p","Z","L"]);
  assert(JP===Q*oldJP,"full mixed precision read exactly transfers at D");
  assert(H<=3n*Q*oldH&&Q*oldH<=3n*H,"high-only carry interval H");
  assert(J<=3n*Q*oldJ&&Q*oldJ<=3n*J,"high-only carry interval J");maskLedger++;
 }
}
// F, g=min(F,theta*s_+), and theta*F on rational grids.
for(const L0 of [4n,10n,100n,10000n])for(let s=-12n;s<=12n;s++)for(let r=-64n;r<=64n;r++){
 const F=min(pos(s),pos(2n*s-L0*(2n*s-r)),pos(2n*s-L0*(-3n*s+r)));
 for(let den=1n;den<=8n;den++)for(let a=0n;a<=den;a++){
  const g=min(den*F,a*pos(s));
  assert(g>=a*F&&g-a*F<=den*F,"clipped profile comparison");
  if(s>0n&&2n*s<=r&&r<=3n*s)assert(g===a*F,"exact clipping on aperture");
  profile++;
 }
}
// Actual section via two centered representative blocks in Z.
function output(g,q,m,A){
 const P=q**B(m),Q=q**B(m+A),M=q**B(A),Y0=rep(g,P),Y1=rep((g-Y0)/P,M);
 const y=Y0+P*Y1;assert(mod(y,Q)===mod(g,Q),"output section");return y;
}
for(const q of [2n,3n,5n,7n])for(let m=1;m<=3;m++)for(let A=1;A<=2;A++){
 const M=m+A,Q=q**B(M),R=M+5,QR=q**B(R),T=QR/Q;
 const cand=[0n,1n,Q-1n,Q/2n,Q/2n+1n,rep(q**B(m)/2n,Q)];let found=null;
 for(const g of cand)for(const d1 of cand)for(const d2 of cand){
  const yy=[output(g,q,m,A),output(g+d1,q,m,A),output(g+d2,q,m,A),output(g+d1+d2,q,m,A)];
  if(yy[3]-yy[1]-yy[2]+yy[0]!==0n&&!found)found={d1,d2,yy};
 }
 assert(found,"nonaffine finite section");mixedWitness++;
 const {d1,d2,yy}=found,d1r=rep(d1,Q),d2r=rep(d2,Q);
 for(const z of [-2n*Q,0n,3n*Q+5n])for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const y=yy[i+2*j],c=y-yy[0]-B(i)*d1r-B(j)*d2r;
  assert(c%Q===0n&&rep(c/Q,T)===c/Q,"allowed high-only noise");
  const w=y-z-c,U1=yy[0]-z+B(i)*d1r,U2=B(j)*d2r;
  assert(rep(U1,QR)===U1&&rep(U2,QR)===U2&&U1+U2===w,"four-label exact shares with zero carry");integerLabels++;
 }
}
// Aperture-wide two-ray witness. P coordinates scaled by 3*den.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],h=(K,p)=>max(0n,...K.map(x=>dot(x,p)));
for(let den=1n;den<=100n;den++)for(let k=2n*den;k<=3n*den;k++){
 const P=[3n*den,3n*k],left=2n*k<=5n*den;
 const P2=[den,(left?2n:3n)*den],P1=[2n*den,P[1]-P2[1]];
 assert(P1[1]>=2n*P1[0]&&P1[1]<=3n*P1[0],"first ray in full aperture");
 const G4=9n*den;
 for(const L0 of [1n,100n,100000n]){
  const a=[2n*L0,-L0],b=[-3n*L0,L0],E=left?[2n-a[0],-a[1]]:[2n-b[0],-b[1]];
  for(const V of [[0n,0n],P1,P2,P]){
   assert(h([a,b],V)===0n,"output support zero on parallelogram");geometry++;
  }
  assert(4n*P1[0]<G4&&4n*pos(dot(E,P2))<G4,"both bit shares strictly below tag gap");
 }
 const num=left?k-2n*den:3n*den-k,denom=left?2n*(3n*den-k):2n*(k-2n*den);
 assert(num>=0n&&2n*num<=denom,"interpolation coefficient <=1/2");shape++;
 // Scale U vertices by 8, G=6/8 and 2G=12/8.
 for(const U of [[[0n,0n],[6n,0n]],[[0n,0n],[8n,0n]],[[0n,0n],[-10n,4n],[10n,-4n]],[[0n,0n],[20n,-8n],[-20n,8n]]]){
  const E2=h(U,[1n,2n]),E3=h(U,[1n,3n]),Hp=h(U,P);
  if(E2<=12n&&E3<=12n&&Hp<=6n*3n*den){
   assert(h(U,P1)<=6n*3n*den&&h(U,P2)<=6n*3n*den,"bounded-endpoint shape witness");shape++;
  }
 }
}
const tall=[[0n,0n],[100n,-40n],[-100n,40n]];
assert(h(tall,[2n,5n])===0n,"tall endpoint center zero");
assert(h(tall,[4n,11n])>36n&&h(tall,[2n,4n])>36n,"tall collar defeats selected rays");shape++;
// Tall V-shaped noise: check the analytic obstruction to the
// entire two-ray positive-aperture witness class, not just one split.
let tallFeasibility=0;
for(const L0 of [10n,20n,100n])for(const L of [8n,12n,20n])
for(let den=4n;den<=80n;den+=4n)
for(let s2=den/4n;s2<=den;s2++)for(let r2=2n*s2;r2<=3n*s2;r2++){
 for(const j of [2n,3n]){
  const pair=2n*s2+L0*(j===2n?r2-2n*s2:3n*s2-r2);
  if(4n*pair<=3n*den){
   assert(j===2n?L0*(r2-2n*s2)<=s2:L0*(3n*s2-r2)<=s2,"share forces endpoint slope");
   // h_U(P2)=L |2*r2-5*s2|/(2*den)>3/4
   assert(2n*L*abs(2n*r2-5n*s2)>3n*den,"tall collar rejects positive-aperture two-ray certificate");tallFeasibility++;
  }
 }
}
// Quadratic split-prime arithmetic, alpha=3+sqrt(2), norm 7.
const za=(a,b)=>[a[0]+b[0],a[1]+b[1]],zs=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const zm=(a,b)=>[a[0]*b[0]+2n*a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const eq=(a,b)=>a.every((v,i)=>v===b[i]),zn=a=>a[0]*a[0]-2n*a[1]*a[1];
function zp(a,n){let x=[1n,0n];for(let i=0;i<n;i++)x=zm(x,a);return x}
function floorDiv(a,b){let q=a/b,r=a%b;return r<0n?q-1n:q}
function divNum(x,b){let d=zn(b),n=zm(x,[b[0],-b[1]]);if(d<0n){d=-d;n=n.map(v=>-v)}return {d,n}}
function zr(x,b){const {d,n}=divNum(x,b);return zs(x,zm(b,n.map(v=>floorDiv(2n*v+d,2n*d))))}
function zd(x,b){const {d,n}=divNum(x,b);assert(n.every(v=>v%d===0n),"integral ideal quotient");return n.map(v=>v/d)}
const alpha=[3n,1n],unitInv=[-1n,1n],beta=n=>zm(zp(alpha,n),zp(unitInv,Math.floor(3*n/5))),mulI=(a,k)=>a.map(x=>x*k);
for(let m=1;m<=3;m++)for(let A=1;A<=2;A++){
 const M=m+A,Q=7n**B(M),beM=beta(M),be0=beta(m),beA=beta(A),R=M+20,beR=beta(R),beHi=beta(R-M);
 assert(abs(zn(beM))===Q,"ideal norm");
 function Y(g){const y0=zr([g,0n],be0),y1=zr(zd(zs([g,0n],y0),be0),beA);return za(y0,zm(be0,y1))}
 const cands=[0n,1n,2n,Q/2n,Q/2n+1n,Q-1n];let found=null;
 for(const g of cands)for(const d1 of cands)for(const d2 of cands){
  const yy=[Y(g),Y(g+d1),Y(g+d2),Y(g+d1+d2)],mix=za(zs(zs(yy[3],yy[1]),yy[2]),yy[0]);
  if(!eq(mix,[0n,0n])&&!found)found={d1,d2,yy};
 }
 assert(found,"quadratic representative section has mixed carry");quadraticMixed++;
 const {d1,d2,yy}=found,a=zr([d1,0n],beM),b=zr([d2,0n],beM);
 for(const z of [[0n,0n],[17n,-29n],mulI(beM,9n)])for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const y=yy[i+2*j],delta=za(mulI(a,B(i)),mulI(b,B(j))),c=zs(zs(y,yy[0]),delta),u=zd(c,beM);
  assert(eq(zr(u,beHi),u),"bounded noise in ideal representative domain");
  const U1=za(zs(yy[0],z),mulI(a,B(i))),U2=mulI(b,B(j));
  assert(eq(zr(U1,beR),U1)&&eq(zr(U2,beR),U2),"share reps feasible");
  assert(eq(za(U1,U2),zs(zs(y,z),c)),"exact four-label ideal share identity");quadraticLabels++;
 }
}
// Finite approximants of z_i=sum_{a in Z} t_i^(p^a).
// The lowest retained exponent causes a genuine boundary defect.
function polyMul(a,b,p,cap){
 const out=new Map();
 for(const [x,c] of a)for(const [y,d] of b)if(x+y<=cap){
  const v=mod((out.get(x+y)||0n)+c*d,p);
  if(v===0n)out.delete(x+y);else out.set(x+y,v);
 }
 return out;
}
for(const p of [2n,3n,5n,7n])for(let K=1;K<=4;K++){
 const scale=p**B(K),cap=(p-1n)*scale,z=new Map();
 for(let k=0;k<=K;k++)z.set(p**B(k),1n);
 let eta=new Map([[0n,1n]]);
 for(let k=1n;k<p;k++)eta=polyMul(eta,z,p,cap);
 assert(eta.get(cap)===1n,"top coefficient equals one");
 const square=polyMul(eta,eta,p,cap);
 let zpow=new Map([[0n,1n]]);for(let k=0n;k<p;k++)zpow=polyMul(zpow,z,p,cap);
 for(const e of new Set([...z.keys(),...zpow.keys()])){
  assert((zpow.get(e)||0n)===(e===1n?0n:(z.get(e)||0n)),"Frobenius boundary defect");
  if(e!==1n)idempotentInterior++;
 }
 assert(!zpow.has(1n)&&z.has(1n),"nonzero finite boundary defect");
 let defect=new Map([[1n,p-1n]]);
 for(let k=0n;k<p-2n;k++)defect=polyMul(defect,z,p,cap);
 for(const e of new Set([...eta.keys(),...square.keys(),...defect.keys()])){
  assert(mod((square.get(e)||0n)-(eta.get(e)||0n),p)===(defect.get(e)||0n),"idempotent boundary law");idempotentBoundary++;
 }
 // Check each Boolean product coefficient at (cap,cap) from the
 // actual two axis factors rather than assuming exact idempotence.
 const eTop=eta.get(cap)||0n,notTop=mod(-eTop,p);
 for(let a=0n;a<p;a++)for(let b=0n;b<p;b++)for(let c=0n;c<p;c++)for(let d=0n;d<p;d++){
  const top=mod(a*notTop*notTop+b*eTop*notTop+c*notTop*eTop+d*eTop*eTop,p);
  assert(top===mod(d-b-c+a,p),"mixed coefficient survives");mobius++;
 }
}
assert(9n*250n**2n>10n*237n**2n&&4n*200n**2n<5n*179n**2n,"Delta lower inputs");
assert(40n*(237n*200n-179n*250n)>2n*250n*200n,"Delta>1/40");
assert(2n*7n**2n<10n**2n,"omega<3/20");
assert(3n*4000n<20000n,"theta=1/2000 sufficient margin");margin++;
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt, finite label counts, rational geometry, and quadratic ideal arithmetic",
 translation,fullUniform,highShift,maskLedger,profile,geometry,shape,mixedWitness,integerLabels,quadraticLabels,quadraticMixed,idempotentInterior,idempotentBoundary,mobius,margin,tallFeasibility,
 total:translation+fullUniform+highShift+maskLedger+profile+geometry+shape+mixedWitness+integerLabels+quadraticLabels+quadraticMixed+idempotentInterior+idempotentBoundary+mobius+margin+tallFeasibility}));
