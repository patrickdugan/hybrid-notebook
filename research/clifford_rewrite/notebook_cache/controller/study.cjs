"use strict";
const A=require("./controller.cjs"),old=require("../separator/engine.cjs");
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),cp=require("node:child_process");
const hash=x=>crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
const fixtureSpecs=[];
for(const [n,depth,seed] of [[6,8,95201],[8,10,95202],[10,12,95203]])for(const budget of [2096,8384])for(const [k,kind] of ["mixed","burst"].entries())fixtureSpecs.push({n,depth,seed,budget,kind,traceSeed:seed+990+31*k+budget});
function prepare(s){const B=A.E.base(s.n,s.depth,s.seed);return {B,...A.mixed(B,s.traceSeed,s.kind)}}
function evaluate(B,arrivals,mode,budget){return mode==="adaptive"?A.adaptive(B,arrivals,budget):A.fixed(B,arrivals,mode,budget)}
const modes=[...A.MODES,"adaptive"];
if(process.argv[2]==="--memory"){
 const index=Number(process.argv[3]),mode=process.argv[4],s=fixtureSpecs[index],{B,arrivals}=prepare(s);
 const before=process.memoryUsage(),start=process.hrtime.bigint(),r=evaluate(B,arrivals,mode,s.budget),ns=Number(process.hrtime.bigint()-start);
 const after=process.memoryUsage(),ru=process.resourceUsage();
 console.log(JSON.stringify({index,mode,ns,before,after,maxRSSKiB:ru.maxRSS,truth:hash(r.out),retained:r.ledger.retained_typed_bytes}));process.exit(0);
}
// Verify the refactor against the original pinned exact engine: all
// original arms, width/budget cells, and three development patterns.
let streamChecks=0;
for(const [n,d,seed] of [[6,8,84201],[8,10,84202],[10,12,84203]]){
 const B=A.E.base(n,d,seed);
 for(const pattern of ["repeat","cone","disjoint"])for(const budget of [2096,8384]){
  const req=A.E.fixture(B,pattern);
  for(const mode of A.MODES){
   const x=old.meterRun(B,req,mode,budget),y=A.E.meterRun(B,req,mode,budget);
   assert.deepEqual(x,y,"stream refactor parity");if(x)streamChecks+=req.flat().length;
  }
 }
}
assert.equal(streamChecks,7488);
const rows=[],timing=[];let comparisons=0,controls=0;
for(const s of fixtureSpecs){
 const {B,arrivals,privatePattern}=prepare(s),ref=A.E.oracle(B,arrivals);
 const ledgers={},samples=Object.fromEntries(modes.map(m=>[m,[]]));
 // One warmup for each implementation, then 5 rotated-order cold sessions.
 for(const m of modes){const x=evaluate(B,arrivals,m,s.budget);assert.deepEqual(x.out,ref)}
 for(let rep=0;rep<5;rep++)for(let i=0;i<modes.length;i++){
  const m=modes[(rep+i)%modes.length],start=process.hrtime.bigint(),x=evaluate(B,arrivals,m,s.budget),ns=Number(process.hrtime.bigint()-start);
  assert.deepEqual(x.out,ref,"exact result "+m);
  assert(x.ledger.retained_typed_bytes<=s.budget,"retention budget");
  const stable={ledger:x.ledger,choices:x.choices,...(m==="adaptive"?{discoveries:x.discoveries,segments:x.segments}: {})};
  if(!rep){ledgers[m]=stable;comparisons+=arrivals.flat().length}else assert.deepEqual(stable,ledgers[m],"deterministic ledger");
  samples[m].push(ns);
 }
 // Causal prefix invariance, including abrupt termination: each prefix
 // is replayed against the full trace decisions without any future data.
 for(const k of [1,4,9,17]){
  const x=A.adaptive(B,arrivals.slice(0,k),s.budget);
  assert.deepEqual(x.out,ref.slice(0,k));assert.deepEqual(x.choices,ledgers.adaptive.choices.slice(0,k));controls++;
 }
 rows.push({...s,requests:arrivals.flat().length,hidden_demand:privatePattern,truth_sha256:hash(ref),arms:ledgers});
 timing.push({...s,samples_ns:samples,median_ns:Object.fromEntries(modes.map(m=>[m,median(samples[m])]))});
}
const strata=[];
for(const n of [6,8,10])for(const budget of [2096,8384]){
 const indices=rows.map((r,i)=>r.n===n&&r.budget===budget?i:-1).filter(i=>i>=0);
 const work=Object.fromEntries(modes.map(m=>[m,indices.reduce((sum,i)=>sum+rows[i].arms[m].ledger.charged_units,0)]));
 strata.push({n,budget,indices,work,best_fixed_work:A.MODES.reduce((a,b)=>work[a]<=work[b]?a:b)});
}
// The best fixed policy per known width/cap stratum is selected after
// measurement, on the test traces, as a conservative comparator. It is
// not an online oracle and never switches by hidden demand.
const perf=strata.map(s=>{
 const sums=Object.fromEntries(modes.map(m=>[m,s.indices.reduce((a,i)=>a+timing[i].median_ns[m],0)]));
 const best=A.MODES.reduce((a,b)=>sums[a]<=sums[b]?a:b);
 return {n:s.n,budget:s.budget,sums_ns:sums,best_fixed:best,baseline_ns:sums[best],adaptive_ns:sums.adaptive};
});
const baseline=perf.reduce((s,r)=>s+r.baseline_ns,0),adaptive=perf.reduce((s,r)=>s+r.adaptive_ns,0),improvement=1-adaptive/baseline;
const workBase=strata.reduce((a,s)=>a+s.work[s.best_fixed_work],0),workAdaptive=strata.reduce((a,s)=>a+s.work.adaptive,0);
// Measure process-level high-water RSS in fresh subprocesses for all
// modes on the 10-wire mixed and 8-wire mixed large-cap cases, and
// adaptive/fresh on all other cases. This includes process startup, fixed
// source and fixture construction; not an allocator-level scratch peak.
const memory=[];
for(const [i,s] of fixtureSpecs.entries()){
 const selected=(s.kind==="mixed"&&((s.n===10&&s.budget===2096)||(s.n===8&&s.budget===8384)))?modes:["fresh","adaptive"];
 for(const mode of selected){
  const x=cp.spawnSync(process.execPath,[__filename,"--memory",String(i),mode],{encoding:"utf8",timeout:30000});
  assert.equal(x.status,0,x.stderr);const r=JSON.parse(x.stdout);assert.equal(r.truth,rows[i].truth_sha256);assert(r.retained<=s.budget);memory.push(r);
 }
}
const receipt={id:"NOTEBOOK-CONTROLLER-01",scope:"generic ideal CPU rational rotations; online controller over signed separator sessions",source:{parent:"ab6bf331f758172df23758cd9516b4f77577fc6f",engine_git_blob:"15fd29c8510846ea7e20d84eaa8bcba5076361df",ix69_git_blob:"f1acdc5a1ba3340f1afeda8626685762bfa32dc5"},policy:{interval:A.INTERVAL,feature_bytes:A.FEATURE_BYTES,repeat_threshold:0.5,cone_threshold:0.5,state_if_fits:true},stream_refactor_checks:streamChecks,comparisons,causal_prefix_controls:controls,rows,strata,work:{baseline:workBase,adaptive:workAdaptive,improvement:1-workAdaptive/workBase},qpu_seconds:0};
const timings={scope:"five interleaved complete cold-session measurements after warmup; independent oracle outside timer; process memory in fresh child processes including startup",timing,strata:perf,baseline_ns:baseline,adaptive_ns:adaptive,improvement,required_improvement:0.2,gate_pass:improvement>=0.2,memory};
const out=process.argv[2];assert(out);fs.mkdirSync(out);fs.writeFileSync(out+"/receipt.json",JSON.stringify(receipt,null,2)+"\n");fs.writeFileSync(out+"/timing.json",JSON.stringify(timings,null,2)+"\n");
if(process.argv.includes("--replay"))assert.deepEqual(receipt,JSON.parse(fs.readFileSync(__dirname+"/receipt.json")));
console.log("CONTROLLER_RECEIPT "+JSON.stringify(receipt));console.log("CONTROLLER_TIMING "+JSON.stringify(timings));
