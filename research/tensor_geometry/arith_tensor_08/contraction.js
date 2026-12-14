"use strict";
// AT-08: exact support-graph certificates for blind stochastic control.
// Matrix entries are nonnegative integers with a common positive row sum.
// That sum is the denominator. All probability arithmetic uses BigInt.
const assert=(b,msg="assertion")=>{if(!b)throw Error(msg)};
const gcd=(a,b)=>b===0n?a:gcd(b,a%b);
function frac(n,d=1n){n=BigInt(n);d=BigInt(d);assert(d>0n);const g=gcd(n<0n?-n:n,d);return [n/g,d/g]}
const cmp=(a,b)=>{const x=a[0]*b[1]-b[0]*a[1];return x<0n?-1:x>0n?1:0};
const str=a=>a[0]+"/"+a[1];
const pow=(a,n)=>frac(a[0]**BigInt(n),a[1]**BigInt(n));
const abs=x=>x<0n?-x:x;
const min=(a,b)=>a<b?a:b;
function model(m,d,raw){
  assert(Number.isSafeInteger(m)&&m>0&&Number.isSafeInteger(d)&&d>0&&d<=64);
  const out=Array.from({length:m},()=>[]);
  const edges=raw.map(([s,t,rows],id)=>{
    assert(Number.isInteger(s)&&Number.isInteger(t)&&s>=0&&s<m&&t>=0&&t<m);
    assert(rows.length===d&&rows.every(row=>row.length===d));
    assert(rows.flat().every(x=>typeof x!=="number"||Number.isSafeInteger(x)),"unsafe numeric entry");
    const a=rows.map(row=>row.map(BigInt));
    const den=a[0].reduce((x,y)=>x+y,0n);
    assert(den>0n&&a.every(row=>row.every(x=>x>=0n)&&row.reduce((x,y)=>x+y,0n)===den));
    const masks=a.map(row=>row.reduce((s,x,j)=>x>0n?s|(1n<<BigInt(j)):s,0n));
    out[s].push(id);return {s,t,a,den,masks};
  });
  return {m,d,edges,out};
}
function canon(xs){return [...new Set(xs)].sort((a,b)=>a<b?-1:a>b?1:0)}
function meet(xs){return xs.reduce((a,b)=>a&b)}
function image(mask,e){let x=0n;for(let j=0;j<e.masks.length;j++)if(mask&(1n<<BigInt(j)))x|=e.masks[j];return x}
function transition(xs,e){return canon(xs.map(x=>image(x,e)))}
function supportGraph(g,mode="pair",limit=20000){
  assert(mode==="pair"||mode==="reset");
  const states=[], byKey=new Map(), roots=[];
  let overflow=false;
  function add(v,xs,parent=null,edge=null){
    xs=canon(xs);
    if(meet(xs)!==0n)return -1;
    const key=v+":"+xs.join(",");
    if(byKey.has(key))return byKey.get(key);
    if(states.length>=limit){overflow=true;return -1}
    const i=states.length;
    byKey.set(key,i);states.push({v,xs,parent,edge,arcs:[]});return i;
  }
  const singles=Array.from({length:g.d},(_,j)=>1n<<BigInt(j));
  for(let v=0;v<g.m;v++){
    if(mode==="reset"){const i=add(v,singles);if(i>=0)roots.push(i)}
    else for(let i=0;i<g.d;i++)for(let j=i+1;j<g.d;j++){const k=add(v,[singles[i],singles[j]]);if(k>=0)roots.push(k)}
  }
  for(let i=0;i<states.length&&!overflow;i++){
    const x=states[i];
    for(const id of g.out[x.v]){
      const e=g.edges[id], j=add(e.t,transition(x.xs,e),i,id);
      if(j>=0)x.arcs.push([j,id]);
      if(overflow)break;
    }
  }
  if(overflow)return {status:"UNKNOWN_STATE_LIMIT",mode,states:states.length,limit};
  const indeg=states.map(()=>0), pred=states.map(()=>[]);
  for(let i=0;i<states.length;i++)for(const [j,id] of states[i].arcs){indeg[j]++;pred[j].push([i,id])}
  const queue=[], dist=states.map(()=>-1);for(const i of roots)dist[i]=0;
  for(let i=0;i<states.length;i++)if(indeg[i]===0)queue.push(i);
  for(let k=0;k<queue.length;k++){const i=queue[k];for(const [j] of states[i].arcs){dist[j]=Math.max(dist[j],dist[i]+1);if(--indeg[j]===0)queue.push(j)}}
  if(queue.length<states.length){
    let i=indeg.findIndex(x=>x>0), seen=new Map(), backwards=[];
    while(!seen.has(i)){
      seen.set(i,backwards.length);
      const p=pred[i].find(([j])=>indeg[j]>0);assert(p!==undefined);
      backwards.push(p[1]);i=p[0];
    }
    const cycle=backwards.slice(seen.get(i)).reverse();
    const prefix=[];let j=i;
    while(states[j].parent!==null){prefix.push(states[j].edge);j=states[j].parent}
    return {status:"NO_UNIFORM_BLOCK",mode,states:states.length,
      root:{v:states[j].v,supports:states[j].xs.map(String)},prefix:prefix.reverse(),cycle};
  }
  const longest=states.length?Math.max(...dist):-1;
  const b=Math.max(1,longest+1);
  let q=frac(1n);
  for(const e of g.edges)for(const row of e.a)for(const x of row)if(x>0n&&cmp(frac(x,e.den),q)<0)q=frac(x,e.den);
  // Every positive product entry at length b is >= q^b.
  const overlap=pow(q,b),kappa=frac(overlap[1]-overlap[0],overlap[1]);
  return {status:"CERTIFIED",mode,states:states.length,longest_bad:longest,block:b,
    min_entry:str(q),kappa_bound:str(kappa)};
}
function verifyCycle(g,c){
  assert(c.status==="NO_UNIFORM_BLOCK"&&c.cycle.length>0);
  let v=c.root.v,xs=canon(c.root.supports.map(BigInt));
  assert(xs.every(x=>x>0n&&(x&(x-1n))===0n));
  assert(xs.length===(c.mode==="pair"?2:g.d)&&meet(xs)===0n);
  function go(ids){for(const id of ids){const e=g.edges[id];assert(e.s===v);v=e.t;xs=transition(xs,e);assert(meet(xs)===0n)}}
  go(c.prefix);const key=()=>v+":"+xs.join(",");
  const first=key();go(c.cycle);assert(key()===first);
  return true;
}
function identity(d){return Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>i===j?1n:0n))}
function mul(a,b){return a.map(row=>b[0].map((_,j)=>row.reduce((s,x,k)=>s+x*b[k][j],0n)))}
function overlap(a,den,mode){
  let o=den;
  if(mode==="reset"){
    o=a[0].reduce((s,_,j)=>s+a.reduce((m,row)=>min(m,row[j]),den),0n);
  }else for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
    o=min(o,a[i].reduce((s,x,k)=>s+min(x,a[j][k]),0n));
  }
  return frac(den-o,den);
}
function exactBlock(g,b,mode,limit=100000){
  let best=frac(0n),count=0,visits=0,overflow=false;
  function rec(v,a,den,k){
    if(++visits>limit){overflow=true;return}
    if(k===0){count++;const x=overlap(a,den,mode);if(cmp(x,best)>0)best=x;return}
    for(const id of g.out[v]){if(overflow)return;const e=g.edges[id];rec(e.t,mul(a,e.a),den*e.den,k-1)}
  }
  for(let v=0;v<g.m&&!overflow;v++)rec(v,identity(g.d),1n,b);
  return overflow?{status:"UNKNOWN_ENUMERATION_LIMIT",visits}:{status:"EXACT",paths:count,kappa:str(best)};
}
function shortest(g,s,t){
  if(s===t)return [];
  const q=[s],parent=new Map([[s,null]]);
  for(let i=0;i<q.length;i++)for(const id of g.out[q[i]]){const e=g.edges[id];if(parent.has(e.t))continue;
    parent.set(e.t,id);q.push(e.t);
    if(e.t===t){const p=[];while(t!==s){const a=parent.get(t);p.push(a);t=g.edges[a].s}return p.reverse()}
  }
  throw Error("unreachable suffix");
}
function vertices(g,s,word){const v=[s];for(const id of word){const e=g.edges[id];assert(e.s===v.at(-1));v.push(e.t)}return v}
function shorten(g,s,word,b,n){
  assert(Number.isSafeInteger(b)&&Number.isSafeInteger(n)&&b>=1&&n>=0&&Number.isSafeInteger(b*n));const v=vertices(g,s,word),L=b*n;
  if(word.length<=L)return word.slice();
  const i=word.length-L;
  return shortest(g,s,v[i]).concat(word.slice(i));
}
function evaluate(g,s,word,row){
  vertices(g,s,word);
  assert(row.length===g.d&&row.every(x=>typeof x!=="number"||Number.isSafeInteger(x)));
  let a=[row.map(BigInt)],d=a[0].reduce((x,y)=>x+y,0n);assert(d>0n&&a[0].every(x=>x>=0n));
  for(const id of word){const e=g.edges[id];a=mul(a,e.a);d*=e.den}
  return {a:a[0],d};
}
function tv(x,y){return frac(x.a.reduce((s,v,i)=>s+abs(v*y.d-y.a[i]*x.d),0n),2n*x.d*y.d)}
// Exact lower/upper certificate even without a contraction proof.
// rewards[v] = [integer numerators, denominator] or null for no stop.
// Abort with zero reward is always available. The controller is blind.
function bracket(g,start,row,rewards,L,limit=100000){
  assert(Number.isSafeInteger(L)&&L>=0&&rewards.length===g.m);
  const rr=rewards.map(x=>{
    if(x===null)return null;
    const a=x[0].map(BigInt),d=BigInt(x[1]);
    assert(a.length===g.d&&d>0n&&a.every(y=>y>=0n&&y<=d));
    return {a,d};
  });
  let lower=frac(0n),upper=frac(0n),witness=null,visits=0,overflow=false;
  const prefix=new Map([[start,[]]]),q=[start];
  for(let i=0;i<q.length;i++)for(const id of g.out[q[i]]){
    const e=g.edges[id];if(!prefix.has(e.t)){prefix.set(e.t,prefix.get(q[i]).concat(id));q.push(e.t)}
  }
  function value(x,v){const f=rr[v];return frac(x.a.reduce((s,y,i)=>s+y*f.a[i],0n),x.d*f.d)}
  function offer(word,v,u){
    const val=value(evaluate(g,start,word,row),v);
    assert(cmp(val,u)<=0);
    if(cmp(val,lower)>0){lower=val;witness=word.slice()}
    if(cmp(u,upper)>0)upper=u;
  }
  function rec(v,a,d,word,suffix,base){
    if(++visits>limit){overflow=true;return}
    const len=word.length;
    if(rr[v]!==null){
      if(!suffix&&len<L){const u=value(evaluate(g,start,word,row),v);offer(word,v,u)}
      if(suffix&&len===L){
        let u=frac(0n);
        for(const r of a){const z=value({a:r,d},v);if(cmp(z,u)>0)u=z}
        offer(base.concat(word),v,u);
      }
    }
    if(len>=L||(!suffix&&len+1>=L))return;
    for(const id of g.out[v]){
      if(overflow)return;
      const e=g.edges[id];rec(e.t,mul(a,e.a),d*e.den,word.concat(id),suffix,base);
    }
  }
  if(L>0)rec(start,identity(g.d),1n,[],false,[]);
  for(const [v,p] of prefix){if(overflow)break;rec(v,identity(g.d),1n,[],true,p)}
  if(overflow)return {status:"UNKNOWN_ENUMERATION_LIMIT",visits};
  const gap=frac(upper[0]*lower[1]-lower[0]*upper[1],upper[1]*lower[1]);
  return {status:"BRACKET",lower:str(lower),upper:str(upper),gap:str(gap),witness,visits};
}
const unstr=x=>frac(...x.split("/").map(BigInt));
function add(a,b){return frac(a[0]*b[1]+b[0]*a[1],a[1]*b[1])}
function sub(a,b){return add(a,[-b[0],b[1]])}
function times(a,b){return frac(a[0]*b[0],a[1]*b[1])}
function div(a,b){assert(b[0]>0n);return frac(a[0]*b[1],a[1]*b[0])}
function floor(a){assert(a[0]>=0n);return a[0]/a[1]}
function paidGap(alpha,delta,K){
  assert(cmp(alpha,frac(0n))>=0&&cmp(delta,frac(0n))>0&&Number.isSafeInteger(K)&&K>=0);
  if(cmp(alpha,delta)<=0)return frac(0n);
  const B=sub(div(alpha,delta),frac(1n)),q=floor(B);
  const p=BigInt(K)<=q?frac(1n):times(div(B,frac(q+1n)),pow(div(B,add(B,frac(1n))),BigInt(K)-q-1n));
  const at04=times(sub(alpha,delta),p);
  // AT-07 multiplicative comparison, scaled from unit reward.
  const at07=times(alpha,pow(sub(frac(1n),div(delta,alpha)),K));
  return cmp(at04,at07)<=0?at04:at07;
}
// A sufficient joint horizon, using half the tolerance for each cutoff.
// Return UNKNOWN rather than loop beyond the explicit computational cap.
function jointHorizon(alpha,delta,cmax,m,b,kappa,tolerance,limit=100000){
  assert(cmp(cmax,delta)>=0&&cmp(kappa,frac(0n))>=0&&cmp(kappa,frac(1n))<0&&cmp(tolerance,frac(0n))>0);
  assert(Number.isSafeInteger(m)&&m>=1&&Number.isSafeInteger(b)&&b>=1);
  const half=times(tolerance,frac(1n,2n));
  let K=0;while(K<=limit&&cmp(paidGap(alpha,delta,K),half)>0)K++;
  if(K>limit)return {status:"UNKNOWN_HORIZON_LIMIT"};
  const weight=add(times(alpha,frac(K+1)),times(cmax,frac(BigInt(K)*BigInt(K+1),2n)));
  let n=0;
  while(n<=limit&&cmp(times(weight,pow(kappa,n)),half)>0)n++;
  if(n>limit)return {status:"UNKNOWN_HORIZON_LIMIT"};
  const free=m-1+b*n,total=K+(K+1)*free;
  assert(Number.isSafeInteger(total));
  return {status:"CERTIFIED",paid:K,blocks:n,free_per_segment:free,total,
    paid_gap:str(paidGap(alpha,delta,K)),free_gap:str(times(weight,pow(kappa,n))),
    total_gap:str(add(paidGap(alpha,delta,K),times(weight,pow(kappa,n))))};
}
function seeded(seed){let x=seed>>>0;return n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return (x>>>8)%n}}
function randomModel(r){
  const d=2+r(2),m=1+r(3),raw=[];
  for(let v=0;v<m;v++)for(let j=0;j<1+r(2);j++){
    const a=Array.from({length:d},()=>{const row=Array(d).fill(0);for(let k=0;k<4;k++)row[r(d)]++;return row});
    raw.push([v,r(m),a]);
  }
  return model(m,d,raw);
}
function exactTests(){
  const tests=[];function test(name,f){f();tests.push(name)}
  const alt=model(2,2,[[0,1,[[1,0],[0,1]]],[1,0,[[3,1],[1,3]]]]);
  const chain=model(1,3,[[0,0,[[1,0,0],[1,0,0],[0,1,0]]]]);
  const tri=model(1,3,[[0,0,[[1,1,0],[0,1,1],[1,0,1]]]]);
  const perm=model(1,2,[[0,0,[[0,1],[1,0]]]]);
  test("alternating identity/mixing",()=>{for(const mode of ["pair","reset"]){
    const c=supportGraph(alt,mode);assert(c.status==="CERTIFIED"&&c.block===2);assert(exactBlock(alt,2,mode).kappa==="1/2");assert(exactBlock(alt,1,mode).kappa==="1/1")}});
  test("deterministic eventual reset",()=>{const c=supportGraph(chain,"reset");assert(c.block===2);assert(exactBlock(chain,2,"reset").kappa==="0/1")});
  test("pairwise overlap differs from common minorization",()=>{assert(supportGraph(tri,"pair").block===1);assert(supportGraph(tri,"reset").block===2);assert(exactBlock(tri,1,"pair").kappa==="1/2");assert(exactBlock(tri,1,"reset").kappa==="1/1");assert(exactBlock(tri,2,"reset").kappa==="1/4")});
  test("cycle countercertificate",()=>{for(const mode of ["pair","reset"])assert(verifyCycle(perm,supportGraph(perm,mode)))});
  test("cycle with transient prefix",()=>{const g=model(2,2,[[0,1,[[1,0],[0,1]]],[1,1,[[0,1],[1,0]]]]);assert(verifyCycle(g,supportGraph(g,"pair")))});
  test("acyclic and one-state edge cases",()=>{const g=model(2,2,[[0,1,[[1,0],[0,1]]]]);assert(supportGraph(g).block===2);assert(exactBlock(g,2,"pair").paths===0);assert(supportGraph(model(1,1,[]),"reset").block===1)});
  test("resource limit is unknown",()=>assert(supportGraph(alt,"pair",1).status==="UNKNOWN_STATE_LIMIT"));
  test("invalid matrix rejected",()=>{let ok=false;try{model(1,2,[[0,0,[[1,0],[1,1]]]])}catch(e){ok=true}assert(ok)});
  let checked=0,cycles=0,windows=0,shortened=0;
  test("seeded support/word cross-checks",()=>{
    const r=seeded(808);
    for(let t=0;t<160;t++){
      const g=randomModel(r);
      for(const mode of ["pair","reset"]){
        const c=supportGraph(g,mode);
        assert(c.status!=="UNKNOWN_STATE_LIMIT");
        if(c.status==="NO_UNIFORM_BLOCK"){verifyCycle(g,c);cycles++}
        else{
          windows++;
          if(c.block<=6){
            const ex=exactBlock(g,c.block,mode);assert(ex.status==="EXACT");
            assert(cmp(unstr(ex.kappa),unstr(c.kappa_bound))<=0&&cmp(unstr(ex.kappa),frac(1n))<0);
            if(c.block>1){const prev=exactBlock(g,c.block-1,mode);assert(prev.kappa==="1/1")}
            checked++;
          }
        }
      }
    }
    assert(checked>30&&cycles>0);
  });
  test("exact suffix error on actual words",()=>{
    const r=seeded(809);
    for(let t=0;t<160;t++){
      const g=randomModel(r),c=supportGraph(g);
      if(c.status!=="CERTIFIED"||c.block>6)continue;
      const exact=exactBlock(g,c.block,"pair");if(exact.status!=="EXACT")continue;
      let v=r(g.m),s=v,word=[];
      for(let j=0;j<24;j++){if(!g.out[v].length)break;const id=g.out[v][r(g.out[v].length)];word.push(id);v=g.edges[id].t}
      const n=1+r(3),w=shorten(g,s,word,c.block,n),row=Array(g.d).fill(1);
      assert(w.length<=Math.min(word.length,g.m-1+c.block*n));assert(vertices(g,s,w).at(-1)===v);
      assert(cmp(tv(evaluate(g,s,word,row),evaluate(g,s,w,row)),pow(unstr(exact.kappa),n))<=0);
      shortened++;
    }
    assert(shortened>20);
  });
  test("hidden observation negative control",()=>{
    // One action only. Hidden states 0,1 initially equiprobable.
    // A accepts state 0, B accepts state 1; both enter absorbing states.
    const g=model(2,4,[[0,1,[[0,0,1,0],[0,0,0,1],[0,0,1,0],[0,0,0,1]]],
      [0,1,[[0,0,0,1],[0,0,1,0],[0,0,1,0],[0,0,0,1]]]]);
    for(const id of [0,1]){const x=evaluate(g,0,[id],[1,1,0,0]);assert(str(frac(x.a[2],x.d))==="1/2")}
    const a=evaluate(g,0,[0],[1,0,0,0]),b=evaluate(g,0,[1],[0,1,0,0]);
    assert(a.a[2]===a.d&&b.a[2]===b.d);
  });
  test("actual path shortening",()=>{const word=Array.from({length:100},(_,i)=>i%2);const w=shorten(alt,0,word,2,10);assert(w.length===20);assert(cmp(tv(evaluate(alt,0,word,[1,0]),evaluate(alt,0,w,[1,0])),frac(1n,1024n))<=0)});
  test("exact reachable suffix bracket",()=>{
    const b=bracket(alt,0,[1,0],[[[0,1],1],null],20);
    assert(b.status==="BRACKET"&&b.lower==="1023/2048"&&b.upper==="1025/2048"&&b.gap==="1/1024");
    assert(bracket(alt,0,[1,0],[[[0,1],1],null],20,1).status==="UNKNOWN_ENUMERATION_LIMIT");
    const c=bracket(perm,0,[1,0],[[[0,1],1]],1);assert(c.lower==="1/1"&&c.upper==="1/1");
  });
  test("joint paid/free cutoff",()=>{
    const h=jointHorizon(frac(1n),frac(1n,4n),frac(1n,2n),2,2,frac(1n,2n),frac(1n,1000n));
    assert(h.paid===27&&h.blocks===19&&h.total===1119);
    assert(cmp(unstr(h.total_gap),frac(1n,1000n))<=0);
    assert(cmp(paidGap(frac(1n),frac(1n,4n),26),frac(1n,2000n))>0);
  });
  return {tests,checks:{random_models:160,random_mode_checks:320,exact_window_crosschecks:checked,cycle_certificates:cycles,certified_windows:windows,suffix_checks:shortened},
    fixtures:{alternating_pair:supportGraph(alt),alternating_reset:supportGraph(alt,"reset"),alternating_exact:exactBlock(alt,2,"reset"),
      deterministic_reset:supportGraph(chain,"reset"),pairwise_triangle:supportGraph(tri),triangle_reset:supportGraph(tri,"reset"),triangle_exact_reset:exactBlock(tri,2,"reset"),
      permutation:supportGraph(perm),hidden_blind:"1/2",hidden_observed:"1/1",alternating_suffix_horizon:21,alternating_bracket:bracket(alt,0,[1,0],[[[0,1],1],null],20),joint_cutoff:jointHorizon(frac(1n),frac(1n,4n),frac(1n,2n),2,2,frac(1n,2n),frac(1n,1000n))}};
}
const api={model,supportGraph,verifyCycle,exactBlock,shorten,evaluate,tv,bracket,jointHorizon,frac,exactTests};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(exactTests(),null,2));
