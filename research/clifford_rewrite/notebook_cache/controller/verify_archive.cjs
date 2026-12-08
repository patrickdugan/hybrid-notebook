"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),c=require("node:crypto");
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,n),"utf8"));
const root=path.resolve(__dirname,"../../../..");
const blob=b=>c.createHash("sha1").update(Buffer.concat([Buffer.from("blob "+b.length),Buffer.from([0]),b])).digest("hex");
const m=read("ci-receipt.json");a.equal(m.conclusion,"success");for(const [name,h] of Object.entries(m.source_blobs))a.equal(blob(fs.readFileSync(path.join(root,name))),h);
const r=read("receipt.json"),t=read("timing.json"),modes=["fresh","syntax","root","raw","orbit","split","state","adaptive"];
a.equal(r.qpu_seconds,0);a.equal(r.comparisons,18432);a.equal(r.stream_refactor_checks,7488);a.equal(r.causal_prefix_controls,48);a.equal(r.rows.length,12);a.equal(t.timing.length,12);
let checks=0;
for(let i=0;i<r.rows.length;i++){const x=r.rows[i],y=t.timing[i];a.equal(x.n,y.n);a.equal(x.budget,y.budget);a.equal(x.traceSeed,y.traceSeed);
 for(const name of modes){const s=x.arms[name];checks+=x.requests;a(s.ledger.retained_typed_bytes<=x.budget);a.equal(s.choices.length,24);a.equal(y.samples_ns[name].length,5);a.equal(y.samples_ns[name].slice().sort((a,b)=>a-b)[2],y.median_ns[name]);}
 a.equal(x.arms.adaptive.ledger.feature_bytes,152);a.equal(x.arms.adaptive.discoveries.length,6);
}
a.equal(checks,r.comparisons);
let b=0,k=0;
for(const s of t.strata){const ids=r.rows.map((v,i)=>v.n===s.n&&v.budget===s.budget?i:-1).filter(i=>i>=0);for(const name of modes)a.equal(s.sums_ns[name],ids.reduce((v,i)=>v+t.timing[i].median_ns[name],0));a.equal(s.baseline_ns,Math.min(...modes.slice(0,-1).map(name=>s.sums_ns[name])));a.equal(s.adaptive_ns,s.sums_ns.adaptive);b+=s.baseline_ns;k+=s.adaptive_ns;}
a.equal(b,t.baseline_ns);a.equal(k,t.adaptive_ns);a.equal(1-k/b,t.improvement);a.equal(t.required_improvement,0.2);a.equal(t.gate_pass,false);a(t.improvement<0.2);
for(const mem of t.memory){a.equal(mem.truth,r.rows[mem.index].truth_sha256);a(mem.maxRSSKiB>0);a(mem.retained<=r.rows[mem.index].budget)}
console.log(JSON.stringify({source_blobs:Object.keys(m.source_blobs).length,exact_comparisons:checks,causal:r.causal_prefix_controls,timing_gate:false,memory_samples:t.memory.length,qpu_seconds:0}));
