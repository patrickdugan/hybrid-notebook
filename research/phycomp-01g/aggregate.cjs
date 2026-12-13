"use strict";
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const methods=["graphmix","graphmix07","full","quarter","half_graph","half_gibbs","eighth_graph","quarter_graph","pt4"];
const families=["sparse","geometric","heterodegree","overlap"];
function eq(a,b,msg){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg)}
function ok(v,msg){if(!v)throw Error(msg)}
function group(stage,n,records,replay,fit){
 ok(records.length===4&&replay.files.length===4,"group size");
 const rows=records.map(({path,sha,receipt:x},j)=>{
  const nr=stage==="dev"?1:2,active=nr===1?methods:[...methods,"dispatch"];
  eq([x.stage,x.n,x.j,x.family,x.seed,x.repeats],[stage,n,j,families[j],(stage==="dev"?20100:24100)+100*n+j,nr],"fixture");
  eq(Object.keys(x.rows),active,"methods");eq(x.tree,nr===1?null:fit.tree,"tree");
  eq([replay.files[j].path,replay.files[j].sha,replay.files[j].chains,replay.files[j].pass],[path,sha,active.length*nr*4,true],"replay");
  const a={};
  for(const name of active){
   const rr=x.rows[name],cs=rr.chains;
   ok(cs.length===nr*4,"chains");
   for(let k=0;k<cs.length;k++){
    const c=cs[k],m=c.metrics;
    eq(c.start,x.rows.graphmix.chains[k].start,"paired start");
    const chosen=name==="dispatch"?(fit.tree.feature===null?fit.tree.left:x.features[fit.tree.feature]<=fit.tree.threshold?fit.tree.left:fit.tree.right):name;
    eq(c.chosen,chosen,"dispatch selection");
    ok(c.elapsed_ms>=80&&c.setup_ms>=0&&c.burn>=0&&c.samples>=0&&c.burn%8===0&&c.samples%8===0,"counts/time");
    eq(c.samples,m.samples,"sample count");
    const score=c.samples?Math.max(m.errors.energy/.05,m.errors.spin/.10,m.errors.order/.10,m.errors.high/.10):null;
    eq(score,m.score,"score");
    eq(c.valid,c.samples>=128&&c.elapsed_ms<=88&&score!==null&&Number.isFinite(score),"valid");
    eq(m.quality,c.samples>=128&&score<=1&&(m.energyESS===null||m.energyESS>=20)&&(m.orderESS===null||m.orderESS>=20),"quality");
   }
   const summar=ls=>({graphPass:ls.every(c=>c.valid&&c.metrics.quality),worstScore:ls.some(c=>c.metrics.score===null)?null:Math.max(...ls.map(c=>c.metrics.score)),invalid:ls.filter(c=>!c.valid).length,passChains:ls.filter(c=>c.valid&&c.metrics.quality).length,meanSamples:mean(ls.map(c=>c.samples))});
   for(const [k,v] of Object.entries(summar(cs)))eq(rr.summary[k],v,"summary "+k);
   for(let i=0;i<nr;i++)for(const [k,v] of Object.entries(summar(cs.slice(i*4,i*4+4))))eq(rr.repeatSummaries[i][k],v,"repeat "+k);
   a[name]={...rr.summary,repeats:rr.repeatSummaries.map(q=>q.graphPass),chosen:cs[0].chosen,elapsed:cs.reduce((s,c)=>s+c.elapsed_ms,0),maxElapsed:Math.max(...cs.map(c=>c.elapsed_ms)),zeroSetup:cs.filter(c=>c.setup_ms===0).length,burn:cs.reduce((s,c)=>s+c.burn,0),samples:cs.reduce((s,c)=>s+c.samples,0),chains:cs.length,meanAcceptance:cs.every(c=>c.metrics.clusterAcceptance!==null)?mean(cs.map(c=>c.metrics.clusterAcceptance)):null};
  }
  return {path,sha,stage,n,j,family:x.family,seed:x.seed,hashed_seed:x.hashed_seed,states:x.reference.states,features:x.features,checks:x.checks,rows:a};
 });
 return {stage,n,replayed:rows.length,rows};
}
function aggregate(groups,fit,prior,smoke){
 const dev=groups.filter(g=>g.stage==="dev").flatMap(g=>g.rows),test=groups.filter(g=>g.stage==="test").flatMap(g=>g.rows),all=[...dev,...test];
 eq([dev.length,test.length,prior.seeds.length],[8,12,271],"split size");
 eq(dev.map(x=>[x.seed,x.hashed_seed]),fit.seeds,"fit seed order");
 for(let i=0;i<dev.length;i++)eq([dev[i].path,dev[i].sha],[fit.devFiles[i].path,fit.devFiles[i].sha],"fit provenance");
 const seeds=[...prior.seeds,...all.map(x=>[x.seed,x.hashed_seed])];ok(seeds.every(x=>x[1]!==0)&&new Set(seeds.map(x=>x[0])).size===291&&new Set(seeds.map(x=>x[1])).size===291,"seed overlap");
 const active=[...methods,"dispatch"];
 function table(xs,ms){return Object.fromEntries(ms.map(a=>{const rr=xs.map(x=>x.rows[a]);return [a,{passes:rr.filter(x=>x.graphPass).length,total:rr.length,meanWorstScore:mean(rr.map(x=>x.worstScore??1e9)),meanWorstEnergy:mean(rr.map(x=>x.worstEnergy)),meanWorstSpin:mean(rr.map(x=>x.worstSpin)),invalid:rr.reduce((s,x)=>s+x.invalid,0),passChains:rr.reduce((s,x)=>s+x.passChains,0),meanSamples:mean(rr.map(x=>x.meanSamples)),repeatDisagreements:rr.filter(x=>x.repeats.length===2&&x.repeats[0]!==x.repeats[1]).length}]}))}
 const devStats=table(dev,methods),testStats=table(test,active);
 function compare(a,b){return b.passes-a.passes||a.meanWorstScore-b.meanWorstScore}
 const best=methods.slice().sort((a,b)=>compare(testStats[a],testStats[b]))[0],legacy=testStats.graphmix,dispatch=testStats.dispatch;
 const byFamily=Object.fromEntries(families.map(f=>[f,table(test.filter(x=>x.family===f),active)])),bySize=Object.fromEntries([12,16,20].map(n=>[n,table(test.filter(x=>x.n===n),active)]));
 function delta(a,b){return {passPoints:100*(a.passes-b.passes)/a.total,scoreReduction:1-a.meanWorstScore/b.meanWorstScore}}
 const vsBest=delta(dispatch,testStats[best]),vsLegacy=delta(dispatch,legacy),familyExtra=Object.fromEntries(families.map(f=>[f,byFamily[f].graphmix.passes-byFamily[f].dispatch.passes]));
 const gate={passes:vsBest.passPoints>=20,score:vsBest.scoreReduction>=.20,controls:Object.values(familyExtra).every(v=>v<=1)};
 const oracle=test.map(x=>{const name=methods.slice().sort((a,b)=>Number(x.rows[b].graphPass)-Number(x.rows[a].graphPass)||(x.rows[a].worstScore??1e9)-(x.rows[b].worstScore??1e9))[0];return {n:x.n,family:x.family,name,pass:x.rows[name].graphPass,score:x.rows[name].worstScore}});
 const counts=Object.fromEntries(["graphmix","eighth_graph"].map(a=>[a,test.filter(x=>x.rows.dispatch.chosen===a).length]));
 const totals=Object.fromEntries(["chains","burn","samples","elapsed","zeroSetup","invalid"].map(k=>[k,all.reduce((s,x)=>s+Object.values(x.rows).reduce((t,y)=>t+y[k],0),0)]));
 totals.maxElapsed=Math.max(...all.flatMap(x=>Object.values(x.rows).map(y=>y.maxElapsed)));totals.states=all.reduce((s,x)=>s+x.states,0);
 const checks=Object.fromEntries([...new Set([...all,smoke].flatMap(x=>Object.keys(x.checks)))].map(k=>[k,[...all,smoke].reduce((s,x)=>s+(x.checks[k]??0),0)]));
 return {study:"PHYCOMP-01G",verdict:Object.values(gate).every(Boolean)?"PASS":"FAIL",gate,tree:fit.tree,fit:{passes:fit.passes,meanWorstScore:fit.meanWorstScore,candidates:fit.candidates,fit_ms:fit.fit_ms},devStats,testStats,bestStatic:best,vsBest,vsLegacy,familyExtra,byFamily,bySize,oracle:{passes:oracle.filter(x=>x.pass).length,meanWorstScore:mean(oracle.map(x=>x.score??1e9)),rows:oracle},dispatchChoices:counts,totals,checks,priorSeeds:271,newSeeds:20,replayed:groups.reduce((s,g)=>s+g.replayed,0),smoke:smoke.stationarityTV,testRows:test.map(x=>({n:x.n,family:x.family,feature:x.features[fit.tree.feature],chosen:x.rows.dispatch.chosen,passes:Object.fromEntries(active.map(a=>[a,x.rows[a].graphPass])),scores:Object.fromEntries(active.map(a=>[a,x.rows[a].worstScore]))}))};
}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),crypto=require("node:crypto"),read=p=>JSON.parse(fs.readFileSync(p,"utf8")),fit=read("fit.json");
 const gs=[["dev",12],["dev",16],["test",12],["test",16],["test",20]].map(([stage,n])=>group(stage,n,Array.from({length:4},(_,j)=>{const path=stage+"-"+n+"-"+j+".json",buf=fs.readFileSync(path);return {path,sha:crypto.createHash("sha1").update("blob "+buf.length+"\0").update(buf).digest("hex"),receipt:JSON.parse(buf)}}),read("replay-"+stage+"-"+n+".json"),fit));
 console.log(JSON.stringify(aggregate(gs,fit,read("prior-seeds.json"),read("selftest.json")),null,2));
}
