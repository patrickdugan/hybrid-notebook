"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const s=read("radical.cjs"),anchor="\nconst fs=require";
if(!s.includes(anchor))throw Error("parent anchor");
const r=new Function(s.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0],arguments[1],arguments[2],arguments[3],arguments[4]),null,2)+'\\n';")(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs"),read("intrinsic.cjs"),read("partition.cjs"));
if(r!==read("radical_receipt.json"))throw Error("TGB34 parent receipt mismatch");
console.log("TGB34_PARENT_RECEIPT_VERIFIED");
