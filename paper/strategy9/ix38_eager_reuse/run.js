"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {spawnSync}=require("node:child_process");
const {host}=require("./worker");
const plan=require("./plan.json");
const parent=require("../ix38_runtime_prep/plan.json");

const hash=bytes=>crypto.createHash("sha256").update(bytes).digest("hex");
const inputs=["plan.json","run.js","worker.js","analyze.py","../ix38_runtime_prep/kernel.js"];
const pins=()=>Object.fromEntries(inputs.map(f=>[f,hash(fs.readFileSync(path.join(__dirname,f)))]));
const write=(p,obj)=>fs.writeFileSync(p,JSON.stringify(obj,null,2)+"\n",{flag:"wx"});

function cases(phase) {
  const calibration=phase==="calibration", result=[];
  for (const shape of plan.shapes) for (const lifetime of plan.operator_lifetimes) {
    const seeds=calibration?[shape.calibration_seed]:shape.confirmation_seeds;
    for (const [i,seed] of seeds.entries()) {
      assert(!parent.cases.some(c=>c.seed===seed),"seed overlaps IX-38");
      assert(!shape.confirmation_seeds.includes(shape.calibration_seed),"calibration and confirmation overlap");
      result.push({id:`${shape.id}/${lifetime}/${phase}/${i}`,stratum:`${shape.id}/${lifetime}`,lifetime,
        d:shape.d,family:shape.family,pattern:shape.queries,seed,queries:plan.queries_per_epoch,
        epochs:calibration?plan.calibration_epochs:shape[`${lifetime}_epochs`]});
    }
  }
  return result;
}

function run(phase, directory, forecasts) {
  const smoke=phase==="smoke", split=phase==="confirmation"?"confirmation":"calibration";
  const all=cases(split);
  const group=smoke ? all.slice(0,2).map(c=>({...c,epochs:3})) : all;
  const reps=smoke?1:plan[`${phase}_repetitions`], raw=path.join(directory,"raw.jsonl");
  let seed=plan.order_seed, failures=0;
  fs.mkdirSync(directory);
  const manifest={phase,cases:group,repetitions:reps,host:host(),pins:pins()};
  if (phase==="confirmation") {
    const content=fs.readFileSync(forecasts), forecast=JSON.parse(content);
    assert.deepEqual(forecast.host,manifest.host,"calibration host changed");
    assert.deepEqual(forecast.pins,manifest.pins,"source changed after calibration");
    assert.deepEqual(forecast.calibration_cases,cases("calibration").map(c=>c.id),"unfrozen calibration cohort");
    manifest.forecast_sha256=hash(content);
  }
  write(path.join(directory,"manifest.json"),manifest);
  for (let rep=0;rep<reps;rep++) {
    const queue=group.flatMap(spec=>plan.arms.map(arm=>({spec,arm})));
    for (let i=queue.length-1;i>0;i--) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=(seed>>>8)%(i+1);
      [queue[i],queue[j]]=[queue[j],queue[i]];
    }
    for (const {spec,arm} of queue) {
      const t=process.hrtime.bigint();
      const proc=spawnSync(process.execPath,[`--max-old-space-size=${plan.node_old_space_mib}`,
        path.join(__dirname,"worker.js"),JSON.stringify(spec),arm],{
        timeout:plan.worker_timeout_ms, encoding:"utf8",maxBuffer:16*1024*1024
      });
      const processWallNs=Number(process.hrtime.bigint()-t);
      let result;
      try {
        assert(!proc.error && proc.status===0,proc.error?.message??`exit ${proc.status}`);
        result={id:spec.id,arm,rep,ok:true,processWallNs,...JSON.parse(proc.stdout)};
      } catch (err) {
        failures++;
        result={id:spec.id,arm,rep,ok:false,processWallNs,status:proc.status,signal:proc.signal,
          code:proc.error?.code??null,error:String(err),stderr:proc.stderr,stdout:proc.stdout};
      }
      fs.appendFileSync(raw,JSON.stringify(result)+"\n");
    }
  }
  console.log(JSON.stringify({phase,workers:group.length*reps*plan.arms.length,failures}));
  if (failures) process.exitCode=1;
}

const [phase,directory,forecast] = process.argv.slice(2);
assert(["smoke","calibration","confirmation"].includes(phase) && directory,"phase and new output directory required");
run(phase,path.resolve(directory),forecast);
