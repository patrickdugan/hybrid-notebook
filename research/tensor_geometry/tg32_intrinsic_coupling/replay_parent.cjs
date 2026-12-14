"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const s=read("hybrid.cjs"),anchor="\nconst fs=require";
if(!s.includes(anchor))throw Error("parent anchor");
const r=new Function(s.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0],arguments[1]),null,2)+'\\n';")(read("decoder.cjs"),read("factor.cjs"));
if(r!==read("hybrid_receipt.json"))throw Error("TGB31 parent receipt mismatch");
console.log("TGB31_PARENT_RECEIPT_VERIFIED");
