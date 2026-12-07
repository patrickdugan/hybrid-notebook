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
 const rows=[],controls=[],builds=[];
 const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return a};
 function fold(k,L){k=mod(k,L);if(k>L/2)k=L-k;if(k===L/4)return null;return k>L/4?[L/2-k,-1]:[k,1]}
 function hist(ix,h,L,sign,work){
  const z=Array(L/4).fill(0),a=h%L,b=Math.floor(h/L);
  for(const k of ix){const r=fold(a*(k%L)+b*Math.floor(k/L),L);work.phase_visits++;if(r){z[r[0]]+=sign*r[1];work.histogram_updates++}}
  return z;
 }
 const inv=(j,L)=>mod(-(j%L),L)+L*mod(-Math.floor(j/L),L);
 const canonical=(j,L)=>Math.min(j,inv(j,L));
 function orbitBuild(O,L){
  const work={lag_scan:L*L-1,unit_probes:0,member_lookups:0,action_entries:0,matrix_updates:0,matrix_entries_scanned:0};
  const pairs=new Map();
  for(let j=1;j<L*L;j++){const k=inv(j,L);ok(O.lag[j]===O.lag[k],"inverse lag weight");if(j<=k&&O.lag[j])pairs.set(j,O.lag[j]*(j===k?1:2))}
  const seen=new Set(),orbits=[];
  for(const rep of pairs.keys()){
   if(seen.has(rep))continue;
   const a=rep%L,b=Math.floor(rep/L),q=gcd(gcd(a,b),L),m=L/q;
   const members=new Map();
   for(let t=1;t<m;t+=2){
    work.unit_probes++;
    const j=canonical(mod(t*a,L)+L*mod(t*b,L),L);
    work.member_lookups++;
    if(pairs.has(j)&&!members.has(j)){ok(!seen.has(j),"disjoint orbit");members.set(j,{j,t,w:pairs.get(j)})}
   }
   ok(members.has(rep),"missing representative");
   for(const j of members.keys())seen.add(j);
   const cols=[];for(let j=0;j<L/4;j+=q)cols.push(j);
   const matrix=new Map(),actions=[];
   for(const member of members.values()){
    for(const k of cols){
     const r=fold(member.t*k,L);ok(r!==null,"unit preserves nonzero real basis");
     const [dest,sgn]=r,w=member.w*sgn,idx=k*(L/4)+dest;
     matrix.set(idx,(matrix.get(idx)||0)+w);
     actions.push({src:k,dest,w});work.action_entries++;work.matrix_updates++;
    }
   }
   const entries=[];
   for(const [i,w] of matrix){
    work.matrix_entries_scanned++;
    if(w)entries.push({src:Math.floor(i/(L/4)),dest:i%(L/4),w});
   }
   orbits.push({rep,order:m,q,members:[...members.values()],cols,actions,entries,cancelled_entries:matrix.size-entries.length});
  }
  ok(seen.size===pairs.size,"orbit partition incomplete");
  return {pairs:[...pairs].map(([j,w])=>({j,w})),orbits,work};
 }
 function construction(b,merged){
  const w=b.work;
  return w.unit_probes+w.member_lookups+w.action_entries+(merged?w.matrix_updates+w.matrix_entries_scanned:0);
 }
 function maskRun(id,kind,L,O,build,mask,expected){
  const N=L*L,D=SCALE*BigInt(N*N),B=roots(L),accepted=mask.reduce((s,x)=>s+x,0),complement=accepted>N-accepted,sign=complement?-1:1;
  const ix=mask.map((x,j)=>x!==Number(complement)?j:-1).filter(x=>x>=0);
  const mk=()=>({phase_visits:0,histogram_updates:0,coefficient_checks:0,weighted_updates:0,root_products:L/2});
  function start(){const z=Array(L/4).fill(0);z[0]=accepted*N;return z}
  const direct=start(),dw=mk(),fullH=new Map();
  for(const {j,w} of build.pairs){
   const z=hist(ix,j,L,sign,dw);fullH.set(j,z);
   for(let k=0;k<z.length;k++){
    dw.coefficient_checks++;
    if(z[k]){direct[k]+=w*z[k];dw.weighted_updates++}
   }
  }
  const orbit=start(),ow=mk(),matrix=start(),mw=mk();
  const checks={member_vectors:0,orbit_contributions:0,order_support:0};
  for(const g of build.orbits){
   const before=ow.histogram_updates,h=hist(ix,g.rep,L,sign,ow);
   mw.phase_visits+=ix.length;mw.histogram_updates+=ow.histogram_updates-before;
   for(let k=0;k<h.length;k++){ok(k%g.q===0||h[k]===0,"order support");checks.order_support++}
   const ref=Array(L/4).fill(0);
   for(const member of g.members){
    const z=Array(L/4).fill(0);
    for(const k of g.cols){const r=fold(member.t*k,L);z[r[0]]+=r[1]*h[k]}
    ok(eq(z,fullH.get(member.j)),"Galois member vector");checks.member_vectors++;
    for(let k=0;k<z.length;k++)ref[k]+=member.w*z[k];
   }
   function apply(entries,acc,w){
    const z=Array(L/4).fill(0);
    for(const a of entries){
     w.coefficient_checks++;
     if(h[a.src]){z[a.dest]+=a.w*h[a.src];w.weighted_updates++}
    }
    ok(eq(z,ref),"orbit contribution");
    for(let k=0;k<z.length;k++){acc[k]+=z[k];w.weighted_updates++}
   }
   apply(g.actions,orbit,ow);apply(g.entries,matrix,mw);checks.orbit_contributions++;
  }
  ok(eq(direct,orbit)&&eq(direct,matrix),"exact joint contraction");
  ok(direct.every(Number.isSafeInteger),"safe integers");
  const law=ringFFT2(O.lag,L).A;
  const fft=law.reduce((s,p,k)=>mask[k]?add(s,real(p,L)):s,Array(L/4).fill(0));
  ok(eq(fft,direct),"independent full law FFT");
  const box=clipped(...rootBox(direct,B),D);
  if(expected)ok(eq(box.map(String),expected.exact_box),"IX-31 exact interval");
  ok(box[0]<=box[1]&&(box[1]-box[0])*100n<=D,"target");
  const score=w=>w.phase_visits+w.histogram_updates+w.coefficient_checks+w.weighted_updates+w.root_products;
  const costs={direct:score(dw),orbit:score(ow),matrix:score(mw),orbit_standalone:score(ow)+construction(build,false),matrix_standalone:score(mw)+construction(build,true)};
  if(expected)ok(dw.phase_visits===expected.fullExact.work.direct_phase_visits,"matched phase visits");
  return {id,kind,L,accepted,smaller_mask_cells:ix.length,paired_lags:build.pairs.length,orbits:build.orbits.length,nontrivial_orbits:build.orbits.filter(x=>x.members.length>1).length,max_orbit_size:Math.max(0,...build.orbits.map(x=>x.members.length)),action_entries:build.orbits.reduce((s,g)=>s+g.actions.length,0),merged_entries:build.orbits.reduce((s,g)=>s+g.entries.length,0),cancelled_entries:build.orbits.reduce((s,g)=>s+g.cancelled_entries,0),exact_box:box.map(String),denominator:String(D),checks,work:{direct:dw,orbit:ow,matrix:mw},build_work:build.work,costs};
 }
 for(let i=0;i<fixtures.cases.length;i++){
  const row=fixtures.cases[i],L=1<<row.register_bits_each,O=oracle(row,L),build=orbitBuild(O,L);
  const pair=[];
  for(const radius of [0,1]){
   const id=`fixture-${i}-radius-${radius}`,expected=parent.rows.find(r=>r.id===id);
   ok(expected,"fixture");
   const r=maskRun(id,"frozen_toy",L,O,build,O.mask(radius).out,expected);
   rows.push(r);pair.push(r);
  }
  const direct=pair.reduce((s,x)=>s+x.costs.direct,0);
  const orbit=pair.reduce((s,x)=>s+x.costs.orbit,0)+construction(build,false);
  const matrix=pair.reduce((s,x)=>s+x.costs.matrix,0)+construction(build,true);
  builds.push({fixture_index:i,L,paired_lags:build.pairs.length,orbits:build.orbits.length,build_work:build.work,common_oracle_work:{fibre_pair_visits:O.pair,oracle_group_adds:O.oracle_group_adds},two_event_scores:{direct,orbit,matrix},orbit_sizes:build.orbits.map(x=>({rep:x.rep,order:x.order,members:x.members,cols:x.cols.length,action_entries:x.actions.length,merged_entries:x.entries.length,cancelled_entries:x.cancelled_entries}))});
 }
 const L=32,O=oracle(fixtures.cases.find(x=>x.group_order===19),L),build=orbitBuild(O,L);
 let seed=310517;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const geometry=[["rectangle",(u,v)=>u<8&&v<16],["checkerboard",(u,v)=>(u+v)%2===0],["repeated_rows",(u,v)=>u%4===v%4],["seeded_irregular",()=>random()<.25]];
 for(const [id,f] of geometry){
  const mask=Array.from({length:L*L},(_,i)=>Number(f(i%L,Math.floor(i/L))));
  controls.push(maskRun(id,"synthetic_geometry_control",L,O,build,mask,parent.controls.find(x=>x.id===id)));
 }
 const labels=[["injective",(u,v)=>u+16*v],["constant",()=>0],["parity",(u,v)=>(u+v)%2],["axis_stripe",(u,v)=>u%4]];
 for(const [id,label] of labels){
  const L=16,N=L*L,lag=Array(N).fill(0);
  for(let x=0;x<N;x++)for(let y=0;y<N;y++)if(label(x%L,Math.floor(x/L))===label(y%L,Math.floor(y/L)))lag[mod(x%L-y%L,L)+L*mod(Math.floor(x/L)-Math.floor(y/L),L)]++;
  const O={lag},b=orbitBuild(O,L),mask=Array.from({length:N},(_,i)=>Number((i%L)<5&&Math.floor(i/L)<9));
  controls.push(maskRun(id,"synthetic_fibre_control",L,O,b,mask,null));
 }
 const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0);
 function summarise(a){
  const scores={};for(const k of ["direct","orbit","matrix","orbit_standalone","matrix_standalone"])scores[k]=sum(a,r=>r.costs[k]);
  return {events:a.length,paired_lags:sum(a,r=>r.paired_lags),orbits:sum(a,r=>r.orbits),member_vector_checks:sum(a,r=>r.checks.member_vectors),orbit_contribution_checks:sum(a,r=>r.checks.orbit_contributions),action_entries:sum(a,r=>r.action_entries),merged_entries:sum(a,r=>r.merged_entries),cancelled_entries:sum(a,r=>r.cancelled_entries),phase_visits:{direct:sum(a,r=>r.work.direct.phase_visits),orbit:sum(a,r=>r.work.orbit.phase_visits),matrix:sum(a,r=>r.work.matrix.phase_visits)},scores,standalone_orbit_wins:a.filter(r=>r.costs.orbit_standalone<r.costs.direct).length,standalone_matrix_wins:a.filter(r=>r.costs.matrix_standalone<r.costs.direct).length,exact_passes:a.length};
 }
 const totals={};for(const k of ["direct","orbit","matrix"])totals[k]=sum(builds,r=>r.two_event_scores[k]);
 return {scope:"EXACT_TOY_CYCLOTOMIC_JOINT_GALOIS_ORBIT_CONTRACTION",parent:"eaeceb5685923f290ebc149fec4a6379fb04a791",qpu_seconds:0,summary:summarise(rows),control_summary:summarise(controls),two_event_shared:{fixtures:builds.length,orbit_wins:builds.filter(r=>r.two_event_scores.orbit<r.two_event_scores.direct).length,matrix_wins:builds.filter(r=>r.two_event_scores.matrix<r.two_event_scores.direct).length,totals},rows,controls,builds};
}
return study(fixtures,parent);
}
const fixtures=JSON.parse(readFileSync(new URL('../binary_sampling_results.json',import.meta.url),'utf8'));
const parent=JSON.parse(readFileSync(new URL('../ix31_separable_spectrum/results.json',import.meta.url),'utf8'));
console.log(JSON.stringify(run(fixtures,parent),null,2));
