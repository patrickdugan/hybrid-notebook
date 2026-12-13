"use strict";
const methods=["full","quarter","half","threequarter","half_gibbs","half_graph","graphmix","gibbsglobal","pt4"],newMethods=methods.slice(1,6),oldMethods=["full","graphmix","gibbsglobal","pt4"];
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const med=a=>{if(!a.length)return null;const z=[...a].sort((x,y)=>x-y),k=Math.floor(z.length/2);return z.length%2?z[k]:(z[k-1]+z[k])/2};
const groups=["dev","test","control","mechanism"];
function pathsFor(g){
 if(g==="dev")return [12,16].flatMap(n=>[0,1,2,3].map(j=>"dev-"+n+"-"+j+".json"));
 if(g==="test")return [12,16,20].flatMap(n=>[0,1,2,3].map(j=>"test-"+n+"-"+j+".json"));
 if(g==="control")return [12,16,20].flatMap(n=>[0,1].map(j=>"control-"+n+"-"+j+".json"));
 if(g==="mechanism")return ["mechanism.json","selftest.json"];
 throw Error("group");
}
function replayPaths(g){
 return g==="dev"?["replay-dev-12.json","replay-dev-16.json"]:g==="test"?["replay-test-12.json","replay-test-16.json","replay-test-20.json"]:g==="control"?["replay-controls.json"]:["replay-mechanism.json"];
}
function auditGroup(g,payload,files){
 const replay=replayPaths(g).flatMap(p=>JSON.parse(payload[p])),paths=pathsFor(g),rows=[],checks={};let selftest=null;
 if(replay.length!==paths.length)throw Error("replay count "+g);
 for(const p of paths){
  const row=JSON.parse(payload[p]),f=files.find(x=>x.path===p),q=replay.find(x=>x.path===p);
  if(!q||!q.byte_identical||q.sha!==f.sha||q.bytes!==f.bytes)throw Error("replay pin "+p);
  for(const [k,v] of Object.entries(row.checks))checks[k]=(checks[k]||0)+v;
  if(p==="selftest.json"){selftest=row;continue}
  const actions={};
  for(const a of methods){
   const x=row.rows[a],cs=x.chains;
   if(cs.length!==4)throw Error("chain count");
   for(const c of cs){
    const m=c.metrics,valid=c.samples>=128&&(g==="mechanism"||c.elapsed_ms<=88)&&m.score!==null&&Number.isFinite(m.score);
    if(c.samples!==m.samples||c.valid!==valid)throw Error("validity "+p);
    if(g==="mechanism"&&(c.burn!==2000||c.samples!==8000||c.elapsed_ms!==null))throw Error("fixed counts");
    if(g!=="mechanism"&&(!Number.isFinite(c.setup_ms)||!Number.isFinite(c.elapsed_ms)||c.elapsed_ms<80||c.setup_ms>c.elapsed_ms||c.burn%8||c.samples%8))throw Error("timing "+p);
    const qual=c.samples>=128&&m.score!==null&&m.score<=1&&(m.energyESS===null||m.energyESS>=20)&&(m.orderESS===null||m.orderESS>=20);
    if(m.quality!==qual)throw Error("quality "+p);
   }
   if(x.summary.graphPass!==cs.every(c=>c.valid&&c.metrics.quality)||x.summary.passChains!==cs.filter(c=>c.valid&&c.metrics.quality).length)throw Error("graph pass");
   actions[a]={...x.summary,burn:cs.reduce((s,c)=>s+c.burn,0),samples:cs.reduce((s,c)=>s+c.samples,0),elapsed:cs.map(c=>c.elapsed_ms),setup:cs.map(c=>c.setup_ms),chains:cs.map(c=>({start:c.start,valid:c.valid,score:c.metrics.score,quality:c.metrics.quality,errors:c.metrics.errors,energyESS:c.metrics.energyESS,orderESS:c.metrics.orderESS,highOccupancy:c.metrics.highOccupancy,highSwitches:c.metrics.highSwitches,giantFraction:c.metrics.giantFraction,largestMean:c.metrics.largestMean,clusterAcceptance:c.metrics.clusterAcceptance,clusterMovement:c.metrics.clusterMovement,movement:c.metrics.movement,swapAcceptance:c.metrics.swapAcceptance,clusterCalls:c.metrics.clusterCalls}))};
  }
  rows.push({stage:g,n:row.n,j:row.j,seed:row.seed,hashed_seed:row.hashed_seed,family:row.family,regime:row.regime,frustration:row.frustration,bridge:row.bridge,edges:row.edges,states:row.reference.states,reference:{energyMean:row.reference.energyMean,energyVariance:row.reference.energyVariance,highProbability:row.reference.highProbability,orderMean:row.reference.orderMean,orderVariance:row.reference.orderVariance,maxGrayDrift:row.reference.maxGrayDrift,directMax:row.reference.directMax,directSpinMax:row.reference.directSpinMax},actions});
 }
 return {study:"PHYCOMP-01F group audit",group:g,files,replayed:replay.length,rows,checks,selftest};
}
function table(rows){
 return Object.fromEntries(methods.map(a=>{
  const rs=rows.map(r=>r.actions[a]),cs=rs.flatMap(r=>r.chains),cl=cs.filter(c=>c.giantFraction!==null);
  return [a,{graphs:rows.length,pass:rs.filter(r=>r.graphPass).length,passChains:rs.reduce((s,r)=>s+r.passChains,0),invalid:rs.reduce((s,r)=>s+r.invalid,0),meanWorstScore:mean(rs.map(r=>r.worstScore??1e9)),meanWorstEnergy:mean(rs.map(r=>r.worstEnergy??1e9)),meanWorstSpin:mean(rs.map(r=>r.worstSpin??1e9)),meanBetweenSpinMAE:mean(rs.map(r=>r.maxBetweenSpinMAE)),medianSamples:med(rs.map(r=>r.meanSamples)),meanHighOccupancy:mean(cs.map(c=>c.highOccupancy).filter(x=>x!==null)),meanHighSwitches:mean(cs.map(c=>c.highSwitches)),meanMovement:mean(cs.map(c=>c.movement).filter(x=>x!==null)),meanGiantFraction:mean(cl.map(c=>c.giantFraction)),meanLargest:mean(cl.map(c=>c.largestMean)),meanClusterAcceptance:mean(cl.map(c=>c.clusterAcceptance)),meanClusterMovement:mean(cl.map(c=>c.clusterMovement)),meanSwapAcceptance:mean(cs.map(c=>c.swapAcceptance).filter(x=>x!==null)),medianEnergyESS:med(cs.map(c=>c.energyESS).filter(x=>x!==null)),medianOrderESS:med(cs.map(c=>c.orderESS).filter(x=>x!==null))}];
 }));
}
function choose(t,menu){return menu.reduce((a,b)=>t[b].pass>t[a].pass||(t[b].pass===t[a].pass&&t[b].meanWorstScore<t[a].meanWorstScore)?b:a)}
function aggregate(payload,files){
 const prior=JSON.parse(payload["prior-seeds.json"]),fit=JSON.parse(payload["fit.json"]),audits=Object.fromEntries(groups.map(g=>[g,JSON.parse(payload["audit-"+g+".json"])]));
 const dev=audits.dev.rows,test=audits.test.rows,control=audits.control.rows,mechanism=audits.mechanism.rows[0],fresh=[...dev,...test,...control];
 if(dev.length!==8||test.length!==12||control.length!==6||mechanism.seed!==14400)throw Error("split counts");
 const seeds=[...prior.seeds,...fresh.map(r=>[r.seed,r.hashed_seed])];if(prior.seeds.length!==245||seeds.length!==271||new Set(seeds.map(s=>s[0])).size!==271||new Set(seeds.map(s=>s[1])).size!==271||!prior.seeds.some(s=>s[0]===mechanism.seed&&s[1]===mechanism.hashed_seed))throw Error("seed split");
 if(JSON.stringify(fit.seeds)!==JSON.stringify(dev.map(r=>[r.seed,r.hashed_seed]))||fit.files.some(x=>!audits.dev.files.some(y=>x.path===y.path&&x.sha===y.sha)))throw Error("fit provenance");
 const dt=table(dev),tt=table(test),ct=table(control),mt=table([mechanism]),choice=choose(dt,newMethods),best=choose(tt,oldMethods),controlBest=choose(ct,oldMethods);
 if(choice!==fit.choice||methods.some(a=>dt[a].pass!==fit.scores[a].pass||dt[a].invalid!==fit.scores[a].invalid||Math.abs(dt[a].meanWorstScore-fit.scores[a].score)>1e-12))throw Error("fit mismatch");
 const delta=(tt[choice].pass-tt[best].pass)/test.length,scoreGain=1-tt[choice].meanWorstScore/tt[best].meanWorstScore,extraFails=ct[controlBest].pass-ct[choice].pass;
 const gates={modularPassDelta:delta>=.20,modularScoreReduction:scoreGain>=.20,controlFailures:extraFails<=1};
 const checks={};for(const g of groups)for(const [k,v] of Object.entries(audits[g].checks))checks[k]=(checks[k]||0)+v;
 const counts={timedChains:fresh.length*methods.length*4,fixedChains:methods.length*4,burn:0,samples:0,elapsedMs:0,invalid:0,maxElapsedMs:0,setupZero:0,totalEnumeratedStates:0};
 for(const row of fresh){counts.totalEnumeratedStates+=row.states;for(const a of methods){const x=row.actions[a];counts.burn+=x.burn;counts.samples+=x.samples;counts.invalid+=x.invalid;counts.elapsedMs+=x.elapsed.reduce((s,v)=>s+v,0);counts.maxElapsedMs=Math.max(counts.maxElapsedMs,...x.elapsed);counts.setupZero+=x.setup.filter(v=>v===0).length}}
 const failedFull=test.filter(r=>!r.actions.full.graphPass),rescued=failedFull.filter(r=>r.actions[choice].graphPass),rescueHalf=failedFull.filter(r=>r.actions.half.graphPass),fullBadChains=test.flatMap(r=>r.actions.full.chains).filter(c=>c.errors.energy!==null&&c.errors.energy>.05);
 const fullGoodChains=test.flatMap(r=>r.actions.full.chains).filter(c=>c.errors.energy!==null&&c.errors.energy<=.05);
 return {study:"PHYCOMP-01F",files,choice,bestOld:best,bestOldControl:controlBest,gates,verdict:Object.values(gates).every(Boolean)?"PASS_MATCHED_TIME_DIAGNOSTIC":"FAIL_MATCHED_TIME_GATE",delta,scoreGain,extraFails,dev:dt,test:tt,control:ct,mechanism:mt,bySize:Object.fromEntries([12,16,20].map(n=>[n,table(test.filter(r=>r.n===n))])),byRegime:Object.fromEntries([0,1,2,3].map(j=>[j,table(test.filter(r=>r.regime===j))])),byControl:Object.fromEntries(["ring","glass"].map(f=>[f,table(control.filter(r=>r.family===f))])),rows:test.map(r=>({seed:r.seed,n:r.n,regime:r.regime,reference:r.reference,actions:Object.fromEntries(methods.map(a=>[a,{pass:r.actions[a].graphPass,score:r.actions[a].worstScore,worstEnergy:r.actions[a].worstEnergy,worstSpin:r.actions[a].worstSpin,meanSamples:r.actions[a].meanSamples,invalid:r.actions[a].invalid}]))})),mechanismSeed:mechanism.seed,mechanismReference:mechanism.reference,replication:{fullFailedGraphs:failedFull.length,chosenRescued:rescued.length,halfRescued:rescueHalf.length,fullBadEnergyChains:fullBadChains.length,fullGoodEnergyChains:fullGoodChains.length,badMeanGiant:mean(fullBadChains.map(c=>c.giantFraction)),goodMeanGiant:mean(fullGoodChains.map(c=>c.giantFraction)),badMeanHighOccupancy:mean(fullBadChains.map(c=>c.highOccupancy)),goodMeanHighOccupancy:mean(fullGoodChains.map(c=>c.highOccupancy))},counts,checks,totalChecks:Object.values(checks).reduce((s,v)=>s+v,0),replayedReceipts:groups.reduce((s,g)=>s+audits[g].replayed,0),uniqueSeedsIncludingAncestors:seeds.length,selftest:audits.mechanism.selftest};
}
function inputPaths(g){return g==="all"?["prior-seeds.json","fit.json",...groups.map(x=>"audit-"+x+".json")]:[...pathsFor(g),...replayPaths(g)]}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path"),g=process.argv[2],paths=inputPaths(g),data=paths.map(p=>fs.readFileSync(path.join(__dirname,p)));
 const files=paths.map((p,i)=>({path:p,sha:crypto.createHash("sha1").update("blob "+data[i].length+"\0").update(data[i]).digest("hex"),bytes:data[i].toString("utf8").length})),payload=Object.fromEntries(paths.map((p,i)=>[p,data[i].toString("utf8")]));
 console.log(JSON.stringify(g==="all"?aggregate(payload,files):auditGroup(g,payload,files),null,2));
}
