"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const s=read("intrinsic.cjs"),anchor="\nconst fs=require";
if(!s.includes(anchor))throw Error("parent anchor");
const r=new Function(s.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0],arguments[1],arguments[2]),null,2)+'\\n';")(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs"));
if(r!==read("intrinsic_receipt.json"))throw Error("TGB32 parent receipt mismatch");
console.log("TGB32_PARENT_RECEIPT_VERIFIED");
