"use strict";
const os=require("node:os"),{performance}=require("node:perf_hooks"),{arms,modules}=require("./study");
const [E,B,P,S,T,I,J]=modules(),rows=[];
const cases=[];
for(const n of [10,15])for(const mode of ["paired","common","alternating","disjoint"])cases.push({id:mode+"-"+n,f:T.fixture(n,2,mode,2)});
for(const n of [8,10])for(const root of [72,84])cases.push({id:"generated-"+n+"-"+root,f:{n,gates:P.circuit(root,n).gates,labels:S.labels(P,n),group:5}});
for(const {id,f} of cases){
 const ref=B.state(E,f.gates,f.n,f.labels,B.stateQuote(f.gates,f.n,f.labels.length),1);
 const sample=a=>{const t=performance.now(),z=T.run(a.name==="fresh"||a.name==="orbit"?J:I,f,a),ms=performance.now()-t;if(z.values.length!==ref.values.length||!z.values.every((v,i)=>v===ref.values[i]))throw Error("timing exact");return {ms,work:z.paid,bytes:z.retainedBytes,visits:z.visits}};
 for(const a of arms)for(let j=0;j<3;j++)sample(a);
 const samples=Object.fromEntries(arms.map(a=>[a.name,[]]));
 for(let rep=0;rep<11;rep++)for(let j=0;j<arms.length;j++){
  const a=arms[(j+rep)%arms.length];if(global.gc)global.gc();samples[a.name].push(sample(a));
 }
 for(const a of arms){const v=samples[a.name],ms=v.map(x=>x.ms).sort((a,b)=>a-b);if(!v.every(x=>x.work===v[0].work&&x.visits===v[0].visits))throw Error("timing ledger");rows.push({id,name:a.name,median:ms[5],samples:v});}
}
console.log(JSON.stringify({schema:"ix71-hosted-timing-v1",node:process.version,cpu:os.cpus()[0]?.model,platform:process.platform,rows},null,2));
