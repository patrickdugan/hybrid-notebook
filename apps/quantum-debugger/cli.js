#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path"),{performance}=require("node:perf_hooks");
const C=require("./core"),H=require("./report");
function usage(){console.log("Hybrid Notebook quantum debugger\n  node cli.js demo --out-dir DIR [--qubits 10] [--shots 2048]\n  node cli.js plan --experiment FILE --out FILE\n  node cli.js analyze --experiment FILE [--measurements FILE] --out-dir DIR [--engine auto|fresh|orbit|state] [--batch 5] [--max-work 24000000]\n  node cli.js benchmark --experiment FILE --out FILE [--repetitions 7]")}
const optKeys=["engine","batch","max-work","alpha","target-radius"],allowed={demo:["out-dir","qubits","shots","repetitions",...optKeys],plan:["experiment","out"],analyze:["experiment","measurements","out-dir",...optKeys],benchmark:["experiment","out","repetitions","batch","max-work"]};
function args(a,cmd){const o={};for(let i=0;i<a.length;i+=2){if(!a[i].startsWith("--")||a[i+1]===undefined||a[i+1].startsWith("--"))throw Error("Expected --key value: "+a[i]);const k=a[i].slice(2);if(!allowed[cmd].includes(k))throw Error("Unknown argument --"+k);if(k in o)throw Error("Duplicate argument "+k);o[k]=a[i+1]}return o}
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
function write(p,x){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(x,null,2)+"\n")}
function report(dir,r){write(path.join(dir,"report.json"),r);fs.writeFileSync(path.join(dir,"report.html"),H.render(r));console.log(JSON.stringify({directory:dir,summary:r.summary,energy:r.energy,source:r.source,reference:r.reference.policy,logicalWork:r.reference.work}))}
function opt(o){return {engine:o.engine??"auto",batch:Number(o.batch??5),maxWork:Number(o["max-work"]??24000000),confidenceAlpha:Number(o.alpha??.05),targetRadius:Number(o["target-radius"]??.05)}}
function benchmark(e,o){
 const engines=["state","fresh","orbit"],reps=Number(o.repetitions??7);if(!Number.isInteger(reps)||reps<1||reps>100)throw Error("repetitions must be 1..100");
 const times=Object.fromEntries(engines.map(x=>[x,[]])),details={};let expected;
 const sample=engine=>{if(global.gc)global.gc();const t=performance.now(),z=C.reference(e,{...opt(o),engine}),ms=performance.now()-t;if(expected&&JSON.stringify(expected)!==JSON.stringify(z.numerators))throw Error("reference mismatch");expected=z.numerators;return {ms,z}};
 for(const x of engines)for(let i=0;i<3;i++)sample(x);
 for(let i=0;i<reps;i++)for(let j=0;j<engines.length;j++){const x=engines[(i+j)%engines.length],{ms,z}=sample(x);times[x].push(ms);details[x]={work:z.work,visits:z.visits,cacheHits:z.cacheHits,retainedBytes:z.retainedBytes,statePurchases:z.statePurchases,demandPurchases:z.demandPurchases}}
 return {schema:"hybrid-debugger-benchmark-v1",node:process.version,cpu:require("node:os").cpus()[0]?.model,repetitions:reps,exactTerms:expected.length,gcBeforeTiming:!!global.gc,arms:engines.map(engine=>{const s=[...times[engine]].sort((a,b)=>a-b),m=Math.floor(s.length/2);return {engine,...details[engine],medianMs:s.length%2?s[m]:(s[m-1]+s[m])/2,samplesMs:times[engine]}})};
}
function main(){
 const [cmd,...rest]=process.argv.slice(2);if(!cmd||cmd==="--help"){usage();return}
 if(!Object.hasOwn(allowed,cmd))throw Error("unknown command "+cmd);
 const o=args(rest,cmd),required=k=>{if(!o[k])throw Error("--"+k+" is required");return o[k]};
 if(cmd==="demo"){const dir=required("out-dir"),e=C.ising(Number(o.qubits??10)),m=C.demoCounts(e,Number(o.shots??2048));write(path.join(dir,"experiment.json"),e);write(path.join(dir,"measurement-plan.json"),C.plan(e));write(path.join(dir,"measurements.json"),m);report(dir,C.analyze(e,m,opt(o)));write(path.join(dir,"benchmark.json"),benchmark(e,o))}
 else if(cmd==="plan"){write(required("out"),C.plan(read(required("experiment"))))}
 else if(cmd==="analyze"){const e=read(required("experiment")),m=o.measurements?read(o.measurements):null;report(required("out-dir"),C.analyze(e,m,opt(o)))}
 else if(cmd==="benchmark"){write(required("out"),benchmark(read(required("experiment")),o))}
}
try{main()}catch(e){console.error("quantum-debugger: "+e.message);process.exitCode=1}
