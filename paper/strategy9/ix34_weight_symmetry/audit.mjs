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


function experimentOuter(fixtures,parent){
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

function experiment(fixtures,parent){
const plans=new Map(),rootCache=new Map();
function getPlan(m){if(!plans.has(m))plans.set(m,plan(m));return plans.get(m)}
function getRoots(M){if(!rootCache.has(M)){const B=roots(M);rootCache.set(M,{B,width:B.reduce((s,[a,b])=>max(s,b-a),0n)})}return rootCache.get(M)}
const cw=()=>({...mk(),big:0,sqrt:0,sort:0,checks:0});
const cost=(w,heavy=1)=>(w.adds||0)+(w.muls||0)+(w.visits||0)+(w.slots||0)+(w.sort||0)+(w.checks||0)+heavy*((w.big||0)+(w.sqrt||0));
const combine=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]||0)]));
function build(P,w){
 const prep=prepare(P,w),etas=new Map(),work=cw();
 for(const sh of P.shells){const k=prep.kernels.get(sh.s);let eta=0;for(const a of k.f){eta+=Math.abs(a);work.visits++;work.adds++}work.slots++;etas.set(sh.s,eta)}
 return {P,prep,etas,screenBuild:work}
}
function ceilSqrt(x){const a=isqrt(x);return a+BigInt(a*a<x)}
function mergeSort(xs,cmp,w){
 if(xs.length<2)return xs.slice();
 const k=xs.length>>1,a=mergeSort(xs.slice(0,k),cmp,w),b=mergeSort(xs.slice(k),cmp,w),out=[];
 w.slots+=xs.length;let i=0,j=0;
 while(i<a.length&&j<b.length){w.sort++;out.push(cmp(a[i],b[j])<=0?a[i++]:b[j++])}
 return out.concat(a.slice(i),b.slice(j));
}
function runEvent(states,L,denom,dc,probability){
 const {B,width}=getRoots(L),dim=L/4,budget=denom/201n,desc=[];
 for(let i=0;i<states.length;i++)for(const sh of states[i].P.shells)desc.push({i,sh,eta:states[i].etas.get(sh.s)});
 function vector(t,w){const st=states[t.i],v=t.sh.index.map((k,j)=>st.h[k]*t.sh.sgn[j]);w.visits+=v.length;w.slots+=v.length;return v}
 function kernel(t,v,w,mode){
  const st=states[t.i],g=st.prep.kernels.get(t.sh.s),d=t.sh.d;
  if(mode==="direct")return shiftSum(v,st.prep.direct,w);
  return score(estimateFast(d))<score(estimateSparse(d,g.nz.length))?negacyclic(g.f,v,w):shiftSum(v,g.nz,w);
 }
 function execute(mode){
  const w=cw(),omit=new Set(),cached=new Map(),bounds=new Map();let tail=0n,zeroSkips=0,positiveSkips=0;
  if(mode==="pre"||mode==="post"){
   const order=[];
   for(const t of desc){
    w.visits++;w.checks++;
    if(!t.eta){omit.add(t);zeroSkips++;continue}
    const st=states[t.i],eta=BigInt(t.eta);let l1cap=BigInt(st.card);
    let upper=eta*l1cap*SCALE;w.big+=2;
    if(mode==="post"){
     const v=vector(t,w);cached.set(t,v);let n1=0,n2=0;
     for(const a of v){n1+=Math.abs(a);n2+=a*a;w.adds+=2;w.muls++;w.visits++}
     l1cap=BigInt(n1);
     const l1=eta*l1cap*SCALE;
     const num=eta*eta*BigInt(n2)*BigInt(t.sh.d)*SCALE*SCALE;
     const l2=ceilSqrt((num+1n)/2n);w.big+=10;w.sqrt++;
     upper=min(upper,min(l1,l2));
    }
    // A bound on coefficient l1 times root interval width also encloses
    // the independently rounded scalar interval, not just its true value.
    upper+=eta*l1cap*width;w.big+=3;
    bounds.set(t,upper);order.push(t);w.slots++;
   }
   const ordered=mergeSort(order,(a,b)=>bounds.get(a)<bounds.get(b)?-1:bounds.get(a)>bounds.get(b)?1:0,w);
   for(const t of ordered){const b=bounds.get(t);w.big++;w.checks++;if(tail+b<=budget){tail+=b;w.big++;omit.add(t);if(b>0n)positiveSkips++;else zeroSkips++}else break}
  }
  const out=zero(dim);out[0]=dc;w.slots+=dim;
  for(const st of states){out[0]+=st.prep.dc*st.h[0];w.muls++;w.adds++}
  const shellValues=new Map();let evaluated=0;
  for(const t of desc){
   w.visits++;w.checks++;
   if(omit.has(t))continue;
   if(mode!=="direct"&&!t.eta){zeroSkips++;continue}
   const v=cached.has(t)?cached.get(t):vector(t,w),z=kernel(t,v,w,mode),q=L/states[t.i].P.M;
   for(let j=0;j<z.length;j++){out[t.sh.index[j]*q]+=z[j]*t.sh.sgn[j];w.adds++;w.visits++}
   evaluated++;
   if(mode==="exact"){
    let a=0n,b=0n;
    for(let j=0;j<z.length;j++){const c=BigInt(z[j]*t.sh.sgn[j]),[lo,hi]=B[t.sh.index[j]*q];a+=c*(c>=0n?lo:hi);b+=c*(c>=0n?hi:lo)}
    shellValues.set(t,[a,b]);
   }
  }
  ok(out.every(Number.isSafeInteger),"safe coefficient");
  const [a,b]=rootBox(out,B);w.big+=4*dim;
  const raw=[a-tail,b+tail];w.big+=2;
  const box=probability?clipped(raw[0],raw[1],denom):raw;
  ok(box[0]<=box[1],"nonempty box");
  return {out,box,raw,tail,w,zeroSkips,positiveSkips,evaluated,omit,bounds,shellValues};
 }
 const d=execute("direct"),exact=execute("exact"),pre=execute("pre"),post=execute("post");
 equal(d.out,exact.out,"direct versus exact folded");
 for(const a of [pre,post]){
  ok(a.box[0]<=exact.box[0]&&a.box[1]>=exact.box[1],"directed interval containment");
  ok((a.box[1]-a.box[0])*100n<=denom,"target interval");
  for(const [t,b] of a.bounds){const v=exact.shellValues.get(t)||[0n,0n];ok(max(abs(v[0]),abs(v[1]))<=b,"individual upper bound "+JSON.stringify({L,s:t.sh.s,eta:t.eta,b:String(b),v:v.map(String)}))}
 }
 const methods={};
 for(const [key,a] of [["direct",d],["exact",exact],["pre",pre],["post",post]])methods[key]={box:a.box.map(String),radius:Number(a.box[1]-a.box[0])/(2*Number(denom)),tail:String(a.tail),exact_zero_skips:a.zeroSkips,positive_skips:a.positiveSkips,evaluated_shells:a.evaluated,work:a.w};
 return {denominator:String(denom),shells:desc.length,weight_zero_shells:desc.filter(t=>!t.eta).length,methods,exact_box:exact.box.map(String)};
}
const toy=[],builds=[];
for(const g of parent.builds){
 const i=g.fixture_index,row=fixtures.cases[i],L=g.L,N=L*L,O=oracle(row,L);
 const ss=g.orbit_sizes.map(o=>{const P=getPlan(Math.log2(o.order)),w=zero(P.R);for(const a of o.members)w[expIndex(P,a.t)]+=a.w;return {...build(P,w),o}});
 let dw=cw(),fw=cw(),sw=cw();for(const s of ss){dw=combine(dw,s.prep.directWork);fw=combine(fw,s.prep.foldWork);sw=combine(sw,s.screenBuild)}
 builds.push({fixture:i,L,orbits:ss.length,direct:dw,folded:fw,screen:sw,eta_stats:ss.flatMap(s=>s.P.shells.map(sh=>({order:s.P.M,conductor:2**sh.s,d:sh.d,eta:s.etas.get(sh.s),weight:s.prep.dc})))});
 for(const radius of [0,1]){
  const mask=O.mask(radius),accepted=mask.out.reduce((a,b)=>a+b,0),sign=accepted>N-accepted?-1:1,ix=mask.out.map((v,j)=>v===Number(sign>0)?j:-1).filter(j=>j>=0);
  let phase=0;
  const states=ss.map(st=>{
   const {P,o}=st,h=zero(P.D),q=L/P.M,a=o.rep%L,b=Math.floor(o.rep/L);
   for(const j of ix){const k=mod(a*(j%L)+b*Math.floor(j/L),L);ok(k%q===0,"lag order");if(P.m===1)h[0]+=sign*(k/q===0?1:-1);else if(P.m===2){const x=k/q;if(x===0||x===2)h[0]+=sign*(x===0?1:-1)}else{const z=fold(k/q,P.M);if(z)h[z[0]]+=sign*z[1]}phase++}
   return {...st,h,card:ix.length};
  });
  const result=runEvent(states,L,SCALE*BigInt(N*N),accepted*N,true),archived=parent.rows.find(x=>x.id===`fixture-${i}-radius-${radius}`);
  equal(result.exact_box,archived.exact_box,"parent exact probability");ok(phase===archived.work.orbit.phase_visits,"phase visits");
  toy.push({fixture:i,L,radius,phase_visits:phase,accepted,smaller_mask_cells:ix.length,...result});
 }
}
const synthetic=[];
for(let m=3;m<=13;m++){
 const P=getPlan(m),R=P.R;
 for(const family of ["singleton","sparse","quarter","dense","uniform","half_paired","near_uniform"]){
  let seed=(340517+m*911+family.length*173)>>>0;const rng=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const w=zero(R),order=Array.from({length:R},(_,i)=>i);for(let i=R-1;i>0;i--){const j=rng()%(i+1);[order[i],order[j]]=[order[j],order[i]]}
  if(family==="uniform")w.fill(7);
  else if(family==="near_uniform"){w.fill(31);for(const i of order.slice(0,Math.max(1,R/16)))w[i]+=1}
  else if(family==="half_paired"){for(let i=0;i<R/2;i++)w[i]=w[i+R/2]=1+rng()%31}
  else{const k=family==="singleton"?1:family==="sparse"?Math.max(1,Math.floor(R/16)):family==="quarter"?Math.max(1,Math.floor(R/4)):R;for(const i of order.slice(0,k))w[i]=1+rng()%31}
  const st=build(P,w),queries=[];
  for(let q=0;q<2;q++){
   const h=Array.from({length:P.D},()=>Number(rng()%63)-31),card=h.reduce((s,a)=>s+Math.abs(a),0),denominator=SCALE*BigInt(Math.max(1,card*st.prep.dc));
   const r=runEvent([{...st,h,card}],P.M,denominator,0,false),c=canonical(P,w,h);
   equal(rootBox(c,getRoots(P.M).B).map(String),r.exact_box,"synthetic canonical");queries.push(r);
  }
  synthetic.push({m,order:P.M,family,occupied:st.prep.direct.length,weight:st.prep.dc,etas:P.shells.map(sh=>({s:sh.s,d:sh.d,eta:st.etas.get(sh.s)})),build:{direct:st.prep.directWork,folded:st.prep.foldWork,screen:st.screenBuild},queries});
 }
}
const keys=["direct","exact","pre","post"],sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0);
function summarize(rows){return {events:rows.length,shells:sum(rows,r=>r.shells),weight_zero_shells:sum(rows,r=>r.weight_zero_shells),methods:Object.fromEntries(keys.map(k=>[k,{passes:rows.filter(r=>r.methods[k].radius<=.005).length,evaluated:sum(rows,r=>r.methods[k].evaluated_shells),positive_skips:sum(rows,r=>r.methods[k].positive_skips),exact_zero_skips:sum(rows,r=>r.methods[k].exact_zero_skips),max_radius:Math.max(...rows.map(r=>r.methods[k].radius)),multiplications:sum(rows,r=>r.methods[k].work.muls)}]))}}
function scoresFor(queries,b,heavy){const r={};for(const k of keys)r[k]=sum(queries,q=>cost(q.methods[k].work,heavy))+cost(k==="direct"?b.direct:b.folded,heavy)+(k==="pre"||k==="post"?cost(b.screen,heavy):0);ok(Object.values(r).every(Number.isSafeInteger),"finite integer work score");return r}
const toyScores=[1,4,16].map(heavy=>{const byFixture=builds.map(b=>scoresFor(toy.filter(r=>r.fixture===b.fixture),b,heavy));return {heavy,total:Object.fromEntries(keys.map(k=>[k,sum(byFixture,r=>r[k])])),wins:Object.fromEntries(keys.map(k=>[k,byFixture.filter(r=>r[k]===Math.min(...keys.map(j=>r[j]))).length])),strict_screen_wins:byFixture.filter(r=>Math.min(r.pre,r.post)<Math.min(r.direct,r.exact)).length}});
for(const s of synthetic)s.scores=[1,4,16].map(heavy=>({heavy,values:scoresFor(s.queries,s.build,heavy)}));
const synthScores=[1,4,16].map(heavy=>{const rs=synthetic.map(s=>s.scores.find(r=>r.heavy===heavy).values);return {heavy,total:Object.fromEntries(keys.map(k=>[k,sum(rs,r=>r[k])])),strict_screen_wins:rs.filter(r=>Math.min(r.pre,r.post)<Math.min(r.direct,r.exact)).length}});
return {scope:"DIRECTED_TOY_AND_SYNTHETIC_GALOIS_SYMMETRY_SHELL_SCREENING",parent:"0fc7d55848c255e402f6c463843c5972f0e6d4c6",qpu_seconds:0,budget:"denominator/201",toy_summary:summarize(toy),toy_scores:toyScores,synthetic_summary:summarize(synthetic.flatMap(s=>s.queries)),synthetic_scores:synthScores,toy,builds,synthetic};
}
return experiment(fixtures,parent);
}
return experimentOuter(fixtures,parent);
}
const fixtures=JSON.parse(readFileSync(new URL('../binary_sampling_results.json',import.meta.url),'utf8'));
const parent=JSON.parse(readFileSync(new URL('../ix32_joint_orbits/results.json',import.meta.url),'utf8'));
console.log(JSON.stringify(run(fixtures,parent),null,2));
