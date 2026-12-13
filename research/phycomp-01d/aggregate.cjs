"use strict";
const fams=["ring","glass","independent","modular","grid"];
function aggregate(payload,files,prior){
 const dev=JSON.parse(payload["dev.json"]),shards=fams.map(f=>JSON.parse(payload["test-"+f+".json"])),timings=fams.map(f=>JSON.parse(payload["timing-"+f+".json"]));
 const priorSeeds=prior.flatMap(x=>x.allSeeds),seeds=[...dev.rows,...shards.flatMap(x=>x.rows)].map(r=>[r.seed,r.hashed_seed]);
 if(priorSeeds.length!==120||seeds.length!==60||new Set([...priorSeeds,...seeds].map(x=>x[0])).size!==180||new Set([...priorSeeds,...seeds].map(x=>x[1])).size!==180||dev.rows.length!==20||shards.some((s,i)=>s.family!==fams[i]||s.fraction!==dev.fraction||s.rows.length!==8))throw Error("seed or selection mismatch");
 let checks={},work={},maxMc=0,maxRef=0,ptNonmonotone=0;
 for(const s of [dev,...shards]){for(const [k,v] of Object.entries(s.checks))checks[k]=(checks[k]||0)+v;for(const [k,v] of Object.entries(s.work||{}))work[k]=(work[k]||0)+v;for(const row of s.rows){if(!row.cluster)continue;maxMc=Math.max(maxMc,row.cluster.mcTV);maxRef=Math.max(maxRef,row.cluster.referenceTV||0);const a=row.curves.tuned_pt.vals;for(let i=1;i<a.length;i++)if(a[i]>a[i-1]+1e-10)ptNonmonotone++}}
 const med=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)],mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const diagnostic={},summary={};let timed=0,warmup=0;
 for(let j=0;j<5;j++){
  const s=shards[j],q=s.summary.pooled,t=timings[j];summary[s.family]=s.summary;
  if(t.fraction!==dev.fraction||t.rows.length!==2||t.rows.some((r,i)=>r.family!==s.family||r.n!==[8,24][i]))throw Error("timing identity");
  for(const row of t.rows)for(const v of Object.values(row.trials)){if(v.length!==3||v.some(x=>!Number.isFinite(x.ms)||x.ms<0))throw Error("timing trials");timed+=v.length*t.transitions_per_trial;warmup+=v.length*t.warmup}
  const oldOracle=s.budgets.map(b=>s.grid.map(over=>mean(s.rows.map(r=>Math.min(...s.menu.map(a=>{let c=r.curves[a],k=Math.floor((b-over-c.prep)/c.cost+1e-12);return k<0?Infinity:c.vals[Math.min(k,c.vals.length-1)]}))))));
  const newWinners=s.budgets.map((_,i)=>s.grid.map((_,k)=>Object.fromEntries(s.expanded.map(a=>[a,s.rows.filter(r=>r.oracle[i][k].action===a).length]))));
  const times=Object.fromEntries(t.rows.map(r=>[r.n,Object.fromEntries(Object.entries(r.trials).map(([k,v])=>[k,med(v.map(x=>x.ms))]))]));
  const quality={};for(const a of Object.keys(times[8])){quality[a]={};for(const target of [.1,.01,.001]){const ks=s.rows.filter(r=>r.n===8).map(r=>r.curves[a].vals.findIndex(v=>v<=target)),reached=ks.filter(k=>k>=0);quality[a][target]={reached:reached.length,upper_median_estimated_us:reached.length?med(reached.map(k=>k*times[8][a]/10)):null}}}
  diagnostic[s.family]={oldOracle,oldVsNewAt32:oldOracle.map((a,i)=>a[2]-q.oracle[i][2]),newWinnersAt32:newWinners.map(a=>a[2]),times_ms_10000:times,quality_estimate_excluding_setup:quality};
 }
 const gate={new_static_modular:summary.modular.pooled.gain[0]>=.2,new_static_grid:summary.grid.pooled.gain[0]>=.2,oracle_modular_at32:summary.modular.pooled.headroom[0][2]>=.2,oracle_grid_at32:summary.grid.pooled.headroom[0][2]>=.2};
 return {study:"PHYCOMP-01D",source_pin:"56176ff38aa02ea33e6f185e7c32591ffd0fb588",parent_pin:"6d93269f61f8caf9df8110f8fd9a16493448c38b",files,unique_logical_and_hashed_seeds_including_parent:180,dev_instances:20,test_instances:40,temperature_fractions:dev.fractions,dev_scores:dev.scores,selected_hot_fraction:dev.fraction,gate,kernel_gate:Object.values(gate).every(Boolean)?"PASS":"FAIL",selector_headroom_gate:gate.oracle_modular_at32&&gate.oracle_grid_at32?"PASS_PROXY_ONLY":"FAIL",summary,diagnostic,checks,total_checks:Object.values(checks).reduce((a,b)=>a+b,0),work,max_mc_row_tv:maxMc,max_independent_reference_tv:maxRef,pt_cold_tv_increases_above_1e_10:ptNonmonotone,timed_transitions:timed,warmup_transitions:warmup};
}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
 const names=["campaign.cjs","PROTOCOL.md","dev.json",...fams.map(f=>"test-"+f+".json"),...fams.map(f=>"timing-"+f+".json")];
 const data=names.map(p=>fs.readFileSync(path.join(__dirname,p)));
 const files=names.map((p,i)=>({path:p,sha:crypto.createHash("sha1").update("blob "+data[i].length+"\0").update(data[i]).digest("hex"),bytes:data[i].toString("utf8").length}));
 const payload=Object.fromEntries(names.map((p,i)=>[p,data[i].toString("utf8")]));
 const prior=["fit.json",...fams.map(f=>"test-"+f+".json")].map(p=>JSON.parse(fs.readFileSync(path.join(__dirname,"../phycomp-01c",p),"utf8")));
 console.log(JSON.stringify(aggregate(payload,files,prior),null,2));
}
