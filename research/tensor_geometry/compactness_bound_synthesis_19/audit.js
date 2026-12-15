"use strict";
const {pack,unpack,packCoupling,unpackCoupling,makeExpectation,mutualPartition,checkedMerge}=require("./dag.js");
function main(core,model,risk,asyncModel,stat,cp,plain,fast,serialProof,stored,deadlines){
  const {ok,R,parse,fmt,cmp,add,mul}=core;
  const eq=(a,b)=>cmp(a,b)===0, same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const copy=x=>JSON.parse(JSON.stringify(x));
  const spec=asyncModel.specs().find(s=>s.name==="cap3-serial"),raw=asyncModel.build(spec),w=model.winning(raw);
  ok(model.verifyWinning(raw,w)&&w.W.includes(raw.start),"winning graph");
  const g=model.restrict(raw,w),data={continuation:serialProof.stationaryCertificate,stationary:serialProof.stationary,coupling:serialProof.coupling};
  function replayArm(bundle,d){
    const p=pack(bundle.stream),decoded=unpack(p);
    ok(same(decoded,bundle.stream),"lossless stream");
    const a=plain.replay(g,d,bundle,deadlines,{materialize:true});
    const packedCoupling=d.coupling?packCoupling(d.coupling):null,decodedData=packedCoupling?{...d,coupling:unpackCoupling(packedCoupling)}:d;
    ok(same(d,decodedData),"lossless graph proof");
    const b=fast.replay(g,decodedData,{...bundle,stream:decoded},deadlines,{materialize:true});
    ok(same(a.rows,b.rows)&&same(a.verification,b.verification)&&same(a.setup,b.setup),"proof-only parity");
    const m=b.expectations;
    ok(m.calls===m.hits+m.trivial+m.misses&&m.evaluatedTerms<=m.naiveTerms,"expectation accounting");
    return {tableBytes:JSON.stringify(bundle.stream).length,dagBytes:JSON.stringify(p).length,contextBytes:JSON.stringify(d).length,packedContextBytes:JSON.stringify(packedCoupling?{...d,coupling:packedCoupling}:d).length,transportBlocks:packedCoupling?.flows.length??0,uniqueValues:p.values.length,uniqueEntries:p.entries.length,tableEntries:bundle.stream.reduce((s,m)=>s+m.rows.reduce((q,r)=>q+r.length,0),0),verification:b.verification,expectations:m};
  }
  const coupled=replayArm(stored.bundle,data),direct=replayArm(stored.directBundle,{continuation:data.continuation});
  const original=plain.open(g,{continuation:data.continuation,stationary:data.stationary}),Q=original.g,V=original.V,cert=data.coupling.relation;
  function qualifyMerge(g,V,cert,prices,H){
    const q=checkedMerge(core,cp,g,V,cert),a=plain.tableProducer(g,V),b=plain.tableProducer(q.g,q.V);
    let entries=0,lifts=0;
    function ex(a,prev,k){let s=R(0);for(const [v,w] of a.out)s=add(s,mul(R(w,a.d),parse(prev[v][k])));return s;}
    function test(kind,l){
      const x=a.extend(kind,l,H),y=b.extend(kind,l,H),face=kind==="face",n=face?3:2;
      for(let h=0;h<=H;h++)for(let u=0;u<g.n;u++){
        const z=x.rows[h][u],v=y.rows[h][q.map[u]];
        ok(same(z.slice(0,n),v.slice(0,n)),"all-state quotient parity");entries++;
        if(!h||u===g.n-1)continue;
        const prev=x.rows[h-1],selected=v.slice(n);
        for(let k=0;k<selected.length;k++){
          const act=g.actions[u][q.lift[u][selected[k]]];
          ok(act,"concrete lifted action");
          if(face){
            ok(eq(add(R(act.c),ex(act,prev,0)),parse(z[0]))&&eq(ex(act,prev,1+k),parse(z[1+k])),"lifted face extremum");
          }else{
            ok(eq(ex(act,prev,0),parse(z[0]))&&eq(add(R(act.c),ex(act,prev,1)),parse(z[1])),"lifted max endpoint");
          }
          lifts++;
        }
      }
    }
    test("max",null);for(const p of prices)test("face",R(p));
    const count=g=>g.actions.reduce((s,r)=>s+r.length,0);
    return {states:g.n,mergedStates:q.g.n,actions:count(g),mergedActions:count(q.g),prices:prices.map(String),horizon:H,entries,lifts,partition:{map:q.map,rep:q.rep},producerVisits:{original:a.work.actions,quotient:b.work.actions}};
  }
  const prices=[0,1,2,5,10,100],merge=qualifyMerge(Q,V,cert,prices,16);
  // This pair has different available action sets even after class projection.
  // State 0 has a dominated extra action, state 1 does not.
  const toy={n:4,start:0,actions:[
    [{c:2,d:1,out:[[3,1]]},{c:3,d:1,out:[[2,1]]}],
    [{c:2,d:1,out:[[3,1]]}],[{c:1,d:1,out:[[3,1]]}],[]]};
  const TV=[R(2),R(2),R(1),R(0)];
  const terminal=(v)=>({den:"1",out:[[3,v,"1"]]});
  const tc={pairs:[{better:0,worse:1,matches:[{action:0,flow:terminal(3)}]},{better:1,worse:0,matches:[{action:0,flow:terminal(3)},{action:0,flow:terminal(2)}]}]};
  const toyMerge=qualifyMerge(toy,TV,tc,[0,1,5],5);
  ok(toyMerge.mergedStates===3&&toyMerge.mergedActions===3,"nonidentical action sets merge");
  let rejected=0;
  function reject(fn){let did=false;try{fn();}catch{did=true;}ok(did,"invalid proof accepted");rejected++;}
  const packed=pack(stored.bundle.stream);
  const bad=copy(packed);bad.messages[0].rows[0][0]=bad.entries.length;reject(()=>unpack(bad));
  const duplicate=copy(packed);duplicate.values.push(duplicate.values[0]);reject(()=>unpack(duplicate));
  const unused=copy(packed);unused.values.push("987654321123456789");reject(()=>unpack(unused));
  const changed=copy(packed);changed.values[0]="987654321123456789";reject(()=>fast.replay(g,data,{...stored.bundle,stream:unpack(changed)},deadlines));
  const badTransport=packCoupling(data.coupling);badTransport.flows=copy(badTransport.flows);badTransport.flows[0].out[0][2]=(BigInt(badTransport.flows[0].out[0][2])+1n).toString();
  reject(()=>fast.replay(g,{...data,coupling:unpackCoupling(badTransport)},stored.bundle,deadlines));
  const badRef=copy(packCoupling(data.coupling));badRef.pairs[0][2][0][1]=badRef.flows.length;reject(()=>unpackCoupling(badRef));
  const altered=copy(tc);altered.pairs.pop();reject(()=>checkedMerge(core,cp,toy,TV,altered,mutualPartition(toy,tc)));
  const invalid=copy(tc);invalid.pairs[1].matches[1].flow.out[0][2]="2";reject(()=>checkedMerge(core,cp,toy,TV,invalid));
  const mixed=mutualPartition(toy,tc);mixed.map[2]=mixed.map[0];reject(()=>checkedMerge(core,cp,toy,TV,tc,mixed));
  // Exact cache key equivalence across reordered/split/scaled distributions.
  const mgraph={actions:[[{d:4,out:[[0,1],[1,1],[0,2]]},{d:8,out:[[1,2],[0,6]]},{d:2,out:[[0,1],[1,1]]}]]};
  const memo=makeExpectation(core,mgraph),prev=[[R(1,3)],[R(5,7)]];
  ok(fmt(memo.get(0,0,prev,0))==="3/7"&&fmt(memo.get(0,1,prev,0))==="3/7"&&fmt(memo.get(0,2,prev,0))==="11/21","exact expression keys");
  ok(memo.stats().hits===1&&memo.stats().blocks===2,"canonical blocks");
  const capped=makeExpectation(core,mgraph,{maxNodes:0});
  ok(fmt(capped.get(0,0,prev,0))==="3/7"&&fmt(capped.get(0,1,prev,0))==="3/7"&&capped.stats().uncached===2,"zero cache budget");
  return {status:"CBS19_SERIAL_PILOT_PASS",coupled,direct,merge,toyMerge,controls:{rejected,cache:memo.stats(),zeroCache:capped.stats()}};
}
module.exports={main};
if(require.main===module){
  const core=require("../compactness_bound_synthesis_08/rational.js");
  core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
  const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),bell=require("../compactness_bound_synthesis_12/purify.js").main(core),sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk),asyncModel=require("../compactness_bound_synthesis_15/async.js").main(core,bell),stat=require("../compactness_bound_synthesis_16/stationary.js").main(core,model,risk,sparse,th),cp=require("../compactness_bound_synthesis_17/coupling.js").main(core,risk,sparse,th),pc=require("../compactness_bound_synthesis_18/prefix_cert.js");
  const serial=require("../compactness_bound_synthesis_17/cap3-serial-proof.json"),stored=require("../compactness_bound_synthesis_18/serial-bundle.json"),deadlines=require("../compactness_bound_synthesis_17/cap3-serial.json").deadlines;
  console.log(JSON.stringify(main(core,model,risk,asyncModel,stat,cp,pc.main(core,risk,stat,cp),pc.main(core,risk,stat,cp,makeExpectation),serial,stored,deadlines)));
}
