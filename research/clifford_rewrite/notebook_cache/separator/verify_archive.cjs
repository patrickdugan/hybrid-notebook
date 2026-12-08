"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const here=__dirname,root=path.resolve(here,"../../../..");
const read=n=>JSON.parse(fs.readFileSync(path.join(here,n),"utf8"));
const sha=(kind,b)=>crypto.createHash(kind).update(b).digest("hex");
const blob=b=>sha("sha1",Buffer.concat([Buffer.from("blob "+b.length),Buffer.from([0]),b]));
const m=read("ci-receipt.json");
assert.equal(m.conclusion,"success");assert.equal(m.qpu_seconds,0);
assert(m.artifact.download_sha256_verified&&m.artifact.zip_crc_verified);
for(const [name,s] of Object.entries(m.artifact.members)){const b=fs.readFileSync(path.join(here,name));assert.equal(b.length,s.bytes);assert.equal(sha("sha256",b),s.sha256);assert.equal(blob(b),s.git_blob)}
for(const [name,s] of Object.entries(m.source_blobs))assert.equal(blob(fs.readFileSync(path.join(root,name))),s);
const r=read("receipt.json"),t=read("timing.json");
assert.equal(r.exact_comparisons,7488);assert.equal(r.local_pullback_checks,640);assert.equal(r.qpu_seconds,0);assert.equal(r.rows.length,18);assert.equal(t.rows.length,18);
let comparisons=0;
for(let i=0;i<r.rows.length;i++){
 const x=r.rows[i],tm=t.rows[i];assert.equal(x.n,tm.n);assert.equal(x.pattern,tm.pattern);assert.equal(x.budget,tm.budget);
 assert.equal(x.state_eligible,16*2**x.n<=x.budget);
 assert.equal(Object.hasOwn(x.arms,"state"),x.state_eligible);
 for(const [name,a] of Object.entries(x.arms)){
  comparisons+=x.requests;assert.equal(a.requests,x.requests);
  assert(a.retained_typed_bytes<=x.budget);assert.equal(a.retained_typed_bytes,a.root_bytes+a.block_bytes+a.state_bytes);
  assert.equal(a.journal_work,a.discovery_visits+a.evaluation_visits+a.journal_traffic);
  assert.equal(a.charged_units,a.journal_work+a.block_setup_units+a.root_setup_units+a.root_reads+a.root_writes+a.canonical_words+a.canonical_gate_steps+a.requests+a.state_build_amplitudes+a.state_read_amplitudes);
  const ns=tm.samples_ns[name];assert.equal(ns.length,3);assert(ns.every(v=>Number.isSafeInteger(v)&&v>0));assert.equal(ns.slice().sort((a,b)=>a-b)[1],tm.median_ns[name]);
 }
 assert.equal(tm.median_ns[tm.fastest],Math.min(...Object.values(tm.median_ns)));
}
assert.equal(comparisons,r.exact_comparisons);
const w=r.rows.find(x=>x.n===10&&x.budget===2096&&x.pattern==="cone");
assert.equal(w.arms.orbit.block_hits,218);assert.equal(w.arms.orbit.charged_units,86455);assert.equal(w.arms.split.block_hits,0);
console.log(JSON.stringify({archive_members:2,source_blobs:3,comparisons,local:r.local_pullback_checks,exact_ledger:true,original_timing_verified:true,qpu_seconds:0}));
