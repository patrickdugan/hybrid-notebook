"use strict";
// IX-49: generic online acquisition, exact integer structural prices.
const assert=(v,m)=>{if(!v)throw Error(m)};
const caps=[[0,1],[1,16],[1,10],[1,4],[1,2],[1,1],[2,1],[4,1]];
function threshold(B,prices,p,q){
 let A=0,L=0,R=0,bought=false;
 return prices.map(([F,G])=>{
  const r=Math.max(F-G,0),base=Math.min(F,G);L+=F;R+=r;
  let action="forward";
  if(bought){A+=base;action=G<=F?"cache":"forward"}
  else if(r>0&&R>=B&&q*(A+B+G)<=(q+p)*L){A+=B+G;bought=true;action="buy"}
  else A+=F;
  return {A,L,R,action};
 });
}
// Independent two-state DP for the offline comparator with the same prefix cap.
// An early acquisition with expensive cached service may still serve forward.
function oracle(B,prices,p,q){
 let L=0,C=0,R=0,held=Infinity;
 return prices.map(([F,G])=>{
  const min=Math.min(F,G);const old=L;L+=F;C+=min;R+=F-min;
  const candidate=Math.min(held+min,old+B+min);
  held=q*candidate<=(q+p)*L?candidate:Infinity;
  return {base:C,rent:R,unconstrained:C+Math.min(B,R),capped:Math.min(L,held)};
 });
}
function factors(p,q){return p===0?null:p>=q?[2,1]:[p+q,p]}
function inspect(B,prices,p,q){
 const a=threshold(B,prices,p,q),b=oracle(B,prices,p,q);
 let checks=0,max=[0,1],maxCap=[0,1],buys=0,zeroOpt=0;
 for(let i=0;i<a.length;i++){
  const x=a[i],y=b[i],E=x.A-y.base,O=y.unconstrained-y.base;
  assert(q*x.A<=(q+p)*x.L,"forward prefix cap");checks++;
  assert(x.A>=y.capped&&y.capped>=y.unconstrained&&y.capped<=x.L,"offline oracle ordering");checks+=3;
  assert(x.R===y.rent,"rent accounting");checks++;
  if(x.action==="buy")buys++;
  if(p){const [n,d]=factors(p,q);assert(d*E<=n*O,"sharp excess bound");checks++}
  if(!O){assert(E===0,"zero optimum");checks++;zeroOpt++}
  else if(E*max[1]>max[0]*O)max=[E,O];
  if(x.L&&x.A*maxCap[1]>maxCap[0]*x.L)maxCap=[x.A,x.L];
 }
 assert(buys<=1,"one purchase per stable epoch");checks++;
 return {checks,max,maxCap,buys,zeroOpt};
}
function audit(){
 const pairs=[[0,0],[0,3],[3,0],[4,1],[1,4],[7,2],[2,7]],builds=[0,1,2,4,9,16];
 const rows=caps.map(([p,q])=>({p,q,sequences:0,prefixes:0,checks:0,max:[0,1],maxCap:[0,1],buys:0,zeroOpt:0}));
 function add(B,prices,i){
  const r=rows[i],v=inspect(B,prices,r.p,r.q);r.sequences++;r.prefixes+=prices.length;r.checks+=v.checks;r.buys+=v.buys;r.zeroOpt+=v.zeroOpt;
  if(v.max[0]*r.max[1]>r.max[0]*v.max[1])r.max=v.max;
  if(v.maxCap[0]*r.maxCap[1]>r.maxCap[0]*v.maxCap[1])r.maxCap=v.maxCap;
 }
 for(const B of builds)for(let n=0;n<pairs.length**4;n++){
  let t=n;const prices=[];for(let j=0;j<4;j++){prices.push(pairs[t%pairs.length]);t=Math.floor(t/pairs.length)}
  for(let i=0;i<caps.length;i++)add(B,prices,i);
 }
 let seed=4961207;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
 for(let trial=0;trial<512;trial++){
  const B=rng(513),prices=Array.from({length:32},()=>[rng(257),rng(257)]);
  for(let i=0;i<caps.length;i++)add(B,prices,i);
 }
 // Lower bound: unit rents, zero cached service. Record the exact first legal
 // purchase and the threshold policy's cost at its first buy, or finite horizon.
 const sharp=[];
 for(const B of [16,64,256,1024])for(const [p,q] of caps){
  const earliest=p?Math.max(1,Math.ceil((B-1)*q/p)):null;
  const horizon=p?Math.max(B,earliest)+1:8*B;
  const a=threshold(B,Array.from({length:horizon},()=>[1,0]),p,q);
  const j=a.findIndex(x=>x.action==="buy"),n=j<0?horizon:j+1,A=a[n-1].A;
  assert(p?j>=0&&n===Math.max(B,earliest):j<0,"unit-rent crossing");
  sharp.push({B,p,q,earliest,horizon,stop:n,paid:A,opt:Math.min(B,n)});
 }
 return {schema:"ix49-frontier-v1",rows,sharp,sequences:rows.reduce((a,r)=>a+r.sequences,0),prefixes:rows.reduce((a,r)=>a+r.prefixes,0),checks:rows.reduce((a,r)=>a+r.checks,0)+sharp.length};
}
module.exports={threshold,oracle,inspect,audit,caps,factors};
if(require.main===module)console.log(JSON.stringify(audit()));
