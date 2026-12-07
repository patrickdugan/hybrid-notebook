import {readFileSync} from 'node:fs';
function audit(fixtures,reference){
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
const rows=[];let maxWidth=0, maxFFT=0, directTotal=0,eventTotal=0, partialTotal=0;
ok(fixtures.cases.length===30&&reference.binary.length===30,"fixture size");
for(let i=0;i<fixtures.cases.length;i++){
 const row=fixtures.cases[i],L=1<<row.register_bits_each,N=L*L,d=L/2,B=roots(L),D=SCALE*BigInt(N*N),O=oracle(row,L),F=ringFFT2(O.lag,L);
 const directWork=F.coefficient_ops;let directSum=0,eventWork=0,partialWork=0;
 let norm=Array(d).fill(0);for(const p of F.A)norm=add(norm,p);ok(norm[0]===N*N&&norm.slice(1).every(x=>x===0),"normalized exact law");
 // Group inverse lags, including the four self-inverse elements.
 const pairs=[];for(let j=1;j<N;j++){const k=mod(-(j%L),L)+L*mod(-Math.floor(j/L),L);ok(O.lag[j]===O.lag[k],"lag symmetry");if(j<=k&&O.lag[j])pairs.push({j,k,w:O.lag[j]*(j===k?1:2)})}
 for(const radius of [0,1]){
   const M=O.mask(radius),accepted=M.out.reduce((a,b)=>a+b,0),E=ringFFT2(M.out,L), ref=reference.binary[i].events.find(e=>e.radius===radius&&e.event==="verified");ok(accepted===ref.accepted,"public decoder mask count");
   let viaLaw=Array(d).fill(0);for(let k=0;k<N;k++)if(M.out[k])viaLaw=add(viaLaw,F.A[k]);
   let viaEvent=Array(d).fill(0);for(let j=0;j<N;j++)if(O.lag[j])viaEvent=add(viaEvent,E.A[j].map(x=>x*O.lag[j]));
   ok(eq(viaLaw,viaEvent),"exact spectral contraction");
   const exact=clipped(...rootBox(real(viaLaw,L),B),D);
   ok(exact[0]<=exact[1]&&overlap(exact,D,ref.reference_mass),"archived directed reference");
   const width=Number(exact[1]-exact[0])/Number(D);maxWidth=Math.max(maxWidth,width);
   ok((exact[1]-exact[0])*100n<=D,"radius 0.005");
   const terms=pairs.map(({j,k,w})=>{const a=real(E.A[j],L),b=real(E.A[k],L);ok(eq(a,b),"real inverse spectral symmetry");const c=a.map(x=>x*w),[lo,hi]=rootBox(c,B);return {j,w,c,lo,hi,mag:max(abs(lo),abs(hi))}});
   let z=Array(L/4).fill(0);z[0]=accepted*N;for(const t of terms)z=add(z,t.c);ok(eq(z,real(viaLaw,L)),"paired real contraction");
   const generic=BigInt(Math.min(accepted,N-accepted))*SCALE;
   function trunc(ordered,conditioned){let remaining=ordered.reduce((s,t)=>s+(conditioned?t.mag:BigInt(t.w)*generic),0n),lo=BigInt(accepted*N)*SCALE,hi=lo,box=clipped(lo-remaining,hi+remaining,D),k=0;for(;k<ordered.length&&(box[1]-box[0])*100n>D;k++){const t=ordered[k];remaining-=conditioned?t.mag:BigInt(t.w)*generic;lo+=t.lo;hi+=t.hi;box=clipped(lo-remaining,hi+remaining,D);ok(box[0]<=box[1],"partial box");ok(box[0]<=exact[0]&&box[1]>=exact[1],"partial contains entire exact interval")}ok((box[1]-box[0])*100n<=D,"partial target");return {terms:k,tail_bound_numerator:String(remaining),box:box.map(String),radius:Number(box[1]-box[0])/(2*Number(D))}}
   const byLag=[...terms].sort((a,b)=>b.w-a.w||a.j-b.j),byEvent=[...terms].sort((a,b)=>a.mag>b.mag?-1:a.mag<b.mag?1:a.j-b.j);
   const genericCut=trunc(byLag,false),eventCut=trunc(byEvent,true), eventZero=terms.filter(t=>t.c.every(x=>x===0)).length;
   // Independent direct sparse and online partial kernels. Only the public
   // mask, paired lag weights, and complement cardinality enter these paths.
   const useComplement=accepted>N-accepted,ix=M.out.map((v,k)=>v!==Number(useComplement)?k:-1).filter(k=>k>=0);
   const onlineOrder=[...pairs].sort((a,b)=>b.w-a.w||a.j-b.j);
   function sparse(partial){
     let remaining=onlineOrder.reduce((s,t)=>s+BigInt(t.w)*generic,0n);
     let coefficient=Array(L/4).fill(0);coefficient[0]=accepted*N;
     let lo=BigInt(accepted*N)*SCALE,hi=lo,k=0,visits=0,rootProducts=0;
     let box=clipped(lo-remaining,hi+remaining,D);
     for(;k<onlineOrder.length;k++){
       if(partial&&(box[1]-box[0])*100n<=D)break;
       const t=onlineOrder[k],hist=Array(d).fill(0),a=t.j%L,b=Math.floor(t.j/L);
       for(const cell of ix){
         const j=mod(a*(cell%L)+b*Math.floor(cell/L),L);
         hist[j%d]+=(j>=d?-1:1)*(useComplement?-1:1);
         visits++;
       }
       const z=real(hist,L).map(x=>x*t.w);
       coefficient=add(coefficient,z);
       const [l,h]=rootBox(z,B);rootProducts+=2*z.length;
       remaining-=BigInt(t.w)*generic;lo+=l;hi+=h;
       box=clipped(lo-remaining,hi+remaining,D);
     }
     ok(box[0]<=exact[0]&&box[1]>=exact[1],"online sparse interval");
     return {k,visits,rootProducts,coefficient,box};
   }
   const online=sparse(true),fullSparse=sparse(false),partialVisits=online.visits;
   ok(online.k===genericCut.terms&&eq(online.box.map(String),genericCut.box),"independent online cutoff replay");
   ok(eq(fullSparse.coefficient,real(viaLaw,L)),"independent sparse exact contraction");
   const directRead=accepted*d, eCost=E.coefficient_ops+O.lag.filter(x=>x!==0).length*2*d, partialCost=partialVisits;directSum+=directRead;eventWork+=eCost;partialWork+=partialCost;
   rows.push({order:row.group_order,bits:row.register_bits_each,fixture_index:i,radius,accepted,paired_nonzero_lags:terms.length,exact_zero_event_terms:eventZero,probability_interval_numerators:exact.map(String),denominator:String(D),probability_radius:width/2,old_angular_pass:ref.intervals.angular.passes,generic_cut:genericCut,event_conditioned_cut:eventCut,cost:{mask_candidate_checks:M.checks,mask_coordinate_visits:N,shared_oracle_group_adds:O.oracle_group_adds,shared_fibre_pair_visits:O.pair,direct_law_fft_coefficient_ops_shared:directWork,direct_event_sum_coefficient_ops:directRead,event_fft_coefficient_ops:E.coefficient_ops,event_contraction_coefficient_ops:eCost-E.coefficient_ops,partial_direct_phase_visits:partialVisits,full_sparse_phase_visits:fullSparse.visits,partial_root_products:online.rootProducts,full_sparse_root_products:fullSparse.rootProducts,partial_kernel_scan_cells:ix.length,partial_sort_items:terms.length,event_spectral_sort_items:terms.length}});
 }
 directTotal+=directWork+directSum;eventTotal+=eventWork;partialTotal+=partialWork;maxFFT=Math.max(maxFFT,directWork);
}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return (s[(s.length-1)>>1]+s[s.length>>1])/2};
return {scope:"EXHAUSTIVE_TOY_PUBLIC_FIBRES_EXACT_CYCLOTOMIC_EVENT_CONTRACTION",source_pin:"1436e0d69a82e511a30a19218bb150082e5d98d9",qpu_seconds:0,cases:30,events:rows.length,exact_passes:rows.length,old_angular_passes:rows.filter(x=>x.old_angular_pass).length,max_exact_interval_width:maxWidth,exact_zero_terms:rows.reduce((s,x)=>s+x.exact_zero_event_terms,0),paired_nonzero_terms:rows.reduce((s,x)=>s+x.paired_nonzero_lags,0),generic_cut_median_fraction:med(rows.map(x=>x.generic_cut.terms/x.paired_nonzero_lags)),conditioned_cut_median_fraction:med(rows.map(x=>x.event_conditioned_cut.terms/x.paired_nonzero_lags)),generic_cut_total_terms:rows.reduce((s,x)=>s+x.generic_cut.terms,0),conditioned_cut_total_terms:rows.reduce((s,x)=>s+x.event_conditioned_cut.terms,0),total_direct_fft_and_event_coefficient_ops:directTotal,total_event_fft_and_contraction_coefficient_ops:eventTotal,total_partial_direct_phase_visits:partialTotal,total_full_sparse_phase_visits:rows.reduce((s,x)=>s+x.cost.full_sparse_phase_visits,0),full_sparse_exact_matches:rows.length,online_generic_cut_matches:rows.length,scope_cost:"Distinct primitive counts, no bit-complexity or end-to-end runtime claim. Event-conditioned ranking computes the full spectrum. Public group lookup table, exhaustive masks and fibre pairs are shared and charged separately.",rows};
}
const parent=JSON.parse(readFileSync(new URL('../binary_sampling_results.json',import.meta.url),'utf8'));
const reference=JSON.parse(readFileSync(new URL('../ix28_certified_hadamard/receipts/transfer.json',import.meta.url),'utf8'));
console.log(JSON.stringify(audit(parent,reference),null,2));
