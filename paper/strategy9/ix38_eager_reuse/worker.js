"use strict";
const assert = require("node:assert/strict");
const {performance} = require("node:perf_hooks");
const {makeKernels} = require("../ix38_runtime_prep/kernel");
const {host} = require("../ix38_runtime_prep/worker");

const now = () => process.hrtime.bigint();
const ns = start => Number(now()-start);
const D = 2n**97n;
const abs = x => x < 0n ? -x : x;

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525)+1013904223) >>> 0;
    return state >>> 8;
  };
}

function support(d, k, rng) {
  const labels = Array.from({length: d}, (_, i) => i);
  for (let i=0; i<k; i++) {
    const j=i+rng()%(d-i);
    [labels[i], labels[j]] = [labels[j], labels[i]];
  }
  return labels.slice(0,k).sort((a,b) => a-b);
}

function nonzero(rng) {
  return BigInt((rng()%2 ? -1 : 1)*(1+rng()%31));
}

function operator(base, family, rng) {
  const d = base.d, f = Array(d).fill(0n);
  for (const j of support(d,family==="dense"?d:d/16,rng)) f[j] = nonzero(rng);
  const fn = f.flatMap((x,i) => x ? [[i,x]] : []);
  const eta = fn.reduce((sum,[,x]) => sum+abs(x),0n);
  return {...base, f, fn, eta, fNumber:f.map(Number), fnNumber:fn.map(([j,x])=>[j,Number(x)])};
}

function queries(ctx, pattern, count, rng) {
  const {d,eta} = ctx, k=d/16;
  const reused = pattern==="shift" ? support(d,k,rng) : [];
  const dense = pattern==="fresh" ? [] : Array.from({length:d},(_,j)=>j);
  return Array.from({length:count},(_,i)=>{
    const ids = pattern==="dense" || (pattern==="shift" && i>=4) ? dense :
      pattern==="shift" && i<2 ? reused : support(d,k,rng);
    const h = Array(d).fill(0n);
    const hn = ids.map(j=>{
      h[j]=nonzero(rng);
      return [j,h[j]];
    });
    const hm = hn.reduce((s,[,x])=>s+abs(x),0n);
    const scaled = eta*hm;
    return {h,hn,hm,denominator:D*(scaled>1n ? scaled : 1n)};
  });
}

function run(spec, arm) {
  const nodeStartupNs = Math.round(performance.now()*1e6);
  const start = now(), cpuStart = process.cpuUsage(), K = makeKernels();
  // Reuse IX-38's outward basis and intermediate-integer certificate once
  // per dimension in both arms. The new operators use the same coefficient cap.
  const {ctx:base} = K.fixture({d:spec.d, family:spec.family, queries:0, seed:357117});
  const operatorRng = random(spec.seed ^ 0xa53191ad);
  const queryRng = random(spec.seed ^ 0x5dd2be71);
  let ctx, cache, builds = 0;
  const epochs = [], values = [];
  const setupNs = ns(start);
  for (let i=0; i<spec.epochs; i++) {
    const regeneration = i===0 || spec.lifetime==="refresh";
    let operatorNs=0, buildNs=0;
    if (regeneration) {
      const t=now();
      ctx=operator(base,spec.family,operatorRng);
      operatorNs=ns(t);
      if (arm==="eager") {
        const b=now();
        cache=K.buildFull(ctx);
        buildNs=ns(b);
        builds++;
      }
    }
    const qt=now();
    const workload=queries(ctx,spec.pattern,spec.queries,queryRng);
    const queryNs=ns(qt), st=now();
    for (const q of workload) {
      const {v,t} = arm==="eager" ? K.serve(ctx,q.hn,q.hm,j=>cache[j]) : K.fastForward(ctx,q.h,q.hn);
      assert(0n<=t && 200n*t<=q.denominator, "directed radius");
      values.push([String(v),String(t),String(q.denominator)]);
    }
    const serviceNs=ns(st);
    epochs.push({operatorNs,buildNs,queryNs,serviceNs,solvePrefixNs:ns(start)});
  }
  const solveWallNs=ns(start), cpu=process.cpuUsage(cpuStart);
  return {host:host(), nodeStartupNs, setupNs, solveWallNs, cpuUserUs:cpu.user, cpuSystemUs:cpu.system,
    peakRssKiB:process.resourceUsage().maxRSS, builds, epochs, values};
}

function verify() {
  let checks=0;
  for (const lifetime of ["fixed","refresh"]) {
    const spec={d:128,family:"dense",pattern:"shift",queries:8,epochs:8,seed:390379,lifetime};
    const f=run(spec,"forward"), e=run(spec,"eager");
    assert.equal(e.builds,lifetime==="fixed"?1:spec.epochs);
    for (let i=0;i<f.values.length;i++) {
      const [v,t,d]=f.values[i], [cv,ct,cd]=e.values[i];
      assert(v===cv && d===cd && BigInt(ct)>=BigInt(t), "paired exact interval");
      checks++;
    }
    assert.notEqual(f.values[0][0],f.values[spec.queries][0], "fresh query stream");
  }
  const K=makeKernels(), {ctx:base}=K.fixture({d:128,family:"dense",queries:0,seed:390799});
  const rng=random(390839), a=operator(base,"dense",rng), b=operator(base,"dense",rng);
  const stale=K.buildFull(a), q=queries(b,"dense",1,rng)[0];
  assert.notEqual(K.fastForward(b,q.h,q.hn).v,K.serve(b,q.hn,q.hm,j=>stale[j]).v,"stale-cache control");
  return {interval_checks:checks,stale_cache_control:"passed"};
}

if (require.main===module) {
  const [argument,arm] = process.argv.slice(2);
  if (argument==="verify") console.log(JSON.stringify(verify()));
  else {
    assert(arm==="forward" || arm==="eager", "unknown arm");
    console.log(JSON.stringify(run(JSON.parse(argument),arm)));
  }
}

module.exports={host};
