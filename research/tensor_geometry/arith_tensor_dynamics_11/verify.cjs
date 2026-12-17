'use strict';
// ATD-11: exact signed cyclic Gram matrices and certified rank-repair injections.
// All moment and inertia arithmetic uses BigInt.
function main(prev){
 const S=BigInt(prev.scale),Q=10n**16n,U=S/Q;
 let checks=0;const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const abs=x=>x<0n?-x:x,max=(a,b)=>a>b?a:b;
 function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;}
 const lcm=(a,b)=>a/gcd(a,b)*b;
 const fl=(a,b)=>{if(b<=0n)throw Error('nonpositive denominator');return a>=0n?a/b:-((-a+b-1n)/b);};
 const ce=(a,b)=>-fl(-a,b);
 function F(a,b=1n){a=BigInt(a);b=BigInt(b);if(b<0n){a=-a;b=-b;}if(!b)throw Error('zero denominator');const g=gcd(a,b);return [a/g,b/g];}
 const add=(a,b)=>F(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
 const mul=(a,b)=>F(a[0]*b[0],a[1]*b[1]);
 const one=F(1),zero=F(0);
 const enclose=(a,scale=S)=>[fl(a[0]*scale,a[1]),ce(a[0]*scale,a[1])];
 const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const seq=(len,f)=>Array.from({length:len},(_,k)=>f(k));
 // cos(k theta) cosh(k log(p/q)) with exp(i theta)=(u+iv)/den.
 // The quartet uses positive real coefficients at four distinct complex frequencies.
 function quartet(len,u,v,den,p,q){
  [u,v,den,p,q]=[u,v,den,p,q].map(BigInt);
  ck(u*u+v*v===den*den&&v!==0n&&p>q&&q>0n,'rational unit phase and nonunit radius');
  let x=1n,y=0n,D=1n,P=1n,R=1n;
  return seq(len,k=>{
   const a=F(x*(P*P+R*R),2n*D*P*R);
   [x,y]=[u*x-v*y,v*x+u*y];D*=den;P*=p;R*=q;
   return a;
  });
 }
 function circle(len,u,v,den){
  [u,v,den]=[u,v,den].map(BigInt);
  ck(u*u+v*v===den*den,'unit circle');
  let x=1n,y=0n,D=1n;return seq(len,k=>{const a=F(x,D);[x,y]=[u*x-v*y,v*x+u*y];D*=den;return a;});
 }
 const len=193,A=quartet(len,3,4,5,129,128),B=quartet(len,5,12,13,65,64),C=circle(len,3,4,5);
 ck(eq(A[0],one)&&eq(B[0],one)&&eq(C[0],one),'normalized moments');
 // Exact inertia by congruence. Used on small, deliberately singular controls.
 // A nonzero offdiagonal with zero diagonal gives a nonzero pivot after e_i -> e_i+e_j.
 function congruence(M){
  let a=M.map(r=>r.slice()),pos=0,neg=0,zeroCount=0;
  while(a.length){
   let n=a.length,i=a.findIndex((r,k)=>r[k]!==0n);
   if(i<0){
    let found=null;for(let p=0;p<n&&!found;p++)for(let q=p+1;q<n;q++)if(a[p][q]){found=[p,q];break;}
    if(!found){zeroCount+=n;break;}
    const [p,q]=found;for(let k=0;k<n;k++)a[p][k]+=a[q][k];for(let k=0;k<n;k++)a[k][p]+=a[k][q];i=p;
   }
   if(i!==0){[a[0],a[i]]=[a[i],a[0]];for(const r of a)[r[0],r[i]]=[r[i],r[0]];}
   const p=a[0][0],sg=p>0n?1n:-1n;if(sg>0n)pos++;else neg++;
   a=a.slice(1).map((r,i)=>r.slice(1).map((x,j)=>abs(p)*x-sg*a[i+1][0]*a[0][j+1]));
   let g=0n;for(const r of a)for(const x of r)g=gcd(g,x);
   if(g>1n)a=a.map(r=>r.map(x=>x/g));
  }
  return [pos,neg,zeroCount];
 }
 function toyMoments(kind){
  return seq(len,k=>{
   let v=add(add(F(1,5),F(k%2?-1:1,7)),mul(F(2,3),C[k]));
   if(kind>=1)v=add(v,mul(F(kind===3?6:3,10),A[k]));
   if(kind===2)v=add(v,mul(F(1,9),B[k]));
   return v;
  });
 }
 const toys=[];
 for(const [name,kind,r,b] of [['positive',0,4,0],['one_quartet',1,8,2],['two_quartets',2,12,4],['doubled_quartet_weight',3,8,2]]){
  const v=toyMoments(kind),rows=[];
  for(const n of [2,4,6,8,12,16]){
   const d=v.slice(0,n).reduce((s,a)=>lcm(s,a[1]),1n),z=v.slice(0,n).map(a=>a[0]*(d/a[1]));
   const inertia=congruence(seq(n,i=>seq(n,j=>z[Math.abs(i-j)])));
   ck(inertia.reduce((a,x)=>a+x,0)===n&&inertia[1]<=b,'finite negative-index upper bound');
   if(n>=r)ck(inertia[0]===r-b&&inertia[1]===b&&inertia[2]===n-r,'Vandermonde inertia saturation');
   rows.push({n,inertia,scale_bits:d.toString(2).length});
  }
  toys.push({name,distinct_nodes:r,predicted_negative_index:b,rows});
 }
 ck(congruence([[0n,1n],[1n,0n]]).join()==='1,1,0','zero diagonal pivot');
 // Leading Bareiss determinants give exact inertia if all are nonzero.
 // Record signs of every determinant and the exact-division invariant.
 function bareissInertia(a){
  const n=a.length;let prev=1n,prevSign=1,negative=0,signs='',bits=0;
  for(let k=0;k<n;k++){
   let p=a[k][k];if(!p)return {resolved:false,pivot:k,signs};
   const sign=p>0n?1:-1;if(sign!==prevSign)negative++;
   signs+=sign>0?'+':'-';prevSign=sign;bits=Math.max(bits,abs(p).toString(2).length);
   if(k===n-1)return {resolved:true,negative,signs,max_pivot_bits:bits};
   for(let i=k+1;i<n;i++)for(let j=i;j<n;j++){
    const x=a[i][j]*p-a[i][k]*a[k][j];if(x%prev)throw Error('nonexact Bareiss division');a[i][j]=a[j][i]=x/prev;
   }prev=p;
  }
 }
 // Independent inertia cross-check on nonsingular integer matrices.
 for(const M of [[[3n,1n],[1n,2n]],[[1n,2n],[2n,1n]],[[-2n,1n],[1n,-3n]],[[2n,1n,3n],[1n,-1n,2n],[3n,2n,1n]]]){
  const x=bareissInertia(M.map(r=>r.slice()));ck(x.resolved&&x.negative===congruence(M)[1],'Bareiss/congruence parity');
 }
 ck(prev.schema==='ATD-09/v1'&&S===10n**32n&&prev.B.length===193,'pinned parent arithmetic sample contract');
 const base=prev.B.map(x=>x.map(BigInt));
 const arms=[
  {name:'base',a:0,b:0},
  {name:'one_1e-8',a:1,b:0},
  {name:'one_1e-6',a:100,b:0},
  {name:'one_1e-4',a:10000,b:0},
  {name:'one_1e-2',a:1000000,b:0},
  {name:'two_1e-4',a:10000,b:10000},
  {name:'two_1e-2',a:1000000,b:1000000},
  {name:'two_1e-1',a:10000000,b:10000000}
 ];
 const configs=[[17,2],[33,2],[65,2],[97,2],[65,1],[129,1]];
 function certify(v,n,stride){
  const centers=[],errors=[];
  for(let k=0;k<n;k++){
   const x=v[k*stride],lo=fl(x[0],U),hi=ce(x[1],U),m=fl(lo+hi,2n);
   centers.push(m);errors.push(max(m-lo,hi-m));
  }
  let row=0n;for(let i=0;i<n;i++){let z=0n;for(let j=0;j<n;j++)z+=errors[Math.abs(i-j)];row=max(row,z);}
  const mat=shift=>seq(n,i=>seq(n,j=>centers[Math.abs(i-j)]+(i===j?shift:0n)));
  // Weyl ordering: n_-(M+E I) <= n_-(exact) <= n_-(M-E I).
  const plus=bareissInertia(mat(row)),minus=bareissInertia(mat(-row));
  ck(plus.resolved&&minus.resolved,'nonzero shifted determinant pivots');
  ck(plus.negative<=minus.negative,'ordered inertia enclosure');
  return {n,stride,step_denominator:32,horizon_numerator:(n-1)*stride,row_error_units:row,negative_lower:plus.negative,negative_upper:minus.negative,exact:plus.negative===minus.negative,plus,minus};
 }
 const injected=[];
 for(const arm of arms){
  const v=base.map((x,k)=>{
   const a=add(mul(F(arm.a,100000000),A[k]),mul(F(arm.b,100000000),B[k])),e=enclose(a);
   return [x[0]+e[0],x[1]+e[1]];
  });
  const upper=2*((arm.a>0?1:0)+(arm.b>0?1:0)),rows=[];
  for(const [n,stride] of configs){
   const x=certify(v,n,stride);ck(x.negative_upper<=upper,'positive base plus finite quartet bound');rows.push(x);
  }
  if(arm.name==='base')ck(rows.every(r=>r.negative_upper===0),'all base sections PSD');
  injected.push({...arm,amplitude_denominator:100000000,predicted_max_negative:upper,rows});
 }
 // A discrete nontrivial rational-pencil audit of the local ATG derivative.
 // Small integral matrices only. Complete prime support of |det| recovered by trial division.
 function det(M){
  const n=M.length;if(!n)return 1n;const a=M.map(r=>r.slice());let prev=1n,sg=1n;
  for(let k=0;k<n-1;k++){let j=k;while(j<n&&a[j][k]===0n)j++;if(j===n)return 0n;
   if(j!==k){[a[j],a[k]]=[a[k],a[j]];sg=-sg;}
   const p=a[k][k];for(let i=k+1;i<n;i++)for(let l=k+1;l<n;l++){const x=a[i][l]*p-a[i][k]*a[k][l];if(x%prev)throw Error('pencil division');a[i][l]=x/prev;}
   for(let i=k+1;i<n;i++)a[i][k]=0n;prev=p;
  }return sg*a[n-1][n-1];
 }
 function factor(n){n=abs(n);const out=[];for(let p=2n;p*p<=n;p+=p===2n?1n:2n){let a=0;while(n%p===0n){a++;n/=p;}if(a)out.push([p,a]);}if(n>1n)out.push([n,1]);return out;}
 function subsets(n,k,s=0){if(!k)return [[]];let r=[];for(let j=s;j<=n-k;j++)for(const v of subsets(n,k-1,j+1))r.push([j,...v]);return r;}
 function smith(M){
  let prev=1n,out=[];
  for(let k=1;k<=M.length;k++){let g=0n;const subs=subsets(M.length,k);for(const i of subs)for(const j of subs)g=gcd(g,det(i.map(r=>j.map(s=>M[r][s]))));ck(g>0n&&g%prev===0n,'Smith divisor');out.push(g/prev);prev=g;}
  return out;
 }
 const pencils=[];
 for(const [name,M] of [['positive',[[3n,1n,0n],[1n,3n,1n],[0n,1n,3n]]],['two_negative',[[1n,2n,2n],[2n,1n,2n],[2n,2n,1n]]]]){
  const bound=M.reduce((s,r)=>max(s,r.reduce((t,x)=>t+abs(x),0n)),0n),rows=[];
  for(let k=bound+1n;k<=bound+BigInt(M.length)+1n;k++){
   const P=M.map((r,i)=>r.map((x,j)=>(i===j?k:0n)+x)),sm=smith(P),fac=sm.map(factor),value=fac.flat().reduce((s,[p,a])=>s*p**BigInt(a),1n);
   ck(value===det(P)&&value>0n,'local determinant pressure reconstruction');
   rows.push({k,smith:sm,finite_exponents:fac,recovered_positive_determinant:value});
  }
  const V=rows.map(({k})=>seq(M.length+1,j=>k**BigInt(j))),den=det(V);
  const coeff=seq(M.length+1,j=>{const n=det(V.map((r,i)=>r.map((x,k)=>j===k?rows[i].recovered_positive_determinant:x)));ck(n%den===0n,'integer polynomial coefficient');return n/den;});
  // x^d det(I+M/x)=det(xI+M); reversing coefficients gives det(I+zM).
  const fredholm=coeff.slice().reverse(),inertia=congruence(M);
  ck(fredholm[0]===1n&&fredholm.at(-1)===det(M),'Fredholm endpoints');
  ck(fredholm.every(x=>x>=0n)===(inertia[1]===0),'exterior coefficient positivity');
  pencils.push({name,inertia,rows,det_I_plus_zM_coefficients:fredholm});
 }
 return {schema:'ATD-11/v1',checks,scale:S,quantization_scale:Q,parent:'a81d8e3a48927b212376c0a5bcdfce8202f01797',quartets:[{phase:[3,4,5],radius:[129,128]},{phase:[5,12,13],radius:[65,64]}],toys,injected,pencils,scope:'Exact finite synthetic controls and interval-certified arithmetic-plus-synthetic inertia. Injections are fabricated off-line modes, never claims about zeta zeros. Pencils are small finite cyclic tensor controls.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){
 const fs=require('fs');process.stdout.write(serialize(main(JSON.parse(fs.readFileSync(process.argv[2]||__dirname+'/../arith_tensor_dynamics_09/receipt.json','utf8')))));
}
