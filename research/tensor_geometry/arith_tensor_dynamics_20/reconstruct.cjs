'use strict';
// Padded, centered interpolation of a joint positive Gram approximation.
const {load,stringify}=require('../arith_tensor_dynamics_21/cache.cjs');
const gram=require('./gram.cjs');
module.exports=function reconstruct(input,P=32768,d=128,shift=22,upper=false){
 const ctx=require('../arith_tensor_dynamics_21/interval.cjs')(input.digits);
 const {S,ck,abs,max,min,fl,ce,R,I,zero,one,add,neg,sub,mul,div,times,by,power,absI,exp,pi,isqrt,trig,plan}=ctx;
 ck(input.schema==='ATD-21-smoother/v1'&&input.T===13&&input.K>=16384,'padding period');
 ck(Number.isInteger(d)&&d>=1&&Number.isInteger(shift)&&shift>0&&shift<=input.digits,'parameters');
 const T=12,L=R(217,8),step=by(L,P),n=Math.ceil(T*P*8/217)+2*d+1;
 ck((n-1)*217<=13*8*P,'padded span');
 const F=plan(P),coeff=input.coefficients.map(x=>x.map(BigInt));
 const re=Array(P).fill(0n);
 let coeffRadius=0n;
 for(let k=0;k<coeff.length;k++){
  const v=coeff[k],c=upper?v[1]:F.mid(v);
  re[k%P]+=c;coeffRadius+=F.rad(v,c);
 }
 const poly=F.fft(re,Array(P).fill(0n));
 const bits=160,unit=1n<<BigInt(bits),t=[];
 const alias=input.aliasTerms.map(({rr,c})=>{
  const r=rr.map(BigInt),q=mul(r,step),x=exp(neg(mul(r,L)));
  const down=exp(neg(q)),values=[exp(neg(mul(r,sub(L,times(step,n-1)))))];
  for(let i=1;i<n;i++)values.push(mul(values[i-1],down));
  return {values,down,y:x,c:c.map(BigInt)};
 });
 let gridError=0n;
 for(let j=0;j<n;j++){
  const w=poly.a[j],e=poly.err+(upper?0n:coeffRadius);
  let z=div([w-e,w+e],L);
  for(const term of alias){
   z=sub(z,mul(term.c,add(term.values[n-1-j],term.y)));
   term.y=mul(term.y,term.down);
  }
  z[0]-=BigInt(input.aliasRemainder);
  const center=fl((z[0]+z[1])*unit,2n*S);
  t.push(center);
  gridError=max(gridError,ce(max(z[1]*unit-center*S,center*S-z[0]*unit),unit));
 }
 const correction=ce(unit,10n**BigInt(shift));
 t[0]+=correction;
 const certificate=gram(t,bits,isqrt);
 const backward=ce(certificate.spectralNumerator*S,certificate.denominator);
 const alpha=ce(correction*S,unit)+backward+BigInt(n)*gridError;
 // Norm transfer uses the all-frequency contraction of centered stencils.
 const blocks=[];
 let sum=0n,negative=0n;
 const angle=by(pi,P);
 for(let k=1;k<coeff.length;k++){
  const c=absI(coeff[k])[1];
  let cap=one;
  if(2*k<P){
   const s=absI(trig(times(angle,k),true));
   const q=times(power(s,2*d-1),8*d);
   cap=I(min(S,q[1]));
  }
  // Each signed mode costs at most one unit by contraction, or twice the vector error.
  const cost=ce(min(S,2n*cap[1])*c,S);
  sum+=cost;
  if(coeff[k][0]<0n)negative+=cost;
  const j=Math.floor((k-1)/2048);
  blocks[j]=(blocks[j]||0n)+cost;
 }
 const interpolation=div(times(I(sum),T),L)[1];
 // Real exponentials have maximum product norm exp(r span)*T.
 // For r<=13/2 use (rh)^(2d) times that product and |coefficient|<=exp(9r/16).
 const aliasLow=times(power(times(step,7),2*d),18*T)[1];
 const aliasHigh=BigInt(2*T)*BigInt(input.aliasRemainder);
 const tail=div(times(I(BigInt(input.tailRows.at(-1).primeUpper)),T),L)[1];
 const transfer=BigInt(T)*alpha;
 const widthCost=upper?div(times(I(coeffRadius),T),L)[1]:0n;
 const total=transfer+interpolation+aliasLow+aliasHigh+tail+widthCost;
 return {schema:'ATD-20-gram/v1',T,P,d,n,shift,K:input.K,S,period:[217,8],step,gridError,
  coeffRadius,fft:poly.err,certificate,backward,alpha,transfer,interpolation,
  blocks,negative,aliasLow,aliasHigh,tail,...(upper?{widthCost}:{}),total};
};
if(require.main===module){
 const [dir,id,p,d,shift,mode]=process.argv.slice(2);
 const z=module.exports(load(dir,id),p?+p:undefined,d?+d:undefined,shift?+shift:undefined,mode==='upper');
 process.stdout.write(stringify({...z,input:id}));
}
