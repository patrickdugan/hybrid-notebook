"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const s=read("pebbling.cjs"),anchor="\nconst fs=require";
if(!s.includes(anchor))throw Error("parent replay anchor");
const result=new Function(s.split(anchor)[0]+"\nreturn JSON.stringify(campaign(arguments[0]),null,2)+'\\n';")(read("decoder.cjs"));
if(result!==read("pebbling_receipt.json"))throw Error("TGB29 parent receipt mismatch");
console.log("TGB29_PARENT_RECEIPT_VERIFIED");
