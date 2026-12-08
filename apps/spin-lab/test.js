"use strict";
const L=require("./core"),H=require("./report");let checks=0;
const ok=(x,m)=>{if(!x)throw Error(m);checks++};
function reject(f,m){let t=false;try{f()}catch(e){t=true}ok(t,m)}
function run(){
 checks=0;const opt=L.options({n:4,fields:[0,1000,2000]}),zero=L.ANGLES.find(x=>x.id==="0"),p=L.readCandidate(opt,L.experiment(opt,zero,zero)),z=L.readCandidate(opt,L.experiment(opt,null,null));
 ok(L.value(p.metrics.mx)===1&&L.value(p.metrics.mz)===0&&L.value(p.metrics.mz2)===.25&&L.value(p.metrics.nearestZZ)===0,"plus analytic");
 ok(L.value(z.metrics.mx)===0&&L.value(z.metrics.mz)===1&&L.value(z.metrics.mz2)===1&&L.value(z.metrics.nearestZZ)===1,"zero analytic");
 ok(L.value(L.energy(p,1000))===-4&&L.value(L.energy(z,1000))===-3,"Hamiltonian sign");
 ok(L.correlations(z,4).every(row=>row.every(c=>c.zz===1&&c.connected===0)),"connected correlations");
 ok(L.bonds(4,"ring").length===4&&L.roster(4,"ring").length===22,"ring roster");
 const rp=L.readCandidate({...opt,boundary:"ring"},L.experiment({...opt,boundary:"ring"},null,null));ok(L.value(L.energy(rp,0))===-4,"ring bond energy");
 reject(()=>L.options({n:15}),"qubit cap");reject(()=>L.options({fields:[1000,1000]}),"duplicate field");reject(()=>L.options({fields:[-1]}),"negative field");
 const r=L.run({n:8}),rr=L.sweep(r.candidates,[375,875],8,r.bonds.length);
 ok(r.summary.states===50&&r.summary.observablesPerState===58&&r.summary.exactExpectations===2900,"default grid roster");ok(r.summary.energyEvaluations===450&&rr.length===2,"coefficient reweight");
 ok(r.fields.every(f=>L.value(f.productImprovement)>=0),"includes both product trials");ok(L.value(r.fields[0].best.energy)===-7,"zero-field exact ground");
 const mid=r.fields.find(f=>f.fieldMilli===1000);ok(mid.uniformProductEnergy.num==="-65"&&mid.uniformProductEnergy.den==="7"&&L.value(mid.uniformProductMx)===4/7,"optimized uniform product");ok(r.fields.every(f=>!L.lt(f.productEnergy,f.uniformProductEnergy)),"uniform product includes polarized endpoints");
 for(const x of r.candidates){
  ok(Math.abs(L.value(x.metrics.mx))<=1&&L.value(x.metrics.mz2)>=0&&L.value(x.metrics.mz2)<=1,"observable norms");
 }
 // Test all 50 exact candidate states against the independent exact state engine.
 for(const x of r.candidates){const a=L.readCandidate({...r.options,engine:"state"},x);ok(a.reference.denominator===x.reference.denominator&&a.reference.numerators.join()===x.reference.numerators.join(),"exact state parity "+x.id)}
 ok(H.render(r).includes("Spin Materials Lab")&&H.render(r).includes("Connected ZZ correlation"),"report");
 return {checks,summary:r.summary,fieldSelections:r.fields.map(f=>({fieldMilli:f.fieldMilli,candidate:f.best.candidate,energy:f.best.energy,productImprovement:f.productImprovement,uniformProductEnergy:f.uniformProductEnergy,mx:f.best.metrics.mx,mz2:f.best.metrics.mz2}))};
}
module.exports={run};if(require.main===module)console.log(JSON.stringify(run(),null,2));
