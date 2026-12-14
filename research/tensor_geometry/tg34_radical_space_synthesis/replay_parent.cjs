"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const s=read("partition.cjs"),anchor="\nconst fs=require";
if(!s.includes(anchor))throw Error("parent anchor");
const r=new Function(s.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0],arguments[1],arguments[2],arguments[3]),null,2)+'\\n';")(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs"),read("intrinsic.cjs"));
if(crypto.createHash("sha256").update(r,"utf8").digest("hex")!=="063c2ea0a62dbe5de3e0571c8a4adced925d8a81f96cf22597dbc1ba873bb76b")throw Error("TGB33 parent receipt mismatch");
console.log("TGB33_PARENT_RECEIPT_VERIFIED");
