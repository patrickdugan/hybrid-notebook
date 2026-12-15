"use strict";
// Bounded alternative to CBS-19 expectation memo. No ID reuse or eviction.
function check(x,m){if(!x)throw Error(m);}
function makeBoundedExpectation(core,g,{maxNodes=2048,maxValues=512,maxObjects=8192}={}){
  const {R,add,mul,fmt,gcd}=core;
  check([maxNodes,maxValues,maxObjects].every(x=>Number.isSafeInteger(x)&&x>=0),"cache caps");
  const blocks=[],bm=new Map();
  const actionBlocks=g.actions.map(as=>as.map(a=>{
    const d=BigInt(a.d),m=new Map();
    for(const [v,w] of a.out)m.set(v,(m.get(v)||0n)+BigInt(w));
    check(d>0n&&[...m.values()].every(w=>w>0n)&&[...m.values()].reduce((s,w)=>s+w,0n)===d,"probability block");
    const z=[...m.values()].reduce(gcd,d),out=[...m].sort((a,b)=>a[0]-b[0]).map(([v,w])=>[v,w/z]),den=d/z;
    const k=den+"|"+out.map(([v,w])=>v+":"+w).join(",");
    if(!bm.has(k)){bm.set(k,blocks.length);blocks.push({den,out});}
    return {id:bm.get(k),raw:a.out.length};
  }));
  const valueIds=new Map(),objects=new WeakMap(),memo=new Map();
  let objectInsertions=0;
  const work={valueFallbacks:0,calls:0,naiveTerms:0,hits:0,trivial:0,misses:0,evaluatedTerms:0,uncached:0};
  function id(v){
    let i=objects.get(v);if(i!==undefined)return i;
    const k=fmt(v);if(!valueIds.has(k)){if(valueIds.size>=maxValues)return -1;valueIds.set(k,valueIds.size);}
    i=valueIds.get(k);if(objectInsertions<maxObjects){objects.set(v,i);objectInsertions++;}return i;
  }
  function get(u,j,prev,k){
    const a=actionBlocks[u][j],b=blocks[a.id];work.calls++;work.naiveTerms+=a.raw;
    if(b.out.length===1){work.trivial++;return prev[b.out[0][0]][k];}
    const m=new Map();
    for(const [v,w] of b.out){const x=prev[v][k],i=id(x);if(i<0){work.valueFallbacks++;work.evaluatedTerms+=b.out.length;let y=R(0);for(const [v,w] of b.out)y=add(y,mul(R(w,b.den),prev[v][k]));return y;}const old=m.get(i);if(old)old.w+=w;else m.set(i,{w,x});}
    if(m.size===1){work.trivial++;return [...m.values()][0].x;}
    const z=[...m.values()].reduce((s,x)=>gcd(s,x.w),b.den),d=b.den/z;
    const ordered=[...m].sort((a,b)=>a[0]-b[0]);
    const sig=d+"|"+ordered.map(([i,{w}])=>i+":"+w/z).join(",");
    if(memo.has(sig)){work.hits++;return memo.get(sig);}
    work.misses++;work.evaluatedTerms+=ordered.length;
    let x=R(0);
    for(const [,{w,x:v}] of ordered)x=add(x,mul(R(w/z,d),v));
    if(memo.size<maxNodes)memo.set(sig,x);else work.uncached++;
    return x;
  }
  return {get,stats:()=>({...work,blocks:blocks.length,nodes:memo.size,values:valueIds.size,objectInsertions,maxValues,maxObjects,maxNodes})};
}

module.exports={makeBoundedExpectation};
