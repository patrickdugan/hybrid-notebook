"use strict";
// CBS-18: exact proof-only replay and amortized table verification audit.
function main(core,risk,sparse,model,asyncModel,timers,pipeline,pc,old,serialProof){
 const {ok,R,fmt,parse,cmp}=core;
 const cases=["cap3-serial","cap3-full","phase-two-slot","cap4-full","cap4-strict-full"];
 const copy=x=>JSON.parse(JSON.stringify(x));
 function source(name){
   ok(cases.includes(name),"registered model");
   const S=[...asyncModel.specs(),...timers.specs()].find(x=>x.name===name),raw=(name==="phase-two-slot"?timers:asyncModel).build(S),w=model.winning(raw);
   ok(model.verifyWinning(raw,w)&&w.W.includes(raw.start),"winning model");
   const g=model.restrict(raw,w),x=old[name];
   ok(x&&x.deadlines.length===3,"frozen schedule");
   return {g,S,frozen:x};
 }
 function proof(name,g,frozen){
   if(name==="cap3-serial"){
     const p=serialProof;
     ok(p.name===name,"frozen proof identity");
     const data={continuation:p.stationaryCertificate,stationary:p.stationary,coupling:p.coupling};
     return {data,discovery:null};
   }
   const a=pipeline.prepare(g,"coupled");
   ok(a.certificate.lower.every((x,i)=>x===frozen.certificate.lower[i]),"frozen all-state optimum");
   return {data:{continuation:a.certificate,stationary:a.Q.proof,coupling:a.proof},discovery:{stationary:a.Q.work,simulation:a.simulation,solver:a.solver}};
 }
 function compare(bundle,ref){
   ok(bundle.rows.length===ref.rows.length,"row parity");
   let faces=0,targets=0;
   for(let i=0;i<ref.rows.length;i++){
     const a=bundle.rows[i],b=ref.rows[i];
     ok(a.H===b.H&&JSON.stringify(a.max)===JSON.stringify(b.max)&&JSON.stringify(a.faces)===JSON.stringify(b.faces),"all face and maximum endpoints");
     ok(a.targets.length===b.targets.length,"target count");
     for(let j=0;j<b.targets.length;j++){
       const x=a.targets[j],y=b.targets[j];
       ok(x.status===y.status&&JSON.stringify(x.trail)===JSON.stringify(y.trail),"query path");
       if(x.status==="CERTIFIED")ok(x.cost===y.cost&&x.p===y.p&&x.lambda===y.lambda,"sharp result");
       else ok(x.max_probability===y.max_probability,"infeasible result");
       targets++;
     }
     faces+=a.faces.length;
   }
   return {faces,targets,maxima:ref.rows.length};
 }
 function metric(bundle,replay){
   return {producer:bundle.producer,proofOnly:replay.verification,setup:replay.setup,streamMessages:bundle.stream.length,tableBytes:JSON.stringify(bundle.stream).length,claimBytes:JSON.stringify(bundle.rows).length,rows:replay.rows};
 }
 function run(name,{store=false,direct=false}={}){
   const {g,S,frozen}=source(name),{data,discovery}=proof(name,g,frozen);
   ok(data.continuation.lower.every((x,i)=>x===frozen.certificate.lower[i]),"frozen continuation");
   const deadlines=frozen.deadlines,bundle=pc.produce(g,data,deadlines);
   const parity=compare(bundle,frozen.coupled),checked=pc.replay(g,data,bundle,deadlines,{materialize:true});
   const expected=frozen.coupled.visits;
   ok(bundle.producer.actions===expected&&checked.verification.actions===expected,"unique compact prefix visits");
   let d=null,full=null;
   if(direct){
     const base={continuation:data.continuation};
     full=pc.produce(g,base,deadlines);
     compare(full,frozen.direct);
     const c=pc.replay(g,base,full,deadlines,{materialize:true});
     ok(full.producer.actions===frozen.direct.visits&&c.verification.actions===frozen.direct.visits,"matched direct prefix");
     d=metric(full,c);
   }
   const result={status:"CBS18_CASE_PASS",name,spec:S,deadlines,parity,discovery,prior:{direct:frozen.direct.visits,stationary:frozen.stationary.visits,coupled:expected,concreteVerification:frozen.coupled.verification},direct:d,coupled:metric(bundle,checked)};
   return store?{result,bundle,directBundle:full}:result;
 }
 function controls(){
   const g={n:2,start:0,actions:[[{c:1,d:2,out:[[0,1],[1,1]]},{c:3,d:1,out:[[1,1]]}],[]]};
   const data={continuation:sparse.solve(g).cert},D=[{H:1,targets:["3/4"]},{H:0,targets:["1/2"]},{H:2,targets:["7/8"]}];
   const b=pc.produce(g,data,D),r=pc.replay(g,data,b,D,{materialize:true});
   ok(r.rows[0].targets[0].cost==="5/2"&&r.rows[0].targets[0].beta==="1/2"&&r.rows[1].targets[0].status==="INFEASIBLE"&&r.rows[2].targets[0].cost==="9/4","fixture");
   let rejections=0;
   function reject(fn){let pass=false;try{fn();pass=true;}catch{}ok(!pass,"forgery accepted");rejections++;}
   const face=b.stream.find(x=>x.kind==="face"&&x.price==="2"&&x.start===0);
   ok(face,"face fixture");
   const C=pc.verifier(g,data),bad=copy(face);
   bad.rows[1][0][1]="1";bad.rows[1][0][3]=1;
   reject(()=>C.append(bad));ok(C.stats().rows===0,"atomic failed suffix");
   C.append(face);
   reject(()=>C.append(face)); // repeated prefix
   const cross=copy(face);cross.price="3";reject(()=>C.append(cross)); // different price
   const malformed=copy(face);malformed.price="02";reject(()=>C.append(malformed));
   const gap=copy(face);gap.start=3;reject(()=>pc.verifier(g,data).append(gap));
   reject(()=>C.root("face","2",2)); // missing layer
   const wrong=copy(b);wrong.rows[0].targets[0].H=0;reject(()=>pc.replay(g,data,wrong,D));
   const wrongTarget=copy(b);wrongTarget.rows[0].targets[0].target="1/2";reject(()=>pc.replay(g,data,wrongTarget,D));
   const wrongCost=copy(b);wrongCost.rows[0].targets[0].cost="2";reject(()=>pc.replay(g,data,wrongCost,D));
   const max=b.stream.find(x=>x.kind==="max"&&x.start===0),maxBad=copy(max);maxBad.rows[1][0][1]="2";reject(()=>pc.verifier(g,data).append(maxBad));
   const mutable=copy(g),mutData=copy(data),privateC=pc.verifier(mutable,mutData);
   mutable.actions[0][0].c=100;mutData.continuation.lower[0]="100";
   privateC.append(face);ok(privateC.root("face","2",1).lower==="1","verified context snapshot");
   reject(()=>pc.verifier(mutable,data));
   const zero={n:2,start:0,actions:[[{c:0,d:1,out:[[1,1]]}],[]]};reject(()=>pc.verifier(zero,{continuation:{}}));
   // A corrupted actual retained transport proof must be rejected at setup.
   const {g:sg,frozen}=source("cap3-serial"),p=proof("cap3-serial",sg,frozen).data,badP=copy(p),row=badP.coupling.deletions.find(x=>x.length);
   row[0].flow.out[0][2]=(BigInt(row[0].flow.out[0][2])+1n).toString();
   reject(()=>pc.verifier(sg,badP));
   return {status:"CBS18_CONTROLS_PASS",rejections,atomic:true,snapshot:true,fixture:r.rows,work:r.verification};
 }
 function replaySerial(bundle,directBundle){
   const {g,frozen}=source("cap3-serial"),{data}=proof("cap3-serial",g,frozen);
   compare(bundle,frozen.coupled);compare(directBundle,frozen.direct);
   return {status:"CBS18_STORED_PROOF_PASS",coupled:pc.replay(g,data,bundle,frozen.deadlines,{materialize:true}),direct:pc.replay(g,{continuation:data.continuation},directBundle,frozen.deadlines,{materialize:true})};
 }
 function benchmark(bundle,directBundle){
   const {g,frozen}=source("cap3-serial"),{data}=proof("cap3-serial",g,frozen);
   const arms={direct:()=>pc.replay(g,{continuation:data.continuation},directBundle,frozen.deadlines,{materialize:true}),coupled:()=>pc.replay(g,data,bundle,frozen.deadlines,{materialize:true})},samples={direct:[],coupled:[]};
   for(const f of Object.values(arms))f();
   for(let i=0;i<5;i++)for(const name of i%2?["coupled","direct"]:["direct","coupled"]){
     const c=process.cpuUsage(),t=process.hrtime.bigint(),r=arms[name](),d=process.cpuUsage(c);
     samples[name].push({cpu_ms:(d.user+d.system)/1000,wall_ms:Number(process.hrtime.bigint()-t)/1e6,visits:r.verification.actions});
   }
   const med=(a,k)=>a.map(x=>x[k]).sort((a,b)=>a-b)[2];
   return {scope:"proof-only cold session per replay; checked graph and continuation, supplied reduction proof, all table suffixes and concrete final witnesses included; excludes discovery, sparse solve and table production",node:process.version,arms:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,{cpu_ms:med(v,"cpu_ms"),wall_ms:med(v,"wall_ms"),samples:v}]))};
 }
 return {run,controls,replaySerial,benchmark};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js");
 core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
 const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),bell=require("../compactness_bound_synthesis_12/purify.js").main(core),sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk),asyncModel=require("../compactness_bound_synthesis_15/async.js").main(core,bell),timers=require("../compactness_bound_synthesis_16/timers.js").main(core,bell),stat=require("../compactness_bound_synthesis_16/stationary.js").main(core,model,risk,sparse,th),reuse=require("../compactness_bound_synthesis_13/reuse.js").main(core,risk,th),prefix=require("../compactness_bound_synthesis_15/prefix.js").main(core,risk,th,reuse),cp=require("../compactness_bound_synthesis_17/coupling.js").main(core,risk,sparse,th),pipeline=require("../compactness_bound_synthesis_17/pipeline.js").main(core,model,risk,th,sparse,stat,cp,reuse,prefix),pc=require("./prefix_cert.js").main(core,risk,stat,cp);
 const old={};
 for(const n of ["cap3-serial","cap3-full","phase-two-slot"]){const r=require("../compactness_bound_synthesis_17/"+n+".json");old[n]={deadlines:r.deadlines,certificate:r.result.certificate,direct:r.result.direct,stationary:r.result.stationary,coupled:r.result.coupled};}
 for(const n of ["cap4-full","cap4-strict-full"]){old[n]={};for(const k of ["direct","stationary","coupled"]){const r=require("../compactness_bound_synthesis_17/"+n+"-"+k+".json");old[n][k]=r.result;old[n].deadlines=r.deadlines;if(k==="coupled")old[n].certificate=r.certificate;}}
 const serial=require("../compactness_bound_synthesis_17/cap3-serial-proof.json"),app=main(core,risk,sparse,model,asyncModel,timers,pipeline,pc,old,serial);
 const cmd=process.argv[2],name=process.argv[3];
 if(cmd==="controls")console.log(JSON.stringify(app.controls()));
 else if(cmd==="case")console.log(JSON.stringify(app.run(name,{direct:["cap3-serial","cap3-full","phase-two-slot"].includes(name)})));
 else if(cmd==="bundle")console.log(JSON.stringify(app.run("cap3-serial",{store:true,direct:true})));
 else if(cmd==="replay"||cmd==="bench"){const b=require("./serial-bundle.json");if(cmd==="replay")console.log(JSON.stringify(app.replaySerial(b.bundle,b.directBundle)));else console.log("CBS18_TIMING "+JSON.stringify(app.benchmark(b.bundle,b.directBundle)));}
 else throw Error("unknown audit command");
}
if(typeof module!=="undefined")module.exports={main};
