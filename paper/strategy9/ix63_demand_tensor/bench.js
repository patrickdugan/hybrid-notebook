"use strict";
// Machine-specific CPU timing harness. Exact results checked every run.
// node bench.js [qubits=8] [repetitions=5] [root=1]
const P=require("../ix56_quantum_observable_notebook/quantum"),E=require("./engine"),S=require("./scale"),os=require("node:os");
const n=Number(process.argv[2]||8),reps=Number(process.argv[3]||5),root=Number(process.argv[4]||1);
if(!Number.isInteger(n)||n<2||n>15||!Number.isInteger(reps)||reps<3||!Number.isInteger(root)||root<0)throw Error("arguments");
const ps=S.labels(P,n),g=P.circuit(root,n).gates,cut=g.length-1,den=g.reduce((s,x)=>s*BigInt(x.d),1n);
const cfgs=[{name:"state",state:true},{name:"demand-1",batch:1},{name:"demand-5",batch:5},{name:"demand-30",batch:30},{name:"float-statevector",numeric:true},...(n<=10?[{name:"packed",packed:true}]:[])];
const ref=E.createState(g,n,ps),truth=ps.map((p,id)=>{const r=ref.advance(id,1e9,1);if(!r.done)throw Error("reference budget");return BigInt(r.value)});
const rows=cfgs.map(c=>({name:c.name,ms:[],work:0,typedBytes:0}));let checksum=0n;
for(let j=-2;j<reps;j++)for(let k=0;k<cfgs.length;k++){
 const index=(k+((j+2)%cfgs.length))%cfgs.length,c=cfgs[index],start=process.hrtime.bigint();
 let v,values,spent=0,s={};
 if(c.numeric){const st=P.statevector(g,n);values=ps.map(p=>S.numeric(st,p,n))}
 else if(c.packed){v=E.createPacked(g,n,cut,{threshold:.75,format:"i64"});const r=v.advance(1e9,1);if(!r.ready)throw Error("packed budget");values=ps.map(p=>v.value(p));spent=r.spent+ps.length;s=v.snapshot()}
 else{v=c.state?E.createState(g,n,ps):E.createDemand(g,n,ps,{batch:c.batch,format:"i64"});values=ps.map((p,id)=>{const r=v.advance(id,1e9,1);if(!r.done)throw Error("budget");spent+=r.spent;return BigInt(r.value)});s=v.snapshot()}
 const elapsed=Number(process.hrtime.bigint()-start)/1e6;
 for(let i=0;i<ps.length;i++){if(c.numeric){if(Math.abs(values[i]-Number(truth[i])/Number(den))>1e-10)throw Error("numeric mismatch")}else{if(values[i]!==truth[i])throw Error("exact mismatch");checksum^=values[i]}}
 if(j>=0){rows[index].ms.push(elapsed);rows[index].work=c.numeric?null:spent;rows[index].typedBytes=c.numeric?null:s.demandPeakBytes??s.stateBytes??s.packedBytes??0}
}
for(const r of rows){const a=[...r.ms].sort((x,y)=>x-y);r.medianMs=a[Math.floor(a.length/2)]}
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,n,reps,root,checksum:String(checksum),rows},null,2));
