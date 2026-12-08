#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path"),A=require("./hardware-archive"),S=require("./scored"),H=require("./hardware-report");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
function write(p,x){fs.writeFileSync(p,JSON.stringify(x,null,2)+"\n")}
function run(){
 const [command,...a]=process.argv.slice(2);if(command==="--help"||!command){console.log("node hardware.js archived-fez --out-dir DIR\nnode hardware.js analyze --spec FILE --counts FILE --out-dir DIR");return}
 const opt={};for(let i=0;i<a.length;i+=2){if(!a[i]?.startsWith("--")||!a[i+1]||a[i+1].startsWith("--")||Object.hasOwn(opt,a[i]))throw Error("invalid argument");opt[a[i]]=a[i+1]}
 if(!opt["--out-dir"])throw Error("--out-dir required");
 const out=opt["--out-dir"];
 if(command==="archived-fez"){
  if(Object.keys(opt).length!==1)throw Error("unknown argument");
  const inputs=Object.fromEntries(A.dirs.map(d=>[d,Object.fromEntries(["manifest.json","results/counts.json","results/analysis.json","results/usage.json"].map(p=>[p,read(path.join(__dirname,"../../paper/strategy9",d,p))]))]));
  const r=A.replay(inputs);fs.mkdirSync(out,{recursive:true});write(path.join(out,"report.json"),r);fs.writeFileSync(path.join(out,"report.html"),H.series(r));
  for(const s of r.specs){write(path.join(out,s.id+"-spec.json"),s);const d=A.dirs.find(x=>inputs[x]["manifest.json"].id===s.id),j=r.jobs.find(j=>j.id===s.id);write(path.join(out,s.id+"-counts.json"),{schema:S.COUNTS,experimentId:s.id,source:j.source,counts:inputs[d]["results/counts.json"]})}
  console.log(JSON.stringify({...r.summary,audit:r.audit,depthGate:r.diagnostics.depthGate}));
 }else if(command==="analyze"){
  if(Object.keys(opt).length!==3||!opt["--spec"]||!opt["--counts"])throw Error("--spec and --counts required");
  const r=S.analyze(read(opt["--spec"]),read(opt["--counts"]));fs.mkdirSync(out,{recursive:true});write(path.join(out,"report.json"),r);fs.writeFileSync(path.join(out,"report.html"),H.scored(r));console.log(JSON.stringify({id:r.id,shots:r.totalShots,comparisons:r.comparisonCount,intersections:r.intersections}));
 }else throw Error("unknown command");
}
try{run()}catch(e){console.error("hardware debugger: "+e.message);process.exitCode=1}
