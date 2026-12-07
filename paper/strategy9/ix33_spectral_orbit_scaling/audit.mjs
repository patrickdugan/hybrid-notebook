import {readFileSync} from 'node:fs';
function run(fixtures,parent){
const ok=(v,m)=>{if(!v)throw Error(m)},mod=(a,n)=>((a%n)+n)%n, SCALE=1n<<96n;
function isqrt(n){if(n<0n)throw Error("negative sqrt");if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));for(;;){const y=(x+n/x)>>1n;if(y>=x)return x;x=y}}
function roots(L){let B=[[SCALE,SCALE],[0n,0n],[-SCALE,-SCALE],[0n,0n]];while(B.length<L){const n=B.length,R=[];for(let j=0;j<2*n;j++){if(j%2===0){R.push(B[j/2]);continue}const [a,b]=B[j%n],lo=isqrt((SCALE+a)*SCALE/2n),s=(SCALE+b)*SCALE/2n,x=isqrt(s),hi=x+BigInt(x*x<s);R.push(n<2*j&&2*j<3*n?[-hi,-lo]:[lo,hi])}B=R}return B}
function curve(row){const p=row.field_prime,a=row.curve_a,b=row.curve_b;ok([5,17].includes(p),"toy field cap");function inv(x){for(let i=1;i<p;i++)if(mod(x*i,p)===1)return i;throw Error("inverse")};function add(X,Y){if(X===null)return Y;if(Y===null)return X;const [x,y]=X,[u,v]=Y;if(x===u&&mod(y+v,p)===0)return null;const s=x===u?mod((3*x*x+a)*inv(2*y),p):mod((v-y)*inv(u-x),p);const q=mod(s*s-x-u,p);return [q,mod(s*(x-q)-y,p)]};const key=P=>P===null?"inf":P.join(",");return {add,key}}
function oracle(row,L){const C=curve(row),P=row.generator,Q=row.target,n=row.group_order;ok([7,19].includes(n)&&[8,16,32].includes(L),"toy limits");const build=(X,m)=>{const a=[null];for(let i=1;i<m;i++)a.push(C.add(a[i-1],X));return a};const A=build(P,L),B=build(Q,L),G=build(P,n),qkey=C.key(Q);ok(C.add(G[n-1],P)===null&&new Set(G.map(C.key)).size===n,"group order");const Gk=G.map(C.key);ok(Gk.includes(qkey),"subgroup");const fibres=new Map();for(let v=0;v<L;v++)for(let u=0;u<L;u++){const k=C.key(C.add(A[u],B[v]));if(!fibres.has(k))fibres.set(k,[]);fibres.get(k).push([u,v])}const lag=Array(L*L).fill(0);let pair=0;for(const f of fibres.values())for(const [a,b] of f)for(const [c,d] of f){lag[mod(a-c,L)+L*mod(b-d,L)]++;pair++}ok(lag[0]===L*L,"lag zero");function mask(radius){const off=radius===0?[0]:[0,-1,1],out=[];let checks=0;for(let v=0;v<L;v++)for(let u=0;u<L;u++){const k=mod(Math.floor((2*n*u+L)/(2*L)),n),ell=mod(Math.floor((2*n*v+L)/(2*L)),n),seen=new Set();let pass=false;for(const i of off){const den=mod(k+i,n);if(!den)continue;let inv=1;while(mod(den*inv,n)!==1)inv++;for(const j of off){const z=mod((ell+j)*inv,n);if(seen.has(z))continue;seen.add(z);checks++;if(Gk[z]===qkey){pass=true;break}}if(pass)break}out.push(Number(pass))}return {out,checks}}return {lag,pair,mask,oracle_group_adds:L*L+2*(L-1)+(n-1)+1}}
function ringFFT2(values,L){const d=L/2,zero=()=>Array(d).fill(0),A=values.map(x=>{const p=zero();p[0]=x;return p});let butterflies=0;function transform(a){for(let i=1,j=0;i<L;i++){let k=L>>1;while(j&k){j^=k;k>>=1}j^=k;if(i<j)[a[i],a[j]]=[a[j],a[i]]}for(let s=2;s<=L;s*=2)for(let i=0;i<L;i+=s)for(let j=0;j<s/2;j++){const u=a[i+j],v=a[i+j+s/2],shift=j*L/s,t=zero();for(let k=0;k<d;k++){const q=k+shift;t[q%d]=(q>=d?-1:1)*v[k]}a[i+j]=u.map((x,k)=>x+t[k]);a[i+j+s/2]=u.map((x,k)=>x-t[k]);butterflies++}return a}for(let v=0;v<L;v++){const b=transform(A.slice(v*L,(v+1)*L));for(let u=0;u<L;u++)A[v*L+u]=b[u]}for(let u=0;u<L;u++){const b=transform(Array.from({length:L},(_,v)=>A[v*L+u]));for(let v=0;v<L;v++)A[v*L+u]=b[v]}ok(A.every(p=>p.every(Number.isSafeInteger)),"integer precision");return {A,butterflies,coefficient_ops:3*d*butterflies}}
function real(p,L){const q=Array(L/4).fill(0);for(let j=0;j<p.length;j++){if(j<L/4)q[j]+=p[j];else if(j>L/4)q[L/2-j]-=p[j]}return q}
function rootBox(p,B){let lo=0n,hi=0n;for(let j=0;j<p.length;j++){const x=BigInt(p[j]),[a,b]=B[j];lo+=x*(x>=0n?a:b);hi+=x*(x>=0n?b:a)}return [lo,hi]}
function clipped(lo,hi,D){return [lo<0n?0n:lo,hi>D?D:hi]}
function abs(x){return x<0n?-x:x}
function max(a,b){return a>b?a:b}
function min(a,b){return a<b?a:b}
function add(a,b){return a.map((x,i)=>x+b[i])}
function eq(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i])}
function rational(s){const [a,b=""]=s.split(".");return [BigInt(a+b),10n**BigInt(b.length)]}
function overlap([a,b],D,ref){const [x,X]=rational(ref[0]),[y,Y]=rational(ref[1]);return a*Y<=y*D&&b*X>=x*D}


function study(fixtures,parent){
 const mk=()=>({adds:0,muls:0,visits:0,slots:0});
 const plusWork=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+b[k]]));
 const score=(w,m=1)=>w.adds+m*w.muls+w.visits+w.slots;
 const zero=n=>Array(n).fill(0);
 const equal=(a,b,msg)=>ok(eq(a,b),msg);
 function fold(k,M){k=mod(k,M);if(k>M/2)k=M-k;if(k===M/4)return null;return k>M/4?[M/2-k,-1]:[k,1]}
 function plan(m){
  const M=2**m,R=m<3?1:2**(m-2),D=Math.max(1,M/4),powers=[],logs=new Map(),shells=[];
  let a=1;for(let t=0;t<R;t++){ok(!logs.has(a),"generator injective");powers.push(a);logs.set(a,t);a=(5*a)%M}
  ok(a===1,"generator order");
  let basisEntries=0;const seen=new Set([0]);
  for(let s=3;s<=m;s++){
   const d=2**(s-3),q=2**(m-s),N=2**s;let u=1;const index=[],sgn=[];
   for(let j=0;j<d;j++){
    const r=fold(u*q,M);ok(r&&r[0]>0&&!seen.has(r[0]),"shell signed basis");
    index.push(r[0]);sgn.push(r[1]);seen.add(r[0]);u=(5*u)%N;basisEntries++;
   }
   ok(u===1+N/2,"half-turn is negative");ok((u*u)%N===1,"shell order");
   shells.push({s,d,q,index,sgn});
  }
  ok(seen.size===D,"shell partition");
  return {m,M,R,D,powers,logs,shells,construction:{power_entries:R,basis_entries:basisEntries}};
 }
 function expIndex(P,t){if(P.m<3)return 0;let u=mod(t,P.M);if(u%4===3)u=P.M-u;ok(P.logs.has(u),"unit log");return P.logs.get(u)}
 function prepare(P,weights){
  ok(weights.length===P.R&&weights.every(x=>Number.isSafeInteger(x)&&x>=0),"weights");
  const work=mk(),direct=[];
  for(let t=0;t<weights.length;t++){work.visits++;if(weights[t])direct.push([t,weights[t]])}
  let w=weights.slice(),dc=0;work.slots+=w.length;
  const kernels=new Map(),foldWork=mk();
  for(let k=P.shells.length-1;k>=0;k--){
   const sh=P.shells[k],d=sh.d;ok(w.length===2*d,"fold depth");
   const f=zero(d),alias=zero(d),nz=[];foldWork.slots+=2*d;
   for(let i=0;i<d;i++){f[i]=w[i]-w[i+d];alias[i]=w[i]+w[i+d];foldWork.adds+=2;foldWork.visits++;if(f[i])nz.push([i,f[i]])}
   kernels.set(sh.s,{f,nz});w=alias;
  }
  ok(w.length===1,"dc alias");dc=w[0];
  // The direct path needs the total weight as well. Charge its sum separately.
  const directWork={...work,slots:0,adds:Math.max(0,direct.length-1)};
  return {direct,dc,kernels,directWork,foldWork:plusWork(work,foldWork)};
 }
 function basisIn(P,h,w){
  const H=new Map();
  for(const sh of P.shells){const v=sh.index.map((k,j)=>h[k]*sh.sgn[j]);w.visits+=sh.d;w.slots+=sh.d;H.set(sh.s,v)}
  return H;
 }
 function basisOut(P,blocks,dc,w){
  const out=zero(P.D);w.slots+=P.D;out[0]=dc;
  for(const sh of P.shells){const v=blocks.get(sh.s);for(let j=0;j<sh.d;j++){out[sh.index[j]]=v[j]*sh.sgn[j];w.visits++}}
  ok(out.every(Number.isSafeInteger),"exact safe integer coefficient");
  return out;
 }
 function shiftSum(h,entries,w){
  const d=h.length,z=zero(d);w.slots+=d;
  for(const [t,a] of entries){
   const r=mod(t,2*d);
   for(let j=0;j<d;j++){const k=(r+j)%(2*d);z[k%d]+=(k>=d?-1:1)*a*h[j];w.visits++;w.muls++;w.adds++}
  }
  return z;
 }
 function karat(a,b,w){
  const n=a.length;ok(n===b.length,"same polynomial length");
  if(n<=16){const z=zero(2*n);w.slots+=2*n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){z[i+j]+=a[i]*b[j];w.visits++;w.muls++;w.adds++}return z}
  const k=n/2,a0=a.slice(0,k),a1=a.slice(k),b0=b.slice(0,k),b1=b.slice(k);w.slots+=2*n;
  const as=a0.map((x,i)=>x+a1[i]),bs=b0.map((x,i)=>x+b1[i]);w.slots+=n;w.adds+=n;
  const p=karat(a0,b0,w),q=karat(a1,b1,w),r=karat(as,bs,w),z=zero(2*n);w.slots+=2*n;
  for(let i=0;i<n;i++){z[i]+=p[i];z[i+n]+=q[i];z[i+k]+=r[i]-p[i]-q[i];w.adds+=5;w.visits+=3}
  return z;
 }
 function kEstimate(n){
  if(n<=16)return {adds:n*n,muls:n*n,visits:n*n,slots:2*n};
  const t=kEstimate(n/2);return {adds:3*t.adds+6*n,muls:3*t.muls,visits:3*t.visits+3*n,slots:3*t.slots+5*n};
 }
 function negacyclic(a,b,w){const z=karat(a,b,w),n=a.length;w.adds+=n;w.visits+=n;w.slots+=n;return a.map((_,i)=>z[i]-z[i+n])}
 function estimateSparse(d,k){return {adds:d*k,muls:d*k,visits:d*k,slots:d}}
 function estimateFast(d){return plusWork(kEstimate(d),{adds:d,muls:0,visits:d,slots:d})}
 function apply(P,prep,h,mode){
  const work=mk(),H=basisIn(P,h,work),blocks=new Map(),dispatch=[];
  for(const sh of P.shells){
   const v=H.get(sh.s),g=prep.kernels.get(sh.s);
   let arm=mode;
   if(mode==="adaptive")arm=score(estimateFast(sh.d))<score(estimateSparse(sh.d,g.nz.length))?"karatsuba":"folded";
   const before={...work};
   const out=arm==="direct"?shiftSum(v,prep.direct,work):arm==="folded"?shiftSum(v,g.nz,work):negacyclic(g.f,v,work);
   const actual=Object.fromEntries(Object.keys(work).map(k=>[k,work[k]-before[k]]));
   const predicted=arm==="karatsuba"?estimateFast(sh.d):estimateSparse(sh.d,arm==="direct"?prep.direct.length:g.nz.length);
   equal(Object.values(actual),Object.values(predicted),"operation recurrence");
   blocks.set(sh.s,out);dispatch.push({s:sh.s,d:sh.d,nonzero_folded:g.nz.length,arm});
  }
  work.muls++;
  return {out:basisOut(P,blocks,prep.dc*h[0],work),work,dispatch};
 }
 function canonical(P,weights,h){
  const z=zero(P.D);
  for(let t=0;t<weights.length;t++)if(weights[t]){
   if(P.m<3){z[0]+=weights[t]*h[0];continue}
   for(let j=0;j<P.D;j++){
    const r=fold(P.powers[t]*j,P.M);ok(r,"canonical nonzero basis");z[r[0]]+=r[1]*weights[t]*h[j];
   }
  }
  return z;
 }
 const enumerated=[];
 for(let n=1;n<=7;n++){
  const L=2**n,seen=new Uint8Array(L*L),counts=zero(n+1),elements=zero(n+1);
  const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return a};
  for(let j=1;j<L*L;j++){
   const a=j%L,b=Math.floor(j/L),q=gcd(gcd(a,b),L),m=Math.log2(L/q);
   elements[m]++;if(seen[j])continue;counts[m]++;
   for(let t=1;t<2**m;t+=2){const x=(a*t)%L+L*((b*t)%L);ok(!seen[x],"disjoint full orbit");seen[x]=1}
  }
  for(let m=1;m<=n;m++){ok(elements[m]===3*4**(m-1),"element formula");ok(counts[m]===3*2**(m-1),"orbit formula")}
  enumerated.push({n,L,elements:elements.slice(1),orbits_by_order:counts.slice(1),total_orbits:counts.reduce((a,b)=>a+b,0),nonzero_inverse_pairs:(L*L+2)/2});
 }
 const symbolic=[16,32,64,128,256].map(n=>{const L=1n<<BigInt(n);return {n,nonzero_inverse_pairs:String((L*L+2n)/2n),orbits:String(3n*(L-1n))}});
 const toy=[];let toyChecks=0,canonicalChecks=0;
 const plans=new Map();function getPlan(m){if(!plans.has(m))plans.set(m,plan(m));return plans.get(m)}
 for(const build of parent.builds){
  const i=build.fixture_index,row=fixtures.cases[i],L=build.L,O=oracle(row,L),N=L*L,B=roots(L),D=SCALE*BigInt(N*N);
  const states=build.orbit_sizes.map(g=>{
   const P=getPlan(Math.log2(g.order)),w=zero(P.R);for(const a of g.members)w[expIndex(P,a.t)]+=a.w;
   return {g,P,w,prep:prepare(P,w)};
  });
  for(const radius of [0,1]){
   const mask=O.mask(radius).out,accepted=mask.reduce((a,b)=>a+b,0),sign=accepted>N-accepted?-1:1,ix=mask.map((v,j)=>v===Number(sign>0)?j:-1).filter(j=>j>=0);
   const acc=zero(L/4);acc[0]=accepted*N;let dwork=mk(),fwork=mk(),kwork=mk(),awork=mk(),phase=0;
   for(const {g,P,w,prep} of states){
    const h=zero(P.D),q=L/P.M,a=g.rep%L,b=Math.floor(g.rep/L);
    for(const j of ix){
     const k=mod(a*(j%L)+b*Math.floor(j/L),L);ok(k%q===0,"lag order");
     if(P.m===1)h[0]+=sign*(k/q===0?1:-1);
     else if(P.m===2){const x=k/q;if(x===0||x===2)h[0]+=sign*(x===0?1:-1)}
     else {const z=fold(k/q,P.M);if(z)h[z[0]]+=sign*z[1]}
     phase++;
    }
    const d=apply(P,prep,h,"direct"),v=apply(P,prep,h,"folded"),k=apply(P,prep,h,"karatsuba"),a0=apply(P,prep,h,"adaptive");
    equal(d.out,canonical(P,w,h),"toy canonical reference");canonicalChecks++;
    equal(d.out,v.out,"toy folded");equal(d.out,k.out,"toy karatsuba");equal(d.out,a0.out,"toy adaptive");toyChecks++;
    for(let j=0;j<d.out.length;j++)acc[j*q]+=d.out[j];
    dwork=plusWork(dwork,d.work);fwork=plusWork(fwork,v.work);kwork=plusWork(kwork,k.work);awork=plusWork(awork,a0.work);
   }
   const box=clipped(...rootBox(acc,B),D).map(String),expected=parent.rows.find(x=>x.id===`fixture-${i}-radius-${radius}`);
   equal(box,expected.exact_box,"parent exact interval");ok(phase===expected.work.orbit.phase_visits,"parent phase count");
   toy.push({fixture:i,radius,L,orbits:states.length,phase_visits:phase,exact_box:box,denominator:String(D),work:{direct:dwork,folded:fwork,karatsuba:kwork,adaptive:awork},per_mask_kernel_scores:{direct:score(dwork),folded:score(fwork),karatsuba:score(kwork),adaptive:score(awork)},shared_build:{direct:states.reduce((s,x)=>s+score(x.prep.directWork),0),folded:states.reduce((s,x)=>s+score(x.prep.foldWork),0)}});
  }
 }
 const synthetic=[];
 for(let m=3;m<=13;m++){
  const P=getPlan(m),R=P.R;
  for(const family of ["singleton","sparse","quarter","dense","uniform","half_paired"]){
   let seed=(330517+m*911+family.length*173)>>>0;const rng=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const w=zero(R),order=Array.from({length:R},(_,i)=>i);
   for(let i=R-1;i>0;i--){const j=rng()%(i+1);[order[i],order[j]]=[order[j],order[i]]}
   if(family==="uniform")w.fill(7);
   else if(family==="half_paired"){for(let i=0;i<R/2;i++)w[i]=w[i+R/2]=1+rng()%31}
   else{const k=family==="singleton"?1:family==="sparse"?Math.max(1,Math.floor(R/16)):family==="quarter"?Math.max(1,Math.floor(R/4)):R;for(const i of order.slice(0,k))w[i]=1+rng()%31}
   const prep=prepare(P,w),tot={direct:mk(),folded:mk(),karatsuba:mk(),adaptive:mk()},dispatch={folded:0,karatsuba:0},checksums=[];
   for(let q=0;q<2;q++){
    const h=Array.from({length:P.D},()=>Number(rng()%63)-31);
    const d=apply(P,prep,h,"direct"),f=apply(P,prep,h,"folded"),k=apply(P,prep,h,"karatsuba"),a=apply(P,prep,h,"adaptive");
    equal(d.out,f.out,"synthetic folded");equal(d.out,k.out,"synthetic fast");equal(d.out,a.out,"synthetic adaptive");
    // Independent canonical permutation replay, not the shell-coordinate formula.
    equal(d.out,canonical(P,w,h),"synthetic canonical");canonicalChecks++;
    for(const [key,x] of [["direct",d],["folded",f],["karatsuba",k],["adaptive",a]])tot[key]=plusWork(tot[key],x.work);
    for(const x of a.dispatch)dispatch[x.arm]++;
    checksums.push(d.out.reduce((s,x,j)=>s+x*(j+1),0));
   }
   const scores=[1,4,16].map(weight=>{
    const values={};for(const k of Object.keys(tot))values[k]=score(tot[k],weight)+score(k==="direct"?prep.directWork:prep.foldWork,weight);
    const winner=Object.keys(values).sort((a,b)=>values[a]-values[b]||(a<b?-1:a>b?1:0))[0];
    return {weight,values,winner};
   });
   synthetic.push({m,orbit_order:P.M,full_inverse_pair_orbit:R,family,occupied:prep.direct.length,real_dimension:P.D,folded_nonzero:[...prep.kernels.entries()].map(([s,v])=>({s,nonzero:v.nz.length})),build:{direct:prep.directWork,folded:prep.foldWork},query_work:tot,dispatch,checksums,scores});
  }
 }
 const sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0);
 const summary={toy_events:toy.length,toy_orbit_checks:toyChecks,canonical_checks:canonicalChecks,synthetic_cases:synthetic.length,synthetic_queries:2*synthetic.length,enumerated_dimensions:enumerated.length,synthetic_winners:[1,4,16].map(weight=>({weight,counts:Object.fromEntries(["direct","folded","karatsuba","adaptive"].map(k=>[k,synthetic.filter(x=>x.scores.find(s=>s.weight===weight).winner===k).length]))})),adaptive_wins_vs_direct:synthetic.filter(x=>x.scores[0].values.adaptive<x.scores[0].values.direct).length,largest_dense:synthetic.filter(x=>x.m===13&&["dense","uniform","sparse"].includes(x.family)).map(x=>({family:x.family,occupied:x.occupied,scores:x.scores[0].values,dispatch:x.dispatch})),toy_kernel_scores:Object.fromEntries(["direct","folded","karatsuba","adaptive"].map(k=>[k,sum(toy,x=>x.per_mask_kernel_scores[k])])),toy_two_mask_build_scores:{direct:sum(toy.filter(x=>x.radius===0),x=>x.shared_build.direct),folded:sum(toy.filter(x=>x.radius===0),x=>x.shared_build.folded)}};
 return {scope:"SYNTHETIC_WEIGHTED_GALOIS_SHELL_CONVOLUTION_AND_FROZEN_TOY_REPLAY",parent:"4551e79337b7174930d01850ebd03ce5b6e5aeeb",qpu_seconds:0,summary,enumerated,symbolic,plans:[...plans.values()].map(p=>({m:p.m,R:p.R,D:p.D,...p.construction})),toy,synthetic};
}
return study(fixtures,parent);
}
const fixtures=JSON.parse(readFileSync(new URL('../binary_sampling_results.json',import.meta.url),'utf8'));
const parent=JSON.parse(readFileSync(new URL('../ix32_joint_orbits/results.json',import.meta.url),'utf8'));
console.log(JSON.stringify(run(fixtures,parent),null,2));
