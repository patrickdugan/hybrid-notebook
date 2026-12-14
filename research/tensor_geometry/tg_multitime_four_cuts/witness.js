"use strict";
// Standalone exact counterexample checker. Node >=18, no dependencies.
const assert=(x,m)=>{if(!x)throw Error(m)};
const min=Math.min,sum=x=>x.reduce((a,b)=>a+b,0);
const ACTIVE=[[0,1,2,3],[1,2,3,4,5,6],[2,3,5,6,7,8],[3,6,8,9]];
function labels(d){let a=[[]];for(const n of d)a=a.flatMap(x=>Array.from({length:n},(_,k)=>[...x,k]));return a}
function masks(n,k){assert(n<=10,"relation brute limit");const out=[];for(let m=0;m<2**n;m++){let z=m,p=0;while(z){z&=z-1;p++}if(p===k)out.push(m)}return out}
function separation(){
 const d=[3,2,2,1,1,1,2,1,2,3],caps=[8,4,4,8],counts=[];
 function rec(x,left){if(x.length===4){if(!left)counts.push(x);return}for(let n=0;n<=min(3,left);n++)rec([...x,n],left-n)}rec([],8);
 const M=masks(8,4),L=new Map(),R=new Map();
 for(const x of counts)for(const m of M){
  const l=[0,0,0,0],r=[0,0,0,0];
  for(let B=0;B<2;B++)for(let C=0;C<2;C++)for(let G=0;G<2;G++)if(m&(1<<(4*B+2*C+G)))l[2*C+G]+=x[2*B+C];
  for(let C=0;C<2;C++)for(let G=0;G<2;G++)for(let I=0;I<2;I++)if(m&(1<<(4*C+2*G+I)))r[2*C+G]+=x[2*G+I];
  L.set(l.join(','),{v:l,x,m});R.set(r.join(','),{v:r,x,m});
 }
 let best=0,witness=null;for(const l of L.values())for(const r of R.values()){
  const z=sum(l.v.map((v,k)=>v*r.v[k]));if(z>best){best=z;witness={l,r}}
 }
 assert(best===48,"coordinate optimum");
 const S=labels(d).filter(x=>x[0]<witness.l.x[2*x[1]+x[2]]&&x[9]<witness.r.x[2*x[6]+x[8]]&&(witness.l.m&(1<<(4*x[1]+2*x[2]+x[6])))&&(witness.r.m&(1<<(4*x[2]+2*x[6]+x[8]))));
 assert(S.length===48&&ACTIVE.every((A,j)=>new Set(S.map(x=>A.map(i=>x[i]).join(','))).size<=caps[j]),"coordinate witness support");
 // Entries below are [rational numerator, sqrt(2) numerator], denominator 4.
 const X=[2,3,0,3],Y=[2,0,3,3],A=X.flatMap(v=>[v,v]),B=Y.concat(Y);
 function make(diag,i,j){const z=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>[r===c?diag[r]:0,0]));z[i][j]=z[j][i]=[0,3];return z}
 const Z=make([0,6,3,12,0,0,12,12],1,2),W=make([0,0,3,12,6,0,12,12],2,4);
 function check(A,Z,i,j){let rank=0;
  for(let k=0;k<8;k++){
   const v=Z[k][k][0];assert(v>=0&&v<=4*A[k],"diagonal order");
   for(let l=0;l<8;l++)if(k!==l&&!((k===i&&l===j)||(k===j&&l===i)))assert(Z[k][l][0]===0&&Z[k][l][1]===0,"unexpected offdiag");
   if(k!==i&&k!==j&&v>0)rank++;
  }
  const x=Z[i][i][0],y=Z[j][j][0],q=Z[i][j][1];
  assert(x*y===2*q*q&&(4*A[i]-x)*(4*A[j]-y)===2*q*q&&x+y>0,"PSD and complement determinants");
  assert(++rank===4,"rank-four compression");return rank;
 }
 const rankZ=check(A,Z,1,2),rankW=check(B,W,2,4);
 assert(sum(X)===8&&sum(Y)===8&&X.every(v=>0<=v&&v<=3)&&Y.every(v=>0<=v&&v<=3),"outer caps");
 const add=(x,y)=>[x[0]+y[0],x[1]+y[1]],mul=(x,y)=>[x[0]*y[0]+2*x[1]*y[1],x[0]*y[1]+x[1]*y[0]];
 const l=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>add(Z[i][j],Z[i+4][j+4])));
 const r=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>add(W[2*i][2*j],W[2*i+1][2*j+1])));
 let trace=[0,0];for(let i=0;i<4;i++)for(let j=0;j<4;j++)trace=add(trace,mul(l[i][j],r[j][i]));
 assert(trace[0]===792&&trace[1]===0&&trace[0]>16*best,"strict exact radical witness");
 return {dimensions:d,caps,joint_dimension:144,outer_count_arrays:counts.length,middle_relations_per_side:M.length,distinct_left_marginals:L.size,distinct_right_marginals:R.size,coordinate:best,coordinate_acceptance:"1/3",coordinate_witness:witness,rankZ,rankW,trace_scaled_by_16:trace,quantum_lower_numerator:"99/2",quantum_lower_acceptance:"11/32",absolute_acceptance_gap:"1/96",multiplicative_ratio:"33/32",left_marginal_scaled_by_4:l,right_marginal_scaled_by_4:r};
}
console.log(JSON.stringify(separation(),null,2));
