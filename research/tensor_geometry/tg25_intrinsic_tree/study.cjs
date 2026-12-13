"use strict";
function campaign(parentSource) {
  const assert=(x,m="assertion failed")=>{if(!x)throw Error(m)}, range=n=>Array.from({length:n},(_,i)=>i), bit=i=>1n<<BigInt(i);
  const end=parentSource.indexOf("  let rng=seed(20261214),tests=");
  assert(end>0,"parent export anchor");
  const api=new Function(parentSource.slice(0,end)+"  return {graphCode,scramble,localCliff,fromWord,mul,prepare,decoder,brute,ledger,score,seed,phase};\n}\nreturn campaign();")();
  const {graphCode,scramble,localCliff,fromWord,mul,prepare,decoder,brute,ledger,score,seed,phase}=api;
  let rng=seed(20261215);
  function pop(x){let c=0;while(x){x&=x-1n;c++}return c}
  function rank(vs){let piv=new Map();for(let v of vs){while(v){let i=v.toString(2).length-1;if(!piv.has(i)){piv.set(i,v);break}v^=piv.get(i)}}return piv.size}
  function canonical(gs,n){let a=gs.map(g=>g.x|(g.z<<BigInt(n))),j=0;
    for(let i=0;i<2*n;i++){let p=j;while(p<a.length&&!(a[p]&bit(i)))p++;if(p===a.length)continue;
      [a[j],a[p]]=[a[p],a[j]];for(let l=0;l<a.length;l++)if(l!==j&&(a[l]&bit(i)))a[l]^=a[j];j++;if(j===a.length)break}
    return a.slice(0,j)
  }
  function model(gs,n){const all=bit(n)-1n,rows=canonical(gs,n),k=rows.length,cols=range(2*n).map(i=>rows.reduce((v,a,j)=>a&bit(i)?v|bit(j):v,0n)),cache=new Map([[0n,0],[all,k]]);
    function d(A){if(cache.has(A))return cache.get(A);let vs=[],B=all^A;for(let i=0;i<n;i++)if(B&bit(i))vs.push(cols[i],cols[n+i]);let r=k-rank(vs);cache.set(A,r);return r}
    function lambda(A){return k-d(A)-d(all^A)}
    return {n,k,all,rows,d,lambda,cache}
  }
  function metrics(m,T){let seen=0n,maxLeaf=0,maxJoin=0,w=0,joins=0n,leaves=0n,depth=0;
    function visit(t,h){depth=Math.max(depth,h);if(Number.isInteger(t)){let A=bit(t);assert(t>=0&&t<m.n&&!(seen&A),"invalid leaf");seen|=A;let u=m.k-m.d(m.all^A);maxLeaf=Math.max(maxLeaf,u);w=Math.max(w,m.lambda(A));leaves+=bit(u);return A}
      assert(Array.isArray(t)&&t.length===2,"invalid split");let L=visit(t[0],h+1),R=visit(t[1],h+1),A=L|R,u=m.k-m.d(L)-m.d(R)-m.d(m.all^A);
      maxJoin=Math.max(maxJoin,u);w=Math.max(w,m.lambda(A));joins+=bit(u);return A
    }
    assert(visit(T,0)===m.all&&seen===m.all);
    return {peak:Math.max(maxLeaf,maxJoin),joinWidth:maxJoin,leafWidth:maxLeaf,stateWidth:w,joinTuples:joins.toString(),leafTuples:leaves.toString(),depth}
  }
  function better(a,b){if(!b)return true;return a.peak!==b.peak?a.peak<b.peak:BigInt(a.joinTuples)!==BigInt(b.joinTuples)?BigInt(a.joinTuples)<BigInt(b.joinTuples):a.stateWidth!==b.stateWidth?a.stateWidth<b.stateWidth:a.depth<b.depth}
  function smallExact(m,cap=Infinity){let n=m.n;assert(n<=14,"EXACT_N_CAP");let N=1<<n,F=N-1,d=new Int16Array(N),lam=new Int16Array(N),size=new Uint8Array(N);
    for(let A=0;A<N;A++){d[A]=m.d(BigInt(A));size[A]=A?size[A&(A-1)]+1:0}
    for(let A=0;A<N;A++)lam[A]=m.k-d[A]-d[F^A];
    const inf=32767,peak=new Int16Array(N).fill(inf);peak[0]=0;let splitChecks=0;
    for(let A=1;A<N;A++){if(lam[A]>cap)continue;if(size[A]===1){peak[A]=m.k-d[F^A];continue}
      let low=A&-A;for(let L=(A-1)&A;L;L=(L-1)&A){if(!(L&low))continue;let R=A^L;if(!R)continue;splitChecks++;let t=m.k-d[L]-d[R]-d[F^A];peak[A]=Math.min(peak[A],Math.max(t,peak[L],peak[R]))}
    }
    if(peak[F]===inf)return {blocked:"STATE_CAP_INFEASIBLE",splitChecks};
    // A second pass is essential: a child may use a larger peak under the global optimum to save total work.
    let limit=peak[F],work=new Float64Array(N).fill(Infinity),choice=new Int32Array(N);work[0]=0;
    for(let A=1;A<N;A++){if(lam[A]>cap)continue;if(size[A]===1){if(m.k-d[F^A]<=limit)work[A]=0;continue}
      let low=A&-A;for(let L=(A-1)&A;L;L=(L-1)&A){if(!(L&low))continue;let R=A^L;if(!R)continue;let t=m.k-d[L]-d[R]-d[F^A];if(t>limit)continue;let s=work[L]+work[R]+2**t;if(s<work[A]){work[A]=s;choice[A]=L}}
    }
    function recover(A){if(size[A]===1)return 31-Math.clz32(A);let L=choice[A];assert(L,"missing choice");return [recover(L),recover(A^L)]}
    let T=recover(F),q=metrics(m,T);assert(q.peak===limit&&BigInt(q.joinTuples)===BigInt(work[F])&&q.stateWidth<=cap,"exact witness");
    let balancedCut=Infinity,centroid=Infinity,leaf=Math.max(...range(n).map(i=>m.k-d[F^(1<<i)])),triples=0;
    if(n>=3){
      for(let A=1;A<F;A++)if(3*size[A]>=n&&3*size[A]<=2*n)balancedCut=Math.min(balancedCut,lam[A]);
      // All nonempty centroid parts have at most half the leaves; fix part L containing wire zero.
      for(let L=1;L<F;L+=2){if(2*size[L]>n)continue;let M=F^L,low=M&-M;
        for(let R=(M-1)&M;R;R=(R-1)&M){let O=M^R;if(!O||!(R&low)||2*size[R]>n||2*size[O]>n)continue;triples++;centroid=Math.min(centroid,m.k-d[L]-d[R]-d[O])}
      }
      assert(Number.isFinite(centroid)&&Number.isFinite(balancedCut));
    }else{centroid=balancedCut=0}
    let lower=Math.max(leaf,balancedCut,centroid);assert(lower<=limit,"centroid lower bound");
    return {tree:T,...q,splitChecks,lower,leafLower:leaf,balancedCutLower:balancedCut,centroidLower:centroid,centroidTriples:triples}
  }
  function allTrees(n){let memo=new Map();function f(A){if(memo.has(A))return memo.get(A);let out=[];if((A&(A-1))===0)out.push(31-Math.clz32(A));else{let low=A&-A;for(let L=(A-1)&A;L;L=(L-1)&A){if(!(L&low)||L===A)continue;for(let a of f(L))for(let b of f(A^L))out.push([a,b])}}memo.set(A,out);return out}return f((1<<n)-1)}
  function exhaustiveDims(gs,n){let words=[0n],all=bit(n)-1n;for(let g of gs){let old=words.slice(),v=g.x|(g.z<<BigInt(n));for(let u of old)words.push(u^v)}assert(new Set(words).size===words.length);let ds=new Map();for(let A=0n;A<=all;A++){let B=all^A,mask=B|(B<<BigInt(n)),count=words.filter(v=>!(v&mask)).length;ds.set(A,Math.log2(count))}let k=gs.length;return {n,k,all,d:A=>ds.get(A),lambda:A=>k-ds.get(A)-ds.get(all^A)}}
  function balanced(xs){if(xs.length===1)return xs[0];let j=xs.length>>1;return [balanced(xs.slice(0,j)),balanced(xs.slice(j))]}
  function comb(xs){let t=xs[0];for(let i=1;i<xs.length;i++)t=[t,xs[i]];return t}
  function shuffle(xs){xs=xs.slice();for(let i=xs.length-1;i>0;i--){let j=rng()%(i+1);[xs[i],xs[j]]=[xs[j],xs[i]]}return xs}
  function permute(gs,perm){return gs.map(g=>{let x=0n,z=0n;for(let i=0;i<perm.length;i++){if(g.x&bit(i))x|=bit(perm[i]);if(g.z&bit(i))z|=bit(perm[i])}return {x,z,r:g.r}})}
  function supportOrder(m){let adj=range(m.n).map(()=>new Set()),all=m.all;function edge(i,j){if(i!==j){adj[i].add(j);adj[j].add(i)}}
    for(let g of m.rows){let x=g&all,z=g>>BigInt(m.n),u=x|z,ids=range(m.n).filter(i=>u&bit(i));if(pop(x)===1){let i=x.toString(2).length-1;for(let j of ids)edge(i,j)}else for(let i of ids)for(let j of ids)edge(i,j)}
    let seen=new Set(),order=[];while(order.length<m.n){let root=range(m.n).filter(i=>!seen.has(i)).sort((a,b)=>adj[a].size-adj[b].size||a-b)[0];seen.add(root);let queue=[root];for(let i=0;i<queue.length;i++){let v=queue[i];order.push(v);for(let j of [...adj[v]].sort((a,b)=>adj[a].size-adj[b].size||a-b))if(!seen.has(j)){seen.add(j);queue.push(j)}}}
    return order
  }
  function rankSplit(m,xs){if(xs.length===1)return xs[0];if(xs.length<=3)return balanced(xs);let A=xs.reduce((v,i)=>v|bit(i),0n),s=xs.length,candidates=[Math.ceil(s/3),Math.floor(5*s/12),Math.floor(s/2),Math.ceil(7*s/12),Math.floor(2*s/3)];let best=null;
    for(let j of [...new Set(candidates)].filter(j=>j>0&&j<s)){let L=xs.slice(0,j).reduce((v,i)=>v|bit(i),0n),R=A^L,t=m.k-m.d(L)-m.d(R)-m.d(m.all^A),key=[Math.max(t,m.lambda(L),m.lambda(R)),m.lambda(L)+m.lambda(R),Math.abs(2*j-s),j];if(!best||key.some((v,i)=>v<best[i]&&key.slice(0,i).every((a,k)=>a===best[k])))best=key}
    let j=best[3];return [rankSplit(m,xs.slice(0,j)),rankSplit(m,xs.slice(j))]
  }
  function heuristic(m){let idx=range(m.n),bfs=supportOrder(m),rev=bfs.slice().reverse(),cand=[["index-balanced",balanced(idx)],["index-comb",comb(idx)],["support-balanced",balanced(bfs)],["support-comb",comb(bfs)],["support-reverse-comb",comb(rev)],["rank-split",rankSplit(m,bfs)]],out=[],best=null;
    for(let [method,T] of cand){let q={method,tree:T,...metrics(m,T)};out.push({method,peak:q.peak,stateWidth:q.stateWidth,joinTuples:q.joinTuples,depth:q.depth});if(better(q,best))best=q}
    return {...best,candidates:out,dimensionQueries:m.cache.size}
  }
  function puncture(gs,coords){return gs.map(g=>{let x=0n,z=0n;coords.forEach((j,i)=>{if(g.x&bit(j))x|=bit(i);if(g.z&bit(j))z|=bit(i)});return {x,z,r:0}})}
  function minDegreeWidth(gs,n){let a=gs.map(()=>new Set());for(let i=0;i<gs.length;i++)for(let j=i+1;j<gs.length;j++)if((gs[i].x|gs[i].z)&(gs[j].x|gs[j].z)){a[i].add(j);a[j].add(i)}let live=new Set(range(gs.length)),w=0;while(live.size){let v=-1;for(let i of live)if(v<0||a[i].size<a[v].size)v=i;let ns=[...a[v]];w=Math.max(w,ns.length);for(let i of ns){a[i].delete(v);for(let j of ns)if(i!==j)a[i].add(j)}live.delete(v)}return w}
  const prices=[1,1,1,0,1],tests={exactCases:0,exhaustiveRootedTrees:0,rankSupportCells:0,capChecks:0,gaugeChecks:0,decoderChecks:0,minorChecks:0},small=[],medium=[],scale=[],negative=[];
  for(let n=3;n<=6;n++)for(let i=0;i<8;i++){
    let gs=graphCode(n,i%4===0?"path":i%4===1?"complete":"random",rng,range(n).filter(()=>rng()%4===0)),H=BigInt(rng())&(bit(n)-1n),S=BigInt(rng())&(bit(n)-1n);gs=gs.map(g=>localCliff(g,H,S));
    let m=model(gs,n),other=exhaustiveDims(gs,n);for(let A=0n;A<=m.all;A++){assert(m.d(A)===other.d(A));tests.rankSupportCells++}
    let exact=smallExact(m),trees=allTrees(n),cap=i%3,br=null,bc=null;for(let T of trees){let q=metrics(other,T);tests.exhaustiveRootedTrees++;if(better(q,br))br=q;if(q.stateWidth<=cap&&better(q,bc))bc=q}
    assert(exact.peak===br.peak&&exact.joinTuples===br.joinTuples,"all-tree oracle");let capped=smallExact(m,cap);
    assert(bc?capped.peak===bc.peak&&capped.joinTuples===bc.joinTuples:capped.blocked==="STATE_CAP_INFEASIBLE","capped oracle");tests.capChecks++;
    let gauged=model(scramble(gs,rng,"random"),n),h=heuristic(m),hg=heuristic(gauged);assert(h.peak===hg.peak&&h.joinTuples===hg.joinTuples&&JSON.stringify(h.tree)===JSON.stringify(hg.tree),"gauge");tests.gaugeChecks++;
    let p=fromWord(2*(rng()%2),range(n).map(()=>"IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),site="A",res=decoder(prepare(gs,n,exact.tree),p,loc,site,["A","B"],prices,{stateCap:16,joinCap:16}),val=brute(gs,p,n,loc,site,["A","B"],prices);
    assert(!res.blocked&&(res.best?.cost??null)===val&&res.joinTuples===Number(exact.joinTuples)&&res.width===exact.stateWidth,"decoder check");tests.decoderChecks++;tests.exactCases++;
    let coords=range(n).filter((_,j)=>j!==i%n),minor=smallExact(model(puncture(gs,coords),n-1));assert(minor.peak<=exact.peak,"puncture monotonicity");tests.minorChecks++;
    small.push({n,case:i,k:m.k,exact:exact.peak,lower:exact.lower,heuristic:h.peak,exactJoins:exact.joinTuples,heuristicJoins:h.joinTuples,cap,capFeasible:!capped.blocked})
  }
  for(let [n,kind] of [[10,"path"],[10,"complete"],[10,"random"],[12,"random"],[12,"path"],[14,"random"],[14,"path"]]){
    let gs=graphCode(n,kind,rng,[n>>1]),perm=shuffle(range(n));gs=permute(gs,perm);let m=model(gs,n),exact=smallExact(m),h=heuristic(m),c=smallExact(m,10);
    assert(h.peak>=exact.peak&&(!c.blocked?c.peak>=exact.peak:true));tests.exactCases++;
    medium.push({n,kind,k:m.k,lower:exact.lower,centroidLower:exact.centroidLower,exact:exact.peak,exactWidth:exact.stateWidth,exactJoins:exact.joinTuples,heuristic:h.peak,heuristicWidth:h.stateWidth,heuristicJoins:h.joinTuples,method:h.method,splitChecks:exact.splitChecks,centroidTriples:exact.centroidTriples,cap10:c.blocked??c.peak})
  }
  for(let [n,kind] of [[64,"path"],[128,"path"],[256,"path"],[128,"complete"],[128,"even-Z"]]){
    let missing=n>>1,base=kind==="even-Z"?range(n-1).map(i=>({x:0n,z:bit(i)|bit(i+1),r:0})):graphCode(n,kind,rng,[missing]),perm=shuffle(range(n)),gs=permute(base,perm),p=fromWord(0,range(n).map(i=>i===perm[missing]?"Z":"I").join(""));
    for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);
    let input=scramble(gs,rng,"star"),m=model(input,n),h=heuristic(m),prior=metrics(m,balanced(range(n))),priorOrder=metrics(m,balanced(perm)),r=decoder(prepare(input,n,h.tree),p,"A".repeat(n),"A",["A"],prices);
    assert(!r.blocked&&r.best&&r.best.cost===7*n+15&&r.joinTuples===Number(h.joinTuples)&&r.width===h.stateWidth&&r.joinWidth===h.joinWidth,"scale decoder");
    tests.decoderChecks++;let minor=smallExact(model(puncture(input,perm.slice(2,10)),8)),cert=minor.peak;
    let fourMinor=null;
    if(kind==="path"){
      let fm=model(puncture(input,perm.slice(2,6)),4),singles=range(4).map(i=>fm.d(bit(i))),pairs=[];
      for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)pairs.push(fm.d(bit(i)|bit(j)));
      assert(fm.k===6&&singles.join(",")==="1,0,0,1"&&pairs.every(x=>x===2),"four-wire minor certificate");
      assert(allTrees(4).every(t=>metrics(fm,t).peak>=3)&&smallExact(fm).peak===3&&cert===3);
      fourMinor={k:fm.k,singles,pairs,lower:3,independentTreeCount:allTrees(4).length};tests.minorChecks++;
    }
    // Complete graph code: any three nonempty marked generator parts have t=3. Even-parity Z code: t=2 at every ternary node.
    if(kind==="complete")cert=Math.max(cert,3);if(kind==="even-Z")cert=Math.max(cert,2);assert(cert<=h.peak);tests.minorChecks++;
    let priorRun=decoder(prepare(input,n,balanced(range(n))),p,"A".repeat(n),"A",["A"],prices);
    assert(priorRun.blocked||priorRun.best?.cost===r.best.cost);
    if(!priorRun.blocked)tests.decoderChecks++;
    scale.push({n,kind,k:m.k,prior,knownOrder:priorOrder,synth:{method:h.method,peak:h.peak,joinWidth:h.joinWidth,leafWidth:h.leafWidth,stateWidth:h.stateWidth,joinTuples:h.joinTuples,depth:h.depth,dimensionQueries:h.dimensionQueries,candidates:h.candidates},lower:cert,minorLower:minor.peak,fourMinor,originalPrimalWidth:minDegreeWidth(gs,n),scrambledPrimalWidth:minDegreeWidth(input,n),dualRank:kind==="even-Z"?n-m.k:null,cosetExponent:m.k,priorDecoder:priorRun.blocked??priorRun.best.cost,decoder:{cost:r.best.cost,peakNodeEntries:r.peakNodeEntries,quotientStates:r.quotientStates,joinTuples:r.joinTuples},tree:JSON.stringify(h.tree)})
  }
  for(let n of [24,32,64]){
    let gs=graphCode(n,"random",rng,[n>>1]),m=model(gs,n),h=heuristic(m),p=fromWord(0,"Z".repeat(n)),r=decoder(prepare(gs,n,h.tree),p,"A".repeat(n),"A",["A"],prices);
    assert(r.blocked==="QUOTIENT_WIDTH_CAP","expected cap rejection");negative.push({n,kind:"seeded-random-graph",peak:h.peak,stateWidth:h.stateWidth,method:h.method,blocked:r.blocked,instanceLower:null})
  }
  let ensemble=[64,128,256].map(n=>{let security=32,u=Math.ceil(Math.sqrt(n+security+3)),v=1;while(v*(n-2*Math.floor(n/3)+v)<n+security+3)v++;let lower=n-1-2*(u-1)-(v-1);return {n,u,v,lower,exceptionLog2AtMost:-security}});
  return {schema:"tgb25-v1",tests,small,medium,scale,negative,ensemble,qpu_seconds:0}
}
const fs=require("node:fs"), path=require("node:path");
const parent=fs.readFileSync(path.join(__dirname,"parent.cjs"),"utf8");
const result=JSON.stringify(campaign(parent),null,2)+"\n";
if(process.argv.includes("--verify")){if(fs.readFileSync(path.join(__dirname,"receipt.json"),"utf8")!==result)throw Error("receipt mismatch");console.log("TGB25_RECEIPT_VERIFIED");}else process.stdout.write(result);
