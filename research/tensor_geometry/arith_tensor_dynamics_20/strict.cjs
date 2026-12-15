'use strict';
// Test smaller certified margins independently of the original Schur recursion.
const {load,stringify}=require('../arith_tensor_dynamics_21/cache.cjs');
const gram=require('./gram.cjs');
module.exports=function strict(data,mesh=128,lower=false){
 const {S,ck,R,div,times,pi,add,mul,trig,zero,neg,sub,widen,isqrt,ce,fl,max}=require('../arith_tensor_dynamics_21/interval.cjs')(data.digits);
 ck(data.T>=12&&data.T<=17&&data.step_denominator===64&&data.scale==S&&mesh===128,'period');
 const P=(16*data.T+9)*mesh/8,L=R(P,mesh),N=data.T*mesh;
 const values=Array(P/2+1).fill(zero),cos=[],lags=[],F=1n<<160n;
 for(const [k,x] of data.coefficients.entries()){
  const j=Math.min(k%P,P-k%P);
  values[j]=add(values[j],lower?[BigInt(x[0]),BigInt(x[0])]:x.map(BigInt));
 }
 for(let j=0;j<=P/2;j++)cos.push(trig(div(times(pi,2*j),R(P))));
 const {exp}=require('../arith_tensor_dynamics_21/interval.cjs')(data.digits);
 for(let j=0;j<=N;j++){
  let z=zero;
  for(let i=0;i<=P/2;i++){const k=i*j%P;z=add(z,mul(values[i],cos[Math.min(k,P-k)]));}
  z=div(z,L);
  for(const {rr,c} of data.aliasTerms){
   const r=rr.map(BigInt),t=R(j,mesh);
   z=sub(z,mul(c.map(BigInt),add(exp(neg(mul(r,sub(L,t)))),exp(neg(mul(r,add(L,t)))))));
  }
  z[0]-=BigInt(data.aliasRemainder);
  if(!lower)z=widen(z,BigInt(data.tailRows.at(-1).pointUpper));
  if(!lower&&j%2===0){
   const old=data.B[j/2].map(BigInt);
   ck(old[0]<=z[1]&&old[1]>=z[0],'grid overlap');
  }
  const center=fl((z[0]+z[1])*F,2n*S);
  lags.push([center,ce(max(center*S-F*z[0],F*z[1]-center*S),S)]);
 }
 // Orthogonalize omitted frequencies on the full P-node periodic grid.
 // For each residue the two half-line sums of k^(-6-4a) cost
 // <= 2 K^(-6-4a) (1 + K/(P(5+4a))). Use the recorded optimizing a.
 const {sqrtI}=require('../arith_tensor_dynamics_21/interval.cjs')(data.digits);
 const tail=data.tailRows.at(-1),a=tail.mP,K=data.K;
 ck(tail.K===K,'tail cutoff');
 // For U=16 retain the oscillating sine numerators in half of the
 // available decay budget. On a block [k,k+16] sine is 1-Lipschitz.
 let ratio=mul(div(times(pi,2),L),sqrtI(add(R(5+4*a,K),R(1,P))));
 let envelope=null;
 if(lower&&data.T===16){
  const {one,min,absI,power,by}=require('../arith_tensor_dynamics_21/interval.cjs')(data.digits);
  const freq=div(times(pi,2),L);
  let cap=R(1,2n**BigInt(a))[1];
  for(let k=K;k<2*K;k+=16){
   let z=power(R(K,k),a);
   for(let j=0;j<=a;j++){
    const step=by(freq,j?64*j*j:16);
    const v=min(S,absI(trig(times(step,k+8),true))[1]+8n*step[1]);
    z=mul(z,power([v,v],j?2:4));
   }
   cap=max(cap,z[1]);
  }
  envelope=cap;
  const restored=mul(R(5+4*a),add(R(1,K),R(1,(5+2*a)*P)));
  ratio=mul([cap,cap],mul(div(times(pi,2),L),sqrtI(restored)));
 }
 const folded=mul(times([BigInt(tail.primeUpper),BigInt(tail.primeUpper)],mesh),ratio)[1];
 const sections=[];
 for(const T of new Set([12,data.T])){
  for(const m of [16,32,64,128]){
   const n=m*T+1,t=[];
   let err=0n;
   for(let j=0;j<n;j++){
    const [c,e]=lags[j*(mesh/m)];t.push(c);err=max(err,e);
   }
   let bound=0n,certificate=null;
   const foldedCost=lower?folded:0n;
   for(const power of [12,16,18,20,22,23,24,25,26,27,28,29,30]){
    const margin=ce(F,10n**BigInt(power)),w=t.slice();
    w[0]-=margin;
    try{
     const g=gram(w,160,isqrt);
     const lower=fl((margin-BigInt(n)*err-ce(g.spectralNumerator*F,g.denominator))*S,F)-foldedCost;
     if(lower>0n){bound=lower;certificate=g;}
     break;
    }catch(e){if(!e.message.startsWith('unresolved pivot'))throw e;}
   }
   sections.push({T,m,n,bound,foldedCost,...(envelope===null?{}:{envelope}),certificate});
  }
 }
 return {T:data.T,K:data.K,S,sections};
};
if(require.main===module){
 const [dir,id]=process.argv.slice(2);
 process.stdout.write(stringify({...module.exports(load(dir,id)),lower:module.exports(load(dir,id),128,true).sections,input:id}));
}
