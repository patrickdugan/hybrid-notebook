"use strict";
// Timing receipts are diagnostics, separate from deterministic qualification.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),child=require("node:child_process");
const q=require("./qualify.js");
const timedConfigurations=["plain","packing-only","dag-only","packed-dag","packed-bounded-512"];
const stamp=()=>({wall:process.hrtime.bigint(),cpu:process.cpuUsage()});
function elapsed(s){const c=process.cpuUsage(s.cpu);return {wallMs:Number(process.hrtime.bigint()-s.wall)/1e6,cpuMs:(c.user+c.system)/1000};}
function accumulator(){
  const phases={},memory=[];
  function mark(phase){const m=process.memoryUsage();memory.push({phase,rssBytes:m.rss,heapUsedBytes:m.heapUsed,heapTotalBytes:m.heapTotal});}
  function measure(key,fn){const s=stamp(),r=fn(),e=elapsed(s),old=phases[key]||(phases[key]={wallMs:0,cpuMs:0});old.wallMs+=e.wallMs;old.cpuMs+=e.cpuMs;mark(key);return r;}
  return {phases,memory,mark,measure};
}
function checkRows(env,C,bundle,deadlines,{materialize=true}={},profile=null,prefix=""){
  const {ok}=env.core,measure=profile?profile.measure:(_key,fn)=>fn(),rows=[];
  ok(bundle.rows.length===deadlines.length,"timed schedule length");
  for(let i=0;i<deadlines.length;i++){
    const row=bundle.rows[i],d=deadlines[i];let max,faces;
    measure(prefix+"claims",()=>{
      ok(row.H===d.H&&row.targets.length===d.targets.length&&row.targets.every((t,j)=>t.H===d.H&&t.target===d.targets[j]),"timed external schedule");
      max=C.root("max",null,row.H);ok(max.p===row.max.p&&max.cost===row.max.cost,"timed maximum claim");
      faces=row.faces.map(f=>{const x=C.root("face",f.lambda,row.H);ok(x.lower===f.lower&&x.pmin===f.pmin&&x.pmax===f.pmax,"timed face claim");return f;});
      for(const target of row.targets)C.query(target);
    });
    const witnesses=[];
    if(materialize)measure(prefix+"concretePolicies",()=>{
      witnesses.push(C.checkMaterialized(row.H,"max",null,"max"));
      for(const t of row.targets)if(t.status==="CERTIFIED")witnesses.push(C.checkMaterialized(row.H,"face",t.lambda,"lo"),C.checkMaterialized(row.H,"face",t.lambda,"hi"));
    });
    rows.push({H:row.H,max,faces,targets:row.targets,witnesses});
  }
  return rows;
}
function runSample(name,config,payloadPath){
  const env=q.load(),graphStamp=stamp(),src=env.source(name),graph=elapsed(graphStamp);
  const readStamp=stamp(),wire=fs.readFileSync(payloadPath,"utf8"),fileRead=elapsed(readStamp);
  const profile=accumulator();profile.mark("beforeReplay");const totalStamp=stamp();
  const a=profile.measure("parse",()=>JSON.parse(wire));
  const d=profile.measure("decode",()=>config.packed?q.decode(env,a,name):{data:a.context,bundles:a.arms});
  const pc=q.makePC(env,config),results={},summaries={};
  for(const arm of ["coupled","direct"]){
    const C=profile.measure(arm+".setup",()=>pc.verifier(src.g,arm==="coupled"?d.data:{continuation:d.data.continuation}));
    profile.measure(arm+".bellman",()=>{for(const msg of d.bundles[arm].stream)C.append(msg);});
    const rows=checkRows(env,C,d.bundles[arm],src.frozen.deadlines,{},profile,arm+".");
    const r={rows,verification:C.stats(),setup:C.setup(),...(C.expectationStats?{expectations:C.expectationStats()}:{})};
    results[arm]=r;summaries[arm]={verification:r.verification,...(r.expectations?{expectations:r.expectations}:{})};
  }
  const total=elapsed(totalStamp),resource=process.resourceUsage();
  // Mathematical checks and digest comparison happen after measurement.
  const expected=JSON.parse(fs.readFileSync(path.join(__dirname,"qualification-"+name+".json"),"utf8")).results.find(r=>r.config.name==="plain");
  for(const arm of ["coupled","direct"]){q.checkLegacy(env,src,results[arm],arm);env.core.ok(q.digest(q.withoutDiagnostics(results[arm]))===expected.arms[arm].replaySha256,"timed replay matches deterministic receipt");}
  return {status:"CBS20_TIMED_REPLAY_PASS",name,config,graph,fileRead,total,phases:profile.phases,memory:{peakProcessRSSKiB:resource.maxRSS,maxObservedHeapUsedBytes:Math.max(...profile.memory.map(x=>x.heapUsedBytes)),boundaries:profile.memory},summaries};
}
function median(xs){const a=xs.slice().sort((a,b)=>a-b),k=Math.floor(a.length/2);return a.length%2?a[k]:(a[k-1]+a[k])/2;}
function summarize(samples){
  const phases={};for(const key of Object.keys(samples[0].phases))phases[key]={wallMs:median(samples.map(x=>x.phases[key].wallMs)),cpuMs:median(samples.map(x=>x.phases[key].cpuMs))};
  return {total:{wallMs:median(samples.map(x=>x.total.wallMs)),cpuMs:median(samples.map(x=>x.total.cpuMs))},phases,peakProcessRSSKiB:Math.max(...samples.map(x=>x.memory.peakProcessRSSKiB)),maxObservedHeapUsedBytes:Math.max(...samples.map(x=>x.memory.maxObservedHeapUsedBytes))};
}
function benchmark(name,repetitions=3,selected=timedConfigurations){
  if(!q.cases.includes(name)||!Number.isInteger(repetitions)||repetitions<1||repetitions>9)throw Error("case/repetition domain");
  if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||!selected.every(n=>timedConfigurations.includes(n)))throw Error("timing configuration domain");
  const env=q.load(),a=JSON.parse(fs.readFileSync(q.artifactPath(name),"utf8")),d=q.decode(env,a,name);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),"cbs20-benchmark-")),raw=path.join(temp,"plain.json");
  fs.writeFileSync(raw,JSON.stringify({version:1,name,context:d.data,arms:d.bundles}));
  const samples=Object.fromEntries(selected.map(x=>[x,[]])),order=[];
  try{
    for(let i=0;i<repetitions;i++){
      const row=i%2?selected.slice().reverse():selected.slice();order.push(row);
      for(const configName of row){
        const config=q.configurations.find(x=>x.name===configName),file=config.packed?q.artifactPath(name):raw;
        const r=child.spawnSync(process.execPath,["--max-old-space-size=1024",__filename,"sample",name,configName,file],{encoding:"utf8",maxBuffer:16*1024*1024,timeout:900000});
        if(r.error||r.status!==0)throw Error("benchmark child "+configName+": "+(r.error?.message||r.stderr));
        samples[configName].push(JSON.parse(r.stdout));
      }
    }
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
  const medians=Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,summarize(v)]));
  return {status:"CBS20_BENCHMARK_PASS",name,node:process.version,versions:process.versions,availableParallelism:os.availableParallelism(),concurrentWork:process.env.CBS20_BENCH_CONTEXT||"Other host workload uncontrolled",platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,repetitions,order,scope:"fresh Node process and verification sessions for every sample; paired alternating configuration order; both direct and coupled arms; JSON parsing, packed decoding, checked setup, all Bellman suffixes, claims and concrete policies included; original graph construction and file read measured separately; process startup, proof discovery/production, and post-measurement parity checks excluded; no warm-up",memoryScope:"process peak RSS includes dependency loading, original graph, source fixtures, payload, parsing, verifier and policy evaluation; heap maximum is sampled only at phase boundaries and is a lower bound on peak live heap; entry caps do not bound total memory",medians,samples};
}
function amortization(name,configName="packed-bounded-512"){
  const env=q.load(),src=env.source(name),a=JSON.parse(fs.readFileSync(q.artifactPath(name),"utf8")),d=q.decode(env,a,name);
  const config=q.configurations.find(x=>x.name===configName);if(!config)throw Error("unknown cache configuration");
  const pc=q.makePC(env,config),result={};
  for(const arm of ["coupled","direct"]){
    const data=arm==="coupled"?d.data:{continuation:d.data.continuation},bundle=d.bundles[arm],tables=new Map();
    for(const m of bundle.stream){
      const key=m.kind==="max"?"max":m.price,old=tables.get(key);
      if(old){env.core.ok(old.rows.length===m.start,"contiguous table inventory");old.rows.push(...m.rows);}
      else{env.core.ok(m.start===0,"first table prefix");tables.set(key,{kind:m.kind,price:m.price,rows:m.rows.slice()});}
    }
    const order=src.frozen.deadlines.map((x,i)=>({d:x,row:bundle.rows[i]})).sort((a,b)=>a.d.H-b.d.H);
    function schedule(reuse){
      let C=null;const lengths=new Map(),batches=[];let setup={wallMs:0,cpuMs:0},bellman={wallMs:0,cpuMs:0},queryAndConcretePolicies={wallMs:0,cpuMs:0},actions=0,terms=0,rows=0;
      for(const {d:deadline,row} of order){
        if(!reuse||!C){const s=stamp();C=pc.verifier(src.g,data);const e=elapsed(s);setup.wallMs+=e.wallMs;setup.cpuMs+=e.cpuMs;lengths.clear();}
        const before=C.stats(),b=stamp();
        for(const [key,t] of tables){const start=lengths.get(key)||0,end=Math.min(deadline.H+1,t.rows.length);if(end>start){C.append({kind:t.kind,price:t.price,start,rows:t.rows.slice(start,end)});lengths.set(key,end);}}
        const e=elapsed(b);bellman.wallMs+=e.wallMs;bellman.cpuMs+=e.cpuMs;
        const t=stamp(),checked=checkRows(env,C,{rows:[row]},[deadline]),qe=elapsed(t);queryAndConcretePolicies.wallMs+=qe.wallMs;queryAndConcretePolicies.cpuMs+=qe.cpuMs;
        env.core.ok(JSON.stringify(checked[0].max)===JSON.stringify(row.max),"incremental root parity");
        const after=C.stats(),delta={actions:after.actions-before.actions,terms:after.terms-before.terms,rows:after.rows-before.rows};actions+=delta.actions;terms+=delta.terms;rows+=delta.rows;
        batches.push({H:deadline.H,delta,bellman:e,queryAndConcretePolicies:qe});
      }
      return {work:{actions,terms,rows},setup,bellman,queryAndConcretePolicies,batches,finalExpectations:C.expectationStats?.()};
    }
    const cold=schedule(false),shared=schedule(true);
    env.core.ok(shared.work.actions===src.frozen[arm].visits,"reuse verifies every table action once");
    const C=pc.verifier(src.g,data);for(const msg of bundle.stream)C.append(msg);
    const reads={};for(const count of [1,10,100]){
      const before=C.stats(),s=stamp();for(let i=0;i<count;i++)checkRows(env,C,bundle,src.frozen.deadlines,{materialize:false});
      const time=elapsed(s),after=C.stats();env.core.ok(after.actions===before.actions&&after.rows===before.rows,"cached queries have zero Bellman work");
      reads[count]={...time,queries:after.queries-before.queries,bellmanActions:after.actions-before.actions};
    }
    result[arm]={cold,shared,reads};
  }
  return {status:"CBS20_AMORTIZATION_PASS",name,config,node:process.version,concurrentWork:process.env.CBS20_BENCH_CONTEXT||"Other host workload uncontrolled",scope:"ascending horizons 8,12,16 with the frozen price inventory known initially; fresh context per horizon versus one append-only context; query comparisons include concrete policy evaluation; repeated reads reuse a fully checked prefix and exclude policy rematerialization; timings diagnostic, deterministic work counts authoritative",arms:result};
}
module.exports={timedConfigurations,checkRows,runSample,benchmark,amortization};
if(require.main===module){
  const [cmd,name,arg,extra]=process.argv.slice(2);
  if(cmd==="sample")console.log(JSON.stringify(runSample(name,q.configurations.find(x=>x.name===arg),extra)));
  else if(cmd==="case")console.log(JSON.stringify(benchmark(name,arg===undefined?3:Number(arg),extra?extra.split(","):timedConfigurations)));
  else if(cmd==="amortization")console.log(JSON.stringify(amortization(name,arg||"packed-bounded-512")));
  else throw Error("use case NAME [REPETITIONS], amortization NAME [CONFIG], or internal sample");
}
