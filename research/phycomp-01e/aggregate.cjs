"use strict";
const fams=["ring","glass","independent","modular","grid"],modes=["core","diagnostics"];
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const median=a=>{if(!a.length)return null;let x=[...a].sort((u,v)=>u-v),i=Math.floor(x.length/2);return x.length%2?x[i]:(x[i-1]+x[i])/2};
function pathsFor(mode){
 if(mode==="core")return ["PROTOCOL.md","campaign.cjs","fit.json","prior-seeds.json",...fams.map(f=>"dev-"+f+".json"),...fams.map(f=>"test-"+f+".json")];
 if(mode==="diagnostics")return ["core.json",...fams.map(f=>"test-"+f+".json"),...fams.map(f=>"timing-"+f+".json"),...fams.map(f=>"large-"+f+".json")];
 throw Error("mode");
}
function seedCheck(seeds,count){
 if(seeds.length!==count||new Set(seeds.map(s=>s[0])).size!==count||new Set(seeds.map(s=>s[1])).size!==count)throw Error("seed overlap");
}
function core(payload,files){
 const prior=JSON.parse(payload["prior-seeds.json"]),fit=JSON.parse(payload["fit.json"]);
 const dev=fams.map(f=>JSON.parse(payload["dev-"+f+".json"])),test=fams.map(f=>JSON.parse(payload["test-"+f+".json"]));
 const devRows=dev.flatMap(x=>x.rows),rows=test.flatMap(x=>x.rows),seeds=[...prior.seeds,...[...devRows,...rows].map(r=>[r.seed,r.hashed_seed])];
 seedCheck(seeds,240);
 if(devRows.length!==20||rows.length!==40||dev.some((x,i)=>x.family!==fams[i]||x.rows.length!==4)||test.some((x,i)=>x.family!==fams[i]||x.rows.length!==8||x.choice!==fit.choice))throw Error("split/choice");
 const newNames=dev[0].newNames,scores=Object.fromEntries(newNames.map(a=>[a,mean(devRows.map(r=>r.stat[a][0]))])),choice=newNames.reduce((a,b)=>scores[b]<scores[a]?b:a);
 if(choice!==fit.choice||Object.keys(scores).some(a=>Math.abs(scores[a]-fit.scores[a])>1e-14))throw Error("frozen selection mismatch");
 let checks={},work={},maxMc=0,maxRef=0;
 for(const s of [...dev,...test]){for(const [k,v] of Object.entries(s.checks))checks[k]=(checks[k]||0)+v;for(const [k,v] of Object.entries(s.work))work[k]=(work[k]||0)+v;for(const r of s.rows)for(const q of Object.values(r.diag)){maxMc=Math.max(maxMc,q.mcTV);maxRef=Math.max(maxRef,q.refTV||0)}}
 const summary=Object.fromEntries(test.map(s=>[s.family,s.summary]));
 const gates={staticModular:summary.modular.pooled.staticGain[0]>=.2,staticGrid:summary.grid.pooled.staticGain[0]>=.2,oracleExpansionModular32:summary.modular.pooled.oracleGain[0][2]>=.2,oracleExpansionGrid32:summary.grid.pooled.oracleGain[0][2]>=.2};
 const oracleWinners=Object.fromEntries(test.map(s=>[s.family,s.budgets.map((_,i)=>Object.fromEntries(s.menu.map(a=>[a,s.rows.filter(r=>r.oracleNew[i][2].action===a).length])))]));
 return {study:"PHYCOMP-01E",mode:"core",files,prior_pin:prior.parent,choice,scores,seeds,dev_count:20,test_count:40,actions:test[0].menu,summary,oracleWinners,gates,verdict:Object.values(gates).every(Boolean)?"PASS_PROXY_ONLY":"FAIL_PROXY_GATE",checks,total_checks:Object.values(checks).reduce((a,b)=>a+b,0),work,max_mc_row_tv:maxMc,max_reference_row_tv:maxRef};
}
function diagnostics(payload,files){
 const c=JSON.parse(payload["core.json"]),tests=fams.map(f=>JSON.parse(payload["test-"+f+".json"])),timings=fams.map(f=>JSON.parse(payload["timing-"+f+".json"])),large=fams.map(f=>JSON.parse(payload["large-"+f+".json"]));
 seedCheck([...c.seeds,...large.map(r=>[r.seed,r.hashed_seed])],245);
 const timing={},larger={};let timed=0,warmup=0,postburn=0,burnin=0,checks={};
 for(let j=0;j<fams.length;j++){
  const fam=fams[j],test=tests[j],t=timings[j],l=large[j];
  if(t.family!==fam||l.family!==fam||t.rows.length!==4||l.n!==16||test.choice!==c.choice)throw Error("diagnostic identity");
  const methods=Object.keys(t.rows[0].trials),quality=Object.fromEntries(methods.map(a=>[a,[]]));
  for(const r of t.rows){
   const match=test.rows.find(x=>x.n===8&&x.seed===r.seed);if(!match)throw Error("timing fixture mismatch");
   for(const a of methods){let ts=r.trials[a];if(ts.length!==3||ts.some(x=>!Number.isFinite(x.ms)||x.ms<0||!Number.isFinite(x.setup)||x.setup<0))throw Error("invalid timing");timed+=ts.length*t.steps;warmup+=ts.length*t.warmup;
    const steps=match.prices[a].steps01,transition_us=median(ts.map(x=>1000*x.ms/t.steps)),setup_us=median(ts.map(x=>1000*x.setup));
    quality[a].push({seed:r.seed,steps,transition_us,setup_us,estimated_transition_us:steps<0?null:steps*transition_us,estimated_total_us:steps<0?null:setup_us+steps*transition_us});
   }
  }
  timing[fam]=Object.fromEntries(Object.entries(quality).map(([a,v])=>[a,{reached:v.filter(x=>x.steps>=0).length,median_transition_us:median(v.map(x=>x.transition_us)),median_estimated_transition_us:median(v.filter(x=>x.steps>=0).map(x=>x.estimated_transition_us)),median_estimated_total_us:median(v.filter(x=>x.steps>=0).map(x=>x.estimated_total_us)),rows:v}]));
  if(l.rows.length!==3||l.rows.some(x=>x.chains.length!==4))throw Error("large chain count");postburn+=l.rows.length*4*8000;burnin+=l.rows.length*4*2000;
  for(const [k,v] of Object.entries(l.checks))checks[k]=(checks[k]||0)+v;
  larger[fam]={seed:l.seed,edges:l.edges,actions:Object.fromEntries(l.rows.map(a=>[a.action,{worstEnergyErrorPerSpin:a.worstEnergyErrorPerSpin,worstSpinMAE:a.worstSpinMAE,maxBetweenChainSpinMAE:a.maxBetweenChainSpinMAE,meanMovement:mean(a.chains.map(x=>x.movement)),meanAcceptance:a.chains.every(x=>x.accept!==null)?mean(a.chains.map(x=>x.accept)):null}]))};
 }
 return {study:"PHYCOMP-01E",mode:"diagnostics",files,choice:c.choice,timed,warmup,postburn,burnin,unique_logical_and_hashed_seeds_with_ancestors:245,timing,larger,checks,total_checks:Object.values(checks).reduce((a,b)=>a+b,0)};
}
function aggregate(mode,payload,files){return mode==="core"?core(payload,files):diagnostics(payload,files)}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path"),mode=process.argv[2],paths=pathsFor(mode),data=paths.map(p=>fs.readFileSync(path.join(__dirname,p)));
 const files=paths.map((p,i)=>({path:p,sha:crypto.createHash("sha1").update("blob "+data[i].length+"\0").update(data[i]).digest("hex"),bytes:data[i].toString("utf8").length}));
 const payload=Object.fromEntries(paths.map((p,i)=>[p,data[i].toString("utf8")]));
 console.log(JSON.stringify(aggregate(mode,payload,files),null,2));
}
