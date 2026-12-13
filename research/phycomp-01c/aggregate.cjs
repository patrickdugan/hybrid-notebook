"use strict";
const fams=["ring","glass","independent","modular","grid"];
function aggregate(fit,shards,files){
 const combine=(xs,k)=>{let a={};for(const x of xs)for(const [j,v] of Object.entries(x[k]))a[j]=(a[j]||0)+v;return a};
 const seeds=[...fit.allSeeds,...shards.flatMap(x=>x.allSeeds)];
 if(seeds.length!==120||new Set(seeds.map(x=>x[0])).size!==120||new Set(seeds.map(x=>x[1])).size!==120||shards.some((x,i)=>x.chosen!==fit.chosen||x.rows.length!==12||x.family!==fams[i]))throw Error("split/selection");
 const summary=Object.fromEntries(shards.map(x=>[x.family,x.summary]));
 const gate={modular:summary.modular.pooled.relative_gain>=.2,grid:summary.grid.pooled.relative_gain>=.2,glass:summary.glass.pooled.median_regression<=.05,independent:summary.independent.pooled.median_regression<=.05},checks=combine([fit,...shards],"checks"),work=combine([fit,...shards],"work");
 return {study:"PHYCOMP-01C",source_pin:"be58496b2fc751cbad458e229d46e4c8bedf5425",files,logical_and_hashed_seeds_unique:120,train:40,dev:20,test:60,chosen:fit.chosen,devScores:fit.devScores,trees:fit.model.trees,bestK:fit.bestK,bestS:fit.bestS,gate,verdict:Object.values(gate).every(Boolean)?"PROXY_GATE_PASS":"PROXY_GATE_FAIL",summary,checks,check_total:Object.values(checks).reduce((a,b)=>a+b,0),work};
}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
 const paths=["fit.json",...fams.map(f=>"test-"+f+".json"),"campaign.cjs","PROTOCOL.md"];
 const data=paths.map(p=>fs.readFileSync(path.join(__dirname,p)));
 const files=paths.map((p,i)=>({path:p,sha:crypto.createHash("sha1").update("blob "+data[i].length+"\0").update(data[i]).digest("hex"),bytes:data[i].toString("utf8").length}));
 console.log(JSON.stringify(aggregate(JSON.parse(data[0]),data.slice(1,6).map(b=>JSON.parse(b)),files),null,2));
}
