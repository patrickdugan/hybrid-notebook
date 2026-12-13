"use strict";
function campaign(decoderSource,synthesisSource,prior){
  const assert=(x,m="assertion failed")=>{if(!x)throw Error(m)},range=n=>Array.from({length:n},(_,i)=>i),bit=i=>1n<<BigInt(i);
  const da=decoderSource.indexOf("  let rng=seed(20261214),tests="),sa=synthesisSource.indexOf("  const prices=[1,1,1,0,1],tests=");
  assert(da>0&&sa>0,"parent export anchors");
  const Q=new Function(decoderSource.slice(0,da)+"  return {graphCode,localCliff,fromWord,mul,prepare,decoder,brute,seed};\n}\nreturn campaign();")();
  const S=new Function(synthesisSource.slice(0,sa)+"  return {model,allTrees,balanced,comb};\n}\nreturn campaign(arguments[0]);")(decoderSource);
  const rng=Q.seed(20261217),tests={exactRoundCases:0,exactRoundTraceChecks:0,staticBudgetOracleCases:0,staticPlanChecks:0,perfectScheduleChecks:0,decoderChecks:0,lowerBoundChecks:0,dynamicSchedulesChecked:0,dynamicDeadlocks:0},small=[],large=[],perfect=[];
  function build(m,T){
    let nodes=[],seen=0n;
    function f(t){let A,children=[],depth=0,c,s;
      if(Number.isInteger(t)){A=bit(t);assert(t>=0&&t<m.n&&!(seen&A));seen|=A;c=2**(m.k-m.d(m.all^A));}
      else{let a=f(t[0]),b=f(t[1]);A=a.A|b.A;children=[a.id,b.id];depth=Math.max(a.depth,b.depth)+1;c=2**(m.k-m.d(a.A)-m.d(b.A)-m.d(m.all^A));}
      s=2**m.lambda(A);assert(Number.isSafeInteger(c)&&Number.isSafeInteger(s)&&c>0&&s>0);
      let node={id:nodes.length,A,children,depth,c,s,parent:-1};nodes.push(node);for(let i of children)nodes[i].parent=node.id;return node
    }
    let root=f(T);assert(root.A===m.all&&seen===m.all);
    return {nodes,root:root.id}
  }
  const ceil=(a,b)=>Math.ceil(a/b);
  function lower(B,P){let W=B.nodes.reduce((a,v)=>a+v.c,0),span=[],minMem=0;
    for(let v of B.nodes){span[v.id]=ceil(v.c,P)+Math.max(0,...v.children.map(i=>span[i]));minMem=Math.max(minMem,v.s+v.children.reduce((a,i)=>a+B.nodes[i].s,0))}
    return {work:W,workRounds:ceil(W,P),pathRounds:span[B.root],time:Math.max(ceil(W,P),span[B.root]),localMemory:minMem}
  }
  // Frontier of STATIC reservation plans at each processor count. Each child
  // has a disjoint fixed memory budget during a fork, even if it completes early.
  // Entries are attaining plans, not optimistic estimates of actual RAM.
  function frontier(B,Pmax,Mcap){
    let tables=[],pairs=0;
    for(let v of B.nodes){let rows=[null];for(let P=1;P<=Pmax;P++){
      let cand=new Map(),joinMem=v.s+v.children.reduce((a,i)=>a+B.nodes[i].s,0),joinTime=ceil(v.c,P);
      function keep(m,t,mode,a=null,b=null,pa=0,pb=0){if(m>Mcap)return;let old=cand.get(m);if(!old||t<old.t)cand.set(m,{m,t,mode,a,b,pa,pb,id:v.id,P})}
      if(!v.children.length)keep(v.s,joinTime,"leaf");
      else{let [l,r]=v.children,ls=B.nodes[l].s,rs=B.nodes[r].s;
        for(let a of tables[l][P])for(let b of tables[r][P]){pairs++;keep(Math.max(a.m,ls+b.m,joinMem),a.t+b.t+joinTime,"LR",a,b,P,P);keep(Math.max(b.m,rs+a.m,joinMem),a.t+b.t+joinTime,"RL",a,b,P,P)}
        for(let p=1;p<P;p++)for(let a of tables[l][p])for(let b of tables[r][P-p]){pairs++;keep(Math.max(a.m+b.m,joinMem),Math.max(a.t,b.t)+joinTime,"fork",a,b,p,P-p)}
      }
      let out=[],best=Infinity;for(let a of [...cand.values()].sort((x,y)=>x.m-y.m))if(a.t<best){out.push(a);best=a.t}rows.push(out)
    }tables.push(rows)}
    return {rows:tables[B.root],pairs}
  }
  function budgetOracle(B,P,M){
    let memo=new Map();
    function f(i,p,m){let key=i+":"+p+":"+m;if(memo.has(key))return memo.get(key);let v=B.nodes[i],ans=Infinity,j=ceil(v.c,p),need=v.s+v.children.reduce((a,i)=>a+B.nodes[i].s,0);
      if(m>=need){if(!v.children.length)ans=j;else{let [l,r]=v.children,ls=B.nodes[l].s,rs=B.nodes[r].s;
        ans=Math.min(f(l,p,m)+f(r,p,m-ls)+j,f(r,p,m)+f(l,p,m-rs)+j);
        for(let a=1;a<p;a++)for(let b=ls;b<=m-rs;b++)ans=Math.min(ans,Math.max(f(l,a,b),f(r,p-a,m-b))+j)
      }}memo.set(key,ans);return ans
    }return f(B.root,P,M)
  }
  function staticPlanTrace(B,plan){
    let seen=new Set(),forks=0;
    function rec(a){let v=B.nodes[a.id],j=ceil(v.c,a.P);assert(!seen.has(a.id));seen.add(a.id);
      if(!v.children.length){assert(a.mode==="leaf"&&a.m===v.s&&a.t===j);return}
      let [l,r]=v.children,ls=B.nodes[l].s,rs=B.nodes[r].s,m0=v.s+ls+rs;
      assert(a.a.id===l&&a.b.id===r&&a.a.P===a.pa&&a.b.P===a.pb);rec(a.a);rec(a.b);
      if(a.mode==="fork"){forks++;assert(a.pa+a.pb===a.P&&a.m===Math.max(m0,a.a.m+a.b.m)&&a.t===Math.max(a.a.t,a.b.t)+j)}
      else{assert(a.pa===a.P&&a.pb===a.P);assert(a.t===a.a.t+a.b.t+j&&a.m===(a.mode==="LR"?Math.max(m0,a.a.m,ls+a.b.m):Math.max(m0,a.b.m,rs+a.a.m)))}
    }rec(plan);assert(seen.size===B.nodes.length);tests.staticPlanChecks++;return forks
  }
  // Independent unit-round schedule verifier. Each node starts once, all child
  // tables must be complete at start, output reserved until consumed.
  function live(B,x){let m=0;for(let v of B.nodes)if(x[v.id]>0&&(v.parent<0||x[v.parent]<B.nodes[v.parent].c))m+=v.s;return m}
  function step(B,x,alloc,P,M){let total=alloc.reduce((a,b)=>a+b,0),mem=live(B,x);assert(total>0&&total<=P);
    for(let v of B.nodes){let q=alloc[v.id];assert(Number.isInteger(q)&&q>=0&&q<=v.c-x[v.id]);if(q){assert(v.children.every(i=>x[i]===B.nodes[i].c));if(!x[v.id])mem+=v.s}}
    assert(mem<=M,"memory cap");return {x:x.map((a,i)=>a+alloc[i]),mem}
  }
  function verify(B,trace,P,M){let x=B.nodes.map(()=>0),peak=0;for(let a of trace){let y=step(B,x,a,P,M);x=y.x;peak=Math.max(peak,y.mem)}assert(x[B.root]===B.nodes[B.root].c&&x.every((a,i)=>a===B.nodes[i].c));return {time:trace.length,peak}}
  // Complete BFS on counts, only for <=4 leaves. Tuples of a node identical
  // for timing; an allocation can be any count from 0 to its remaining work.
  function exactRounds(B,P,M){
    assert(B.nodes.length<=7,"ROUND_ORACLE_CAP");let z=B.nodes.map(()=>0),key=x=>x.join(","),q=[z],pred=new Map([[key(z),null]]),at=0;
    while(at<q.length){let x=q[at++],k=key(x);if(x[B.root]===B.nodes[B.root].c){let trace=[];while(pred.get(k)){let p=pred.get(k);trace.push(p.alloc);k=p.prev}trace.reverse();let a=verify(B,trace,P,M);tests.exactRoundTraceChecks++;return {...a,states:pred.size}}
      let mem=live(B,x),ready=B.nodes.filter(v=>x[v.id]<v.c&&v.children.every(i=>x[i]===B.nodes[i].c)),alloc=z.slice();
      function rec(i,left,extra){if(i===ready.length){if(left===P)return;let y=x.map((a,j)=>a+alloc[j]),ky=key(y);if(!pred.has(ky)){pred.set(ky,{prev:k,alloc:alloc.slice()});q.push(y)}return}
        let v=ready[i];for(let a=0;a<=Math.min(left,v.c-x[v.id]);a++){let e=extra+(a&&!x[v.id]?v.s:0);if(mem+e>M)continue;alloc[v.id]=a;rec(i+1,left-a,e)}alloc[v.id]=0
      }rec(0,P,0);
      assert(pred.size<=350000,"ROUND_STATE_CAP");
    }return {blocked:true,states:pred.size}
  }
  // Synchronous height layers. Reserve the entire new layer's outputs
  // until the layer finishes (a conservative reservation). Actual trace
  // frees each completed node's child tables immediately.
  function layers(B,P,M,makeTrace=true){
    let groups=[];for(let v of B.nodes)(groups[v.depth]??=[]).push(v);
    let x=B.nodes.map(()=>0),trace=[],time=0,reserve=0,levels=[];
    for(let g of groups){let work=g.reduce((a,v)=>a+v.c,0),need=live(B,x)+g.reduce((a,v)=>a+v.s,0);
      reserve=Math.max(reserve,need);levels.push({nodes:g.length,work,reserve:need});if(need>M)return {blocked:true,requiredReservation:need};
      time+=ceil(work,P);
      while(g.some(v=>x[v.id]<v.c)){let alloc=B.nodes.map(()=>0),p=P;for(let v of g){let a=Math.min(p,v.c-x[v.id]);alloc[v.id]=a;p-=a;if(!p)break}x=step(B,x,alloc,P,M).x;if(makeTrace)trace.push(alloc)}
    }
    assert(x[B.root]===B.nodes[B.root].c);let peak=makeTrace?verify(B,trace,P,M).peak:null;return {time,reserve,actualPeak:peak,levels}
  }
  // Verify static plans against actual round traces for small and selected large cases.
  function staticTrace(B,a){let v=B.nodes[a.id],trace=[];
    if(v.children.length){let l=staticTrace(B,a.a),r=staticTrace(B,a.b);
      if(a.mode==="fork"){for(let i=0;i<Math.max(l.length,r.length);i++)trace.push(B.nodes.map((_,j)=>(l[i]?.[j]??0)+(r[i]?.[j]??0)));}
      else trace=a.mode==="LR"?l.concat(r):r.concat(l)
    }
    for(let rem=v.c;rem>0;rem-=a.P){let x=B.nodes.map(()=>0);x[v.id]=Math.min(rem,a.P);trace.push(x)}return trace
  }
  // Windowed dynamic allocation in postorder. This is a heuristic, with
  // explicit deadlock detection; it does not assume a static fork budget.
  function windowSchedule(B,P,M,window){
    let x=B.nodes.map(()=>0),trace=[],peak=0,first=0;
    while(x[B.root]<B.nodes[B.root].c){
      while(first<x.length&&x[first]===B.nodes[first].c)first++;
      let alloc=B.nodes.map(()=>0),mem=live(B,x),left=P,stop=Math.min(x.length,first+window);
      for(let i=first;i<stop&&left;i++){
        let v=B.nodes[i];if(x[i]===v.c||!v.children.every(j=>x[j]===B.nodes[j].c))continue;
        if(!x[i]&&mem+v.s>M)continue;
        if(!x[i])mem+=v.s;let q=Math.min(left,v.c-x[i]);alloc[i]=q;left-=q
      }
      if(left===P)return {blocked:"WINDOW_DEADLOCK",rounds:trace.length};
      let y=step(B,x,alloc,P,M);assert(y.mem===mem);peak=Math.max(peak,mem);trace.push(alloc);x=y.x
    }
    let v=verify(B,trace,P,M);assert(v.peak===peak);return {...v,window}
  }
  function select(front,M){return front.filter(a=>a.m<=M).at(-1)??null}
  // Diverse small signed graph codes; compare exact unrestricted scheduling
  // with exact static reservation DP and direct scalar budget recursion.
  for(let n of [3,4])for(let j=0;j<4;j++){
    let g=Q.graphCode(n,j===0?"path":j===1?"complete":j===2?"empty":"random",rng,j%2?[n>>1]:[]),m=S.model(g,n),T=j%2?S.comb(range(n)):S.balanced(range(n)),B=build(m,T),totalMem=B.nodes.reduce((a,v)=>a+v.s,0),F=frontier(B,4,totalMem);
    let minima=[];for(let P of [1,2,4]){let lb=lower(B,P);
      for(let M of [...new Set([Math.max(1,lb.localMemory-1),lb.localMemory,lb.localMemory+2,totalMem])]){
        let a=select(F.rows[P],M),b=budgetOracle(B,P,M);assert((a?.t??Infinity)===b,"static oracle");tests.staticBudgetOracleCases++;
        let o=exactRounds(B,P,M);tests.exactRoundCases++;
        assert(o.blocked?!a:o.time>=lb.time&&(!a||o.time<=a.t),"round lower/upper");tests.lowerBoundChecks++;
        if(a){staticPlanTrace(B,a);let tr=staticTrace(B,a),v=verify(B,tr,P,M);assert(v.time===a.t&&v.peak<=a.m);if(P===1&&M===totalMem)assert(a.t===lb.work&&o.time===a.t)}
        minima.push({P,M,round:o.blocked?null:o.time,static:a?.t??null,states:o.states})
      }
    }small.push({n,case:j,tree:JSON.stringify(T),rows:minima});
  }
  // Large tests use the actual parent trees; choose representative frontiers.
  const ref=prior.scale.find(x=>x.n===256&&x.missing===128);assert(ref&&ref.profiles.length===4);
  const n=256,g=Q.graphCode(n,"path",rng,[128]),m=S.model(g,n),p=Q.fromWord(0,"I".repeat(128)+"Z"+"I".repeat(127));
  let target=p;for(let i=0;i<g.length;i++)if(i%3!==1)target=Q.mul(target,g[i]);
  let candidates=[["comb",S.comb(range(n)),ref.comb.v],...ref.profiles.map(y=>["span-cap"+y.cap,JSON.parse(y.spanWitness.tree),y.spanWitness.v]),["balanced",S.balanced(range(n)),ref.balanced.v]];
  for(let [name,T,old] of candidates){
    let B=build(m,T),lb=lower(B,1),W=B.nodes.filter(v=>v.children.length).reduce((a,v)=>a+v.c,0),peak=Math.max(...B.nodes.map(v=>Math.log2(v.c)));
    assert(W===old[1]&&peak===old[0]&&lb.pathRounds===old[2]&&B.nodes[B.root].depth===old[3],"parent metric");
    let dec=Q.decoder(Q.prepare(g,n,T),target,"A".repeat(n),"A",["A"],[1,1,1,0,1]);assert(dec.best?.cost===1807&&dec.joinTuples===W);tests.decoderChecks++;
    let F=frontier(B,16,4096),rows=[],totalMem=B.nodes.reduce((a,v)=>a+v.s,0);
    for(let P of [1,2,4,8,16]){
      let l=lower(B,P),plans=F.rows[P];assert(plans.length);let rr={P,lower:l.time,workLower:l.workRounds,pathLower:l.pathRounds,minimumStaticMemory:plans[0].m,unlimitedStaticTime:plans.at(-1).t,budgets:[]};
      for(let M of [32,64,128,256,512,1024,4096]){
        let a=select(plans,M);if(a){assert(a.t>=l.time&&a.m>=l.localMemory);tests.lowerBoundChecks++;let forks=staticPlanTrace(B,a);rr.budgets.push({M,time:a.t,reservation:a.m,forks})}else rr.budgets.push({M,blocked:true})
      }
      // A concrete low-memory and a fastest static trace per tree/P.
      for(let a of [plans[0],plans.at(-1)]){let q=verify(B,staticTrace(B,a),P,a.m);assert(q.time===a.t&&q.peak<=a.m);tests.staticPlanChecks++}
      let lvl=layers(B,P,4096);assert(!lvl.blocked&&lvl.time>=l.time);rr.layerSchedule={time:lvl.time,reservation:lvl.reserve,actualPeak:lvl.actualPeak};
      if(P>=8)for(let b of rr.budgets.filter(v=>v.M<=512)){
        let best=null;
        for(let win of [4,8,16,32,64]){
          let q=windowSchedule(B,P,b.M,win);
          if(q.blocked){tests.dynamicDeadlocks++;continue}
          tests.dynamicSchedulesChecked++;assert(q.time>=l.time&&q.peak<=b.M);
          if(!best||q.time<best.time||q.time===best.time&&q.peak<best.peak)best=q
        }
        b.dynamic=best??{blocked:"ALL_WINDOWS_DEADLOCK"};
      }
      rows.push(rr)
    }
    large.push({name,peak,internalWork:W,leafWork:lb.work-W,serialSpan:old[2],depth:old[3],totalTableRows:totalMem,frontierPairs:F.pairs,rows})
  }
  for(let miss of [-1,128]){
    let h=miss<0?2:5,g0=Q.graphCode(n,"path",rng,miss<0?[]:[miss]),B=build(S.model(g0,n),S.balanced(range(n))),D=8,workByLevel=[],memoryByLevel=[],Plo=0,Mlo=0;
    // Depth j counted from root; unmarked full subtrees have rank>=min(2,size).
    for(let j=0;j<=D;j++){let count=2**j,sz=2**(D-j),un=Math.max(0,count-h),cost=j===D?4:j===D-1?16:64;
      let w=un*cost+count-un;workByLevel.push(w);Plo=Math.max(Plo,w);
      let rows=un*2**(2*Math.min(2,sz))+count-un;
      let kids=0;if(j<D){let k=2*count,ku=Math.max(0,k-h);kids=ku*2**(2*Math.min(2,sz/2))+k-ku}
      let mem=rows+kids;memoryByLevel.push(mem);Mlo=Math.max(Mlo,mem)
    }
    let layer=layers(B,100000,100000),Pstar=Math.max(...layer.levels.map(x=>x.work)),Mstar=layer.reserve;
    assert(layer.time===D+1&&Pstar>=Plo&&Mstar>=Mlo);
    let actual=layers(B,Pstar,Mstar);assert(actual.time===D+1&&actual.actualPeak===Mstar);tests.perfectScheduleChecks++;
    assert(layers(B,Pstar-1,Mstar).time>D+1&&layers(B,Pstar,Mstar-1).blocked);tests.perfectScheduleChecks+=2;
    perfect.push({n,missing:miss,marks:h,rounds:D+1,universalProcessorLower:Plo,universalDenseRowLower:Mlo,balancedExactProcessors:Pstar,balancedExactRows:Mstar,workLowerByRootLevel:workByLevel,memoryLowerByRootLevel:memoryByLevel,balancedLevels:layer.levels})
  }
  const gaps=small.flatMap(x=>x.rows.filter(y=>y.round!==null&&(y.static===null||y.static>y.round)).map(y=>({n:x.n,case:x.case,...y})));
  return {schema:"tgb27-v1",model:"unit tuple rounds; dense output rows; pinned children; static fork reservation",tests,small,staticGaps:gaps,large,perfect,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs"),read("synthesis.cjs"),JSON.parse(read("parallel_receipt.json"))),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB27_RECEIPT_VERIFIED");}else process.stdout.write(result);
