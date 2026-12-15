"use strict";
// CBS-19: lossless table DAG, exact expectation memo, and conservative
// mutual-simulation quotient of an already checked finite graph.
function check(x,m){if(!x)throw Error("CBS19 "+m);}
const key=x=>JSON.stringify(x);
function pack(stream){
  const values=[],entries=[],vm=new Map(),em=new Map();
  function intern(a,p,m){const k=typeof a==="string"?a:key(a);if(!m.has(k)){m.set(k,p.length);p.push(a);}return m.get(k);}
  const messages=stream.map(msg=>{
    const n=msg.kind==="face"?3:2;
    check(msg.kind==="face"||msg.kind==="max","kind");
    return {kind:msg.kind,price:msg.price,start:msg.start,rows:msg.rows.map(row=>row.map(entry=>{
      check(Array.isArray(entry)&&entry.length===(n===3?5:3)&&entry.slice(0,n).every(x=>typeof x==="string")&&entry.slice(n).every(Number.isSafeInteger),"entry");
      return intern([...entry.slice(0,n).map(v=>intern(v,values,vm)),...entry.slice(n)],entries,em);
    }))};
  });
  return {version:1,values,entries,messages};
}
function unpack(p){
  check(p&&p.version===1&&Array.isArray(p.values)&&Array.isArray(p.entries)&&Array.isArray(p.messages),"format");
  check(p.values.every(x=>typeof x==="string")&&new Set(p.values).size===p.values.length,"value pool");
  check(p.entries.every(Array.isArray)&&new Set(p.entries.map(key)).size===p.entries.length,"entry pool");
  let nv=0,ne=0;
  function ref(i,arr,next){check(Number.isSafeInteger(i)&&i>=0&&i<arr.length&&i<=next,"reference/first-use order");return arr[i];}
  const stream=p.messages.map(msg=>{
    const n=msg.kind==="face"?3:2;
    check((msg.kind==="face"||msg.kind==="max")&&Array.isArray(msg.rows),"message");
    return {kind:msg.kind,price:msg.price,start:msg.start,rows:msg.rows.map(row=>{
      check(Array.isArray(row),"row");return row.map(i=>{
        const e=ref(i,p.entries,ne);if(i===ne)ne++;
        check(e.length===(n===3?5:3)&&e.slice(n).every(Number.isSafeInteger),"entry shape");
        return [...e.slice(0,n).map(j=>{const v=ref(j,p.values,nv);if(j===nv)nv++;return v;}),...e.slice(n)];
      });
    })};
  });
  check(nv===p.values.length&&ne===p.entries.length,"unused pool entries");
  return stream;
}
function makeExpectation(core,g,{maxNodes=200000}={}){
  const {R,add,mul,fmt,gcd}=core;
  check(Number.isSafeInteger(maxNodes)&&maxNodes>=0,"memo cap");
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
  const work={calls:0,naiveTerms:0,hits:0,trivial:0,misses:0,evaluatedTerms:0,uncached:0};
  function id(v){
    let i=objects.get(v);if(i!==undefined)return i;
    const k=fmt(v);if(!valueIds.has(k))valueIds.set(k,valueIds.size);
    i=valueIds.get(k);objects.set(v,i);return i;
  }
  function get(u,j,prev,k){
    const a=actionBlocks[u][j],b=blocks[a.id];work.calls++;work.naiveTerms+=a.raw;
    const m=new Map();
    for(const [v,w] of b.out){const x=prev[v][k],i=id(x),old=m.get(i);if(old)old.w+=w;else m.set(i,{w,x});}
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
  return {get,stats:()=>({...work,blocks:blocks.length,nodes:memo.size,values:valueIds.size,maxNodes})};
}
function mutualPartition(g,cert){
  const pairs=new Set(cert.pairs.map(p=>p.better+"|"+p.worse)),t=g.n-1,map=Array(g.n).fill(-1),rep=[];
  for(let u=0;u<t;u++)if(map[u]<0){
    const i=rep.length;rep.push(u);map[u]=i;
    for(let v=u+1;v<t;v++)if(map[v]<0&&pairs.has(u+"|"+v)&&pairs.has(v+"|"+u))map[v]=i;
  }
  map[t]=rep.length;rep.push(t);return {map,rep};
}
function checkedMerge(core,cp,g,V,cert,partition=mutualPartition(g,cert)){
  check(cp.verifyRelation(g,V,cert).pass,"checked simulation");
  const {map,rep}=partition,t=g.n-1,n=rep.length;
  check(Array.isArray(map)&&Array.isArray(rep)&&map.length===g.n&&n>=2&&new Set(rep).size===n&&rep[n-1]===t,"partition shape");
  check(rep.every((u,i)=>Number.isSafeInteger(u)&&u>=0&&u<g.n&&map[u]===i)&&map.every((i,u)=>Number.isSafeInteger(i)&&i>=0&&i<n&&(u===t)===(i===n-1)),"partition domain");
  const pairs=new Map(cert.pairs.map(p=>[p.better+"|"+p.worse,p]));
  const lift=map.map((i,u)=>{
    const v=rep[i];check(core.cmp(V[u],V[v])===0,"continuation equality");
    if(u===v)return g.actions[v].map((_,j)=>j);
    const p=pairs.get(u+"|"+v);
    check(p&&pairs.has(v+"|"+u),"explicit two-way star");
    return p.matches.map(m=>m.action);
  });
  const q={n,start:map[g.start],actions:rep.map(u=>g.actions[u].map(a=>{
    const m=new Map();for(const [v,w] of a.out)m.set(map[v],(m.get(map[v])||0n)+BigInt(w));
    return {c:a.c,d:BigInt(a.d),out:[...m].sort((a,b)=>a[0]-b[0])};
  }))};
  return {g:q,V:rep.map(u=>V[u]),map:map.slice(),rep:rep.slice(),lift};
}
module.exports={pack,unpack,makeExpectation,mutualPartition,checkedMerge};
