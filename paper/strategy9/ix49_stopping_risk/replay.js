"use strict";
// Reuse the pinned synthetic IX48 workloads, not their elapsed times.
const {threshold,oracle,caps}=require('./frontier');
const {cases,solve}=require('../ix48_lifetime_admission/lifetime');
function replay(){
 const rows=[];
 for(const s of cases){
  const events=solve(s,'rent',()=>0,true).model;
  const epochs=[];for(const e of events){if(e.reset)epochs.push({B:e.B,prices:[]});const x=epochs[epochs.length-1];if(x.B!==e.B)throw Error("variable build cost inside stable epoch");x.prices.push([e.F,e.G])}
  const policies=[];
  for(const [p,q] of caps){
   let forward=0,base=0,unconstrained=0,cappedOffline=0,paid=0,buys=0,oneBatchBuys=0,worst=[0,1];
   for(const {B,prices} of epochs){
    const a=threshold(B,prices,p,q),b=oracle(B,prices,p,q),x=a.at(-1),y=b.at(-1);
    forward+=x.L;base+=y.base;unconstrained+=y.unconstrained;cappedOffline+=y.capped;paid+=x.A;
    const n=a.filter(x=>x.action==="buy").length;buys+=n;if(prices.length===1)oneBatchBuys+=n;
    for(let i=0;i<a.length;i++){const E=a[i].A-b[i].base,O=b[i].unconstrained-b[i].base;if(O&&E*worst[1]>worst[0]*O)worst=[E,O]}
   }
   policies.push({p,q,forward,base,unconstrained,cappedOffline,paid,buys,oneBatchBuys,worst});
  }
  rows.push({case:s,batches:events.length,epochs:epochs.length,policies});
 }
 const aggregates=caps.map(([p,q],i)=>{
  const keys=["forward","base","unconstrained","cappedOffline","paid","buys","oneBatchBuys"];
  return {p,q,...Object.fromEntries(keys.map(k=>[k,rows.reduce((a,x)=>a+x.policies[i][k],0)]))};
 });
 return {schema:"ix49-ix48-replay-v1",cases:rows.length,epochs:rows.reduce((a,x)=>a+x.epochs,0),batches:rows.reduce((a,x)=>a+x.batches,0),rows,aggregates};
}
module.exports={replay};
if(require.main===module)console.log(JSON.stringify(replay()));
