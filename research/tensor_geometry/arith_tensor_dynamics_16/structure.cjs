'use strict';
// Exact polynomial identity and assembled cardinal mass matrix checks.
function run(){
 let checks=0;const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const P=[[0n,-2n,3n,-1n],[6n,-3n,-6n,3n],[0n,6n,3n,-3n],[0n,-1n,0n,1n]];
 const ev=(p,x)=>p.reduceRight((a,b)=>a*x+b,0n);
 // P_i = 6 w_i. Both sides have degrees at most (6,3) in (v,c).
 // 7 x 4 distinct integer evaluations establish polynomial identity.
 for(let v=-3n;v<=3n;v++)for(let c=-2n;c<=1n;c++){
  const w=P.map(p=>ev(p,v)),cs=[1n,c,2n*c*c-1n,4n*c*c*c-3n*c];
  let q=0n;for(let i=0;i<4;i++)for(let j=0;j<4;j++)q+=w[i]*w[j]*cs[Math.abs(i-j)];
  ck(36n-q===4n*v*(v-2n)*(v-1n)*(v+1n)*(c-1n)**2n*(3n+2n*(c-1n)*v*(v-1n)),'contraction polynomial');
 }
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)ck(ev(P[i],BigInt(j-1))===(i===j?6n:0n),'cardinal node');
 const L=15120n,G=P.map(a=>P.map(b=>{
  let z=0n;for(let i=0;i<4;i++)for(let j=0;j<4;j++)z+=a[i]*b[j]*(420n/BigInt(i+j+1));return z;
 }));
 const expected=[[32,-369,-324,31],[-369,5832,3051,-324],[-324,3051,5832,-369],[31,-324,-369,32]].map(a=>a.map(BigInt));
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)ck(G[i][j]===expected[i][j],'local mass integration');
 const Q=[[4,2,-1],[2,16,2],[-1,2,4]].map(a=>a.map(x=>BigInt(x)*L/15n)),abs=x=>x<0n?-x:x;
 const rows=[];
 for(const n of [4,6,8,10,12,768]){
  const A=Array.from({length:n+1},()=>new Map());
  function add(k,g){for(let i=0;i<g.length;i++)for(let j=0;j<g.length;j++){const row=A[k+i];row.set(k+j,(row.get(k+j)||0n)+g[i][j]);}}
  add(0,Q);add(n-2,Q);for(let k=2;k<n-2;k++)add(k-1,G);
  let min=L,max=0n;
  for(let i=0;i<=n;i++){
   let off=0n;for(const [j,a] of A[i])if(i!==j)off+=abs(a);
   const d=A[i].get(i),lo=d-off,hi=d+off;
   ck(lo>=L/15n&&hi<=1121n*L/840n,'uniform mass Gershgorin');
   if(lo<min)min=lo;if(hi>max)max=hi;
  }
  rows.push({cells:n,min,max});
 }
 return {schema:'ATD-16-structure/v1',checks,massScale:L,rows};
}
const serialize=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(run()));
