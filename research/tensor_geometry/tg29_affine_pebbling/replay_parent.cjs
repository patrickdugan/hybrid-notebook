"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const source=read("streaming.cjs"),anchor="\nconst fs=require";
if(!source.includes(anchor))throw Error("parent replay anchor");
const r=new Function(source.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0]),null,2)+'\\n';")(read("decoder.cjs"));
if(r!==read("streaming_receipt.json"))throw Error("TGB28 parent receipt mismatch");
console.log("TGB28_PARENT_RECEIPT_VERIFIED");
