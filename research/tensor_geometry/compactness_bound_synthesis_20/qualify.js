"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),zlib=require("node:zlib");
const {cases,load}=require("./deps.js");
const encoded=x=>JSON.stringify(x);
const digest=x=>crypto.createHash("sha256").update(typeof x==="string"?x:encoded(x)).digest("hex");
const artifactPath=(name,dir=__dirname)=>path.join(dir,"packed-"+name+".json");
function withoutDiagnostics(r){const {expectations,...rest}=r;return rest;}
function compareRows(core,bundle,ref){
  const {ok}=core;ok(bundle.rows.length===ref.rows.length,"frozen row count");let faces=0,targets=0;
  for(let i=0;i<ref.rows.length;i++){
    const a=bundle.rows[i],b=ref.rows[i];
    ok(a.H===b.H&&encoded(a.max)===encoded(b.max)&&encoded(a.faces)===encoded(b.faces),"frozen endpoints");
    ok(a.targets.length===b.targets.length,"frozen target count");
    for(let j=0;j<b.targets.length;j++){
      const x=a.targets[j],y=b.targets[j];
      ok(x.status===y.status&&encoded(x.trail)===encoded(y.trail),"frozen query path");
      if(x.status==="CERTIFIED")ok(x.cost===y.cost&&x.p===y.p&&x.lambda===y.lambda,"frozen sharp result");
      else ok(x.max_probability===y.max_probability,"frozen infeasibility");
      targets++;
    }
    faces+=a.faces.length;
  }
  return {maxima:ref.rows.length,faces,targets};
}
function decode(env,a,name){
  env.core.ok(a.version===1&&a.name===name&&a.context&&a.arms,"artifact identity");
  const data={...a.context,coupling:env.dag.unpackCoupling(a.context.coupling)};
  const bundles={};for(const arm of ["coupled","direct"]){const x=a.arms[arm];bundles[arm]={stream:env.dag.unpack(x.stream),rows:x.rows};}
  return {data,bundles};
}
function prepare(env,name,g,frozen){
  if(name==="cap3-serial"){
    const p=require("../compactness_bound_synthesis_17/cap3-serial-proof.json");
    return {data:{continuation:p.stationaryCertificate,stationary:p.stationary,coupling:p.coupling},discovery:null};
  }
  const composedPath=path.join(__dirname,"composed-"+name+"-proof.json");
  if(name==="cap4-strict-full"&&fs.existsSync(composedPath)){
    const p=JSON.parse(fs.readFileSync(composedPath,"utf8")),stage=p.arms?.prune_mutual?.stages?.[0];
    env.core.ok(p.version===1&&p.name===name&&stage?.kind==="prune","frozen composed context identity");
    const data={...p.base,coupling:env.dag.unpackCoupling(stage.proof)};
    env.core.ok(data.continuation.lower.every((v,i)=>v===frozen.certificate.lower[i]),"reused frozen continuation");
    env.plain.open(g,data); // Independently check on this actual original graph.
    return {data,discovery:{source:path.basename(composedPath),componentSha256:digest({base:p.base,prune:stage.proof}),performed:false}};
  }
  const a=env.pipeline.prepare(g,"coupled");
  env.core.ok(a.certificate.lower.every((v,i)=>v===frozen.certificate.lower[i]),"frozen continuation");
  return {data:{continuation:a.certificate,stationary:a.Q.proof,coupling:a.proof},discovery:{stationary:a.Q.work,simulation:a.simulation,solver:a.solver}};
}
function build(name,env=load(),progress=()=>{}){
  const {core}=env,{g,S,frozen}=env.source(name);progress("prepare");
  const {data,discovery}=prepare(env,name,g,frozen);
  const producer=env.pc.main(core,env.risk,env.stat,env.cp,env.dag.makeExpectation),bundles={},work={},parity={};
  for(const arm of ["coupled","direct"]){
    progress("produce "+arm);let b;
    if(name==="cap4-strict-full"&&arm==="direct"){
      // The original checker still checks every original Bellman action. The
      // producer saves arithmetic by lifting an already produced reduced table.
      const ctx=env.plain.open(g,data),source=bundles.coupled;let witnessLifts=0;
      const stream=source.stream.map(msg=>({...msg,rows:msg.rows.map(row=>ctx.map.map((v,u)=>{
        const entry=row[v],n=msg.kind==="face"?3:2;
        return entry.map((x,k)=>{if(k<n||x<0)return x;witnessLifts++;return ctx.lift[u][x];});
      }))}));
      b={stream,rows:source.rows};
      const checked=producer.replay(g,{continuation:data.continuation},b,frozen.deadlines);
      b.producer={method:"lift-checked-coupled-table",actions:0,terms:0,rows:stream.reduce((s,m)=>s+m.rows.length*g.n,0),witnessLifts};b.verification=checked.verification;
    }else b=producer.produce(g,arm==="coupled"?data:{continuation:data.continuation},frozen.deadlines);
    parity[arm]=compareRows(core,b,frozen[arm]);
    core.ok(b.verification.actions===frozen[arm].visits,"frozen independent verification visits");
    bundles[arm]={stream:b.stream,rows:b.rows};work[arm]={producer:b.producer,verification:b.verification};
  }
  const artifact={version:1,name,context:{...data,coupling:env.dag.packCoupling(data.coupling)},arms:{}};
  for(const arm of ["coupled","direct"])artifact.arms[arm]={stream:env.dag.pack(bundles[arm].stream),rows:bundles[arm].rows};
  const unpacked=decode(env,artifact,name);
  core.ok(encoded(unpacked.data)===encoded(data)&&encoded(unpacked.bundles)===encoded(bundles),"lossless complete artifact");
  return {artifact,receipt:{status:"CBS20_ARTIFACT_BUILD_PASS",name,spec:S,deadlines:frozen.deadlines,artifactSha256:digest(artifact),parity,work,discovery}};
}
function dimensions(g){return {states:g.n,actions:g.actions.reduce((s,a)=>s+a.length,0)};}
function byteCounts(a){const s=encoded(a);return {raw:Buffer.byteLength(s),gzip:zlib.gzipSync(s,{level:9}).length};}
function sizes(a,decoded){
  const {data,bundles}=decoded,raw={version:1,name:a.name,context:data,arms:bundles};
  const arms={};
  for(const arm of ["coupled","direct"]){
    const context=arm==="coupled"?data:{continuation:data.continuation};
    const packedContext=arm==="coupled"?a.context:{continuation:a.context.continuation};
    const b=bundles[arm],p=a.arms[arm];
    arms[arm]={context:{original:byteCounts(context),packed:byteCounts(packedContext)},stream:{original:byteCounts(b.stream),packed:byteCounts(p.stream)},claims:byteCounts(b.rows),complete:{original:byteCounts({context,...b}),packed:byteCounts({context:packedContext,...p})}};
  }
  return {scope:"UTF-8 JSON payload; no trailing newline; gzip level 9; complete includes context, table stream and claims; combined shares continuation once; original model graph and discovery diagnostics excluded",combined:{original:byteCounts(raw),packed:byteCounts(a)},arms};
}
const configurations=[
  {name:"plain",packed:false,engine:"plain"},
  {name:"packing-only",packed:true,engine:"plain"},
  {name:"dag-only",packed:false,engine:"dag"},
  {name:"packed-dag",packed:true,engine:"dag"},
  ...[0,64,256,512,2048].map(cap=>({name:"packed-bounded-"+cap,packed:true,engine:"bounded",caps:{maxValues:cap,maxNodes:cap===0?0:2048,maxObjects:cap===0?0:8192}}))
];
function configurationsFor(name){
  // Four complete cap sweeps already exercise saturation. The second large
  // controller retains the full five-way encoding/arithmetic factorial.
  return name==="cap4-strict-full"?configurations.filter(x=>["plain","packing-only","dag-only","packed-dag","packed-bounded-512"].includes(x.name)):configurations;
}
function makePC(env,config){
  const factory=config.engine==="plain"?null:config.engine==="dag"?env.dag.makeExpectation:(c,g)=>env.bounded.makeBoundedExpectation(c,g,config.caps);
  return env.pc.main(env.core,env.risk,env.stat,env.cp,factory);
}
function replayArm(env,src,a,decoded,arm,config,{materialize=true}={}){
  const d=config.packed?decode(env,a,src.S.name):decoded;
  return makePC(env,config).replay(src.g,arm==="coupled"?d.data:{continuation:d.data.continuation},d.bundles[arm],src.frozen.deadlines,{materialize});
}
function checkLegacy(env,src,r,arm){
  const {ok}=env.core;compareRows(env.core,r,src.frozen[arm]);
  ok(r.verification.actions===src.frozen[arm].visits,"frozen verification visits");
  const old=src.legacy[arm];
  if(old){
    ok(encoded(r.verification)===encoded(old.proofOnly)&&encoded(r.setup)===encoded(old.setup)&&encoded(r.rows)===encoded(old.rows),"complete CBS18 replay parity");
  }
}
function replay(name,{artifact=null,env=load(),configs=configurationsFor(name),progress=()=>{},onConfig=()=>{}}={}){
  const src=env.source(name),a=artifact||JSON.parse(fs.readFileSync(artifactPath(name),"utf8")),d=decode(env,a,name),{ok}=env.core;
  ok(d.data.continuation.lower.every((x,i)=>x===src.frozen.certificate.lower[i]),"externally frozen continuation");
  const expected={},results=[],artifactSha256=digest(a);
  for(const config of configs){
    const arms={};
    for(const arm of ["coupled","direct"]){
      progress(config.name+" "+arm);
      const r=replayArm(env,src,a,d,arm,config);checkLegacy(env,src,r,arm);
      const canonical=encoded(withoutDiagnostics(r));
      if(expected[arm]===undefined)expected[arm]=canonical;else ok(canonical===expected[arm],"cache-independent full replay including witnesses");
      if(config.engine==="bounded"){
        const e=r.expectations,c=config.caps;
        ok(e.nodes<=c.maxNodes&&e.values<=c.maxValues&&e.objectInsertions<=c.maxObjects,"all cache capacities");
        ok(e.calls===e.hits+e.trivial+e.misses+e.valueFallbacks,"cache call accounting");
      }
      arms[arm]={replaySha256:digest(canonical),verification:r.verification,setup:r.setup,...(r.expectations?{expectations:r.expectations}:{})};
    }
    results.push({config,arms});
    onConfig({status:"CBS20_CONFIGURATIONS_CHECKED",name,artifactSha256,completed:results.length,total:configs.length,results});
  }
  const ctx=env.plain.open(src.g,d.data);
  return {status:"CBS20_EXACT_REPLAY_PASS",name,artifactSha256,model:{original:dimensions(src.g),coupled:dimensions(ctx.g)},deadlines:src.frozen.deadlines,comparison:{coupled:"full frozen CBS18 replay",direct:src.legacy.direct?"full frozen CBS18 replay":"frozen CBS17 endpoints and visits; new concrete materialization; exact cross-configuration replay parity"},sizes:sizes(a,d),results};
}
module.exports={cases,configurations,configurationsFor,artifactPath,load,build,decode,prepare,compareRows,checkLegacy,withoutDiagnostics,sizes,makePC,replayArm,replay,digest,dimensions};
if(require.main===module){
  const [cmd,name,dir]=process.argv.slice(2);
  if(!cases.includes(name))throw Error("registered case required");
  if(cmd==="build"){
    const {artifact,receipt}=build(name,load(),x=>console.error(name+" "+x));fs.writeFileSync(artifactPath(name,dir||__dirname),encoded(artifact)+"\n");console.log(encoded(receipt));
  }else if(cmd==="replay"){
    const checkpoint=path.join(os.tmpdir(),"cbs20-qualification-progress-"+name+".json");
    console.log(encoded(replay(name,{progress:x=>console.error(name+" "+x),onConfig:x=>{
      const temp=checkpoint+"."+process.pid+".tmp";fs.writeFileSync(temp,encoded(x)+"\n");fs.renameSync(temp,checkpoint);
      console.error(name+" checked "+x.completed+"/"+x.total+" configurations; checkpoint "+checkpoint);
    }})));
  }
  else throw Error("use build NAME [OUTPUT_DIRECTORY] or replay NAME");
}
