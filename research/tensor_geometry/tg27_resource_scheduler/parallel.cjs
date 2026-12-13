"use strict";
function campaign(decoderSource,synthesisSource) {
  const assert=(x,m="assertion failed")=>{if(!x)throw Error(m)},range=n=>Array.from({length:n},(_,i)=>i),bit=i=>1n<<BigInt(i);
  const da=decoderSource.indexOf("  let rng=seed(20261214),tests=");
  const sa=synthesisSource.indexOf("  const prices=[1,1,1,0,1],tests=");
  assert(da>0&&sa>0,"parent export anchors");
  const Q=new Function(decoderSource.slice(0,da)+"  return {graphCode,scramble,localCliff,fromWord,mul,prepare,decoder,brute,ledger,score,seed,phase};\n}\nreturn campaign();")();
  const P=new Function(synthesisSource.slice(0,sa)+"  return {model,allTrees,balanced,comb,shuffle,permute,supportOrder,smallExact};\n}\nreturn campaign(arguments[0]);")(decoderSource);
  const rng=Q.seed(20261216),prices=[1,1,1,0,1],tests={exactParetoCases:0,exhaustiveTrees:0,paretoOracleCases:0,parentPeakWorkChecks:0,intervalDimensionChecks:0,arbitraryTripartitionChecks:0,depthBoundChecks:0,capacityChecks:0,fullPathDepthCertificates:0,intervalOracleCases:0,depthBudgetOracleCases:0,decoderChecks:0},small=[],scale=[],families=[],budgets=[];
  function pop(x){let c=0;while(x){x&=x-1n;c++}return c}
  const le=(a,b)=>a.every((v,i)=>v<=b[i]),cmp=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i]?-1:1;return 0};
  // Metric vector: peak exponent, serial internal tuples, weighted span INCLUDING leaf, depth.
  function metric(m,T){let seen=0n,leafWork=0,stateWidth=0;
    function rec(t){if(Number.isInteger(t)){let A=bit(t),u=m.k-m.d(m.all^A);assert(t>=0&&t<m.n&&!(seen&A));seen|=A;leafWork+=2**u;stateWidth=Math.max(stateWidth,m.lambda(A));return [A,[u,0,2**u,0]]}
      let [L,l]=rec(t[0]),[R,r]=rec(t[1]),A=L|R,u=m.k-m.d(L)-m.d(R)-m.d(m.all^A);
      stateWidth=Math.max(stateWidth,m.lambda(A));
      return [A,[Math.max(l[0],r[0],u),l[1]+r[1]+2**u,Math.max(l[2],r[2])+2**u,Math.max(l[3],r[3])+1]];
    }
    let [A,v]=rec(T);assert(A===m.all&&seen===m.all);assert(v.every(Number.isSafeInteger),"unsafe metric");
    return {v,leafWork,stateWidth}
  }
  function keep(front,c){if(front.some(x=>le(x.v,c.v)))return;for(let i=front.length-1;i>=0;i--)if(le(c.v,front[i].v))front.splice(i,1);front.push(c)}
  function canon(front){return front.map(a=>a.v).sort(cmp)}
  function pareto(m,cap=Infinity){let n=m.n;assert(n<=10,"PARETO_N_CAP");let N=1<<n,F=N-1,dp=Array.from({length:N},()=>[]),ds=range(N).map(A=>m.d(BigInt(A))),lam=range(N).map(A=>m.k-ds[A]-ds[F^A]),pairs=0,peakFront=0;
    for(let A=1;A<N;A++){if(lam[A]>cap)continue;if(!(A&(A-1))){let i=31-Math.clz32(A),u=m.k-ds[F^A];dp[A].push({v:[u,0,2**u,0],tree:i});continue}
      let low=A&-A;for(let L=(A-1)&A;L;L=(L-1)&A){if(!(L&low))continue;let R=A^L,u=m.k-ds[L]-ds[R]-ds[F^A],c=2**u;
        for(let l of dp[L])for(let r of dp[R]){pairs++;keep(dp[A],{v:[Math.max(u,l.v[0],r.v[0]),c+l.v[1]+r.v[1],c+Math.max(l.v[2],r.v[2]),1+Math.max(l.v[3],r.v[3])],tree:[l.tree,r.tree]})}
      }peakFront=Math.max(peakFront,dp[A].length)
    }
    for(let x of dp[F]){let q=metric(m,x.tree);assert(cmp(q.v,x.v)===0&&q.stateWidth<=cap,"Pareto witness")}
    return {front:dp[F],pairs,peakFront}
  }
  function exhaustiveDims(gs,n){let words=[0n],all=bit(n)-1n;for(let g of gs){let z=g.x|(g.z<<BigInt(n));words=words.concat(words.map(x=>x^z))}assert(new Set(words).size===words.length);
    let ds=new Map();for(let A=0n;A<=all;A++){let B=all^A,mask=B|(B<<BigInt(n));ds.set(A,Math.log2(words.filter(v=>!(v&mask)).length))}
    return {n,k:gs.length,all,d:A=>ds.get(A),lambda:A=>gs.length-ds.get(A)-ds.get(all^A)}
  }
  // Dims for a graph path, with zero or one omitted graph generator.
  // For interval cuts the crossing matrix has at most two entries before deleting columns.
  function pathDims(n,missing=-1){const N=n+1,k=n-Number(missing>=0),id=(l,r)=>l*N+r,inside=new Int16Array(N*N),outside=new Int16Array(N*N);
    function rankEdges(es){if(!es.length)return 0;if(es.length===1)return 1;assert(es.length===2);return es[0][0]===es[1][0]||es[0][1]===es[1][1]?1:2}
    for(let l=0;l<n;l++)for(let r=l+1;r<=n;r++){let inE=[],outE=[];for(let [i,o] of [[l,l-1],[r-1,r]])if(o>=0&&o<n){if(i!==missing)inE.push([o,i]);if(o!==missing)outE.push([i,o])}
      let s=r-l-Number(missing>=l&&missing<r);inside[id(l,r)]=s-rankEdges(inE);outside[id(l,r)]=k-s-rankEdges(outE)}
    return {n,k,N,id,inside,outside,leaf:i=>k-outside[id(i,i+1)],join:(l,m,r)=>k-inside[id(l,m)]-inside[id(m,r)]-outside[id(l,r)],cut:(l,r)=>k-inside[id(l,r)]-outside[id(l,r)]}
  }
  function intervalMetric(d,T){let seen=[],leafWork=0,stateWidth=0;
    function f(t){if(Number.isInteger(t)){seen.push(t);let u=d.leaf(t);leafWork+=2**u;stateWidth=Math.max(stateWidth,d.cut(t,t+1));return [t,t+1,[u,0,2**u,0]]}
      let [l,m,a]=f(t[0]),[m2,r,b]=f(t[1]);assert(m===m2,"not an ordered interval tree");let u=d.join(l,m,r),c=2**u;
      stateWidth=Math.max(stateWidth,d.cut(l,r));return [l,r,[Math.max(u,a[0],b[0]),c+a[1]+b[1],c+Math.max(a[2],b[2]),1+Math.max(a[3],b[3])]]
    }
    let [l,r,v]=f(T);assert(l===0&&r===d.n&&seen.every((x,i)=>x===i));return {v,leafWork,stateWidth}
  }
  // Lexicographic local tie breaking selects witnesses for each PRIMARY optimum.
  // Secondary objectives for this large interval DP are not claimed globally optimal.
  function intervalSolve(d,cap,primary){
    const {n,N,id}=d,sz=N*N,work=new Float64Array(sz).fill(Infinity),span=new Float64Array(sz).fill(Infinity),depth=new Int16Array(sz).fill(32767),choice=new Int16Array(sz).fill(-1);
    const keys=(w,s,h)=>primary==="work"?[w,s,h]:primary==="depth"?[h,s,w]:[s,w,h];
    let splits=0;
    for(let i=0;i<n;i++){let a=id(i,i+1),u=d.leaf(i);if(u<=cap){work[a]=0;span[a]=2**u;depth[a]=0}}
    for(let len=2;len<=n;len++)for(let l=0,r=len;r<=n;l++,r++){let a=id(l,r),best=null;for(let m=l+1;m<r;m++){
      let b=id(l,m),c=id(m,r),u=d.join(l,m,r);splits++;if(u>cap||!Number.isFinite(work[b])||!Number.isFinite(work[c]))continue;
      let w=work[b]+work[c]+2**u,s=Math.max(span[b],span[c])+2**u,h=Math.max(depth[b],depth[c])+1,key=keys(w,s,h);
      if(!best||cmp(key,best)<0){best=key;work[a]=w;span[a]=s;depth[a]=h;choice[a]=m}
    }}
    let a=id(0,n);if(!Number.isFinite(work[a]))return null;
    function recover(l,r){if(r-l===1)return l;let m=choice[id(l,r)];assert(l<m&&m<r);return [recover(l,m),recover(m,r)]}
    let T=recover(0,n),q=intervalMetric(d,T);assert(q.v[0]<=cap&&q.v[1]===work[a]&&q.v[2]===span[a]&&q.v[3]===depth[a],"interval witness");
    return {tree:T,...q,splits}
  }
  // Exact minimum serial internal work at a fixed maximum height; O(H n^3).
  function depthBudget(d,cap,heights){let {n,N,id}=d,sz=N*N,H=Math.max(...heights),prev=new Float64Array(sz).fill(Infinity),choices=[null],rows=[];
    for(let i=0;i<n;i++)if(d.leaf(i)<=cap)prev[id(i,i+1)]=0;
    function getTree(h,l,r){if(r-l===1)return l;let m=choices[h][id(l,r)];assert(l<m&&m<r);return [getTree(h-1,l,m),getTree(h-1,m,r)]}
    for(let h=1;h<=H;h++){let next=new Float64Array(sz).fill(Infinity),ch=new Int16Array(sz).fill(-1),limit=Math.min(n,2**h),half=Math.min(n,2**(h-1));
      for(let i=0;i<n;i++)next[id(i,i+1)]=prev[id(i,i+1)];
      for(let len=2;len<=limit;len++)for(let l=0,r=len;r<=n;l++,r++){let a=id(l,r),best=Infinity;for(let m=Math.max(l+1,r-half);m<=Math.min(r-1,l+half);m++){
        let u=d.join(l,m,r);if(u>cap)continue;let w=prev[id(l,m)]+prev[id(m,r)]+2**u;if(w<best){best=w;ch[a]=m}}
        next[a]=best
      }choices.push(ch);prev=next;
      if(heights.includes(h)){let cost=prev[id(0,n)];if(!Number.isFinite(cost)){rows.push({height:h,blocked:true});continue}let T=getTree(h,0,n),q=intervalMetric(d,T);assert(q.v[3]<=h&&q.v[0]<=cap&&q.v[1]===cost,"depth-budget witness");rows.push({height:h,tree:T,...q})}
    }return rows
  }
  function intervalTrees(n){let memo=new Map();function f(l,r){let key=l+":"+r;if(memo.has(key))return memo.get(key);let a=[];if(r-l===1)a.push(l);else for(let m=l+1;m<r;m++)for(let x of f(l,m))for(let y of f(m,r))a.push([x,y]);memo.set(key,a);return a}return f(0,n)}
  function markers(n,missing){let a=new Set([0,n-1]);if(missing>=0)for(let i=missing-1;i<=missing+1;i++)if(i>=0&&i<n)a.add(i);return a}
  function bound(n,missing,peak,depth){let h=markers(n,missing).size,D=depth;if(peak<=3)return h*(1+D);if(peak<=4)return h*(1+2*D);if(peak<=5)return h*(1+D*(D+1)/2);return 2**D}
  const capacityMemo=new Map();
  function capacity(h,D,cap){
    if(cap>=6)return 2**D;
    if(h>2**D)return -Infinity;
    if(h===0)return cap<=3?1:cap===4?Math.min(2,2**D):D+1;
    if(D===0)return h===1?1:-Infinity;
    const key=cap+":"+h+":"+D;if(capacityMemo.has(key))return capacityMemo.get(key);
    let best=h===1?1:-Infinity;
    for(let a=0;a<=h;a++)best=Math.max(best,capacity(a,D-1,cap)+capacity(h-a,D-1,cap));
    capacityMemo.set(key,best);return best
  }
  function minDepthLower(n,missing,peak){let D=Math.ceil(Math.log2(n)),h=markers(n,missing).size;while(capacity(h,D,peak)<n)D++;return D}
  function fullPathDepth(n,cap){if(cap===3)return Math.ceil(n/2);if(cap===4)return n<=2?1:Math.ceil(n/4)+1;if(cap===5)return Math.ceil((1+Math.sqrt(4*n-7))/2);return Math.ceil(Math.log2(n))}
  function anchoredCapacity(D,cap){return 1+range(D).reduce((s,j)=>s+capacity(0,j,cap),0)}
  function constructiveFullPath(n,cap,D){
    if(cap>=6)return P.balanced(range(n));
    function anchored(xs,h,reverse){
      if(xs.length===1)return xs[0];assert(h>0&&xs.length<=anchoredCapacity(h,cap));
      let a=Math.min(xs.length-1,anchoredCapacity(h-1,cap)),b=xs.length-a;
      assert(b<=capacity(0,h-1,cap));
      if(reverse)return [P.comb(xs.slice(0,b)),anchored(xs.slice(b),h-1,true)];
      return [anchored(xs.slice(0,a),h-1,false),P.comb(xs.slice(a))];
    }
    let a=Math.min(n-1,anchoredCapacity(D-1,cap));assert(n-a<=anchoredCapacity(D-1,cap));
    return [anchored(range(a),D-1,false),anchored(range(n-a).map(i=>a+i),D-1,true)]
  }
  function perfectBound(n,missing){let D=Math.log2(n),h=markers(n,missing).size;assert(Number.isInteger(D));let high=0;for(let j=0;j<=D-2;j++)high+=Math.max(0,2**j-h);let pair=Math.max(0,2**(D-1)-h);return {depth:D,markers:h,joinExponent6Nodes:high,joinExponent4PairNodes:pair,workLower:64*high+16*pair+(n-1-high-pair)}}
  function blockComb(n,b){let blocks=[];for(let l=0;l<n;l+=b){let r=Math.min(n,l+b);blocks.push(P.comb(range(r-l).map(i=>l+i)))}let T=blocks[0];for(let i=1;i<blocks.length;i++)T=[T,blocks[i]];return T}
  // Small exact arbitrary-tree Pareto frontiers, including a hard cut-width cap.
  for(let n=3;n<=10;n++){
    let samples=n<=7?4:2;for(let j=0;j<samples;j++){
      let g=Q.graphCode(n,j%4===0?"path":j%4===1?"complete":"random",rng,range(n).filter(()=>rng()%4===0));
      if(j%2)g=g.map(a=>Q.localCliff(a,BigInt((1<<n)-1)&0x555n,BigInt((1<<n)-1)&0x333n));
      let m=P.model(g,n),a=pareto(m),exact=P.smallExact(m),f=canon(a.front);assert(f.length&&f[0][0]===exact.peak&&f[0][1]===Number(exact.joinTuples),"parent peak/work optimum");
      tests.parentPeakWorkChecks++;tests.exactParetoCases++;
      let cap=j%3,capDP=pareto(m,cap),capExact=P.smallExact(m,cap),fc=canon(capDP.front);assert(fc.length?(!capExact.blocked&&fc[0][0]===capExact.peak&&fc[0][1]===Number(capExact.joinTuples)):capExact.blocked==="STATE_CAP_INFEASIBLE","cap optimum");
      if(n<=7){let other=exhaustiveDims(g,n),bf=[],bc=[];for(let T of P.allTrees(n)){let q=metric(other,T);tests.exhaustiveTrees++;keep(bf,{v:q.v});if(q.stateWidth<=cap)keep(bc,{v:q.v})}
        assert(JSON.stringify(canon(bf))===JSON.stringify(f)&&JSON.stringify(canon(bc))===JSON.stringify(fc),"exhaustive Pareto mismatch");tests.paretoOracleCases++}
      let sc=a.front.slice().sort((x,y)=>cmp([x.v[2],x.v[0],x.v[1],x.v[3]],[y.v[2],y.v[0],y.v[1],y.v[3]]))[0],qc=Q.decoder(Q.prepare(g,n,sc.tree),Q.fromWord(0,"Z".repeat(n)),"A".repeat(n),"A",["A"],prices,{stateCap:16,joinCap:16}),b=Q.brute(g,Q.fromWord(0,"Z".repeat(n)),n,"A".repeat(n),"A",["A"],prices);
      assert(!qc.blocked&&(qc.best?.cost??null)===b&&qc.joinTuples===sc.v[1],"small decoder check");tests.decoderChecks++;
      small.push({n,case:j,k:m.k,front:f,cap,capFront:fc,peakFront:a.peakFront,pairs:a.pairs});
    }
  }
  // Check all interval dimension entries against general binary rank model, and
  // exact interval optima against exhaustive ordered trees.
  for(let n=3;n<=8;n++)for(let missing of [-1,Math.floor(n/2)]){
    let g=Q.graphCode(n,"path",rng,missing<0?[]:[missing]),m=P.model(g,n),d=pathDims(n,missing),F=m.all;
    for(let l=0;l<n;l++)for(let r=l+1;r<=n;r++){let A=(bit(r)-1n)^(bit(l)-1n);assert(d.inside[d.id(l,r)]===m.d(A)&&d.outside[d.id(l,r)]===m.d(F^A),"interval d");tests.intervalDimensionChecks++}
    let ts=intervalTrees(n),ms=ts.map(T=>{let a=intervalMetric(d,T),b=metric(m,T);assert(JSON.stringify(a)===JSON.stringify(b),"interval metric");return a.v});
    for(let cap of [3,4,5,6]){let feas=ms.filter(v=>v[0]<=cap);for(let [primary,i] of [["work",1],["span",2],["depth",3]]){let a=intervalSolve(d,cap,primary);assert(feas.length?a&&a.v[i]===Math.min(...feas.map(v=>v[i])):!a,"interval primary");tests.intervalOracleCases++}
      for(let a of depthBudget(d,cap,range(n-1).map(i=>i+1))){let f=feas.filter(v=>v[3]<=a.height);assert(f.length?!a.blocked&&a.v[1]===Math.min(...f.map(v=>v[1])):a.blocked,"depth constrained work");tests.depthBudgetOracleCases++}}
  }
  // Arbitrary subsets, not just intervals: every marker-free internal split
  // obeys t >= 2 + (1 or 2) + (1 or 2). Check finite small cases.
  for(let n=3;n<=10;n++)for(let missing of [-1,...range(n)]){
    let m=P.model(Q.graphCode(n,"path",rng,missing<0?[]:[missing]),n),h=markers(n,missing),marked=[...h].reduce((a,i)=>a|bit(i),0n),free=m.all^marked;
    for(let A=free;A;A=(A-1n)&free)for(let L=(A-1n)&A;L;L=(L-1n)&A){let R=A^L;if(!R)continue;let t=m.k-m.d(L)-m.d(R)-m.d(m.all^A),lb=2+Math.min(2,pop(L))+Math.min(2,pop(R));assert(t>=lb,"marker-free join lower");tests.arbitraryTripartitionChecks++}
    if(n<=6)for(let T of P.allTrees(n)){let {v}=metric(m,T);assert(n<=bound(n,missing,v[0],v[3])&&n<=capacity(h.size,v[3],v[0]),"global depth lower");tests.depthBoundChecks++}
  }
  for(let D=1;D<=64;D++)for(let cap of [3,4,5]){let expected=cap===3?2*D:cap===4?(D===1?2:4*(D-1)):D*(D-1)+2;assert(capacity(2,D,cap)===expected,"two-marker closed form");tests.capacityChecks++}
  for(let n=2;n<=128;n++)for(let cap of [3,4,5,6]){let D=fullPathDepth(n,cap),d=pathDims(n),T=constructiveFullPath(n,cap,D),q=intervalMetric(d,T);assert(q.v[0]<=cap&&q.v[3]===D&&minDepthLower(n,-1,cap)===D,"full path analytic depth");tests.fullPathDepthCertificates++}
  function compact(a){return {v:a.v,leafWork:a.leafWork,stateWidth:a.stateWidth,tree:JSON.stringify(a.tree)}}
  function mapTree(T,order){return Number.isInteger(T)?order[T]:T.map(t=>mapTree(t,order))}
  for(let n of [32,64,128,256])for(let missing of [-1,n>>1]){
    const d=pathDims(n,missing),balanced=intervalMetric(d,P.balanced(range(n))),comb=intervalMetric(d,P.comb(range(n))),b=Math.ceil(Math.sqrt(n)),blocks=intervalMetric(d,blockComb(n,b)),perf=perfectBound(n,missing);
    assert(comb.v[0]<=3&&blocks.v[0]<=5&&blocks.v[3]<=b+Math.ceil(n/b)-2&&balanced.v[0]<=6&&balanced.v[1]>=perf.workLower);
    let row={n,missing,balanced,comb,blockComb:{blockSize:b,...blocks},perfectDepthLower:perf,profiles:[]};
    let gs=null,p=null,order=null,model=null;
    if(missing>=0){
      let base=Q.graphCode(n,"path",rng,[missing]),perm=P.shuffle(range(n));gs=P.permute(base,perm);p=Q.fromWord(0,range(n).map(i=>i===perm[missing]?"Z":"I").join(""));
      for(let i=0;i<gs.length;i++)if(i%3!==1)p=Q.mul(p,gs[i]);gs=Q.scramble(gs,rng,"star");model=P.model(gs,n);order=P.supportOrder(model);
      assert(order.every((x,i)=>x===perm[i])||order.every((x,i)=>x===perm[n-1-i]),"recovered path order");
      // Path coordinate system is invariant under reversal, but the omitted wire index changes.
      let actualMissing=order.indexOf(perm[missing]);if(actualMissing!==missing){order=order.slice().reverse();assert(order.indexOf(perm[missing])===missing)}
      row.recoveredOrder=JSON.stringify(order)
    }
    for(let cap of [3,4,5,6]){
      let sp=intervalSolve(d,cap,"span"),dep=intervalSolve(d,cap,"depth"),wk=intervalSolve(d,cap,"work");assert(sp&&dep&&wk);
      let lower=minDepthLower(n,missing,cap);assert(dep.v[3]>=lower&&sp.v[3]>=dep.v[3]&&wk.v[1]<=sp.v[1]&&sp.v[2]<=wk.v[2]);
      if(cap===6)assert(dep.v[3]===Math.ceil(Math.log2(n)));if(missing<0)assert(dep.v[3]===fullPathDepth(n,cap)&&dep.v[3]===lower,"full path exact depth");
      let profile={cap,globalDepthLower:lower,globalDepthCertified:dep.v[3]===lower,minimumIntervalDepth:dep.v[3],minimumIntervalWork:wk.v[1],minimumIntervalSpan:sp.v[2],spanWitness:compact(sp),depthWitness:compact(dep),workWitness:compact(wk)};
      if(gs&&n>=64){let T=mapTree(sp.tree,order),m=metric(model,T);assert(JSON.stringify(m)===JSON.stringify({v:sp.v,leafWork:sp.leafWork,stateWidth:sp.stateWidth}),"mapped interval metric");
        let out=Q.decoder(Q.prepare(gs,n,T),p,"A".repeat(n),"A",["A"],prices);
        assert(!out.blocked&&out.best&&out.best.cost===7*n+15&&out.joinTuples===sp.v[1]&&out.width===sp.stateWidth,"scale signed decoder");
        profile.decoder={cost:out.best.cost,joinTuples:out.joinTuples,peakNodeEntries:out.peakNodeEntries,width:out.width};tests.decoderChecks++}
      row.profiles.push(profile)
    }
    if(n===256&&missing>=0){
      for(let a of depthBudget(d,6,[8,9,10,12,16,24])){assert(!a.blocked&&a.v[1]>=row.profiles[3].minimumIntervalWork);if(a.height===8)assert(a.v[1]===balanced.v[1]&&a.v[1]>=perf.workLower);budgets.push({cap:6,height:a.height,...compact(a)})}
      for(let a of depthBudget(d,5,[8,12,16,24]))budgets.push(a.blocked?{cap:5,height:a.height,blocked:true}:{cap:5,height:a.height,...compact(a)})
    }
    families.push({n,missing,markerCount:markers(n,missing).size,depthLowerByCap:[3,4,5,6].map(U=>minDepthLower(n,missing,U)),perfectDepthWorkLower:perf.workLower});
    scale.push(row)
  }
  return {schema:"tgb26-v1",tests,small,scale,families,budgets,qpu_seconds:0};
}
const fs=require("node:fs"), path=require("node:path");
const dec=fs.readFileSync(path.join(__dirname,"decoder.cjs"),"utf8"), syn=fs.readFileSync(path.join(__dirname,"synthesis.cjs"),"utf8");
const result=JSON.stringify(campaign(dec,syn),null,2)+"\n";
if(process.argv.includes("--verify")){if(fs.readFileSync(path.join(__dirname,"receipt.json"),"utf8")!==result)throw Error("receipt mismatch");console.log("TGB26_RECEIPT_VERIFIED");}else process.stdout.write(result);
