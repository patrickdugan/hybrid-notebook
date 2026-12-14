"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const source=read("factor.cjs"),anchor="\nconst fs=require";
if(!source.includes(anchor))throw Error("parent replay anchor");
const result=new Function(source.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0]),null,2)+'\\n';")(read("decoder.cjs"));
if(result!==read("factor_receipt.json"))throw Error("TGB30 parent receipt mismatch");
console.log("TGB30_PARENT_RECEIPT_VERIFIED");
