'use strict';
// Exact finite controls for the stable polynomial least-squares mesh theorem.
const fact=n=>{let a=1n;for(let i=2;i<=n;i++)a*=BigInt(i);return a;};
function pd(A){
 const a=A.map(x=>x.slice());let prev=1n,divisions=0;
 for(let k=0;k<a.length;k++){
  const p=a[k][k];if(p<=0n)return {positive:false,pivot:k+1,divisions};
  for(let i=k+1;i<a.length;i++)for(let j=i;j<a.length;j++){
   const z=a[i][j]*p-a[i][k]*a[k][j];if(z%prev)throw Error('nonexact Bareiss control');
   a[i][j]=a[j][i]=z/prev;divisions++;
  }prev=p;
 }return {positive:true,divisions};
}
function grams(p,q){
 const Q=BigInt(q),L=fact(2*p+1),scale=Q**BigInt(2*p+1)*L;
 const a=[],g=[];
 for(let d=0;d<=2*p;d++){
  let sum=0n;for(let j=0n;j<Q;j++)sum+=j**BigInt(d);
  a.push(sum*Q**BigInt(2*p-d)*L);g.push(scale/BigInt(d+1));
 }
 return {low:Array.from({length:p+1},(_,i)=>Array.from({length:p+1},(_,j)=>2n*a[i+j]-g[i+j])),
  high:Array.from({length:p+1},(_,i)=>Array.from({length:p+1},(_,j)=>3n*g[i+j]-2n*a[i+j]))};
}
function run(){
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 const rows=[];
 for(let p=0;p<=12;p++){
  let a=0n;for(let n=0n;n<=BigInt(p);n++)a+=2n*(2n*n+1n)*n*(n+1n);
  const P=BigInt(p);ck(a===P*(P+1n)**2n*(P+2n),'Legendre derivative norm sum');
  const q=4*(p+1)**2,{low,high}=grams(p,q),l=pd(low),h=pd(high);
  ck(l.positive&&h.positive,'oversampled quadrature norm bracket');
  rows.push({p,q,lower:l,upper:h});
 }
 const negative=[];
 for(let p=1;p<=6;p++){
  const z=pd(grams(p,p).low);ck(!z.positive,'undersampling control');
  negative.push({p,q:p,...z});
 }
 const schedule=[];
 for(let T=1n;T<=64n;T++){
  const p=T,cutoff=128n*(T+1n)**2n,m=1536n*(T+1n),q=4n*(p+1n)**2n,N=T*m*q;
  ck(12n*cutoff===m*(p+1n),'Taylor cutoff/panel relation');
  ck(q===4n*(T+1n)**2n&&N===6144n*T*(T+1n)**3n,'polynomial grid schedule');
  if([1n,4n,12n,32n,64n].includes(T))schedule.push({T,p,cutoff,panelsPerUnit:m,cellsPerPanel:q,N});
 }
 return {schema:'ATD-17-mesh/v1',checks,rows,negative,schedule,scope:'Finite exact controls for the polynomial-mesh theorem; no zeta-zero data or evaluation of the new smoothed arithmetic kernel.'};
}
const serialize=o=>JSON.stringify(o,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n';
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(run()));
