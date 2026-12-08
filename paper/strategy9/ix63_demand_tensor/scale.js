"use strict";
// Fixed observable rosters; no truth-guided choice of circuit, label, or cohort.
// All operation prices are logical; typed bytes exclude JS objects/metadata.
function assert(x,m){if(!x)throw Error(m)}
function labels(P,n){
 if(n===6)return P.workload().terms.map(x=>x.p);
 const L=4**n,seen=new Set();let seed=(0x13579bdf^n)>>>0;
 for(let i=0;i<n&&seen.size<15;i++){seen.add(1<<(2*i));if(seen.size<15)seen.add(3<<(2*i))}
 while(seen.size<30){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const p=seed%L;if(p)seen.add(p)}
 return [...seen];
}
function parity(x){x^=x>>>16;x^=x>>>8;x^=x>>>4;return (0x6996>>>(x&15))&1}
function numeric(st,p,n){
 let x=0,z=0,y=0;
 for(let i=0;i<n;i++){const a=(p>>>(2*i))&3;if(a===1||a===2)x|=1<<i;if(a===2||a===3)z|=1<<i;if(a===2)y++}
 let sum=0;
 for(let j=0;j<st.re.length;j++){
  const k=j^x,ph=(y+2*parity(j&z))&3,r=st.re[j],v=st.im[j],a=st.re[k],b=st.im[k];
  sum+=ph===0?a*r+b*v:ph===1?-a*v+b*r:ph===2?-a*r-b*v:a*v-b*r;
 }
 return sum;
}
function study(P,E){
 const rows=[];let exact=0,numericChecks=0,ledger=0,budgetChecks=0;
 const configs=[{name:"state",state:true},{name:"demand-1",batch:1},{name:"demand-5",batch:5},{name:"demand-30",batch:30},{name:"packed",packed:true}];
 for(const n of [4,6,8,10,12,15])for(const root of [0,1,2]){
  const g=P.circuit(root,n).gates,cut=g.length-1,ps=labels(P,n),D=g.reduce((s,x)=>s*BigInt(x.d),1n),oracle=P.statevector(g,n),values=ps.map(p=>numeric(oracle,p,n));
  const results=[],ref=[],cap=24000000;
  for(const cfg of configs){
   if(cfg.packed&&n>10){results.push({name:cfg.name,status:"dimension-limit",requiredTypedBytes:20*4**n});continue}
   let v;
   try{v=cfg.state?E.createState(g,n,ps):cfg.packed?E.createPacked(g,n,cut,{format:"i64",threshold:.75}):E.createDemand(g,n,ps,{batch:cfg.batch,format:"i64"})}
   catch(err){if(String(err).includes("integer range")||String(err).includes("amplitude range")){results.push({name:cfg.name,status:"integer-range"});continue}throw err}
   let spent=0,completed=0;
   if(cfg.packed){
    const r=v.advance(cap,1);spent=r.spent;assert(spent<=cap,"packed cap");budgetChecks++;
    if(r.ready&&spent+ps.length<=cap){
     for(let id=0;id<ps.length;id++){
      const a=v.value(ps[id]);assert(a===ref[id],"packed exact");exact++;
      assert(Math.abs(Number(a)/Number(D)-values[id])<=1e-10,"packed numeric");numericChecks++;completed++;
     }
     spent+=ps.length;
    }
   }else{
    for(let id=0;id<ps.length&&spent<cap;id++){
     const r=v.advance(id,cap-spent,1);spent+=r.spent;assert(spent<=cap,"scale cap");budgetChecks++;
     if(!r.done)break;
     const a=BigInt(r.value);
     if(cfg.state)ref.push(a);else if(id<ref.length){assert(a===ref[id],"exact scale equality "+n+"/"+root+"/"+id);exact++}
     assert(Math.abs(Number(a)/Number(D)-values[id])<=1e-10,"numeric scale equality");numericChecks++;completed++;
    }
   }
   const s=v.snapshot(),expected=s.visits+s.graphOps+s.lookups+(cfg.packed?completed:0);
   assert(spent===expected,"scale ledger "+cfg.name);ledger++;
   results.push({name:cfg.name,status:completed===ps.length?"complete":"budget-limit",completed,work:spent,visits:s.visits,ops:s.graphOps,plan:s.demandPlan??0,eval:s.demandEval??0,gather:s.demandGather??0,stateLanes:s.stateLanes??0,stateReadLanes:s.stateReadLanes??0,typedBytes:s.demandPeakBytes??s.stateBytes??s.packedBytes??0,metadataEntries:s.demandPeakMeta??s.statePeakMeta??0,peakWidth:s.demandPeakWidth??s.packedPeakSupport??0});
  }
  rows.push({n,root,kind:root%3,depth:g.length,labels:ps.length,cap,results});
 }
 return {schema:"ix63-scale-v1",exact,numericChecks,ledger,budgetChecks,rows}
}
module.exports={study,labels,numeric};
if(require.main===module)console.log(JSON.stringify(study(require("../ix56_quantum_observable_notebook/quantum"),require("./engine"))));
