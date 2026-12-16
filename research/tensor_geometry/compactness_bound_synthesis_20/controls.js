"use strict";
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {core,risk,pc,bounded} = require("./deps.js").load();
const {makeBoundedExpectation} = bounded;
const {R,add,mul,fmt} = core;
const copy = x => JSON.parse(JSON.stringify(x));
function run() {
  let rejected = 0;
  function reject(fn,label) { assert.throws(fn,undefined,label); rejected++; }
  const actions = [
    {c:1,d:4,out:[[0,1],[1,1],[0,2]]},
    {c:1,d:8,out:[[1,2],[0,6]]},
    {c:1,d:2,out:[[0,1],[1,1]]},
    {c:1,d:6,out:[[3,2],[2,3],[5,1]]},
    {c:1,d:12,out:[[5,2],[2,4],[3,4],[2,2]]},
    {c:1,d:1,out:[[4,1]]}, {c:1,d:7,out:[[4,7]]},
    {c:1,d:15,out:[[0,1],[1,2],[2,3],[3,4],[4,5]]},
  ];
  const graph = {n:6,start:0,actions:[actions,
    ...Array.from({length:4},()=>[{c:1,d:1,out:[[5,1]]}]),[]]};
  for(const field of ["maxNodes","maxValues","maxObjects"])
    for(const value of [-1,0.5,Infinity,Number.MAX_SAFE_INTEGER+1])
      reject(()=>makeBoundedExpectation(core,graph,{[field]:value}),field+" domain");
  let seed=0x20c019;
  const next=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0);
  const views=[];
  // Immutable canonical values include negative scores and 180-bit integers.
  for(let i=0;i<48;i++) views.push(Array.from({length:graph.n},(_,u)=>
    Array.from({length:3},(_,k)=>{
      if(i%8===0)return R(k-1,7);
      if(i>30)return R((1n<<180n)+BigInt(next())-BigInt(u),BigInt(next()%97+1));
      return R(next()%41-20,next()%13+1);
    })));
  const caps=[
    {maxNodes:0,maxValues:0,maxObjects:0},
    {maxNodes:0,maxValues:2048,maxObjects:8192},
    {maxNodes:1,maxValues:2048,maxObjects:8192},
    {maxNodes:2048,maxValues:1,maxObjects:8192},
    {maxNodes:2048,maxValues:2048,maxObjects:0},
    {maxNodes:2048,maxValues:2048,maxObjects:1},
    {maxNodes:2,maxValues:32,maxObjects:16},
    {maxNodes:2048,maxValues:2048,maxObjects:8192},
  ];
  const exact=(a,prev,k)=>a.out.reduce((s,[v,w])=>add(s,mul(R(w,a.d),prev[v][k])),R(0));
  const arms=[];
  let comparisons=0;
  for(const options of caps){
    const C=makeBoundedExpectation(core,graph,options),hash=createHash("sha256");
    for(let pass=0;pass<3;pass++)for(const source of views){
      const prev=pass===1?source.map(row=>row.map(x=>R(x[0],x[1]))):source;
      for(let j=0;j<actions.length;j++)for(let k=0;k<3;k++){
        const got=fmt(C.get(0,j,prev,k));
        assert.equal(got,fmt(exact(actions[j],prev,k)),"exact differential");
        hash.update(got+"\n");comparisons++;
      }
    }
    const s=C.stats();
    assert.ok(s.nodes<=options.maxNodes&&s.values<=options.maxValues&&s.objectInsertions<=options.maxObjects);
    assert.equal(s.calls,s.hits+s.trivial+s.misses+s.valueFallbacks);
    assert.ok(s.evaluatedTerms<=s.naiveTerms);
    if(options.maxNodes<=2&&options.maxValues>1)assert.ok(s.uncached>0);
    if(options.maxValues<=32)assert.ok(s.valueFallbacks>0);
    if(options.maxObjects<=16)assert.equal(s.objectInsertions,options.maxObjects);
    arms.push({options,sha256:hash.digest("hex"),stats:s});
  }
  assert.equal(new Set(arms.map(a=>a.sha256)).size,1,"capacity-independent outputs");
  const toy={n:2,start:0,actions:[
    [{c:1,d:2,out:[[0,1],[1,1]]},{c:3,d:1,out:[[1,1]]}],[]]};
  const data={continuation:{policy:[0,-1],lower:["2","0"],upper:["2","0"],steps:["2","0"]}};
  const deadlines=[{H:1,targets:["3/4"]},{H:0,targets:["1/2"]},{H:2,targets:["7/8"]}];
  const plain=pc.main(core,risk,null,null),bundle=plain.produce(toy,data,deadlines);
  const expected=plain.replay(toy,data,bundle,deadlines,{materialize:true}),sessionChecks=[];
  for(const options of caps){
    let cache;
    const fast=pc.main(core,risk,null,null,(c,g)=>(cache=makeBoundedExpectation(c,g,options)));
    const {expectations,...verified}=fast.replay(toy,data,bundle,deadlines,{materialize:true});
    assert.deepEqual(verified,expected,"claims and concrete witnesses");
    const graphInput=copy(toy),proofInput=copy(data),C=fast.verifier(graphInput,proofInput);
    const P=plain.tableProducer(toy,data.continuation.lower.map(core.parse));
    const suffix=P.extend("face",R(2),4),bad=copy(suffix);
    bad.rows[4][0][0]="999";
    reject(()=>C.append(bad),"late invalid suffix");
    assert.ok(cache.stats().calls>0,"failure follows arithmetic work");
    assert.equal(C.stats().rows,0);
    reject(()=>C.root("face","2",0),"failed prefix stayed private");
    graphInput.actions[0][0].c=999;proofInput.continuation.lower[0]="999";
    C.append(suffix);
    const root=C.root("face","2",4),acceptedRows=C.stats().rows;
    assert.equal(root.lower,"1/8");
    suffix.rows[4][0][0]="999";
    assert.deepEqual(C.root("face","2",4),root,"private accepted table");
    const extension=P.extend("face",R(2),5),forged=copy(extension);
    forged.rows[0][0][1]="1";
    reject(()=>C.append(forged),"warm arithmetic cannot bypass tie checks");
    assert.equal(C.stats().rows,acceptedRows);
    C.append(extension);
    assert.equal(C.root("face","2",5).lower,"1/16");
    const witness=C.checkMaterialized(5,"face","2","lo");
    assert.equal(witness.p,"31/32");
    sessionChecks.push({options,final:C.root("face","2",5),witness,acceptedRows:C.stats().rows});
  }
  return {status:"CBS20_CACHE_CONTROLS_PASS",comparisons,rejected,arms,sessionChecks};
}
module.exports={run};
if(require.main===module)console.log(JSON.stringify(run()));
