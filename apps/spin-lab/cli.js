#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path"),{performance}=require("node:perf_hooks"),L=require("./core"),H=require("./report"),D=require("../quantum-debugger/core");
const cmds={sweep:["out-dir","qubits","boundary","engine","batch","max-work","fields"],reweight:["sweep","fields","out-dir"],report:["sweep","ground","out"],export:["sweep","field","out-dir"],benchmark:["qubits","boundary","batch","max-work","repetitions","out"]};
function usage(){console.log("Spin Materials Lab\n  sweep --out-dir DIR [--qubits 8] [--boundary open|ring] [--fields 0,250,500,750,1000,1250,1500,2000,3000]\n  reweight --sweep FILE --fields 375,875 --out-dir DIR\n  report --sweep FILE [--ground FILE] --out FILE\n  export --sweep FILE --field 1000 --out-dir DIR\n  benchmark --out FILE [--qubits 8] [--repetitions 3]\nFields are integer thousandths of h/J; work cap is per circuit.")}
function args(a,c){const o={};for(let i=0;i<a.length;i+=2){if(!a[i]?.startsWith("--")||a[i+1]===undefined||a[i+1].startsWith("--"))throw Error("expected --key value");const k=a[i].slice(2);if(!cmds[c].includes(k)||Object.hasOwn(o,k))throw Error("invalid argument "+k);o[k]=a[i+1]}return o}
function fields(v){if(v===undefined)return undefined;if(!/^\d+(,\d+)*$/.test(v))throw Error("fields must be comma-separated integer thousandths");return v.split(",").map(Number)}
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
function write(p,s){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)}
const json=(p,x)=>write(p,JSON.stringify(x)+"\n");
function options(o){return L.options({n:Number(o.qubits??8),boundary:o.boundary,engine:o.engine,batch:Number(o.batch??5),maxWork:Number(o["max-work"]??24000000),fields:fields(o.fields)})}
function imported(p){const r=read(p);if(r.schema!==L.SCHEMA||!Array.isArray(r.candidates)||r.candidates.length!==50||!Array.isArray(r.fields)||r.bonds.length!==L.bonds(r.options.n,r.options.boundary).length)throw Error("invalid sweep file");L.options(r.options);return r}
function out(dir,r){
 json(path.join(dir,"sweep.json"),r);write(path.join(dir,"report.html"),H.render(r));
 write(path.join(dir,"energies.csv"),"field_milli,candidate,total_energy_num,total_energy_den,energy_per_spin,mean_x,mz_squared,product_energy,uniform_product_energy,total_improvement\n"+r.fields.map(f=>[f.fieldMilli,f.best.candidate,f.best.energy.num,f.best.energy.den,f.energyPerSite,L.value(f.best.metrics.mx),L.value(f.best.metrics.mz2),L.value(f.productEnergy),L.value(f.uniformProductEnergy),L.value(f.productImprovement)].join(",")).join("\n")+"\n");
 console.log(JSON.stringify({directory:dir,summary:r.summary,referenceWorkReused:r.reweightOnly??false}));
}
function benchmark(o){
 const opt=options(o),arms=["state","fresh","orbit"],reps=Number(o.repetitions??3);if(!Number.isInteger(reps)||reps<1||reps>20)throw Error("repetitions must be 1..20");const rows=Object.fromEntries(arms.map(a=>[a,[]]));let ref=null;
 const sample=engine=>{if(global.gc)global.gc();const t=performance.now(),r=L.run({...opt,engine}),elapsed=performance.now()-t,key=JSON.stringify(r.candidates.map(c=>[c.id,c.reference.denominator,c.reference.numerators]));if(ref!==null&&key!==ref)throw Error("exact benchmark disagreement");ref=key;return {elapsed,summary:r.summary}};
 for(const a of arms)sample(a);
 for(let i=0;i<reps;i++)for(let j=0;j<arms.length;j++){const a=arms[(i+j)%arms.length];rows[a].push(sample(a))}
 return {schema:"spin-lab-benchmark-v1",node:process.version,cpu:require("node:os").cpus()[0]?.model,n:opt.n,boundary:opt.boundary,repetitions:reps,gcBeforeTiming:!!global.gc,arms:arms.map(engine=>{const v=rows[engine],t=v.map(x=>x.elapsed).sort((a,b)=>a-b),m=Math.floor(t.length/2);return {engine,medianMs:t.length%2?t[m]:(t[m-1]+t[m])/2,samplesMs:v.map(x=>x.elapsed),summary:v[0].summary}})};
}
function main(){
 const [cmd,...a]=process.argv.slice(2);if(!cmd||cmd==="--help"){usage();return}if(!Object.hasOwn(cmds,cmd))throw Error("unknown command");
 const o=args(a,cmd),req=k=>{if(!o[k])throw Error("--"+k+" required");return o[k]};
 if(cmd==="sweep")out(req("out-dir"),L.run(options(o)));
 else if(cmd==="reweight"){const r=imported(req("sweep")),opt=L.options({...r.options,fields:fields(req("fields"))}),points=L.sweep(r.candidates,opt.fields,opt.n,r.bonds.length);out(req("out-dir"),{...r,options:opt,fields:points,reweightOnly:true,summary:{...r.summary,fieldPoints:points.length,energyEvaluations:points.length*r.candidates.length}})}
 else if(cmd==="report"){const r=imported(req("sweep")),g=o.ground?read(o.ground):null;if(g&&(g.schema!=="spin-lab-independent-v1"||g.n!==r.options.n||g.boundary!==r.options.boundary||JSON.stringify(g.fields.map(x=>x.fieldMilli))!==JSON.stringify(r.fields.map(x=>x.fieldMilli))))throw Error("ground reference does not match lattice and field roster");write(req("out"),H.render(r,g))}
 else if(cmd==="export"){const r=imported(req("sweep")),h=Number(req("field")),f=L.sweep(r.candidates,L.options({...r.options,fields:[h]}).fields,r.options.n,r.bonds.length)[0],c=r.candidates.find(x=>x.id===f.best.candidate),weights=new Map(r.bonds.map(([i,j])=>["ZZ "+i+"-"+j,-1]));const e={...c.experiment,title:"Spin lab selected state, h/J="+h/1000,observables:c.experiment.observables.map(x=>({...x,...(weights.has(x.id)?{weight:weights.get(x.id)}:x.id.startsWith("X ")?{weight:-h/1000}:{})}))};const dir=req("out-dir");json(path.join(dir,"experiment.json"),e);json(path.join(dir,"measurement-plan.json"),D.plan(e));console.log(JSON.stringify({candidate:c.id,fieldMilli:h,energy:f.best.energy}))}
 else if(cmd==="benchmark")json(req("out"),benchmark(o));
}
try{main()}catch(e){console.error("spin-lab: "+e.message);process.exitCode=1}
