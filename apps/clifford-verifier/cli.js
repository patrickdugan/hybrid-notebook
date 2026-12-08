#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{spawnSync}=require("node:child_process"),C=require("./core"),K=require("./certificate");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
function check(input,out){
 const x=C.analyze(input);
 if(x.status==="UNSUPPORTED")return x;
 const file=path.resolve(out);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,K.generate(x));
 const p=spawnSync("lake",["env","lean",file],{cwd:__dirname,encoding:"utf8",timeout:180000,maxBuffer:8*1024*1024});
 const log=(p.stdout??"")+(p.stderr??"");
 fs.writeFileSync(file+".log",log);
 const bad=/sorryAx|ofReduceBool|uses 'sorry'|error:/.test(log);
 if(p.status!==0||p.error||bad)return {...x,status:"UNCERTIFIED",certificate:file,reason:p.error?.message??"Lean rejected certificate or axiom audit"};
 return {...x,status:x.status==="EQUIVALENT_CANDIDATE"?"EQUIVALENT":"NOT_EQUIVALENT",kernelChecked:true,certificate:file};
}
function main(){
 const [command,...args]=process.argv.slice(2);
 if(!command||command==="--help"){console.log("node cli.js check INPUT.json [CERTIFICATE.lean]\nnode cli.js fixtures OUT_DIR");return}
 if(command==="check"){if(args.length<1||args.length>2)throw Error("check INPUT [CERT]");const out=args[1]??path.join(fs.mkdtempSync(path.join(os.tmpdir(),"clifford-")),"Certificate.lean");const x=check(read(args[0]),out);console.log(JSON.stringify(x,null,2));if(x.status==="UNCERTIFIED")process.exitCode=2}
 else if(command==="fixtures"){if(args.length!==1)throw Error("fixtures OUT_DIR");const out=path.resolve(args[0]);fs.mkdirSync(out,{recursive:true});const fixtures=read(path.join(__dirname,"fixtures.json")),rows=[];
  for(const f of fixtures){const x=check(f,path.join(out,f.id+".lean")),expected=f.expect==="EQUIVALENT_CANDIDATE"?"EQUIVALENT":f.expect==="COUNTEREXAMPLE_CANDIDATE"?"NOT_EQUIVALENT":"UNSUPPORTED";if(x.status!==expected)throw Error(f.id+" "+x.status+" expected "+expected);const {certificate,...rest}=x;rows.push({id:f.id,...rest,...(f.source?{source:f.source}:{})})}
  const r={schema:"clifford-kernel-receipt-v1",fixtures:rows,kernelChecked:rows.filter(x=>x.kernelChecked).length,unsupported:rows.filter(x=>x.status==="UNSUPPORTED").length,qpuSeconds:0};
  fs.writeFileSync(path.join(out,"kernel-receipt.json"),JSON.stringify(r,null,2)+"\n");console.log(JSON.stringify({kernelChecked:r.kernelChecked,unsupported:r.unsupported,qpuSeconds:0}));
 }else throw Error("unknown command");
}
try{main()}catch(e){console.error("clifford verifier: "+e.message);process.exitCode=1}
