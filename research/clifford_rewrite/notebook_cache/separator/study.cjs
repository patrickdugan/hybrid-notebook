"use strict";
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs");
const E=require("./engine.cjs");
const sha=x=>crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
const gitblob=b=>crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob "+b.length),Buffer.from([0]),b])).digest("hex");
assert.equal(gitblob(fs.readFileSync(__dirname+"/ix69.cjs")),"f1acdc5a1ba3340f1afeda8626685762bfa32dc5");
const rows=[],timing=[],arms=["fresh","syntax","root","raw","orbit","split","state"],patterns=["repeat","cone","disjoint"],budgets=[2096,8384];
let checks=0;
const med=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
// Frozen development grid. Base preparation is generic, ideal, rational.
// Distinct seeds at each size. All retained cache arms use the same cap.
for(const [n,depth,seed] of [[6,8,84201],[8,10,84202],[10,12,84203]]) {
 const B=E.base(n,depth,seed);
 for(const pattern of patterns){
  const req=E.fixture(B,pattern),ref=E.oracle(B,req);
  for(const budget of budgets){
   const active=arms.filter(a=>a!=="state"||16*2**n<=budget);
   const ledger={},samples=Object.fromEntries(active.map(a=>[a,[]]));
   for(let rep=0;rep<3;rep++)for(let k=0;k<active.length;k++){
    const a=active[(rep+k)%active.length],start=process.hrtime.bigint(),r=E.meterRun(B,req,a,budget),ns=Number(process.hrtime.bigint()-start);
    assert.deepEqual(r.out,ref,"exact oracle "+[n,pattern,budget,a].join("/"));
    assert(r.ledger.retained_typed_bytes<=budget);
    if(!rep){ledger[a]=r.ledger;checks+=req.flat().length}else assert.deepEqual(r.ledger,ledger[a]);
    samples[a].push(ns);
   }
   const m=Object.fromEntries(active.map(a=>[a,med(samples[a])]));
   const best=active.reduce((a,b)=>m[a]<=m[b]?a:b);
   rows.push({n,depth,seed,pattern,budget,requests:req.flat().length,truth_sha256:sha(ref),arms:ledger,
      state_eligible:active.includes("state")});
   timing.push({n,pattern,budget,samples_ns:samples,median_ns:m,fastest:best});
  }
 }
}
// Sign witness and local oracle: check actual tail action for every Pauli
// on a nontrivial prepared state, plus explicit opposite signs on |+>.
assert.deepEqual(E.pull([["z",0]],1),[1,-1n]);
assert.deepEqual(E.pull([],1),[1,1n]);
const B=E.base(6,8,84201),S=E.prepare(B);let local=0;
for(const gs of E.tails){let T=gs.reduce((v,g)=>E.applyGate(v,g,B.n),S);
 for(let p=0;p<4**3;p++){const [q,sign]=E.pull(gs,p);
  assert.equal(E.expect(T,p,B.n)*S.den,sign*E.expect(S,q,B.n)*T.den,"local pullback oracle");local++;
 }
}
const r={id:"SIGNED-SEPARATOR-03",scope:"generic ideal rational rotations and signed Clifford tails, original IX69 journal, retained typed-byte budget only",source:{ix69_commit:"3de04162ae5552fb4085084226aee025bbda0294",journal_git_blob:"f1acdc5a1ba3340f1afeda8626685762bfa32dc5"},exact_comparisons:checks,local_pullback_checks:local,rows,qpu_seconds:0};
const t={scope:"one hosted CPU process; 3 interleaved complete cold-run medians per eligible arm, all setup and validation inside timer except independent oracle and result comparisons",rows:timing};
const out=process.argv[2];assert(out,"output path");fs.mkdirSync(out,{recursive:false});fs.writeFileSync(out+"/receipt.json",JSON.stringify(r,null,2)+"\n");fs.writeFileSync(out+"/timing.json",JSON.stringify(t,null,2)+"\n");
if(process.argv.includes("--replay"))assert.deepEqual(r,JSON.parse(fs.readFileSync(__dirname+"/receipt.json")));
console.log("SEPARATOR_RECEIPT "+JSON.stringify(r));console.log("SEPARATOR_TIMING "+JSON.stringify(t));
