"use strict";
// Exact obstructions to constant-width, homogeneous cycle normalization.
// Includes arbitrary global linear reweighting of the homogeneous products.
function preflight(make){
 const must=(x,s)=>{if(!x)throw Error(s);};
 const abs=x=>x<0n?-x:x;
 function gcd(a,b){a=abs(a);b=abs(b);while(b){[a,b]=[b,a%b];}return a;}
 function Q(n,d=1n){n=BigInt(n);d=BigInt(d);must(d!==0n,"denominator");if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return [n/g,d/g];}
 const plus=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),neg=a=>[-a[0],a[1]],sub=(a,b)=>plus(a,neg(b)),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]),div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]);
 const show=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
 const zero=Q(0),one=Q(1),half=Q(1,2);
 function elementary(p,m){const e=[one];for(let k=1;k<=m;k++){let z=zero;for(let j=1;j<=k;j++)z=plus(z,mul(j%2?p[j]:neg(p[j]),e[k-j]));e.push(div(z,Q(k)));}return e;}
 function complete(p,m){const h=[one];for(let k=1;k<=m;k++){let z=zero;for(let j=1;j<=k;j++)z=plus(z,mul(p[j],h[k-j]));h.push(div(z,Q(k)));}return h;}
 function det(A){A=A.map(r=>r.slice());let d=one;
   for(let i=0;i<A.length;i++){let j=i;while(j<A.length&&A[j][i][0]===0n)j++;if(j===A.length)return zero;
     if(j!==i){[A[i],A[j]]=[A[j],A[i]];d=neg(d);}const pivot=A[i][i];d=mul(d,pivot);
     for(let k=i+1;k<A.length;k++){const x=div(A[k][i],pivot);for(let l=i;l<A.length;l++)A[k][l]=sub(A[k][l],mul(x,A[i][l]));}
   }return d;
 }
 function matmul(A,B){return A.map((r,i)=>r.map((_,j)=>r.reduce((z,a,k)=>z+a*B[k][j],0n)));}
 function tracePowers(A,n){let M=A;const p=[0n];for(let i=1;i<=n;i++){p.push(M.reduce((s,r,k)=>s+r[k],0n));M=matmul(M,A);}return p;}
 let state=0x93f2ab51;
 function next(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state;}
 function mat(d){return Array.from({length:d},()=>Array.from({length:d},()=>BigInt(next()%9-4)));}
 const ordinary=[],supertrace=[];
 for(let d=1;d<=8;d++){
   const m=d+1;let trials=0;
   for(let i=0;i<24;i++){const p=tracePowers(matmul(mat(d),mat(d)),m).map(v=>Q(v));must(elementary(p,m)[m][0]===0n,"Newton relation");trials++;}
   const e=elementary(Array(m+1).fill(half),m)[m];must(e[0]!==0n,"fractional specialization");
   ordinary.push({dimension:d,half_cycle_degree:m,min_pairs:2*m,min_wires:4*m,integer_matrix_controls:trials,specialized_relation:show(e)});
 }
 for(let a=0;a<=4;a++)for(let b=0;b<=4;b++){
   if(a+b===0)continue;
   const s=Math.max(0,b+1-a),m=(a+1)*(s+a),top=s+2*a;
   let trials=0;
   for(let i=0;i<12;i++){
     const u=tracePowers(matmul(mat(a),mat(a)),top),v=tracePowers(matmul(mat(b),mat(b)),top);
     const h=complete(u.map((x,j)=>Q(x-v[j])),top);
     const M=Array.from({length:a+1},(_,i)=>Array.from({length:a+1},(_,j)=>h[s+i+j]));
     must(det(M)[0]===0n,"virtual Hankel relation");trials++;
   }
   const h=complete(Array(top+1).fill(half),top);
   const z=det(Array.from({length:a+1},(_,i)=>Array.from({length:a+1},(_,j)=>h[s+i+j])));
   must(z[0]>0n,"fractional Hankel determinant");
   supertrace.push({positive:a,negative:b,shift:s,half_cycle_degree:m,min_pairs:2*m,min_wires:4*m,integer_matrix_controls:trials,specialized_relation:show(z)});
 }
 // Construct permutations with any partition of m into alternating
 // cycles of 2r input pairs. Canonical color starts straight at min.
 function* partitions(n,min=1){if(n===0){yield [];return;}for(let j=min;j<=n;j++)for(const r of partitions(n-j,j))yield [j,...r];}
 function alternating(parts){
   const h=2*parts.reduce((s,x)=>s+x,0),p=Array(2*h),a=Array(h);let base=0;
   for(const r of parts){const L=2*r;
     for(let i=0;i<L;i++){
       const v=base+i,b=i%2,prev=base+(i+L-1)%L;a[v]=b;
       p[2*v+b]=2*v;p[2*v+1-b]=2*prev+1;
     }base+=L;
   }return {p,a};
 }
 let alternates=0;
 // make() accepts power-of-two network sizes; check every partition of
 // m=1,2,4,8,16,32 where the full recursive network exists.
 const alternatingCases=[];
 for(const m of [1,2,4,8,16,32]){
   let count=0;for(const parts of partitions(m)){
     const {p,a}=alternating(parts),c=make(p),sizes={};
     must(c.a.every((x,i)=>x===a[i]),"alternating orientation");
     for(const [r] of c.labels)sizes[r]=(sizes[r]||0)+1;
     must(JSON.stringify(Object.values(sizes).sort((a,b)=>a-b))===JSON.stringify(parts.map(x=>2*x)),"cycle type");
     count++;alternates++;
   }alternatingCases.push({m,wires:4*m,partitions:count});
 }
 // A separate, stronger-in-a-different-direction obstruction: arbitrary
 // global weights on both outer switch masks, possibly conditioned on
 // cycle parity, cannot normalize. Audit the exact incidence counts.
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 function cyc(P,Q){const h=P.length,inv=Array(h),seen=Array(h).fill(false);Q.forEach((x,i)=>inv[x]=i);let c=0;
   for(let i=0;i<h;i++)if(!seen[i]){c++;let j=i;do{seen[j]=true;j=inv[P[j]];}while(!seen[j]);}return c;}
 function outer(h){
   const ps=[...perms(h)],B=2**h,perMask=Array.from({length:B*B},()=>Array(h+1).fill(0)),map=new Map();
   let configs=0;
   for(const P of ps)for(const Q of ps){const c=cyc(P,Q);
     for(let a=0;a<B;a++)for(let b=0;b<B;b++){
       const p=Array(2*h);
       for(let i=0;i<h;i++){const v=(a>>i)&1,t=P[i],u=Q[i];p[2*i+v]=2*t+((b>>t)&1);p[2*i+1-v]=2*u+1-((b>>u)&1);}
       const key=p.join(","),z=map.get(key);
       if(z){must(z.c===c,"cycle count invariant");z.n++;}else map.set(key,{c,n:1});
       perMask[a*B+b][c]++;configs++;
     }
   }
   const counts=Array(h+1).fill(0);
   for(const z of map.values()){must(z.n===2**z.c,"orientation multiplicity");counts[z.c]++;}
   const rows=[];
   for(let c=1;c<=h;c++){const v=perMask[0][c];must(v>0&&perMask.every(x=>x[c]===v),"uniform mask incidence");must(counts[c]===v*2**(2*h-c),"mask incidence ratio");
     rows.push({cycles:c,permutations:counts[c],per_mask_incidence:v,required_sum_of_mask_weights:2**(2*h-c),cycle_parity:c%2});}
   return {h,configs,permutations:map.size,rows};
 }
 const outerCases=[outer(2),outer(3),outer(4)];
 return {status:"CYCLE_NORMALIZATION_OBSTRUCTION_PASS",ordinary,supertrace,alternating_partition_cases:alternatingCases,alternating_partitions_verified:alternates,
   outer_switch_incidence:outerCases,scope:"Obstruction only for homogeneous cycle trace products with a permutation-independent linear functional, or arbitrary outer-mask weights conditioned on insufficient cycle statistics. Not a general Boolean/tensor gate lower bound."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(preflight(require("./preflight.js").make),null,2));
