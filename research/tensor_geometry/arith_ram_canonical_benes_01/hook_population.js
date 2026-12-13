"use strict";
// Sharp state-width threshold via Schur difference alphabets.
// Tables are compiled by integral triangular elimination, never floats.
function must(x,s){if(!x)throw Error(s);}
const abs=x=>x<0n?-x:x;
function* parts(n,m=n){if(n===0){yield [];return;}for(let j=Math.min(n,m);j>=1;j--)for(const q of parts(n-j,j))yield [j,...q];}
function binom(n,k){let z=1n;for(let j=1;j<=k;j++)z=z*BigInt(n-j+1)/BigInt(j);return z;}
function factorial(n){let z=1n;for(let i=2;i<=n;i++)z*=BigInt(i);return z;}
function pop(n){let c=0;for(;n;n=Math.floor(n/2))c+=n%2;return c;}
function lex(a,b){for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;}
function sum(a){return a.reduce((x,y)=>x+y,0);}
function lead(p,a,b){return [...Array.from({length:a},(_,i)=>p[i]||0),...Array.from({length:b},(_,j)=>p.slice(a).filter(x=>x>j).length)];}
function hook(p,a,b){return (p[a]||0)<=b;}
function det(A){
 const n=A.length;if(!n)return 1n;A=A.map(x=>x.slice());let sign=1n,d=1n;
 for(let i=0;i<n-1;i++){let j=i;while(j<n&&A[j][i]===0n)j++;if(j===n)return 0n;
   if(j!==i){[A[j],A[i]]=[A[i],A[j]];sign=-sign;}const q=A[i][i];
   for(let k=i+1;k<n;k++)for(let l=i+1;l<n;l++){const x=A[k][l]*q-A[k][i]*A[i][l];must(x%d===0n,"Bareiss exact");A[k][l]=x/d;}
   for(let k=i+1;k<n;k++)A[k][i]=0n;d=q;
 }return sign*A[n-1][n-1];
}
function target(p){
 const h=sum(p),e=2*h-pop(h),D=1n<<BigInt(e);
 let n=D,d=1n;
 for(let i=0;i<p.length;i++)for(let j=0;j<p[i];j++){
   n*=BigInt(1+2*(j-i));d*=2n*BigInt(p[i]-j+p.slice(i+1).filter(x=>x>j).length);
 }
 must(n%d===0n,"dyadic hook content");
 const v=n/d,central=Array.from({length:2*h+1},(_,k)=>binom(2*k,k));
 const M=p.map((x,i)=>p.map((_,j)=>x+j-i<0?0n:central[x+j-i]));
 const t=det(M),shift=1n<<BigInt(pop(h));
 must(t%shift===0n&&t/shift===v,"Jacobi-Trudi crosscheck");
 return v;
}
// Coefficient of an ordered monomial in a signed power-sum product.
// Remaining capacities identify the recursion depth since parts > 0.
function powerCoef(p,e,a){
 const r=e.slice(),stride=[];let N=1;
 for(const x of e){stride.push(N);N*=x+1;}
 const memo=new Map();
 function rec(i,k){
   if(i===p.length)return k===0?1n:0n;
   if(memo.has(k))return memo.get(k);
   const v=p[i];let z=0n;
   for(let j=0;j<r.length;j++)if(r[j]>=v){r[j]-=v;const q=rec(i+1,k-v*stride[j]);r[j]+=v;z+=j<a?q:-q;}
   memo.set(k,z);return z;
 }
 return rec(0,N-1);
}
function tableauEngine(h){
 const shapes=Array.from({length:h+1},(_,i)=>[...parts(i)]),adj=new Map();
 function strip(p,q,vertical){
   const L=Math.max(p.length,q.length);
   for(let i=0;i<L;i++){
     const x=p[i]||0,y=q[i]||0;
     if(y<x)return false;
     if(vertical){if(y-x>1)return false;}else if(x<(q[i+1]||0))return false;
   }return true;
 }
 function edges(n,j,k,v){
   const key=[n,j,k,v?1:0].join();if(!adj.has(key)){
     const p=shapes[n][j],o=[];shapes[n+k].forEach((q,i)=>{if(strip(p,q,v))o.push(i);});adj.set(key,o);
   }return adj.get(key);
 }
 function coeffs(e,a){
   let m=new Map([[0,1n]]),n=0;
   for(let i=0;i<e.length;i++){
     const k=e[i];if(!k)continue;
     const z=new Map();for(const [j,c] of m)for(const q of edges(n,j,k,i>=a))z.set(q,(z.get(q)||0n)+c);
     m=z;n+=k;
   }
   const s=sum(e.slice(a))%2?-1n:1n;
   return shapes[h].map((_,i)=>s*(m.get(i)||0n));
 }
 return {shapes,coeffs};
}
function table(h,a,b){
 const d=a+b;must(h>0&&d>0,"dimensions");
 must(h<(a+1)*(b+1),"outside hook");
 const eng=tableauEngine(h),all=eng.shapes[h];
 must(all.every(p=>hook(p,a,b)),"hook coverage");
 const rows=all.map((p,i)=>({p,i,e:lead(p,a,b)})).sort((x,y)=>lex(x.e,y.e));
 const cols=rows.map(r=>eng.coeffs(r.e,a));
 const weights=[],E=2*h-pop(h);let zeros=0,upper=0,diag=0;
 for(let i=0;i<rows.length;i++){
   const r=rows[i],sgn=sum(r.e.slice(a))%2?-1n:1n;
   for(let j=i+1;j<rows.length;j++){must(cols[j][r.i]===0n,"leading monomial");upper++;}
   must(cols[i][r.i]===sgn,"unitriangular diagonal");diag++;
   let w=target(r.p);
   for(let j=0;j<i;j++)w-=cols[j][r.i]*weights[j];
   w*=sgn;weights.push(w);if(w===0n)zeros++;
 }
 let checked=0,coeffs=0;
 for(const p of all){
   let z=0n;
   for(let i=0;i<rows.length;i++){z+=weights[i]*powerCoef(p,rows[i].e,a);coeffs++;}
   must(z===1n<<BigInt(E-p.length),"power moment "+h+" "+p);checked++;
 }
 const max=weights.reduce((s,x)=>abs(x)>s?abs(x):s,0n);
 return {h,a,b,d,denominator_exponent:E,partitions:rows.length,nonzero:rows.length-zeros,diag,upper,moments:checked,power_coefficients_checked:coeffs,
   max_weight_bits:max.toString(2).length,max_weight:String(max),table:rows.map((x,i)=>({shape:x.p,hist:x.e,weight:String(weights[i])})).filter(x=>x.weight!=="0")};
}
function minimalBits(h){
 for(let w=0;;w++){
   const d=2**w,a=Math.ceil(d/2),b=Math.floor(d/2);
   if(h<(a+1)*(b+1))return {w,a,b,d};
 }
}
function minDimension(h){for(let d=1;;d++){const a=Math.ceil(d/2),b=Math.floor(d/2);if(h<(a+1)*(b+1))return {d,a,b};}}
function cycleType(P,Q){
 const h=P.length,inv=Array(h),seen=Array(h).fill(false),cycles=[];
 Q.forEach((x,i)=>inv[x]=i);
 for(let i=0;i<h;i++)if(!seen[i]){let j=i,c=[];do{seen[j]=true;c.push(j);j=inv[P[j]];}while(!seen[j]);cycles.push(c);}
 return cycles;
}
function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
const zero=d=>Array.from({length:d},()=>Array(d).fill(0n));
const madd=(A,B)=>A.map((r,i)=>r.map((x,j)=>x+B[i][j]));
const transpose=A=>A.map((r,i)=>r.map((_,j)=>A[j][i]));
const mult=(A,B)=>A.map((r,i)=>r.map((_,j)=>r.reduce((z,x,k)=>z+x*B[k][j],0n)));
const strace=(A,a)=>A.reduce((z,r,i)=>z+(i<a?r[i]:-r[i]),0n);
function symmAudit(h,a,b,seed){
 const d=a+b;let state=seed>>>0;
 function next(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state;}
 function mat(){return Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>(i<a)===(j<a)?BigInt(next()%7-3):0n));}
 const A=Array.from({length:h},()=>[mat(),mat()]),B=Array.from({length:h},()=>[mat(),mat()]);
 const ps=[...perms(h)],H=2**h,stats=new Map();
 let configs=0;
 // Actual nonhomogeneous local weights on every outer mask and child permutation.
 for(const P of ps)for(const Q of ps){
   const C=cycleType(P,Q),type=C.map(x=>x.length).sort((x,y)=>y-x),key=type.join(",");
   if(!stats.has(key))stats.set(key,{type,sum:0n,configs:0});
   const row=stats.get(key);
   for(let u=0;u<H;u++)for(let v=0;v<H;v++){
     let w=1n;
     for(const c of C){
       let M=null;for(const i of c){const q=P[i],X=mult(transpose(A[i][(u>>i)&1]),B[q][(v>>q)&1]);M=M===null?X:mult(M,X);}
       w*=strace(M,a);
     }row.sum+=w;row.configs++;configs++;
   }
 }
 // Pair relabel + pair flips, independently polarized on input/output.
 const SA=[],SB=[];
 for(let s=0;s<H;s++){let X=zero(d),Y=zero(d);for(let i=0;i<h;i++)if((s>>i)&1){X=madd(X,madd(...A[i]));Y=madd(Y,madd(...B[i]));}SA.push(X);SB.push(Y);}
 const denom=(1n<<BigInt(2*h))*factorial(h)**2n;
 const parity=s=>pop(s)%2?-1n:1n;
 for(const row of stats.values()){
   let val=0n;
   for(let s=0;s<H;s++)for(let t=0;t<H;t++){
     const M=mult(transpose(SA[s]),SB[t]),powers=[0n];let X=M;
     for(let j=1;j<=h;j++){powers.push(strace(X,a));X=mult(X,M);}
     let w=parity(s)*parity(t);for(const j of row.type)w*=powers[j];val+=w;
   }
   // Class cardinality = configs / 2^c, and homogeneous orientation mass is 2^c.
   const c=1n<<BigInt(row.type.length),num=val*c,N=BigInt(row.configs)/c;
   must(row.sum*denom===num*N,"nonhomogeneous polarization");
   row.average_num=String(row.sum);row.average_den=String(N);
 }
 return {h,a,b,seed,outer_configs:configs,classes:stats.size,rows:[...stats.values()].map(x=>({type:x.type,configs:x.configs,average_num:x.average_num,average_den:x.average_den}))};
}
function preflight(){
 const tables=[2,4,8,16].map(h=>{const {a,b}=minimalBits(h);return table(h,a,b);});
 // Independently audit ordinary threshold, balanced non-power-of-two sectors,
 // and smallest rectangular failures through degree 12.
 const thresholds=[];
 for(let a=0;a<=3;a++)for(let b=0;b<=3;b++){
   if(a+b===0)continue;
   const m=(a+1)*(b+1);
   if(m>12)continue;
   const p=Array(a+1).fill(b+1),engine=tableauEngine(m),i=engine.shapes[m].findIndex(q=>q.join()===p.join());
   let comps=0;
   function rec(k,left,e){if(k===a+b-1){const x=[...e,left];must(engine.coeffs(x,a)[i]===0n,"outside-hook rectangle");comps++;return;}for(let j=0;j<=left;j++)rec(k+1,left-j,[...e,j]);}
   rec(0,m,[]);
   const v=target(p);must(v!==0n,"fractional rectangle nonzero");
   const before=table(m-1,a,b);
   thresholds.push({a,b,first_failure:m,outside_hook_monomials_checked:comps,target_numerator:String(v),target_exponent:2*m-pop(m),preceding_degree_moments:before.moments});
 }
 const audits=[symmAudit(2,1,0,11),symmAudit(2,1,1,17),symmAudit(3,2,0,23),symmAudit(3,1,1,31),symmAudit(4,1,1,37)];
 const widths=[];for(let k=1;k<=13;k++){const h=2**k; widths.push({h,ordinary:h,ordinary_bits:k,min_signed:minDimension(h),binary_signed:minimalBits(h)});}
 return {status:"HOOK_THRESHOLD_PASS",tables,thresholds,symmetrization_audits:audits,widths,scope:"Exact finite algebra and vertex-dependent boundary symmetrization. Global population weight tables are explicit only through h=16; no efficient large-table evaluation or full RAM claim."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight,table,minimalBits,minDimension,parts,powerCoef,target};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(preflight(),null,2));
