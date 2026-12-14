'use strict';
// Exact inertia and certified negative-trace integration. All values are in
// integer lattice units, except dimension/counts. No floating eigensolver.
const abs=x=>x<0n?-x:x;
function gcd(a,b){a=abs(a);b=abs(b);while(b){[a,b]=[b,a%b];}return a;}
const floor=(a,b)=>a>=0n?a/b:-((-a+b-1n)/b);
const ceil=(a,b)=>-floor(-a,b);
const max=(a,b)=>a>b?a:b;
function dense(t){
 let A=t.map((_,i)=>t.map((_,j)=>t[Math.abs(i-j)])),neg=0,pos=0,zero=0;
 while(A.length){
  const n=A.length,p=A.findIndex((r,i)=>r[i]!==0n);
  let order,k;
  if(p>=0){order=[p,...Array.from({length:n},(_,i)=>i).filter(i=>i!==p)];k=1;}
  else{
   let pair=null;
   for(let i=0;i<n&&!pair;i++)for(let j=i+1;j<n;j++)if(A[i][j]){pair=[i,j];break;}
   if(!pair){zero+=n;break;}
   order=[...pair,...Array.from({length:n},(_,i)=>i).filter(i=>!pair.includes(i))];k=2;
  }
  A=order.map(i=>order.map(j=>A[i][j]));
  const d=k===1?A[0][0]:A[0][1],sg=d>0n?1n:-1n;
  if(k===1){if(d<0n)neg++;else pos++;}else{neg++;pos++;}
  const B=Array.from({length:n-k},(_,i)=>Array.from({length:n-k},(_,j)=>{
   const u=i+k,v=j+k;
   return sg*(d*A[u][v]-(k===1?A[u][0]*A[v][0]:A[u][0]*A[v][1]+A[u][1]*A[v][0]));
  }));
  let g=0n;for(const row of B)for(const x of row)g=gcd(g,x);
  A=g>1n?B.map(row=>row.map(x=>x/g)):B;
 }
 return {neg,pos,zero};
}
function inertia(t){
 if(!t.length)throw Error('empty section');
 let D0=1n,D1=t[0],A=[],neg=0,divisions=0;
 if(!D1)return {...dense(t),fallback:true,divisions};
 if(D1<0n)neg++;
 for(let m=1;m<t.length;m++){
  let K=-t[m]*D0;
  for(let j=1;j<m;j++)K-=A[j-1]*t[m-j];
  const z=(D1-K)*(D1+K);
  if(z%D0)throw Error('nonexact determinant');
  divisions++;const D2=z/D0;
  if(!D2)return {...dense(t),fallback:true,divisions};
  if((D2<0n)!==(D1<0n))neg++;
  if(m<t.length-1){
   const B=Array(m);
   for(let j=1;j<m;j++){const v=D1*A[j-1]+K*A[m-j-1];if(v%D0)throw Error('nonexact predictor');divisions++;B[j-1]=v/D0;}
   B[m-1]=K;A=B;
  }
  D0=D1;D1=D2;
 }
 return {neg,pos:t.length-neg,zero:0,fallback:false,divisions};
}
// Gershgorin lower bound for symmetric Toeplitz using exact prefix sums.
function radius(t){
 const p=[0n];for(let k=1;k<t.length;k++)p.push(p.at(-1)+abs(t[k]));
 let u=0n;for(let i=0;i<t.length;i++)u=max(u,p[i]+p[t.length-1-i]-t[0]);
 return u;
}
function traceBracket(t,tol=1n,maxQueries=128){
 if(tol<0n||maxQueries<2)throw Error('invalid budget');
 let queries=0,fall=0,divisions=0;
 const count=x=>{const a=t.slice();a[0]+=x;const z=inertia(a);queries++;fall+=Number(z.fallback);divisions+=z.divisions;return BigInt(z.neg);};
 const U=radius(t),n0=count(0n);
 if(!n0||!U)return {lower:0n,upper:0n,queries,fall,divisions,negativeCount:n0};
 // At x=U, Gershgorin implies zero STRICT negative eigenvalues.
 let panels=[[0n,U,n0,0n]],lower=0n,upper=U*n0;
 while(upper-lower>tol&&queries<maxQueries){
  let idx=-1,best=0n;
  for(let j=0;j<panels.length;j++){const [a,b,l,h]=panels[j],gap=(b-a)*(l-h);if(b-a>1n&&gap>best){idx=j;best=gap;}}
  if(idx<0)break;
  const [a,b,l,h]=panels[idx],m=(a+b)/2n,c=count(m);
  if(c>l||c<h)throw Error('nonmonotone exact count');
  lower+=(m-a)*(c-h);upper-=(b-m)*(l-c);
  panels.splice(idx,1,[a,m,l,c],[m,b,c,h]);
 }
 return {lower,upper,queries,fall,divisions,negativeCount:n0,panels:panels.length};
}
function intervalCenters(sample,stride,n,Q){
 const S=BigInt(sample.scale),t=[],e=[];
 if(Q<=0n||S%Q)throw Error('invalid scale');const U=S/Q;
 for(let i=0;i<n;i++){
  const [a,b]=sample.B[i*stride].map(BigInt);if(a>b)throw Error('bad input interval');
  const lo=floor(a,U),hi=ceil(b,U),c=floor(lo+hi,2n);t.push(c);e.push(max(c-lo,hi-c));
 }
 const p=[0n];for(let i=1;i<n;i++)p.push(p.at(-1)+e[i]);
 let E=0n;for(let i=0;i<n;i++)E=max(E,e[0]+p[i]+p[n-1-i]);
 return {t,E};
}
function intervalTrace(t,E,tol,maxQueries){
 if(E<0n)throw Error('negative row error');
 const lo=t.slice(),hi=t.slice();lo[0]+=E;hi[0]-=E;
 const a=traceBracket(lo,tol,maxQueries),b=traceBracket(hi,tol,maxQueries);
 return {lower:a.lower,upper:b.upper,lowerSide:a,upperSide:b};
}
function run(sample){
 let checks=0,zeroFallbacks=0,signedCases=0;
 const ck=(x,m)=>{if(!x)throw Error(m);checks++;};
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++)for(let d=-2;d<=2;d++){
  const t=[a,b,c,d].map(BigInt),x=inertia(t),y=dense(t);
  ck(x.neg===y.neg&&x.pos===y.pos&&x.zero===y.zero,'inertia disagreement');zeroFallbacks+=Number(x.fallback);
  signedCases+=Number(y.neg>0&&y.pos>0);
 }
 for(const [t,expected] of [[[2n,0n,0n],0n],[[-3n,0n,0n],9n],[[0n,5n],5n],[[2n,5n],3n],[[0n,2n,2n,2n],6n],[[1n,1n,1n],0n]]){
  const z=traceBracket(t,0n,128);ck(z.lower<=expected&&expected<=z.upper,'known trace enclosure');
  ck(z.upper-z.lower<=BigInt(t.length),'integer-grid tolerance');
 }
 // Rational noninteger eigenvalues: [[1,2,0],[2,1,2],[0,2,1]],
 // negative trace sqrt(8)-1 between 1 and 2.
 const z=traceBracket([1000000n,2000000n,0n],4n,128);
 ck(z.lower<=1828428n&&z.upper>=1828427n&&z.upper-z.lower<=4n,'irrational trace');
 const Q=10n**12n,rows=[];
 // Actual sample intervals. Shift deliberately for an indefinite test; these
 // shifts are calibration controls and do not change the ATD arithmetic claim.
 for(const [stride,n,shift] of [[1,65,0n],[1,65,Q/10n],[2,65,Q],[1,129,Q/10n]]){
  const {t,E}=intervalCenters(sample,stride,n,Q);t[0]-=shift;
  const bracket=intervalTrace(t,E,Q/10000n,128);
  ck(bracket.lower<=bracket.upper,'ordered arithmetic trace bounds');
  if(shift)ck(bracket.lower>0n,'deliberately shifted control must be indefinite');
  else ck(bracket.upper===0n,'unshifted leading section positive');
  rows.push({stride,n,shift,rowError:E,bracket});
 }
 return {schema:'ATD-16-inertia/v1',scale:Q,checks,exhaustiveCases:625,signedCases,zeroFallbacks,irrationalCase:z,rows};
}
const serialize=o=>JSON.stringify(o,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n';
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){
 const fs=require('fs');process.stdout.write(serialize(run(JSON.parse(fs.readFileSync(__dirname+'/../arith_tensor_dynamics_15/samples.json','utf8')))));
}
if(typeof module!=='undefined')module.exports={inertia,dense,traceBracket,intervalCenters,intervalTrace,run,serialize};
