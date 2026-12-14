"use strict";
// CBS-17: deterministic registered coupling/prefix and fixed-basis audit shards.
function main(core,model,asyncModel,timers,cp,fixed,pipeline,receipt16,stat=null,risk=null){
 const {ok}=core;
 const cases=["cap3-serial","cap3-full","cap4-full","cap4-strict-full","phase-two-slot"];
 const deadlines=[16,8,12].map(H=>({H,targets:["1/2","3/4"]}));
 function graph(name){
   ok(cases.includes(name),"registered case");
   const S=[...asyncModel.specs(),...timers.specs()].find(x=>x.name===name),raw=(name==="phase-two-slot"?timers:asyncModel).build(S),w=model.winning(raw);
   ok(model.verifyWinning(raw,w)&&w.W.includes(raw.start),"winning graph");
   return {g:model.restrict(raw,w),spec:S,frozen:receipt16.find(x=>x.name===name)};
 }
 function run(name){
   const {g,spec,frozen}=graph(name);ok(frozen,"frozen CBS16 row");
   return {status:"CBS17_CASE_PASS",name,spec,deadlines,result:pipeline.compare(g,deadlines,frozen)};
 }
 function arm(name,mode,baseline=null){
   const {g,spec,frozen}=graph(name),a=pipeline.prepare(g,mode);
   ok(a.certificate.lower.length===frozen.certificate.lower.length&&a.certificate.lower.every((x,i)=>x===frozen.certificate.lower[i]),"frozen all-state continuation");
   const r=pipeline.run(a,deadlines,baseline?.result.rows||null);
   for(const row of r.rows){
     const d=frozen.deadlines.find(x=>x.H===row.H);
     if(d)ok(row.max.p===d.p&&row.max.cost===(d.c??d.cost),"frozen deadline");
   }
   return {status:"CBS17_ARM_PASS",name,spec,deadlines,mode,result:r,certificate:a.certificate,stationaryCompiler:a.Q?{work:a.Q.work,checks:a.Q.checks,trace:a.Q.trace}:null};
 }
 function controls(){return {status:"CBS17_CONTROLS_PASS",fixedBasis:fixed.audit(),coupling:cp.controls(),random:pipeline.randomAudit()};}
 function proof(name){
   const {g}=graph(name),a=pipeline.prepare(g,"coupled");
   return {name,stationary:a.Q.proof,stationaryCertificate:a.certificate,coupling:a.proof,summary:a.simulation};
 }
 function verifyProof(name,data){
   const {g}=graph(name);
   ok(data.name===name&&stat&&risk,"proof verifier input");
   const q=data.stationary,{P,rep,lifts}=q,n=rep.length;
   const h={n,start:P[g.start],actions:rep.map(u=>lifts[u].map(j=>{
     const a=g.actions[u][j],m=new Map();
     for(const [v,w] of a.out)m.set(P[v],(m.get(P[v])||0n)+BigInt(w));
     return {c:a.c,d:BigInt(a.d),out:[...m]};
   }))};
   const sc=stat.verify(g,h,q);ok(sc.pass,"stationary proof without compiler");
   const c=data.stationaryCertificate;
   ok(risk.verifySSP(g,c),"original optimal continuation without solver");
   const v=rep.map(u=>core.parse(c.lower[u]));
   ok(P.every((i,u)=>core.cmp(v[i],core.parse(c.lower[u]))===0),"constant continuation on classes");
   const cc=cp.verifyPrune(h,v,data.coupling);ok(cc.pass,"transport proof without discovery");
   for(let u=0;u<g.n-1;u++){
     const a=lifts[u].indexOf(c.policy[u]);
     ok(a>=0&&data.coupling.kept[P[u]].includes(a),"attaining retained policy");
   }
   const bad=JSON.parse(JSON.stringify(data.coupling)),row=bad.deletions.find(x=>x.length);
   ok(row,"nonempty deletion witness");
   row[0].flow.out[0][2]=(BigInt(row[0].flow.out[0][2])+1n).toString();
   ok(!cp.verifyPrune(h,v,bad).pass,"forged full-graph transport rejected");
   return {status:"CBS17_PROOF_VERIFIED",name,states:g.n,classes:n,stationary:sc,coupling:cc,root:c.lower[g.start],forgedRejected:true};
 }
 function bench(name){
   const {g,frozen}=graph(name),arms=["direct","stationary","coupled"],samples=Object.fromEntries(arms.map(x=>[x,[]]));
   let baseline=null;
   function one(mode){
     const a=pipeline.prepare(g,mode);
     ok(a.certificate.lower.every((v,i)=>v===frozen.certificate.lower[i]),"timing continuation parity");
     const r=pipeline.run(a,deadlines,baseline);
     if(!baseline)baseline=r.rows;
     return {visits:r.visits,states:r.stats.states,actions:r.stats.actions};
   }
   for(const m of arms)one(m);
   for(let i=0;i<3;i++)for(const m of [...arms.slice(i),...arms.slice(0,i)]){
     const t=process.hrtime.bigint(),c=process.cpuUsage(),r=one(m),d=process.cpuUsage(c);
     samples[m].push({cpu_ms:(d.user+d.system)/1000,wall_ms:Number(process.hrtime.bigint()-t)/1e6,...r});
   }
   const med=(a,k)=>a.map(x=>x[k]).sort((a,b)=>a-b)[1];
   return {name,scope:"prebuilt graph and checked winning set; includes continuation solving, compiler, coupling discovery/verification, prefix DP, all concrete witnesses and label checks; three rotating samples; diagnostic only",node:process.version,arms:Object.fromEntries(arms.map(m=>[m,{cpu_ms:med(samples[m],"cpu_ms"),wall_ms:med(samples[m],"wall_ms"),samples:samples[m]}]))};
 }
 return {run,arm,controls,proof,verifyProof,bench,cases};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js");
 core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
 const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),bell=require("../compactness_bound_synthesis_12/purify.js").main(core),sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk),asyncModel=require("../compactness_bound_synthesis_15/async.js").main(core,bell),timers=require("../compactness_bound_synthesis_16/timers.js").main(core,bell),stat=require("../compactness_bound_synthesis_16/stationary.js").main(core,model,risk,sparse,th),order=require("../compactness_bound_synthesis_16/bell_order.js").main(core,bell),reuse=require("../compactness_bound_synthesis_13/reuse.js").main(core,risk,th),prefix=require("../compactness_bound_synthesis_15/prefix.js").main(core,risk,th,reuse),cp=require("./coupling.js").main(core,risk,sparse,th),fixed=require("./fixed_basis.js").main(core,bell,order),pipeline=require("./pipeline.js").main(core,model,risk,th,sparse,stat,cp,reuse,prefix);
 const old=[...require("../compactness_bound_synthesis_16/parent-small.json"),...require("../compactness_bound_synthesis_16/parent-large.json"),...require("../compactness_bound_synthesis_16/parent-strict.json"),...require("../compactness_bound_synthesis_16/timer-small.json").rows];
 const app=main(core,model,asyncModel,timers,cp,fixed,pipeline,old,stat,risk),cmd=process.argv[2],name=process.argv[3];
 if(cmd==="controls")console.log(JSON.stringify(app.controls()));
 else if(cmd==="case")console.log(JSON.stringify(app.run(name)));
 else if(cmd==="arm"){
   const mode=process.argv[4],baseline=mode==="direct"?null:require("./"+name+"-direct.json");
   console.log(JSON.stringify(app.arm(name,mode,baseline)));
 }
 else if(cmd==="proof")console.log(JSON.stringify(app.proof(name)));
 else if(cmd==="verify-proof")console.log(JSON.stringify(app.verifyProof(name,require("./"+name+"-proof.json"))));
 else if(cmd==="bench")console.log("CBS17_TIMING "+JSON.stringify(app.bench(name)));
 else throw Error("usage: controls | case NAME | proof NAME | verify-proof NAME | bench NAME");
}
if(typeof module!=="undefined")module.exports={main};
