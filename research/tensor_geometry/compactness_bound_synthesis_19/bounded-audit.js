"use strict";
function sweep(core,model,asyncModel,pc,risk,stat,cp,stored,makeBoundedExpectation,packed,deadlines,legacy){
 const arms=[];
 for(const cap of [0,64,512]){
 const opts={maxValues:cap,maxNodes:cap===0?0:2048,maxObjects:cap===0?0:8192},fast=pc.main(core,risk,stat,cp,(c,g)=>makeBoundedExpectation(c,g,opts)),result=stored.replay(core,model,asyncModel,fast,packed,deadlines);
 stored.verifyLegacy(core,result,legacy);
 for(const k of ["coupled","direct"]){const e=result[k].expectations;core.ok(e.values<=opts.maxValues&&e.nodes<=opts.maxNodes&&e.objectInsertions<=opts.maxObjects,"capacity");core.ok(e.calls===e.hits+e.trivial+e.misses+e.valueFallbacks,"call accounting");}
 arms.push({opts,coupled:result.coupled.expectations,direct:result.direct.expectations});
 }
 return {status:"CBS19_BOUNDED_SERIAL_PASS",arms};
}
const core=require("../compactness_bound_synthesis_08/rational.js");
core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),bell=require("../compactness_bound_synthesis_12/purify.js").main(core),sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk),asyncModel=require("../compactness_bound_synthesis_15/async.js").main(core,bell),stat=require("../compactness_bound_synthesis_16/stationary.js").main(core,model,risk,sparse,th),cp=require("../compactness_bound_synthesis_17/coupling.js").main(core,risk,sparse,th),pc=require("../compactness_bound_synthesis_18/prefix_cert.js"),stored=require("./stored.js"),{makeBoundedExpectation}=require("./bounded.js");
console.log(JSON.stringify(sweep(core,model,asyncModel,pc,risk,stat,cp,stored,makeBoundedExpectation,require("./packed-serial.json"),require("../compactness_bound_synthesis_17/cap3-serial.json").deadlines,require("../compactness_bound_synthesis_18/serial-replay.json"))));
