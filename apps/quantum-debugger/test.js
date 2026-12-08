"use strict";
const C=require("./core"),H=require("./report");let assertions=0;
function ok(x,m){if(!x)throw Error(m);assertions++}
const close=(a,b)=>Math.abs(a-b)<1e-12;
function rejects(fn,m){let threw=false;try{fn()}catch(e){threw=true}ok(threw,m)}
function run(){
 assertions=0;
 const x={schema:C.ES,title:"<script>unsafe</script>",circuit:{qubits:2,initialState:"zero",gates:[{pauli:"IY",c:0,s:1,d:1}]},observables:[{id:"X q0",pauli:"IX",weight:-.7},{id:"Z q1",pauli:"ZI",weight:-1},{id:"Z q0",pauli:"IZ"},{id:"Y q0",pauli:"IY"}]};
 const a=C.reference(x,{engine:"state"}),b=C.reference(x,{engine:"fresh"});ok(a.numerators.join(",")==="1,1,0,0","analytic asymmetric qubit order");ok(a.numerators.join()===b.numerators.join(),"exact engines");
 ok(C.plan(x).groups.length===3,"greedy grouping");
 const m={schema:C.MS,circuit:x.circuit,source:{kind:"synthetic",label:"<img onerror=alert(1)>"},groups:[{id:"z",basis:"ZZ",counts:{"01":1000}},{id:"x",basis:"ZX",counts:{"01":1000}}]};
 const r=C.analyze(x,m,{engine:"fresh"});ok(r.summary.measured===3&&r.summary.flagged===2,"measurement flags");ok(r.observables[0].measured===-1&&r.observables[1].measured===1&&r.observables[2].measured===-1,"count parity and pooling");ok(close(r.energy.ideal,-1.7)&&close(r.energy.measured,-.3),"energy signs");ok(r.energy.interval[0]<=r.energy.measured&&r.energy.interval[1]>=r.energy.measured,"energy interval");ok(r.suggestions[0].missing===1,"unmeasured first");ok(!H.render(r).includes("<script>unsafe")&&!H.render(r).includes("<img onerror"),"HTML escaping");
 const no=C.analyze(x,null);ok(no.energy.measured===null&&no.summary.measured===0,"empty measurements");ok(no.suggestions.length===3,"measurement recommendations");
 rejects(()=>C.analyze(x,{...m,circuit:{...x.circuit,gates:[{pauli:"YI",c:0,s:1,d:1}]}}),"circuit mismatch");rejects(()=>C.analyze(x,{...m,groups:[{id:"z",basis:"ZZ",counts:{"1":1}}]}),"bit order length");rejects(()=>C.analyze(x,{...m,groups:[{id:"z",basis:"ZZ",counts:{"01":-1}}]}),"negative counts");rejects(()=>C.analyze(x,{...m,groups:[m.groups[0],m.groups[0]]}),"duplicate groups");rejects(()=>C.reference(x,{maxWork:1}),"budget reserve preflight");rejects(()=>C.reference({...x,circuit:{...x.circuit,gates:[{pauli:"IY",c:1,s:1,d:1}]}}),"invalid angle");rejects(()=>C.reference({...x,circuit:{...x.circuit,gates:Array.from({length:28},()=>({pauli:"IY",c:3,s:4,d:5}))}}),"denominator overflow");
 const pi={...x,circuit:{...x.circuit,gates:[{pauli:"IX",c:-1,s:0,d:1}]}};ok(C.reference(pi,{engine:"state"}).numerators[2]==="-1","pi rotation exact");
 const e=C.ising(10),d=C.demoCounts(e),dr=C.analyze(e,d,{engine:"orbit"}),st=C.reference(e,{engine:"state"}),fr=C.reference(e,{engine:"fresh"});
 ok(dr.summary.total===46&&dr.summary.measured===46,"Ising roster coverage");ok(st.numerators.join()===fr.numerators.join()&&st.numerators.join()===dr.reference.numerators.join(),"Ising three exact engines");ok(dr.totalShots===6144,"three measurement bases");ok(dr.sites[0].flagged.length>0,"injected fault intersects q0");ok(dr.energy.measuredTerms===19,"all weighted terms measured");ok(C.demoCounts(e).groups.map(g=>JSON.stringify(g.counts)).join()===d.groups.map(g=>JSON.stringify(g.counts)).join(),"seeded sample replay");
 return {assertions,ising:{qubits:dr.qubits,gates:dr.gates,terms:dr.summary.total,shots:dr.totalShots,flags:dr.summary.flagged,energy:dr.energy,flagged:dr.observables.filter(o=>o.status==="discrepancy").map(o=>o.id),engines:[st,fr,dr.reference].map(z=>({engine:z.engine,work:z.work,demand:z.demandPurchases,state:z.statePurchases,hits:z.cacheHits,bytes:z.retainedBytes}))}};
}
module.exports={run};if(require.main===module)console.log(JSON.stringify(run(),null,2));
