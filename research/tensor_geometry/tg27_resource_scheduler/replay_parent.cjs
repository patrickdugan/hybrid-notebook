"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const src=read("parallel.cjs"),anchor="\nconst fs=require";
if(!src.includes(anchor))throw Error("parent replay anchor");
const r=new Function(src.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0],arguments[1]),null,2)+'\\n';")(read("decoder.cjs"),read("synthesis.cjs"));
if(r!==read("parallel_receipt.json"))throw Error("TGB26 parent receipt mismatch");
console.log("TGB26_PARENT_RECEIPT_VERIFIED");
