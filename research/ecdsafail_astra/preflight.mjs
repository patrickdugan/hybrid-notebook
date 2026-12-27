// Read-only local preflight for the pinned public Lean challenge.
// This is a sanity check, not an alternative to the organizer's evaluator.
function score(q,t) {
  if(!Number.isSafeInteger(q)||!Number.isSafeInteger(t)||q<514||t<0)throw Error("invalid bounds");
  return BigInt(q)*BigInt(t);
}
function inside(path,prefix) {
  return typeof path==="string" && path.startsWith(prefix) && path.length>prefix.length &&
    !path.split("/").some(x=>x==="."||x===".."||x==="");
}
function assess(p,o,mode) {
  const u=p.upstream,b=u.bounds,errors=[];
  if(score(b.qubits,b.toffoli)!==BigInt(b.score))errors.push("baseline score mismatch");
  if(mode!=="baseline"&&mode!=="candidate")errors.push("unknown mode");
  if(!o.ancestor)errors.push("pinned commit is not an ancestor");
  if(mode==="baseline"&&o.head!==u.commit)errors.push("baseline HEAD mismatch");
  if(mode==="baseline"&&o.changed.length)errors.push("baseline is not clean");
  for(const name of o.changed)if(!inside(name,u.editable_prefix))errors.push("change outside entrant: "+name);
  for(const [name,hash] of Object.entries(u.frozen_blobs))
    if(o.blobs[name]!==hash)errors.push("frozen blob mismatch: "+name);
  if(mode==="baseline"&&o.blobs[u.source]!==u.entrant_blob)errors.push("baseline entrant mismatch");
  return {status:errors.length?"FAIL":"LOCAL_PREFLIGHT_PASS",mode,head:o.head,
    baselineScore:String(score(b.qubits,b.toffoli)),changedPaths:o.changed,errors,
    authoritativeEvaluator:"REQUIRED",officialScore:"NOT_MEASURED"};
}
function selfTest(p){
  const u=p.upstream,good={head:u.commit,ancestor:true,changed:[],blobs:{...u.frozen_blobs,[u.source]:u.entrant_blob}};
  const cases=[
    [good,"baseline",true],
    [{...good,head:"other"},"baseline",false],
    [{...good,ancestor:false},"candidate",false],
    [{...good,changed:[u.source]},"baseline",false],
    [{...good,head:"descendant",changed:[u.source]},"candidate",true],
    [{...good,changed:["ECDSAAdd/Challenge/Contract.lean"]},"candidate",false],
    [{...good,changed:["ECDSAAdd/Submission/Entrant/../escape"]},"candidate",false],
    [{...good,blobs:{...good.blobs,"lean-toolchain":"changed"}},"candidate",false],
    [{...good,blobs:{...good.blobs,[u.source]:"changed"}},"baseline",false],
    [{...good,changed:["ECDSAAdd/Submission/EntrantSibling/a.lean"]},"candidate",false]
  ];
  for(const [o,m,want] of cases)
    if((assess(p,o,m).status==="LOCAL_PREFLIGHT_PASS")!==want)throw Error("preflight control failed");
  const b=u.bounds,S=score(b.qubits,b.toffoli);
  if(!(score(b.qubits,b.toffoli-1)<S && score(b.qubits,b.toffoli)===S))throw Error("strict score rule");
  return {status:"PASS",syntheticControls:cases.length,strictScoreControl:"PASS",
    baselineScore:String(S),localCheckoutInspection:"NOT_RUN",officialEvaluation:"NOT_RUN"};
}
async function main(){
  const {readFileSync}=await import("node:fs");
  const {execFileSync}=await import("node:child_process");
  const {resolve}=await import("node:path");
  const manifest=JSON.parse(readFileSync(new URL("./source_pins.json",import.meta.url),"utf8"));
  const args=process.argv.slice(2);
  if(args.length===1&&args[0]==="--self-test"){console.log(JSON.stringify(selfTest(manifest),null,2));return}
  if(args.length!==2||!["--baseline","--candidate"].includes(args[0]))
    throw Error("usage: node preflight.mjs --self-test | --baseline PATH | --candidate PATH");
  const mode=args[0].slice(2),root=resolve(args[1]),u=manifest.upstream;
  const git=(a)=>execFileSync("git",["-C",root,...a],{encoding:"utf8",maxBuffer:64*1024*1024,stdio:["ignore","pipe","pipe"]});
  const head=git(["rev-parse","HEAD"]).trim();
  let ancestor=true;try{git(["merge-base","--is-ancestor",u.commit,head])}catch(e){ancestor=false}
  // --no-renames catches both old and new paths. Untracked ignored build caches
  // are outside this local check; the organizer scans the actual source tree.
  const changed=[...new Set((git(["diff","--no-renames","--name-only","-z",u.commit,"--"])+
    git(["ls-files","--others","--exclude-standard","-z"])).split("\0").filter(Boolean))].sort();
  const blobs={};for(const p of [...Object.keys(u.frozen_blobs),u.source]){
    try{blobs[p]=git(["hash-object","--no-filters","--",p]).trim()}catch(e){blobs[p]=null}
  }
  const report=assess(manifest,{head,ancestor,changed,blobs},mode);
  console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
}
if(typeof process!=="undefined")main().catch(e=>{console.error(e.message);process.exitCode=1});
