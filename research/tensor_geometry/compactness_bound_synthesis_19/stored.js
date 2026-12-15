"use strict";
const {pack,unpack,packCoupling,unpackCoupling,makeExpectation}=require("./dag.js");
function build(serial,stored){
  const arm=b=>({stream:pack(b.stream),rows:b.rows});
  return {version:1,context:{continuation:serial.stationaryCertificate,stationary:serial.stationary,coupling:packCoupling(serial.coupling)},coupled:arm(stored.bundle),direct:arm(stored.directBundle)};
}
function graph(core,model,asyncModel){
  const spec=asyncModel.specs().find(s=>s.name==="cap3-serial"),raw=asyncModel.build(spec),w=model.winning(raw);
  core.ok(model.verifyWinning(raw,w)&&w.W.includes(raw.start),"winning graph");return model.restrict(raw,w);
}
function replay(core,model,asyncModel,fast,a,deadlines,originalGraph=null){
  core.ok(a.version===1,"packed artifact version");
  const g=originalGraph||graph(core,model,asyncModel),data={...a.context,coupling:unpackCoupling(a.context.coupling)},arm=b=>({stream:unpack(b.stream),rows:b.rows});
  return {status:"CBS19_PACKED_REPLAY_PASS",coupled:fast.replay(g,data,arm(a.coupled),deadlines,{materialize:true}),direct:fast.replay(g,{continuation:data.continuation},arm(a.direct),deadlines,{materialize:true})};
}
function verifyLegacy(core,receipt,legacy){
  for(const k of ["coupled","direct"]){
    const {expectations,...actual}=receipt[k];
    core.ok(JSON.stringify(actual)===JSON.stringify(legacy[k]),"legacy "+k+" parity");
  }
}
module.exports={build,replay,verifyLegacy};
if(require.main===module){
  const core=require("../compactness_bound_synthesis_08/rational.js");
  core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
  const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),bell=require("../compactness_bound_synthesis_12/purify.js").main(core),sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk),asyncModel=require("../compactness_bound_synthesis_15/async.js").main(core,bell),stat=require("../compactness_bound_synthesis_16/stationary.js").main(core,model,risk,sparse,th),cp=require("../compactness_bound_synthesis_17/coupling.js").main(core,risk,sparse,th),pc=require("../compactness_bound_synthesis_18/prefix_cert.js");
  const deadlines=require("../compactness_bound_synthesis_17/cap3-serial.json").deadlines;
  if(process.argv[2]==="build"){
    console.log(JSON.stringify(build(require("../compactness_bound_synthesis_17/cap3-serial-proof.json"),require("../compactness_bound_synthesis_18/serial-bundle.json"))));
  }else if(process.argv[2]==="replay"){
    const a=require("./packed-serial.json"),fast=pc.main(core,risk,stat,cp,makeExpectation);
    const result=replay(core,model,asyncModel,fast,a,deadlines);
    verifyLegacy(core,result,require("../compactness_bound_synthesis_18/serial-replay.json"));console.log(JSON.stringify(result));
  }else if(process.argv[2]==="bench"){
    const a=require("./packed-serial.json"),serial=require("../compactness_bound_synthesis_17/cap3-serial-proof.json"),stored=require("../compactness_bound_synthesis_18/serial-bundle.json"),g=graph(core,model,asyncModel);
    const data={continuation:serial.stationaryCertificate,stationary:serial.stationary,coupling:serial.coupling},legacy=require("../compactness_bound_synthesis_18/serial-replay.json");
    const plain=pc.main(core,risk,stat,cp),fast=pc.main(core,risk,stat,cp,makeExpectation);
    const arms={plain:()=>({coupled:plain.replay(g,data,stored.bundle,deadlines,{materialize:true}),direct:plain.replay(g,{continuation:data.continuation},stored.directBundle,deadlines,{materialize:true})}),packed:()=>replay(core,model,asyncModel,fast,a,deadlines,g)};
    const samples={plain:[],packed:[]};
    for(const f of Object.values(arms))verifyLegacy(core,f(),legacy);
    for(let i=0;i<5;i++)for(const k of i%2?["packed","plain"]:["plain","packed"]){
      const t=process.hrtime.bigint(),out=arms[k]();samples[k].push(Number(process.hrtime.bigint()-t)/1e6);verifyLegacy(core,out,legacy);
    }
    const med=a=>a.slice().sort((a,b)=>a-b)[2];console.log(JSON.stringify({scope:"both stored arms, fresh verification sessions; packed decoding included; original graph construction, file parsing, artifact discovery, production, and post-measurement equality comparison excluded",node:process.version,samples,medianMs:{plain:med(samples.plain),packed:med(samples.packed)}}));
  }else throw Error("use build, replay, or bench");
}
