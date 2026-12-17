'use strict';
// Validate the terminal-interval arithmetic test, using real polynomial curvature.
// Width of the interpolation cell is 1/m. Bound both endpoints from B receipts.
const {load,stringify}=require('../arith_tensor_dynamics_21/cache.cjs');
module.exports=function window(input,T=input.T){
 const {S,ck,R,div,pi,absI,max,zero,add,mul,times,by,exp,neg,sub,I}=require('../arith_tensor_dynamics_21/interval.cjs')(input.digits);
 const m=input.step_denominator,L=R(16*input.T+9,8),omega=div(times(pi,2),L);
 ck(Number.isInteger(T)&&T>=3&&T<=input.T&&input.scale==S,'window');
 let second=zero,edge=0n;
 for(const [k,x] of input.coefficients.entries()){
  const w=times(omega,k);
  second=add(second,mul(absI(x.map(BigInt)),mul(w,w)));
 }
 const curvature=by(div(second,L),8*m*m)[1];
 for(let i=m*(T-1);i<=m*T;i++)edge=max(edge,absI(input.B[i].map(BigInt))[1]);
 // Alias pointwise envelope: two exponential image series starting with r=5/2.
 const gap=sub(sub(L,R(T)),R(9,16)),r=R(5,2),one=R(1);
 const alias=div(times(exp(neg(mul(gap,r))),2),mul(sub(one,exp(neg(mul(L,r)))),sub(one,exp(neg(times(gap,2))))))[1];
 const tail=BigInt(input.tailRows.at(-1).pointUpper);
 const upper=edge+curvature+2n*(tail+alias),diagonal=BigInt(input.B[0][0]);
 return {T,S,m,edge,curvature,alias,tail,upper,diagonal,strict:upper<diagonal};
};
if(require.main===module){
 const [dir,id,t]=process.argv.slice(2);
 process.stdout.write(stringify({...module.exports(load(dir,id),+t),input:id}));
}
