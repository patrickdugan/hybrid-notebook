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

// Fixed top-down merge sort: the receipt counts comparisons, so the
// engine-dependent Array.sort implementation must not determine the count.
function stableMergeSort(xs,cmp){
 if(xs.length<=1)return xs.slice();
 const m=xs.length>>1,a=stableMergeSort(xs.slice(0,m),cmp),b=stableMergeSort(xs.slice(m),cmp),out=[];
 let i=0,j=0;
 while(i<a.length&&j<b.length)out.push(cmp(a[i],b[j])<=0?a[i++]:b[j++]);
 return out.concat(a.slice(i),b.slice(j));
}
function study(fixtures,parent){
const rows=[],controls=[];
const ceilDiv=(a,b)=>(a+b-1n)/b,ceilSqrt=n=>{const x=isqrt(n);return x+BigInt(x*x<n)},sum=a=>a.reduce((x,y)=>x+y,0n);
function poly(L,indices,freq){const d=L/2,p=Array(d).fill(0);for(const x of indices){const k=mod(x*freq,L);p[k%d]+=k>=d?-1:1}return p}
function rotate(p,k,L){const d=L/2,q=Array(d).fill(0);for(let i=0;i<d;i++){const j=mod(i+k,L);q[j%d]+=(j>=d?-1:1)*p[i]}return q}
function modulus(p,B,L){const [a,b]=rootBox(real(p,L),B),[c,d]=rootBox(real(rotate(p,-L/4,L),L),B);return ceilSqrt(max(abs(a),abs(b))**2n+max(abs(c),abs(d))**2n)}
function groups(mask,L,transpose){const map=new Map();for(let v=0;v<L;v++){const A=[];for(let u=0;u<L;u++)if(mask[transpose?u*L+v:v*L+u])A.push(u);if(!A.length)continue;const key=A.join(",");if(!map.has(key))map.set(key,{A,B:[]});map.get(key).B.push(v)}return [...map.values()]}
function tables(G,L,B){
 const cache=new Map(),half=L/2+1;
 const work={phase_visits:0,root_products:0,sqrt_calls:0,coefficients_stored:0,conjugate_coefficients:0,table_count:0};
 function get(A){
  const key=A.join(",");if(cache.has(key))return cache.get(key);
  const p=Array.from({length:half},(_,f)=>poly(L,A,f));
  const mag=p.map(q=>min(BigInt(A.length)*SCALE,modulus(q,B,L)));
  for(let f=half;f<L;f++){
    const q=p[L-f],z=Array(L/2).fill(0);
    for(let j=0;j<q.length;j++){const k=mod(-j,L);z[k%(L/2)]+=(k>=L/2?-1:1)*q[j]}
    p.push(z);mag.push(mag[L-f]);
  }
  work.phase_visits+=half*A.length;work.root_products+=half*L;work.sqrt_calls+=half;
  work.coefficients_stored+=L*L/2;work.conjugate_coefficients+=(L-half)*L/2;work.table_count++;
  const t={p,mag};cache.set(key,t);return t;
 }
 const first=G.map(g=>({...g,Ahat:get(g.A)}));const one={...work};
 const axis=Array.from({length:half},(_,a)=>sum(first.map(g=>BigInt(g.B.length)*g.Ahat.mag[a])));
 for(let f=half;f<L;f++)axis.push(axis[L-f]);
 const both=first.map(g=>({...g,Bhat:get(g.B)}));
 return {one,both,axis,work:{...work}};
}
function pairsFor(O,L){const a=[];for(let j=1;j<L*L;j++){const k=mod(-(j%L),L)+L*mod(-Math.floor(j/L),L);ok(O.lag[j]===O.lag[k],"lag symmetry");if(j<=k&&O.lag[j])a.push({j,w:O.lag[j]*(j===k?1:2)})}return a}
function phasePoly(ix,j,L,sign){const p=Array(L/2).fill(0),a=j%L,b=Math.floor(j/L);for(const k of ix){const q=mod(a*(k%L)+b*Math.floor(k/L),L);p[q%(L/2)]+=(q>=L/2?-1:1)*sign}return p}
function mulPoly(p,q,L,work){const d=L/2,r=Array(d).fill(0);for(let i=0;i<d;i++){work.group_coefficient_checks++;if(!p[i])continue;for(let j=0;j<d;j++){work.group_coefficient_checks++;if(!q[j])continue;const k=i+j;r[k%d]+=(k>=d?-1:1)*p[i]*q[j];work.group_products++}}return r}
function runMask(id,L,O,mask,expected,kind){
 const N=L*L,B=roots(L),D=SCALE*BigInt(N*N),accepted=mask.reduce((s,x)=>s+x,0),complement=accepted>N-accepted,sign=complement?-1:1,small=mask.map(x=>complement?1-x:x),ix=small.map((x,j)=>x?j:-1).filter(x=>x>=0),card=BigInt(ix.length)*SCALE;
 const pairs=pairsFor(O,L);const R=tables(groups(small,L,false),L,B),C=tables(groups(small,L,true),L,B);
 let exact=Array(L/4).fill(0);exact[0]=accepted*N;
 const records=pairs.map(t=>{const a=t.j%L,b=Math.floor(t.j/L),p=phasePoly(ix,t.j,L,sign),z=real(p,L).map(x=>x*t.w);exact=add(exact,z);
   function axis(G,a){return G.axis[a]}
   function grouped(G,a,b){return sum(G.both.map(g=>ceilDiv(g.Ahat.mag[a]*g.Bhat.mag[b],SCALE)))}
   const rowA=min(card,axis(R,a)),colA=min(card,axis(C,b)),rowG=min(card,grouped(R,a,b)),colG=min(card,grouped(C,b,a));
   const axisBound=min(rowA,colA),groupBound=min(axisBound,min(rowG,colG));
   const [lo,hi]=rootBox(real(p,L),B),actualReal=max(abs(lo),abs(hi)),actualMod=modulus(p,B,L);
   // Rounding may widen an exact algebraic value by a few integer units.
   ok(actualReal<=groupBound+BigInt(L*L),"real envelope control "+id);
   ok(actualMod<=groupBound+BigInt(L*L),"complex envelope control "+id);
   return {...t,p,z,axisBound,groupBound,rowA,colA,rowG,colG};
 });
 const exactBox=clipped(...rootBox(exact,B),D);
 if(expected){ok(D===BigInt(expected.denominator),"denominator");ok(eq(exactBox.map(String),expected.probability_interval_numerators),"parent exact interval "+id)}
 const exactByLaw=ringFFT2(O.lag,L).A.reduce((p,q,k)=>mask[k]?add(p,real(q,L)):p,Array(L/4).fill(0));ok(eq(exact,exactByLaw),"law transform agrees "+id);
 const picked=R.both.length<=C.both.length?R:C,transpose=picked===C;
 function evaluate(mode,groupEval,full=false){
   const key=mode==="generic"?null:mode==="axis"?"axisBound":"groupBound";const bound=t=>BigInt(t.w)*(key?t[key]:card);
   let comparisons=0;
   const sorted=stableMergeSort(records,(a,b)=>{comparisons++;const x=bound(a),y=bound(b);return x>y?-1:x<y?1:a.j-b.j});
   let tail=sum(sorted.map(bound)),lo=BigInt(accepted*N)*SCALE,hi=lo,k=0,box=clipped(lo-tail,hi+tail,D);
   const work={direct_phase_visits:0,group_products:0,group_coefficient_checks:0,group_accumulation_coefficients:0,root_products:0,sort_comparisons:comparisons,tail_updates:0};
   for(;k<sorted.length;k++){
     if(!full&&(box[1]-box[0])*100n<=D)break;
     const t=sorted[k];let p;
     if(groupEval){const a=transpose?Math.floor(t.j/L):t.j%L,b=transpose?t.j%L:Math.floor(t.j/L);p=Array(L/2).fill(0);for(const g of picked.both){const z=mulPoly(g.Ahat.p[a],g.Bhat.p[b],L,work);p=add(p,z);work.group_accumulation_coefficients+=p.length}p=p.map(x=>sign*x);ok(eq(p,t.p),"group product identity "+id)}
     else{p=phasePoly(ix,t.j,L,sign);work.direct_phase_visits+=ix.length}
     const z=real(p,L).map(x=>x*t.w);const [l,h]=rootBox(z,B);work.root_products+=2*z.length;lo+=l;hi+=h;tail-=bound(t);work.tail_updates++;box=clipped(lo-tail,hi+tail,D);
   }
   ok(box[0]<=box[1]&&(box[1]-box[0])*100n<=D,"target "+id);
   ok(box[0]<=exactBox[0]&&box[1]>=exactBox[1],"exact box enclosed "+id);
   return {terms:k,box:box.map(String),radius:Number(box[1]-box[0])/(2*Number(D)),work};
 }
 const full=evaluate("generic",false,true),generic=evaluate("generic",false),axis=evaluate("axis",false),grouped=evaluate("group",false),groupProduct=evaluate("group",true),fullGroup=evaluate("group",true,true);
 function fullOnce(groupEval){
  let acc=Array(L/4).fill(0);acc[0]=accepted*N;
  const work={direct_phase_visits:0,group_products:0,group_coefficient_checks:0,group_accumulation_coefficients:0,root_products:L/2,sort_comparisons:0,tail_updates:0,coefficient_accumulation:0};
  for(const t of records){
   let p;
   if(groupEval){const a=transpose?Math.floor(t.j/L):t.j%L,b=transpose?t.j%L:Math.floor(t.j/L);p=Array(L/2).fill(0);for(const g of picked.both){const z=mulPoly(g.Ahat.p[a],g.Bhat.p[b],L,work);p=add(p,z);work.group_accumulation_coefficients+=p.length}p=p.map(x=>sign*x);ok(eq(p,t.p),"full grouped identity")}
   else {p=phasePoly(ix,t.j,L,sign);work.direct_phase_visits+=ix.length}
   acc=add(acc,real(p,L).map(x=>x*t.w));work.coefficient_accumulation+=L/4;
  }
  ok(eq(acc,exact),"full once exact coefficients");
  return {terms:records.length,box:exactBox.map(String),radius:Number(exactBox[1]-exactBox[0])/(2*Number(D)),work};
 }
 const fullExact=fullOnce(false),fullGroupExact=fullOnce(true);
 if(expected){ok(full.work.direct_phase_visits===expected.cost.full_sparse_phase_visits,"matched full visits");ok(generic.work.direct_phase_visits===expected.cost.partial_direct_phase_visits,"matched generic visits");ok(generic.terms===expected.generic_cut.terms,"matched cutoff");}
 function build(mode){
  const r=mode==="axis"?R.one:R.work,c=mode==="axis"?C.one:C.work;
  const counts=Object.fromEntries(Object.keys(r).map(k=>[k,r[k]+c[k]]));
  const ng=R.both.length+C.both.length,axisTerms=(L/2+1)*ng,groupTerms=mode==="group"?records.length*ng:0;
  return {group_mask_cells:2*N,group_index_sets:ng,...counts,envelope_group_terms:axisTerms+groupTerms,envelope_bigint_products:axisTerms+groupTerms,envelope_ceil_divisions:groupTerms};
 }
 const axisBuild=build("axis"),groupBuild=build("group");
 const fullGroupBuild={group_mask_cells:2*N,group_index_sets:R.both.length+C.both.length,...picked.work,root_products:0,sqrt_calls:0,envelope_group_terms:0,envelope_bigint_products:0,envelope_ceil_divisions:0};
 const winners={axisRawPhaseVisits:axis.work.direct_phase_visits+axisBuild.phase_visits<full.work.direct_phase_visits,groupRawPhaseVisits:grouped.work.direct_phase_visits+groupBuild.phase_visits<full.work.direct_phase_visits};
 // All scores charge construction + event evaluation. Different primitive
 // types are also preserved separately; these weights are illustrative.
 const score=(v,b,heavy)=>v.work.direct_phase_visits+v.work.group_products+v.work.group_coefficient_checks+v.work.group_accumulation_coefficients+v.work.sort_comparisons+v.work.tail_updates+(v.work.coefficient_accumulation||0)+heavy*v.work.root_products+(b?b.group_mask_cells+b.phase_visits+b.conjugate_coefficients+b.coefficients_stored+b.envelope_group_terms+heavy*(b.root_products+b.sqrt_calls+b.envelope_bigint_products+b.envelope_ceil_divisions):0);
 const scores=[1,4,16].map(weight=>{const variants={fullExact:score(fullExact,null,weight),full:score(full,null,weight),generic:score(generic,null,weight),axis:score(axis,axisBuild,weight),grouped:score(grouped,groupBuild,weight),groupProduct:score(groupProduct,groupBuild,weight),fullGroup:score(fullGroup,groupBuild,weight),fullGroupExact:score(fullGroupExact,fullGroupBuild,weight)};return {weight,variants,winner:Object.keys(variants).sort((a,b)=>variants[a]-variants[b]||(a<b?-1:a>b?1:0))[0]}});
 const summed=field=>String(sum(records.map(t=>BigInt(t.w)*t[field])));
 return {id,kind,L,accepted,smaller_mask_cells:ix.length,paired_lags:records.length,groups:{rows:R.both.length,cols:C.both.length,chosen_product_orientation:transpose?"columns":"rows"},oracle_cost:{fibre_pair_visits:O.pair,oracle_group_adds:O.oracle_group_adds,mask_candidate_checks:expected?.cost?.mask_candidate_checks??0,mask_cells:N},full,fullExact,generic,axis,grouped,groupProduct,fullGroup,fullGroupExact,axisBuild,groupBuild,fullGroupBuild,raw_phase_visits_with_construction:{axis:axis.work.direct_phase_visits+axisBuild.phase_visits,grouped:grouped.work.direct_phase_visits+groupBuild.phase_visits},winners,scores,weighted_envelope_numerators:{generic:String(card*sum(records.map(t=>BigInt(t.w)))),axis:summed("axisBound"),grouped:summed("groupBound")},envelope_controls:records.length,exact_box:exactBox.map(String),denominator:String(D)};
}
for(let i=0;i<fixtures.cases.length;i++){const row=fixtures.cases[i],L=1<<row.register_bits_each,O=oracle(row,L);for(const radius of [0,1]){const mask=O.mask(radius);const e=parent.rows.find(x=>x.fixture_index===i&&x.radius===radius);rows.push(runMask(`fixture-${i}-radius-${radius}`,L,O,mask.out,e,"frozen_toy"));}}
const L=32,O=oracle(fixtures.cases.find(x=>x.group_order===19),L);
let seed=310517;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(const [name,f] of [["rectangle",(u,v)=>u<8&&v<16],["checkerboard",(u,v)=>(u+v)%2===0],["repeated_rows",(u,v)=>u%4===v%4],["seeded_irregular",()=>random()<.25]]){const mask=Array.from({length:L*L},(_,i)=>Number(f(i%L,Math.floor(i/L))));controls.push(runMask(name,L,O,mask,null,"synthetic_geometry_control"))}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return(s[(s.length-1)>>1]+s[s.length>>1])/2};
const summarise=rs=>({events:rs.length,paired_lags:rs.reduce((s,r)=>s+r.paired_lags,0),envelope_controls:rs.reduce((s,r)=>s+r.envelope_controls,0),methods:Object.fromEntries(["fullExact","full","generic","axis","grouped","groupProduct","fullGroup","fullGroupExact"].map(k=>[k,{passes:rs.filter(r=>r[k].radius<=.005+1e-14).length,retained_terms:rs.reduce((s,r)=>s+r[k].terms,0),median_fraction:med(rs.map(r=>r[k].terms/r.paired_lags)),direct_phase_visits:rs.reduce((s,r)=>s+r[k].work.direct_phase_visits,0),group_products:rs.reduce((s,r)=>s+r[k].work.group_products,0),group_coefficient_checks:rs.reduce((s,r)=>s+r[k].work.group_coefficient_checks,0)}])),construction:{axis_phase_visits:rs.reduce((s,r)=>s+r.axisBuild.phase_visits,0),grouped_phase_visits:rs.reduce((s,r)=>s+r.groupBuild.phase_visits,0),axis_total_phase_visits:rs.reduce((s,r)=>s+r.raw_phase_visits_with_construction.axis,0),grouped_total_phase_visits:rs.reduce((s,r)=>s+r.raw_phase_visits_with_construction.grouped,0),axis_raw_phase_wins:rs.filter(r=>r.winners.axisRawPhaseVisits).length,grouped_raw_phase_wins:rs.filter(r=>r.winners.groupRawPhaseVisits).length},score_winners:[1,4,16].map(weight=>({weight,counts:Object.fromEntries(["fullExact","full","generic","axis","grouped","groupProduct","fullGroup","fullGroupExact"].map(k=>[k,rs.filter(r=>r.scores.find(x=>x.weight===weight).winner===k).length])),total_scores:Object.fromEntries(["fullExact","full","generic","axis","grouped","groupProduct","fullGroup","fullGroupExact"].map(k=>[k,rs.reduce((s,r)=>s+r.scores.find(x=>x.weight===weight).variants[k],0)]))}))});
return {scope:"EXHAUSTIVE_TOY_SEPARABLE_EVENT_ENVELOPES_EXACT_INTEGER_INTERVALS",parent:"f09edab7766886343b9f0f35b686a6b8e80d2392",qpu_seconds:0,target_radius:"0.005",summary:summarise(rows),controls_summary:summarise(controls),rows,controls};
}
return study(fixtures,parent);
}
const fixtures=JSON.parse(readFileSync(new URL('../binary_sampling_results.json',import.meta.url),'utf8'));
const parent=JSON.parse(readFileSync(new URL('../ix30_event_spectrum/results.json',import.meta.url),'utf8'));
console.log(JSON.stringify(run(fixtures,parent),null,2));
