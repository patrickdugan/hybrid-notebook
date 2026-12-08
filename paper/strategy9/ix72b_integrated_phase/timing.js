"use strict";
const os=require("node:os"),{performance}=require("node:perf_hooks"),{createHash}=require("node:crypto"),{spawnSync}=require("node:child_process");
const {arms,modules,engine,cases,exact}=require("./study");
const [E,B,P,S,T,I,J]=modules(),all=cases(P,S,T),receipt=require("./receipt.json");
const selected=all.filter(({id,cohort,f})=>(["paired","common","disjoint","alternating"].includes(cohort)&&[10,15].includes(f.n)&&id.endsWith("-2"))||cohort==="generated");
const digest=z=>createHash("sha256").update(JSON.stringify(z.values)).digest("hex");
function check(id,a,z){const ref=receipt.fixed.rows.find(r=>r.id===id).values.find(v=>v.name===a.name);if(z.paid!==ref.work||z.visits!==ref.visits||z.retainedBytes!==ref.bytes||z.cache.hits!==ref.hits)throw Error("timing ledger "+id+" "+a.name);}
const mem=()=>{const v=process.memoryUsage();return {rss:v.rss,heapUsed:v.heapUsed,arrayBuffers:v.arrayBuffers,maxRssKiB:process.resourceUsage().maxRSS}};
if(process.argv[2]==="--memory"){
 const {id,f}=selected.find(x=>x.id===process.argv[3]),a=arms.find(a=>a.name===process.argv[4]);
 if(global.gc)global.gc();const before=mem(),z=T.run(engine(a,I,J),f,a),after=mem();
 check(id,a,z);console.log(JSON.stringify({id,name:a.name,before,after,hash:digest(z)}));
}else{
 const rows=[],memory=[],hashes={};
 for(const {id,f} of selected){
  const ref=B.state(E,f.gates,f.n,f.labels,B.stateQuote(f.gates,f.n,f.labels.length),1);
  function sample(a){
   if(global.gc)global.gc();const t=performance.now(),z=T.run(engine(a,I,J),f,a),ms=performance.now()-t;
   if(!exact(z.values,ref.values))throw Error("timing exact "+id);
   check(id,a,z);hashes[id]=digest(z);
   return {ms,work:z.paid,visits:z.visits,bytes:z.retainedBytes,hits:z.cache.hits};
  }
  for(const a of arms)for(let j=0;j<3;j++)sample(a);
  const samples=Object.fromEntries(arms.map(a=>[a.name,[]]));
  for(let rep=0;rep<11;rep++)for(let j=0;j<arms.length;j++){const a=arms[(rep+j)%arms.length];samples[a.name].push(sample(a))}
  for(const a of arms){const v=samples[a.name],ms=v.map(x=>x.ms).sort((a,b)=>a-b);rows.push({id,name:a.name,median:ms[5],samples:v})}
 }
 for(const id of ["paired-15-2","common-15-2","disjoint-15-2","generated-10-84"])for(const a of arms){
  const z=spawnSync(process.execPath,["--expose-gc",__filename,"--memory",id,a.name],{encoding:"utf8",timeout:120000});
  if(z.status!==0||z.error)throw Error("memory child "+id+" "+a.name+" "+z.stderr+" "+z.error);
  const v=JSON.parse(z.stdout);if(v.hash!==hashes[id])throw Error("memory exact");memory.push(v);
 }
 const gates=["paired-15-2","common-15-2"].map(id=>{
  const baseline=rows.find(x=>x.id===id&&x.name==="orbit").median,compact=rows.find(x=>x.id===id&&x.name==="orbit-compact").median;
  return {id,baseline,compact,ratio:compact/baseline,passes:compact<=.8*baseline};
 });
 console.log(JSON.stringify({schema:"ix72b-hosted-timing-v1",cpu:os.cpus()[0]?.model,node:process.version,platform:process.platform,gates,rows,memory},null,2));
}
