"use strict";
// Cross-runtime receipts: compare numeric values to the declared tolerance,
// and every other value, key, array position and decision exactly.
const fs=require("node:fs"),path=require("node:path"),H=require("./hardware-report");
function verify(a,b,p="$"){
 if(typeof a!==typeof b)throw Error("type mismatch "+p);
 if(typeof a==="number"){if(!Number.isFinite(a)||!Number.isFinite(b)||(Number.isInteger(a)&&Number.isInteger(b)?a!==b:Math.abs(a-b)>1e-12))throw Error("number mismatch "+p+": "+a+" != "+b);return 1}
 if(a===null||typeof a!=="object"){if(a!==b)throw Error("value mismatch "+p);return 1}
 if(b===null||Array.isArray(a)!==Array.isArray(b))throw Error("structure mismatch "+p);
 const ka=Object.keys(a),kb=Object.keys(b);if(ka.length!==kb.length||ka.some((k,i)=>k!==kb[i]))throw Error("key mismatch "+p);
 return 1+ka.reduce((n,k)=>n+verify(a[k],b[k],p+"."+k),0);
}
function read(p){return JSON.parse(fs.readFileSync(p,"utf8"))}
function run(receiptPath,out){
 const dir=path.join(__dirname,"example"),receipt=read(receiptPath),r=read(path.join(out,"report.json")),expected=read(path.join(dir,"fez-report.json"));
 let checks=verify(read(path.join(dir,"fez-test-receipt.json")),receipt)+verify(expected,r);
 if(fs.readFileSync(path.join(out,"report.html"),"utf8")!==H.series(r))throw Error("generated HTML does not match report");
 // The checked-in example and runtime report must each render their own data.
 if(fs.readFileSync(path.join(dir,"fez-report.html"),"utf8")!==H.series(expected))throw Error("archived HTML does not match report");
 const renderStable=x=>H.series({...x,audit:{...x.audit,maxError:0}});
 if(renderStable(r)!==renderStable(expected))throw Error("displayed report drift");
 console.log(JSON.stringify({checks,generatedAudit:receipt.audit,structureAndDecisions:"exact",numericTolerance:1e-12,html:"matches data and stable displayed fields"}));
}
module.exports={verify};
if(require.main===module)run(process.argv[2],process.argv[3]);
