"use strict";
// Local Node CPU timing harness. Timing receipts are machine-specific.
// node bench.js [qubits=6] [repetitions=7] [roots=6]
// Run on an otherwise idle host. No timing is used by acquisition decisions.
const P=require("../ix56_quantum_observable_notebook/quantum"),E=require("./engine");
const os=require("node:os");
const n=Number(process.argv[2]||6),reps=Number(process.argv[3]||7),roots=Number(process.argv[4]||6);
if(!Number.isInteger(n)||n<2||n>10||!Number.isInteger(reps)||reps<3||!Number.isInteger(roots)||roots<1||roots>60)throw Error("arguments");
const configs=[{format:"f64",threshold:0},{format:"f64",threshold:.5},{format:"f64",threshold:.75},{format:"f64",threshold:1},{format:"i64",threshold:.75}];
const results=[];let checksum=0n;
for(let root=0;root<roots;root++){
 const gates=P.circuit(root,n).gates,cut=gates.length-1;
 const times=configs.map(c=>({config:c,ms:[],bytes:0,work:0}));
 for(let j=-2;j<reps;j++)for(let k=0;k<configs.length;k++){
  const index=(k+((j+2)%configs.length))%configs.length,c=configs[index],t=process.hrtime.bigint(),v=E.createPacked(gates,n,cut,c),r=v.advance(1000000000,1),elapsed=Number(process.hrtime.bigint()-t)/1e6;
  if(!r.ready)throw Error("incomplete timing run");
  checksum^=v.value(0)^v.value(1)^v.value(4**n-1);
  if(j>=0){times[index].ms.push(elapsed);times[index].bytes=v.snapshot().packedBytes;times[index].work=r.spent}
 }
 for(const t of times){const sorted=[...t.ms].sort((a,b)=>a-b);t.median=sorted[Math.floor(sorted.length/2)]}
 results.push({root,kind:root%3,depth:gates.length,times});
}
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,n,reps,roots,checksum:String(checksum),results},null,2));
