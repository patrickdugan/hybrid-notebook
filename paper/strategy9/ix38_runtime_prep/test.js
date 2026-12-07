"use strict";
const {makeKernels}=require("./kernel"),plan=require("./plan.json");
const K=makeKernels(),all=process.argv.includes("--all"),rows=plan.cases.filter(x=>all||x.split==="calibration"&&x.d<=128);
const results=rows.map(s=>K.verify(s));
console.log(JSON.stringify({cases:results.length,queries:results.reduce((a,x)=>a+x.queries,0),checks:results.reduce((a,x)=>a+x.checks,0),details:results},null,2));
