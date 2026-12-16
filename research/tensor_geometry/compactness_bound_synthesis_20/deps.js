"use strict";
// The model and schedules come from the pinned CBS-17 registry, never a proof.
const cases=Object.freeze(["cap3-serial","cap3-full","phase-two-slot","cap4-full","cap4-strict-full"]);
function load(){
  const core=require("../compactness_bound_synthesis_08/rational.js");
  core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
  const model=require("../compactness_bound_synthesis_10/model.js").main(core);
  const risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model);
  const th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk);
  const bell=require("../compactness_bound_synthesis_12/purify.js").main(core);
  const sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk);
  const asyncModel=require("../compactness_bound_synthesis_15/async.js").main(core,bell);
  const timers=require("../compactness_bound_synthesis_16/timers.js").main(core,bell);
  const stat=require("../compactness_bound_synthesis_16/stationary.js").main(core,model,risk,sparse,th);
  const reuse=require("../compactness_bound_synthesis_13/reuse.js").main(core,risk,th);
  const prefix=require("../compactness_bound_synthesis_15/prefix.js").main(core,risk,th,reuse);
  const cp=require("../compactness_bound_synthesis_17/coupling.js").main(core,risk,sparse,th);
  const pipeline=require("../compactness_bound_synthesis_17/pipeline.js").main(core,model,risk,th,sparse,stat,cp,reuse,prefix);
  const pc=require("../compactness_bound_synthesis_18/prefix_cert.js");
  const dag=require("../compactness_bound_synthesis_19/dag.js");
  const bounded=require("../compactness_bound_synthesis_19/bounded.js");
  const plain=pc.main(core,risk,stat,cp);
  function source(name){
    core.ok(cases.includes(name),"registered CBS-20 model");
    const S=[...asyncModel.specs(),...timers.specs()].find(x=>x.name===name);
    const raw=(name==="phase-two-slot"?timers:asyncModel).build(S),w=model.winning(raw);
    core.ok(model.verifyWinning(raw,w)&&w.W.includes(raw.start),"winning original graph");
    const g=model.restrict(raw,w);let frozen;
    if(["cap3-serial","cap3-full","phase-two-slot"].includes(name)){
      const x=require("../compactness_bound_synthesis_17/"+name+".json");
      frozen={deadlines:x.deadlines,certificate:x.result.certificate,direct:x.result.direct,stationary:x.result.stationary,coupled:x.result.coupled};
    }else{
      frozen={};for(const arm of ["direct","stationary","coupled"]){
        const x=require("../compactness_bound_synthesis_17/"+name+"-"+arm+".json");
        frozen[arm]=x.result;frozen.deadlines=x.deadlines;if(arm==="coupled")frozen.certificate=x.certificate;
      }
    }
    const legacy=name==="cap3-serial"?require("../compactness_bound_synthesis_18/serial-bundle.json").result:require("../compactness_bound_synthesis_18/"+name+".json");
    core.ok(frozen.deadlines.length===3,"frozen query schedule");
    return {g,S,frozen,legacy};
  }
  return {core,model,risk,th,bell,sparse,asyncModel,timers,stat,reuse,prefix,cp,pipeline,pc,dag,bounded,plain,source};
}
module.exports={cases,load};
