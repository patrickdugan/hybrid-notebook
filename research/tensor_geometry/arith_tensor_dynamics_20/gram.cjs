'use strict';
// Backward certificate for a full Toeplitz Gram factorization.
// t[j] are integer lags in units 1/F. D(t) = (uu' - vv') / t[0].
// All rounding errors below are measured BEFORE dividing by t[0]*F.
module.exports=function gram(t,bits,isqrt){
 const n=t.length,F=1n<<BigInt(bits),B=BigInt(bits*2),A=F*F,A2=A*A;
 const abs=x=>x<0n?-x:x;
 if(t[0]<=0n)throw Error('bad diagonal');
 const u=t.slice(),v=t.slice();v[0]=0n;
 let M=0n;
 for(const y of t)if(abs(y)>M)M=abs(y);
 let total=0n,maxGen=M,maxStep=0n,maxRotation=0n;
 for(let i=1;i<n;i++){
  // Inputs on j>=i are u[j-1],v[j]. In-place descending traversal.
  const d=u[i-1],e=v[i],det=d*d-e*e;
  if(d<=0n||det<=0n)throw Error('unresolved pivot '+i);
  const root=isqrt(det*A2);
  const a=d*A2/root,b=e*A2/root;
  if(abs(a*e-b*d)>A)throw Error('pivot rounding');
  let N=0n;
  for(let j=n-1;j>=i;j--){
   const x=u[j-1],y=v[j];
   const r=(a*x-b*y)>>B,s=j===i?0n:(a*y-b*x)>>B;
   u[j]=r;v[j]=s;
   if(r>N)N=r;else if(-r>N)N=-r;
   if(s>N)N=s;else if(-s>N)N=-s;
  }
  // v[i] has been set to zero. Both coordinate errors are <=1.
  const delta=abs(a*a-b*b-A2);
  const step=((2n*M*M*delta+A2-1n)>>(2n*B))+4n*N+2n;
  total+=step; M=N;
  if(N>maxGen)maxGen=N;
  if(step>maxStep)maxStep=step;
  if(a>maxRotation)maxRotation=a;
 }
 const den=t[0]*F;
 return {n,bits,rotations:n-1,pairs:n*(n-1)/2,maxGen,maxStep,maxRotation,
  displacementNumerator:total,denominator:den,
  spectralNumerator:BigInt(n)**2n*total};
};
