"use strict";
// Matched inverse-kernel replay of actual policy-improvement trajectories.
// Timing is diagnostic, never a gate or input to admission.
const core=require("../compactness_bound_synthesis_08/rational.js");
const model=require("./model.js").main(core),risk=require("./risk.js").main(core,model);
const receipt=require("./receipt.json");
const {ok,meter,ops,actionRow,eqvec,eqmat,updateRow}=core;
const items=receipt.rows.filter(x=>x.status==="CERTIFIED").map(x=>{
 const orig=model.build(x.spec,receipt.tariff),g=model.restrict(orig,model.winning(orig));
 ok(risk.verifySSP(g,x.ssp.cert),"frozen final certificate");
 return {g,trace:x.ssp.trace,work:x.ssp.work};
});
function replay(mode,check=false){
 let total=0;
 const outputs=[];
 for(const {g,trace,work} of items){
   const m=meter(true);let cache=risk.seedCache(g,trace[0].policy,m),lastCold=ops(m);
   if(check)outputs.push(cache.F);
   for(const row of trace.slice(1)){
     const pi=row.policy,rows=pi.slice(0,-1).map((a,i)=>actionRow(g,g.actions[i][a])),costs=pi.slice(0,-1).map((a,i)=>g.actions[i][a].c);
     const delta=rows.flatMap((r,i)=>eqvec(cache.rows[i],r)?[]:[i]);
     if(delta.length){
       let admit=mode==="warm";
       if(mode==="adaptive"){
         let bound=risk.boundRow(cache,delta[0],rows[delta[0]]).upper,n=g.n-1;
         for(const i of delta.slice(1)){const k=cache.rows[i].filter((v,j)=>core.cmp(v,rows[i][j])!==0).length;bound+=n+2*n*k+1+n+2*n*n;}
         admit=bound<=lastCold;
       }
       if(admit){for(const i of delta)ok(!updateRow(cache,i,rows[i],costs[i],m).singular,"proper update");}
       else{const before=ops(m);cache=risk.seedCache(g,pi,m);lastCold=ops(m)-before;}
     }
     cache.c=costs.slice();
     if(check)outputs.push(cache.F);
   }
   ok(ops(m)===work[mode],"matched arithmetic "+mode);total+=ops(m);
 }
 return {total,outputs};
}
function bench(){
 const modes=["cold","warm","adaptive"],checks=Object.fromEntries(modes.map(x=>[x,replay(x,true)]));
 for(const a of modes)ok(checks[a].outputs.length===checks.cold.outputs.length&&checks[a].outputs.every((f,i)=>eqmat(f,checks.cold.outputs[i])),"all matrices agree");
 for(let i=0;i<2;i++)for(const a of modes)replay(a);
 const samples=Object.fromEntries(modes.map(a=>[a,[]])),repeats=12;
 for(let j=0;j<5;j++)for(let k=0;k<modes.length;k++){
   const a=modes[(j+k)%modes.length],cpu=process.cpuUsage(),wall=process.hrtime.bigint();
   for(let i=0;i<repeats;i++)replay(a);
   const d=process.cpuUsage(cpu),elapsed=Number(process.hrtime.bigint()-wall)/1e6;
   samples[a].push({cpu_ms:(d.user+d.system)/1000/repeats,wall_ms:elapsed/repeats});
 }
 const med=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
 return {scope:"matched inverse trajectory only; diagnostics vary by machine",node:process.version,platform:process.platform,arch:process.arch,repeats,samples_per_arm:5,arms:Object.fromEntries(modes.map(a=>[a,{arithmetic:checks[a].total,median_cpu_ms:med(samples[a].map(s=>s.cpu_ms)),median_wall_ms:med(samples[a].map(s=>s.wall_ms)),samples:samples[a]}]))};
}
if(require.main===module)console.log("CBS10_TIMING "+JSON.stringify(bench()));
module.exports={replay,bench};
