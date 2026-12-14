// ARITH-AMPLIFICATION-16: exact finite component regressions.
// Run node check.mjs. No general H/J values are numerically evaluated.
const B=BigInt, assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,n)=>(x%n+n)%n, abs=x=>x<0n?-x:x;
const range=n=>Array.from({length:n},(_,i)=>i);
function* words(q,n){if(!n){yield [];return}for(let i=0;i<q;i++)for(const w of words(q,n-1))yield [i,...w]}
const fact=n=>{let z=1n;for(let i=2n;i<=B(n);i++)z*=i;return z};
function multi(c){return fact(c.reduce((x,y)=>x+y,0))/c.reduce((x,y)=>x*fact(y),1n)}
function type(w,q){const c=Array(q).fill(0);for(const x of w)c[x]++;return c}
const key=x=>x.join(",");
const perm=(p,x)=>p.map(i=>x[i]);
const inv=p=>{const z=[];p.forEach((v,i)=>z[v]=i);return z};
const comp=(p,s)=>p.map(i=>s[i]);
const eq=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
const sum=x=>x.reduce((a,b)=>a+b,0n);
let state=81347629n;
function rnd(n){state=(1664525n*state+1013904223n)%4294967296n;return mod(state,n)}
function permutation(n){const a=range(n);for(let i=n-1;i>0;i--){const j=Number(rnd(B(i+1)));[a[i],a[j]]=[a[j],a[i]]}return a}
let typeWords=0,typeBlocks=0,projection=0,chain=0,conditional=0,
 alignment=0,block=0,marginals=0,pivot=0,pivotCRT=0,
 twoSiteRows=0,twoSiteCases=0,idealReps=0,lattice=0,latticeLabels=0,
 exactPivot=0,highPairs=0,carry=0;
// Joint types of (raw seed pair, fresh variable, free mask choice).
// Project away the unused share: every old word has the same fiber.
for(const [q,nmax] of [[2,4],[3,3]])for(let n=1;n<=nmax;n++){
 const rawN=2*q*q, fullN=rawN*q, groups=new Map();
 const decode=id=>{
  const r=Math.floor(id/q),share=id%q, a=r%2;
  const seed=Math.floor(r/2),p=Math.floor(seed/q),y=seed%q;
  const x=(p+y)%q,z=(p*y+a+1)%q;
  return {r,seed,a,p,y,x,z,share};
 };
 for(const w of words(fullN,n)){
  const tc=type(w,fullN),tk=key(tc);
  if(!groups.has(tk))groups.set(tk,{tc,total:0,raw:new Map(),seed:new Map(),side:new Map()});
  const g=groups.get(tk),rows=w.map(decode);
  const rw=key(rows.map(t=>t.r)), sw=key(rows.map(t=>t.seed));
  const xw=key(rows.map(t=>t.x)), aw=key(rows.map(t=>t.a));
  g.raw.set(rw,(g.raw.get(rw)||0)+1);
  if(!g.seed.has(sw))g.seed.set(sw,new Set());g.seed.get(sw).add(rw);
  if(!g.side.has(xw))g.side.set(xw,new Set());g.side.get(xw).add(aw);
  g.total++;typeWords++;
 }
 for(const {tc,total,raw,seed,side} of groups.values()){
  assert(B(total)===multi(tc),"full physical type size");
  const rawType=Array(rawN).fill(0),seedType=Array(q*q).fill(0);
  for(let i=0;i<tc.length;i++){const z=decode(i);rawType[z.r]+=tc[i];seedType[z.seed]+=tc[i]}
  const NR=multi(rawType),NS=multi(seedType);
  assert(B(raw.size)===NR&&B(seed.size)===NS,"projected type classes");
  assert(B(total)%NR===0n&&[...raw.values()].every(c=>B(c)*NR===B(total)),"constant unused-share fiber");
  projection+=raw.size;
  assert(NR%NS===0n&&[...seed.values()].every(s=>B(s.size)*NS===NR),"raw chain conditional code size");
  // Conditional code capacities telescope. Exponentiated raw type
  // penalty = product of raw-alphabet powers / complete type size.
  const A0=B(q*q)**B(n),A1=2n**B(n);
  assert(NS<=A0&&NR/NS<=A1,"individual conditional code capacity");
  assert(NS*(NR/NS)===NR && A0*A1>=NR,"chain capacity telescopes and total alphabet bounds type");
  chain+=seed.size;
  const counts=[...side.values()].map(s=>s.size);
  assert(counts.every(c=>c===counts[0]),"constant side-information fiber within type");
  conditional+=counts.length;typeBlocks++;
 }
}
// Independent right translations preserve the JOINT PHYSICAL type,
// including nonlinear aggregate outputs and their share registers.
for(let n=2;n<=10;n++)for(let A=1;A<=4;A++)for(let trial=0;trial<24;trial++){
 const physical=range(A).map(()=>range(n).map(()=>rnd(97n)-48n));
 const pis=range(A).map(()=>permutation(n)), sigmas=range(A).map(()=>permutation(n));
 const raw=physical.map((x,j)=>perm(inv(pis[j]),x));
 const moved=raw.map((x,j)=>perm(inv(sigmas[j]),x));
 const newPis=pis.map((p,j)=>comp(p,sigmas[j]));
 for(let j=0;j<A;j++){
  assert(eq(perm(pis[j],raw[j]),physical[j]),"old physical word");
  assert(eq(perm(newPis[j],moved[j]),physical[j]),"right translation physical alignment");alignment++;
 }
 const scalar=xs=>xs.map(x=>x*x+3n*x);
 const z=range(n).map(i=>sum(physical.map(x=>scalar(x)[i])));
 const z2=range(n).map(i=>sum(moved.map((x,j)=>perm(newPis[j],scalar(x))[i])));
 const shares=z.map((v,i)=>[mod(B(i+1)*5n,17n),mod(v-B(i+1)*5n,17n)].join(":"));
 const shares2=z2.map((v,i)=>[mod(B(i+1)*5n,17n),mod(v-B(i+1)*5n,17n)].join(":"));
 assert(eq(z,z2)&&eq(shares,shares2),"joint aggregate and share type unchanged");
 // Physical block concatenation is compatible with block controllers.
 const k=1+Number(rnd(B(n-1)));
 for(let j=0;j<A;j++){
  const a=physical[j].slice(0,k),c=physical[j].slice(k);
  const p=permutation(k),s=permutation(n-k),P=p.concat(s.map(i=>i+k));
  assert(eq(perm(P,a.concat(c)),perm(p,a).concat(perm(s,c))),"block type word factorization");block++;
 }
}
// Uniform raw and uniform share marginals do not force uniform
// conditional share choices. Triple (z,z,-z) is deterministic.
for(const q of [2,3,5,7,11,17,29]){
 const rows=range(q).map(z=>[z,z,z,mod(-z,q)]);
 assert(rows.every(([z,a,b,c])=>mod(a+b+c,q)===z),"valid correlated share triple");
 for(let j=0;j<4;j++){assert(new Set(rows.map(r=>r[j])).size===q,"each marginal uniform");marginals+=q}
 assert(rows.length===q&&q*q*q>rows.length,"conditional share entropy deficit");
}
// Unit pivot over the entire modular ring, preserving a second
// component. Exact inverse for all nonpivot values tested.
for(const q of [2n,3n,5n])for(let R=2;R<=3;R++){
 const Q=q**B(R),P=q;
 for(const u of [1n,-1n])for(const t of [-9n,0n,7n]){
  const seen=new Set(),pairs=new Map();
  for(let a0=0n;a0<Q;a0++)for(let a1=0n;a1<Q;a1++){
   const z0=mod(t+u*a0,Q),z1=mod(t*t+3n-u*a1,Q);
   assert(mod(u*(z0-t),Q)===a0&&mod(-u*(z1-t*t-3n),Q)===a1,"unit CRT pivot inverse");
   const kk=z0+","+z1;assert(!seen.has(kk),"unit pivot injective");seen.add(kk);
   const ph=mod(z0,P)+","+mod((z0-mod(z0,P))/P,Q/P);
   pairs.set(ph,(pairs.get(ph)||0)+1);pivotCRT++;
  }
  assert(B(seen.size)===Q*Q&&B(pairs.size)===Q&&[...pairs.values()].every(v=>B(v)===Q),"uniform ideal projection with complementary component");
 }
}
// Exact two-site diagnostic, one-share profile of width one.
// z+mu*b = p + q^m Y. Uniform high/prefix before b is attached;
// after pad and b, the conditional low prefix has at most q^A values.
const rep1=(x,Q)=>{const v=mod(x,Q);return 2n*v>=Q?v-Q:v};
for(const q of [2n,3n,5n,7n])for(let m=1;m<=2;m++)for(let A=1;A<=2;A++){
 const M=m+A,R=M+1,Q=q**B(R),L=q**B(M),LP=q**B(m),YD=q**B(A),HG=Q/L;
 if(L*Q>180000n)continue;
 for(const mu of [1n,-1n]){
  const H=new Set(),J=new Set(),JP=new Set(),baseH=new Set(),baseJ=new Set(),baseJP=new Set();
  for(let p=0n;p<LP;p++)for(let y=0n;y<YD;y++){
   const r=p*p-3n*y*y+11n,s=p+LP*y,x=mu*(s-r);
   const gSet=new Set(),pairSet=new Set();
   for(let i=0n;i<Q;i++){
    const c=rep1(i,Q),a=mu*c,b=x-a,z=r+c,g=mod(z,Q);
    assert(z+mu*b===s,"exact pivot child identity");
    const pz=mod(z,L),hz=mod((z-rep1(z,L))/L,HG);
    const k=pz+","+hz;
    assert(!gSet.has(g.toString())&&!pairSet.has(k),"periodic exact pivot bijection");
    gSet.add(g.toString());pairSet.add(k);pivot++;
    // The low m digits are determined by the pad and residual.
    assert(mod(pz+mu*b,LP)===p,"low correction conditional on pad and b");
    H.add(b+"|"+hz);J.add(p+"|"+b+"|"+hz);JP.add(p+"|"+b+"|"+hz+"|"+pz);
    baseH.add(hz.toString());baseJ.add(p+"|"+hz);baseJP.add(p+"|"+hz+"|"+pz);twoSiteRows++;
   }
   assert(B(gSet.size)===Q&&B(pairSet.size)===Q,"full high/prefix uniform before attachment");
  }
  const h=B(H.size),j=B(J.size),jp=B(JP.size);
  assert(B(baseH.size)===HG&&B(baseJ.size)===LP*HG&&B(baseJP.size)===LP*Q,"exact pre-pivot prices");
  assert(jp>=j&&jp<=j*YD,"conditional prefix capacity <= A digits");
  assert(j<=LP*h,"nonnegative high deficit after pad allowance");
  // exp(C_J,h-C_J,hp)=L*j/jp in [q^m,q^M].
  assert(L*j>=LP*jp&&L*j<=L*jp,"mandatory prefix cancellation interval");
  // exp(surplus) = jp/(LP*h) = q^M / exp(C_H,h-C_J,hp).
  const nH=h,dH=HG,nJP=jp,dJP=LP*Q;
  assert(jp*nH*dJP===LP*h*L*dH*nJP,"exact high/prefix pivot ledger");twoSiteCases++;
 }
}
// Quadratic integer ring Z[sqrt(2)]. alpha=3+sqrt(2) has norm 7;
// eps=1+sqrt(2) is a unit. Use fixed half-open parallelogram reps.
// This tests ideal representative arithmetic and the volume bound,
// not the primary source's global parameter choices.
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const neg=a=>[-a[0],-a[1]];
const mul=(a,b)=>[a[0]*b[0]+2n*a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const norm=a=>a[0]*a[0]-2n*a[1]*a[1];
const pow=(a,n)=>{let v=[1n,0n];for(let i=0;i<n;i++)v=mul(v,a);return v};
function unitInv(a){const z=norm(a);assert(abs(z)===1n,"unit inverse");return [a[0]/z,-a[1]/z]}
function divNum(x,b){let den=norm(b),num=mul(x,[b[0],-b[1]]);if(den<0n){den=-den;num=neg(num)}return {num,den}}
function floorDiv(a,b){let q=a/b,r=a%b;return r<0n?q-1n:q}
function nearest(a,d){return floorDiv(2n*a+d,2n*d)}
function rep(x,b){
 const {num,den}=divNum(x,b),c=num.map(z=>nearest(z,den));
 return sub(x,mul(b,c));
}
function divide(x,b){const {num,den}=divNum(x,b);assert(num.every(z=>z%den===0n),"exact ideal quotient");return num.map(z=>z/den)}
const beta=[null],root=[null],D=[null],alpha=[3n,1n],eps=[1n,1n],epsi=unitInv(eps);
for(let R=1;R<=4;R++){
 const Q=7n**B(R),be=mul(pow(alpha,R),pow(epsi,Math.floor(3*R/5)));
 beta[R]=be;assert(abs(norm(be))===Q,"balanced generator ideal norm");
 let rt=4n;while(rt<Q&&mod(rt*rt-2n,Q)!==0n)rt+=7n;
 assert(rt<Q,"split-root lift");root[R]=rt;
 const project=x=>mod(x[0]+rt*x[1],Q);
 assert(project(be)===0n,"generator vanishes at chosen ideal");
 const A=(abs(be[0])+2n*abs(be[1])+1n)/2n+1n,
       Y=(abs(be[0])+abs(be[1])+1n)/2n+1n;
 const reps=[],seen=new Set();
 for(let i=-A;i<=A;i++)for(let j=-Y;j<=Y;j++){
  const x=[i,j];
  if(eq(x,rep(x,be))){
   const k=project(x).toString();assert(!seen.has(k),"unique projected ideal rep");seen.add(k);
   reps.push(x);idealReps++;
  }
 }
 assert(B(reps.length)===Q&&B(seen.size)===Q,"exact ideal fundamental domain cardinality");D[R]=reps;
 for(let k=-3;k<=3;k++){
  const mu=k<0?pow(epsi,-k):pow(eps,k),ui=unitInv(mu),Lmat=mul(ui,be);
  assert(abs(norm(Lmat))===Q,"unit-scaled fundamental-domain determinant");
  const As=reps.map(x=>mul(ui,x)),proj=new Set(As.map(x=>project(x).toString()));
  assert(B(proj.size)===Q,"unit-scaled reps still span chosen quotient");
  for(let X of [0n,1n,3n]){
   const bs=new Set();
   for(const a of As)for(let i=-X;i<=X;i++)for(let j=-X;j<=X;j++){
    bs.add(key(sub([i,j],a)));latticeLabels++;
   }
   const adj=abs(Lmat[0])+2n*abs(Lmat[1]); // max row sum of adjugate
   // Unit-cell enlargement pulled back to fundamental domain:
   // |B| <= Q (1+(2X+1) adj/Q)^2.
   assert(B(bs.size)*Q<=(Q+(2n*X+1n)*adj)**2n,"lattice residual alphabet enlargement bound");
   assert(B(bs.size)>=Q,"residual alphabet lower bound");lattice++;
  }
  // Exact z=r+mu*a, independently uniform modulo the ideal.
  for(const rv of [[-17n,9n],[0n,0n],[33n,-41n]]){
   const seenZ=new Set();
   for(let i=0;i<As.length;i++){
    const c=mul(mu,As[i]),z=add(rv,c);
    assert(eq(c,reps[i])&&eq(c,rep(sub(z,rv),be)),"exact balanced pivot inverse");
    seenZ.add(project(z).toString());exactPivot++;
   }
   assert(B(seenZ.size)===Q,"exact periodic pivot independence");
  }
 }
 if(R>=2)for(let M=1;M<R;M++){
  const P=7n**B(M),QH=7n**B(R-M),seen=new Set(),rv=[23n,-11n];
  for(const c of reps){
   const z=add(rv,c),lo=rep(z,beta[M]),h=divide(sub(z,lo),beta[M]);
   const p=mod(lo[0]+root[M]*lo[1],P),v=mod(h[0]+root[R-M]*h[1],QH);
   const k=p+","+v;assert(!seen.has(k),"balanced mixed precision bijection");seen.add(k);
   assert(eq(rep(add(lo,mul(beta[M],rep(h,beta[R-M]))),be),rep(z,be)),"mixed precision reconstruction");highPairs++;
  }
  assert(B(seen.size)===Q,"uniform high/prefix ideal factors");
 }
 // Bounded carry when z=r+c and y,r,c and each share are in
 // the same balanced fundamental domain (scaled coords <= 1/2).
 for(let t=0;t<128;t++){
  const get=()=>reps[Number(rnd(B(reps.length)))];
  const y=get(),r=get(),c=get(),w=sub(sub(y,r),c),u1=get(),u2=get(),
   u3=rep(sub(sub(w,u1),u2),be),C=divide(sub(sub(sub(w,u1),u2),u3),be);
  assert(C.every(x=>abs(x)<=3n),"bounded exact assembly carry");
  assert(eq(add(add(add(u1,u2),u3),mul(be,C)),w),"exact carry identity");carry++;
 }
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt, finite type/label counts, and quadratic ideal arithmetic",
 typeWords,typeBlocks,projection,chain,conditional,alignment,block,marginals,pivot,pivotCRT,twoSiteRows,twoSiteCases,
 idealReps,lattice,latticeLabels,exactPivot,highPairs,carry,
 total:typeWords+typeBlocks+projection+chain+conditional+alignment+block+marginals+pivot+pivotCRT+twoSiteRows+twoSiteCases+idealReps+lattice+latticeLabels+exactPivot+highPairs+carry}));
