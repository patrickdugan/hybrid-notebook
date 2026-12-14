"use strict";
function campaign(parentSource) {
  const anchor=parentSource.indexOf("  let rng=seed(20261214),tests=");
  if(anchor<0)throw Error("decoder export anchor");
  const Q=new Function(parentSource.slice(0,anchor)+"  return {assert,bit,range,pop,mod,phase,unit,mul,word,fromWord,restrict,seed,span,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute};\n}\nreturn campaign();")();
  const {assert,bit,range,mod,phase,unit,mul,word,fromWord,restrict,seed,tree,graphCode,scramble,prepare,ledger,score,localCost,offset,decoder,brute}=Q;
  const rng=seed(20261219),prices=[1,1,1,0,1],tests={relationChecks:0,componentChecks:0,edgeChecks:0,dagChecks:0,oracleCases:0,oneShotOracles:0,recomputeOracles:0,oracleTraceChecks:0,completeScheduleChecks:0,signedReplays:0,bruteChecks:0,lowerChecks:0,blockedSchedules:0,recursiveRecomputeChecks:0,unfoldedBounds:0,materialOrderChecks:0,nontrivialGapCertificate:0};
  function* masks(bs){assert(bs.length<=20);for(let i=0;i<2**bs.length;i++){let q=0n;for(let j=0;j<bs.length;j++)if((i>>>j)&1)q^=bs[j];yield q}}
  function comb(xs){return xs.slice(1).reduce((a,b)=>[a,b],xs[0])}
  function makeGraph(gs,n,T,p,loc,site,sites,price){
    const pre=prepare(gs,n,T),info=new Map(),tasks=[],byNode=new Map(),groups=new Map(),relations=[],wordCache=new Map([[0n,unit()]]),allowed=range(n).reduce((a,i)=>loc[i]===site?a|bit(i):a,0n);
    let tuples=0,mins=0;
    function stab(a){if(wordCache.has(a))return wordCache.get(a);let g=unit(),b=a;while(b){let l=b&-b;g=mul(g,gs[l.toString(2).length-1]);b^=l}wordCache.set(a,g);return g}
    function W(v,q,a){let g=stab(q);return mul(restrict({x:p.x^g.x,z:p.z^g.z},v.A),stab(a))}
    function task(deps,kind,data){let id=tasks.length;assert(deps.every(x=>x<id));tasks.push({id,deps,kind,data,users:[],depth:1+Math.max(0,...deps.map(x=>tasks[x].depth))});for(let i of deps)tasks[i].users.push(id);if(kind==="min")mins++;else tuples++;return id}
    function components(nl,nr,pairs){
      let adj=Array.from({length:nl+nr},()=>[]);for(let [l,r] of pairs){adj[l].push(nl+r);adj[nl+r].push(l)}
      let seen=new Set(),out=[];
      for(let i=0;i<adj.length;i++)if(!seen.has(i)){let q=[i],L=0,R=0,e=0;seen.add(i);for(let j=0;j<q.length;j++){let v=q[j];if(v<nl){L++;e+=adj[v].length}else R++;for(let u of adj[v])if(!seen.has(u)){seen.add(u);q.push(u)}}assert(L&&R&&e===L*R,"non-biclique component");out.push({L,R,E:e});tests.componentChecks++}
      return out
    }
    for(let v of pre.nodes){
      let qlist=[...masks(v.qb)],delta=[...masks(v.L?v.delta:v.ka)],table=new Map(),rows=[],pairs=[],seenPairs=new Set();
      const left=v.L?byNode.get(v.L):null,right=v.L?byNode.get(v.R):null;
      const li=left?new Map([...left.keys()].map((q,i)=>[q,i])):null,ri=right?new Map([...right.keys()].map((q,i)=>[q,i])):null;
      for(let q of qlist){
        let start=tasks.length,layer=[],ld=[],rd=[];
        for(let a of delta){
          if(!v.L){let g=W(v,q,a),c=localCost(g,n,allowed,price),data=c===null?[]:[[phase(g)*2+Number(Boolean(g.x|g.z)),c,a]];layer.push(task([],"leaf",data))}
          else{let c=q^a,[l,b0]=v.L.split.reduce(c),[r,c0]=v.R.split.reduce(c);let lhs=W(v,q,a),rhs=mul(W(v.L,l,b0),W(v.R,r,c0));assert(lhs.x===rhs.x&&lhs.z===rhs.z,"signed join labels");
            let L=li.get(l),R=ri.get(r),key=L+":"+R;assert(L!==undefined&&R!==undefined&&!seenPairs.has(key),"pair injection");seenPairs.add(key);pairs.push([L,R]);ld.push(left.get(l));rd.push(right.get(r));
            layer.push(task([left.get(l),right.get(r)],"tuple",{shift:mod(lhs.r-rhs.r),mask:a^b0^c0}))
          }
        }
        while(layer.length>1){assert(layer.length%2===0);let a=[];for(let i=0;i<layer.length;i+=2)a.push(task([layer[i],layer[i+1]],"min",null));layer=a}
        table.set(q,layer[0]);rows.push({start,root:layer[0],left:ld,right:rd})
      }
      byNode.set(v,table);groups.set(v,rows);info.set(v,{s:qlist.length,m:delta.length});
      if(v.L){let nl=left.size,nr=right.size,C=pairs.length,blocks=components(nl,nr,pairs),a=C/nr,b=C/nl,g=nl/a;assert(Number.isInteger(a)&&Number.isInteger(b)&&Number.isInteger(g)&&blocks.length===g&&blocks.every(z=>z.L===a&&z.R===b),"uniform biclique dimensions");
        relations.push({leftRows:nl,rightRows:nr,tuples:C,leftBlock:a,rightBlock:b,components:g});tests.relationChecks++;tests.edgeChecks+=C}
    }
    let root=byNode.get(pre.root).get(0n);assert(root===tasks.length-1);let depth=tasks[root].depth,remaining=tasks.map(v=>v.users.length),seen=new Set();
    function visit(i){if(seen.has(i))return;seen.add(i);for(let x of tasks[i].deps)visit(x)}visit(root);
    assert(seen.size===tasks.length&&tasks.every(v=>v.id===root||v.users.length),"all tasks ancestral");
    let lower=Math.max(tasks.some(v=>v.deps.length===2)?3:1,...relations.map(r=>Math.min(r.leftBlock,r.rightBlock)+2));
    tests.dagChecks++;
    function keep(out,key,c,a){let old=out.get(key);if(!old||c<old[0]||c===old[0]&&a<old[1])out.set(key,[c,a])}
    function compute(i,vals){let t=tasks[i],out=new Map();
      if(t.kind==="leaf"){for(let [k,c,a] of t.data)keep(out,k,c,a)}
      else{let [l,r]=t.deps.map(j=>vals.get(j));assert(l&&r,"missing signed input");if(t.kind==="min"){for(let row of [l,r])for(let [k,[c,a]] of row)keep(out,k,c,a)}
        else for(let [lk,[lc,la]] of l)for(let [rk,[rc,ra]] of r){let h=mod((lk>>1)+(rk>>1)+t.data.shift),k=(lk|rk)&1;keep(out,2*h+k,lc+rc,t.data.mask^la^ra)}
      }return out
    }
    function finish(row){let best=null;for(let [key,[cost,a]] of row){let h=mod((key>>1)+phase(p)),k=key&1;if(h%2)continue;let g=mul(p,stab(a));assert(phase(g)===h&&Number(Boolean(g.x|g.z))===k&&!((g.x|g.z)&~allowed));let vec=ledger(g,n,site,sites),z=score(vec,price);assert(z===cost+offset(h,k,n,site,sites,price));if(best===null||z<best.cost)best={cost:z,pauli:word(g,n),ledger:vec}}return best}
    return {tasks,root,depth,tuples,mins,relations,lower,compute,finish,pre,groups}
  }
  function localGraph(a,b){
    // Full bipartite interaction with edge-disjoint matchings as outputs.
    // An extra binary reduction over the outputs is an explicit artificial sink.
    assert(a<=b&&b%a===0&&(b&(b-1))===0&&(a&(a-1))===0);
    let tasks=[],root;
    function task(deps,kind){let id=tasks.length;tasks.push({id,deps,kind,users:[],depth:1+Math.max(0,...deps.map(i=>tasks[i].depth))});for(let i of deps)tasks[i].users.push(id);return id}
    let L=range(a).map(()=>task([],"leaf")),R=range(b).map(()=>task([],"leaf")),outputs=[];
    function reduce(layer){while(layer.length>1){let out=[];for(let i=0;i<layer.length;i+=2)out.push(task([layer[i],layer[i+1]],"min"));layer=out}return layer[0]}
    for(let q=0;q<b;q++){let x=L.map((l,i)=>task([l,R[q^i]],"tuple"));outputs.push(reduce(x))}
    root=reduce(outputs);return {tasks,root,depth:tasks[root].depth,lower:a+2,relations:[{leftRows:a,rightRows:b,tuples:a*b,leftBlock:a,rightBlock:b,components:1}],tuples:a*b+a+b,mins:tasks.filter(v=>v.kind==="min").length}
  }
  function regenBound(B,M){
    if(M<3)return B.tasks.length===1?0:Infinity;
    return B.relations.reduce((z,r)=>{
      let a=r.leftBlock,b=r.rightBlock,l=Math.min(b,M-2),rr=Math.min(a,M-2),rate=Math.max(l,rr);
      let incidence=Math.ceil(Math.max(0,a*b-a*l-b*rr)/rate),last=Math.max(0,Math.min(a,b)-(M-2));
      return z+r.components*Math.max(incidence,last)
    },0)
  }
  // One-shot trace checker. Fresh outputs reserve one row per task for a round;
  // dead input rows release at the round boundary. Optionally execute signed data.
  function checkTrace(B,trace,P,M,doValues=false){
    let done=new Uint8Array(B.tasks.length),rem=B.tasks.map(v=>v.users.length),live=new Set(),vals=new Map(),peak=0,work=0;
    for(let batch of trace){assert(batch.length&&batch.length<=P&&new Set(batch).size===batch.length);
      for(let i of batch){let v=B.tasks[i];assert(!done[i]&&v.deps.every(j=>live.has(j)&&done[j]),"dependency or duplicate");if(doValues)vals.set(i,B.compute(i,vals))}
      peak=Math.max(peak,live.size+batch.length);assert(peak<=M,"memory cap");
      for(let i of batch){done[i]=1;live.add(i);work++;for(let j of B.tasks[i].deps){assert(rem[j]>0);if(--rem[j]===0){live.delete(j);vals.delete(j)}}}
    }
    assert(work===B.tasks.length&&done[B.root]&&live.size===1&&live.has(B.root),"incomplete trace");assert(peak>=B.lower,"biclique lower");tests.lowerChecks++;tests.completeScheduleChecks++;
    let r={rounds:trace.length,peak,work};if(doValues){r.best=B.finish(vals.get(B.root));tests.signedReplays++}return r
  }
  function topo(B,kind){let seen=new Set(),order=[];function rec(i){if(seen.has(i))return;seen.add(i);let ds=B.tasks[i].deps.slice();if(kind==="reverse")ds.reverse();if(kind==="heavy")ds.sort((a,b)=>B.tasks[b].depth-B.tasks[a].depth||a-b);for(let d of ds)rec(d);order.push(i)}rec(B.root);assert(order.length===B.tasks.length);return order}
  // Materialize child tables, then release their rows at the last use.
  // Compare numeric, affine-coset grouped and bounded greedy row ordering.
  // Every row uses the same explicit balanced min tree, evaluated depth-first.
  function materialOrder(B){
    let nodes=B.pre.nodes,res=new Map(),choices={numeric:0,affine:0,greedy:0},localMax=0;
    function ids(row){let out=[];function f(i){if(i<row.start)return;for(let j of B.tasks[i].deps)f(j);out.push(i)}f(row.root);return out}
    function simulate(v,rows,order,retain){
      let rem=new Map();for(let w of retain)rem.set(w,B.tasks[w].users.length);
      let live=retain.length,peak=live,seq=[];
      for(let q of order){let row=rows[q],a=ids(row);for(let i of a){peak=Math.max(peak,++live);seq.push(i);if(i!==row.root)rem.set(i,1);
        for(let j of B.tasks[i].deps){let x=rem.get(j);assert(x>0,"material consumer");if(x===1){rem.delete(j);live--}else rem.set(j,x-1)}
      }}
      assert(!rem.size&&live===rows.length,"material row retention");return {peak,seq}
    }
    function ords(rows,retained){
      let order=range(rows.length),ret=[["numeric",order]];
      let aff=order.slice().sort((i,j)=>Math.min(Infinity,...rows[i].left)-Math.min(Infinity,...rows[j].left)||Math.min(Infinity,...rows[i].right)-Math.min(Infinity,...rows[j].right)||i-j);ret.push(["affine",aff]);
      if(rows.length<=256&&retained.length){let rem=new Map(retained.map(i=>[i,B.tasks[i].users.length])),live=new Set(order),seq=[];
        while(live.size){let best=-1,a=-1,b=-1;for(let q of live){let ls=rows[q].left.concat(rows[q].right),x=ls.filter(i=>rem.get(i)===1).length,y=ls.reduce((s,i)=>s+1/rem.get(i),0);if(x>a||x===a&&y>b){a=x;b=y;best=q}}
          assert(best>=0);for(let i of rows[best].left.concat(rows[best].right)){assert(rem.get(i)>0);rem.set(i,rem.get(i)-1)}seq.push(best);live.delete(best)
        }ret.push(["greedy",seq])
      }return ret
    }
    for(let v of nodes){let rows=B.groups.get(v),l=v.L?res.get(v.L):null,r=v.R?res.get(v.R):null,retained=v.L?B.groups.get(v.L).concat(B.groups.get(v.R)).map(q=>q.root):[],best=null;
      for(let [kind,ord] of ords(rows,retained)){let a=simulate(v,rows,ord,retained);if(!best||a.peak<best.peak)best={...a,kind}}
      choices[best.kind]++;localMax=Math.max(localMax,best.peak);
      if(!v.L)res.set(v,{order:best.seq,peak:best.peak,count:rows.length});
      else{let lr=Math.max(l.peak,l.count+r.peak,best.peak),rl=Math.max(r.peak,r.count+l.peak,best.peak);res.set(v,{order:(lr<=rl?l.order.concat(r.order):r.order.concat(l.order)).concat(best.seq),peak:Math.min(lr,rl),count:rows.length});res.delete(v.L);res.delete(v.R)}
    }
    let a=res.get(B.pre.root),r=checkTrace(B,a.order.map(i=>[i]),1,Infinity);assert(a.order.length===B.tasks.length&&a.peak===r.peak);tests.materialOrderChecks++;return {kind:"material-affine",order:a.order,T:a.order.map(i=>[i]),...r,choices,localMax}
  }
  function serial(B,kind){let T=topo(B,kind).map(i=>[i]);let r=checkTrace(B,T,1,Infinity);return {kind,T,...r}}
  function batchPlan(B,order,P,M,mode){
    const N=B.tasks.length,done=new Uint8Array(N),deg=B.tasks.map(t=>t.deps.length),rem=B.tasks.map(t=>t.users.length),ready=new Set(range(N).filter(i=>!deg[i])),rank=new Int32Array(N),tail=new Int32Array(N);for(let i=0;i<N;i++)rank[order[i]]=i;
    for(let i=N-1;i>=0;i--)tail[i]=1+Math.max(0,...B.tasks[i].users.map(j=>tail[j]));
    let live=0,peak=0,trace=[],next=0;
    while(next<N){
      let room=Math.min(P,M-live),batch=[];
      if(room>0){if(mode==="prefix"){for(let j=next;j<N&&batch.length<room;j++){let i=order[j];if(done[i])continue;if(!ready.has(i))break;batch.push(i)}}
        else{let opts=[...ready];if(mode==="priority")opts.sort((a,b)=>tail[b]-tail[a]||rank[a]-rank[b]);else if(mode==="release")opts.sort((a,b)=>B.tasks[b].deps.filter(j=>rem[j]===1).length-B.tasks[a].deps.filter(j=>rem[j]===1).length||rank[a]-rank[b]);else opts.sort((a,b)=>rank[a]-rank[b]);batch=opts.slice(0,room)}}
      if(!batch.length){tests.blockedSchedules++;return {blocked:"SCHEDULE_DEADLOCK",completed:done.reduce((a,b)=>a+b,0),peak}}
      peak=Math.max(peak,live+batch.length);live+=batch.length;for(let i of batch){assert(ready.delete(i));done[i]=1;for(let j of B.tasks[i].deps)if(--rem[j]===0)live--;for(let j of B.tasks[i].users)if(--deg[j]===0)ready.add(j)}
      trace.push(batch);while(next<N&&done[order[next]])next++;
    }
    let r=checkTrace(B,trace,P,M);assert(r.peak===peak&&live===1);return {...r,trace}
  }
  // Exact one-shot BFS: progress state is the set of completed tasks.
  // The live set is determined by which consumers remain incomplete.
  function exactOne(B,P,M){
    let N=B.tasks.length;assert(N<=20);let goal=(1<<N)-1,need=B.tasks.map(t=>t.deps.reduce((a,i)=>a|(1<<i),0)),use=B.tasks.map(t=>t.users.reduce((a,i)=>a|(1<<i),0)),queue=[0],pred=new Map([[0,null]]),at=0,cap=250000;
    while(at<queue.length){let s=queue[at++];if(s===goal){let T=[];for(let k=s;pred.get(k);){let [p,b]=pred.get(k);T.push(range(N).filter(i=>b&(1<<i)));k=p}T.reverse();let r=checkTrace(B,T,P,M);tests.oracleTraceChecks++;return {...r,states:pred.size}}
      let live=0,ready=[];for(let i=0;i<N;i++){let b=1<<i;if(s&b){if(i===B.root||(use[i]&~s))live++}else if(!(need[i]&~s))ready.push(i)}
      let lim=Math.min(P,M-live);if(lim<=0)continue;
      function gen(j,left,b){if(b){let z=s|b;if(!pred.has(z)){pred.set(z,[s,b]);queue.push(z)}}if(!left)return;for(let k=j;k<ready.length;k++)gen(k+1,left-1,b|(1<<ready[k]))}
      gen(0,lim,0);if(pred.size>cap)return {blocked:"STATE_CAP",states:pred.size}
    }return {infeasible:true,states:pred.size}
  }
  // Exact serial black-pebble search with recomputation. Deletion is free;
  // computation adds a fresh value and requires all inputs live.
  function exactRecompute(B,M){
    let N=B.tasks.length;assert(N<=20);const rootBit=1<<B.root,need=B.tasks.map(t=>t.deps.reduce((a,i)=>a|(1<<i),0)),cap=250000;
    let dist=new Map([[0,0]]),pred=new Map(),levels=[[0]],at=0;
    for(let w=0;w<levels.length;w++){let queue=levels[w];if(!queue)continue;at=0;while(at<queue.length){let s=queue[at++];if(dist.get(s)!==w)continue;
      if(s&rootBit){let ops=[],k=s;while(k!==0){let [p,op]=pred.get(k);ops.push(op);k=p}ops.reverse();let live=0,peak=0,work=0;
        for(let op of ops){let i=op.i,b=1<<i;if(op.kind==="drop"){assert(live&b);live^=b}else{assert(!(live&b)&&!(need[i]&~live));live|=b;peak=Math.max(peak,Q.pop(BigInt(live)));assert(peak<=M);work++}}
        assert(work===w&&(live&rootBit));tests.oracleTraceChecks++;assert(w>=B.tasks.length+regenBound(B,M),"regeneration lower");tests.lowerChecks++;return {work,peak,states:dist.size,ops}}
      function put(z,d,op){if(!dist.has(z)||d<dist.get(z)){dist.set(z,d);pred.set(z,[s,op]);(levels[d]??=[]).push(z)}}
      for(let i=0;i<N;i++)if(s&(1<<i))put(s^(1<<i),w,{kind:"drop",i});
      if(Q.pop(BigInt(s))<M)for(let i=0;i<N;i++)if(!(s&(1<<i))&&!(need[i]&~s))put(s|(1<<i),w+1,{kind:"compute",i});
      if(dist.size>cap)return {blocked:"STATE_CAP",states:dist.size}
    }}return {infeasible:true,states:dist.size}
  }
  function replayRecompute(B,ops,expected){let vals=new Map();for(let op of ops){if(op.kind==="drop"){assert(vals.delete(op.i))}else{assert(!vals.has(op.i));vals.set(op.i,B.compute(op.i,vals))}}let r=B.finish(vals.get(B.root));assert((r?.cost??null)===expected,"recomputed signed cost");tests.signedReplays++}
  function oracle(B,label,expected=null){let rows=[];for(let M of range(Math.min(B.tasks.length,9)+1).slice(1)){
    let one=exactOne(B,1,M),re=exactRecompute(B,M),par=exactOne(B,2,M);tests.oracleCases++;tests.oneShotOracles+=2;tests.recomputeOracles++;
    if(!one.blocked&&!re.blocked){assert(one.infeasible||(!re.infeasible&&re.work<=one.work));if(!one.infeasible)assert(one.work===B.tasks.length);if(M<B.lower)assert(one.infeasible)}
    if(!par.blocked&&!one.blocked){assert(Boolean(one.infeasible)===Boolean(par.infeasible));assert(one.infeasible||(!par.infeasible&&par.rounds<=one.rounds));if(!par.infeasible)assert(par.rounds>=Math.max(B.depth,Math.ceil(B.tasks.length/2)))}
    if(!re.infeasible&&!re.blocked&&B.compute)replayRecompute(B,re.ops,expected);
    rows.push({M,one:one.infeasible?"infeasible":one.blocked??one.rounds,parallel2:par.infeasible?"infeasible":par.blocked??par.rounds,recompute:re.infeasible?"infeasible":re.blocked??re.work,regenLower:regenBound(B,M)===Infinity?null:regenBound(B,M),states:[one.states,par.states,re.states],recomputed:re.work===undefined?null:re.work-B.tasks.length})
    }return {label,tasks:B.tasks.length,depth:B.depth,bicliqueLower:B.lower,rows}}
  let small=[],oracles=[],scale=[],stress=[];
  // Oracle controls: actual stabilizer codes and artificial local matching-block DAGs.
  let candidates=[];
  for(let n=1;n<=4;n++)for(let j=0;j<8;j++){
    let gs=graphCode(n,j%3===0?"path":j%3===1?"complete":"random",rng,range(n).filter(()=>rng()%3===0)),p=fromWord(2*(rng()%2),range(n).map(()=> "IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),T=j%2?comb(range(n)):tree(range(n));
    let B=makeGraph(gs,n,T,p,loc,"A",["A","B"],prices),truth=brute(gs,p,n,loc,"A",["A","B"],prices),s=serial(B,"forward"),v=checkTrace(B,s.T,1,s.peak,true);assert((v.best?.cost??null)===truth);tests.bruteChecks++;
    small.push({n,case:j,tasks:B.tasks.length,depth:B.depth,lower:B.lower,serialPeak:s.peak,cost:truth});
    if(B.tasks.length<=18&&B.tasks.length>=5)candidates.push({B,T,label:"signed-"+n+"-"+j,expected:truth})
  }
  candidates.sort((a,b)=>b.B.tasks.length-a.B.tasks.length);
  for(let a of candidates.slice(0,6))oracles.push(oracle(a.B,a.label,a.expected));
  for(let [a,b] of [[2,2],[2,4]]){let B=localGraph(a,b);if(B.tasks.length<=20)oracles.push(oracle(B,"artificial-K"+a+","+b))}
  // Preserve a machine-replayable nontrivial signed witness for the strict
  // memory separation, using the same topology but a positive local target.
  let original=candidates.find(a=>a.label==="signed-3-0");assert(original);
  let gg=original.B.pre.gs,pp=fromWord(0,"ZII"),B0=makeGraph(gg,3,original.T,pp,"AAA","A",["A"],prices),truth0=brute(gg,pp,3,"AAA","A",["A"],prices);
  assert(truth0===36&&B0.tasks.length===15);
  let oo=exactOne(B0,1,5),rr=exactRecompute(B0,5);assert(oo.infeasible&&rr.work===16&&rr.peak===5);
  replayRecompute(B0,rr.ops,truth0);tests.nontrivialGapCertificate++;
  let witness={n:3,tree:original.T,generators:gg.map(g=>word(g,3)),target:word(pp,3),physicalCost:truth0,tasks:B0.tasks.map(t=>({id:t.id,kind:t.kind,deps:t.deps})),oneShotInfeasibleStates:oo.states,recomputeStates:rr.states,peak:rr.peak,work:rr.work,operations:rr.ops};
  // Recursive demand evaluation with no retained cache. An active reference
  // can be reused by another active branch. This is an actual serial
  // recomputation schedule on the explicit out-of-place reduction DAG.
  function recursive(B,expected,cap=250000){
    let workBound=[],space=[],swap=[];
    for(let v of B.tasks){let ds=v.deps;workBound[v.id]=1n+ds.reduce((a,i)=>a+workBound[i],0n);if(!ds.length){space[v.id]=1;swap[v.id]=false;continue}
      let [l,r]=ds,a=Math.max(space[l],1+space[r],3),b=Math.max(space[r],1+space[l],3);space[v.id]=Math.min(a,b);swap[v.id]=b<a
    }
    let refs=new Map(),vals=new Map(),gen=new Uint32Array(B.tasks.length),peak=0,work=0;
    function drop(i){let r=refs.get(i);assert(r>0);if(r===1){refs.delete(i);vals.delete(i)}else refs.set(i,r-1)}
    function get(i){
      if(refs.has(i)){refs.set(i,refs.get(i)+1);return}
      let ds=B.tasks[i].deps.slice();if(swap[i])ds.reverse();for(let j of ds)get(j);
      if(work>=cap)throw Error("RECOMPUTE_WORK_CAP");let v=B.compute(i,vals);assert(!refs.has(i));refs.set(i,1);vals.set(i,v);gen[i]++;work++;peak=Math.max(peak,refs.size);
      for(let j of ds)drop(j)
    }
    let bounds={unfoldedWork:workBound[B.root].toString(),unfoldedRows:space[B.root]};
    tests.unfoldedBounds++;
    try{get(B.root);let a=B.finish(vals.get(B.root));assert(a?.cost===expected);drop(B.root);assert(!refs.size&&!vals.size&&gen.every(x=>x>0));assert(peak<=space[B.root]&&BigInt(work)<=workBound[B.root]);
      let extra=regenBound(B,peak);assert(work>=B.tasks.length+extra,"recompute lower");
      tests.recursiveRecomputeChecks++;tests.signedReplays++;tests.lowerChecks++;
      return {...bounds,peak,work,extraWork:work-B.tasks.length,extraLower:extra,cost:a.cost}
    }catch(e){if(e.message!=="RECOMPUTE_WORK_CAP")throw e;return {...bounds,blocked:e.message,work,peak}}
  }
  function evaluateLarge(B,label,expected){
    let mat=materialOrder(B),ss=["forward","reverse","heavy"].map(x=>serial(B,x)).concat([mat]),best=ss.slice().sort((a,b)=>a.peak-b.peak)[0],order=best.order??topo(B,best.kind),runs=[];
    for(let P of [1,4,16,64])for(let M of [...new Set([Math.max(3,B.lower),Math.max(16,best.peak),Math.max(64,best.peak),Math.max(256,best.peak)])]){
      let win=null,methods=P===1?["prefix"]:["prefix","priority","release","ready"];
      for(let mode of methods){let a=batchPlan(B,order,P,M,mode);if(!a.blocked&&(!win||a.rounds<win.rounds||a.rounds===win.rounds&&a.peak<win.peak))win={...a,mode}}
      let lb=Math.max(B.depth,Math.ceil(B.tasks.length/P));
      if(win){assert(win.rounds>=lb);let a=checkTrace(B,win.trace,P,M,true);assert(a.best?.cost===expected,"large signed optimum");runs.push({P,M,lower:lb,rounds:a.rounds,peak:a.peak,method:win.mode})}
      else runs.push({P,M,lower:lb,blocked:"NO_POLICY_FOUND"})
    }
    let maxBlock=B.relations.reduce((a,r)=>Math.min(r.leftBlock,r.rightBlock)>Math.min(a.leftBlock,a.rightBlock)?r:a,{leftBlock:0,rightBlock:0});
    let re=[4,8,16,32,64,128].map(M=>({M,extraTaskLower:regenBound(B,M)}));
    return {label,n:B.pre.n,k:B.pre.gs.length,tasks:B.tasks.length,tuples:B.tuples,mins:B.mins,depth:B.depth,oneShotLower:B.lower,maxBlock,serial: ss.map(({kind,peak})=>({kind,peak})),affineChoices:mat.choices,regeneration:re,runs,recursive:label.startsWith('Bell-')||label.startsWith('random-')?recursive(B,expected):null}
  }
  for(let [kind,n,shape,missing] of [["path",64,"balanced",32],["path",256,"comb",128],["path",256,"balanced",128],["complete",64,"balanced",32],["random",10,"balanced",5],["random",12,"balanced",6]]){
    let g=graphCode(n,kind,rng,[missing]),p=fromWord(0,"I".repeat(missing)+"Z"+"I".repeat(n-missing-1));for(let i=0;i<g.length;i++)if(i%3!==1)p=mul(p,g[i]);
    let B=makeGraph(g,n,shape==="comb"?comb(range(n)):tree(range(n)),p,"A".repeat(n),"A",["A"],prices),base=decoder(B.pre,p,"A".repeat(n),"A",["A"],prices,{stateCap:16,joinCap:16});assert(base.best?.cost===7*n+15&&B.tuples===base.joinTuples+base.leafTuples&&B.mins===B.tuples-base.quotientStates);
    scale.push(evaluateLarge(B,kind+"-"+shape,base.best.cost))
  }
  // Product of disjoint Bell graph edges, with an intentionally bad tree that
  // groups independent left and right external-link labels before their partners.
  for(let r of [1,2,3]){
    let n=4*r,gs=range(n).map(i=>({x:bit(i),z:bit((i+2*r)%n),r:2*Number(i%3===0)})),bad=[[tree(range(r)),tree(range(r).map(i=>i+r))],tree(range(2*r).map(i=>i+2*r))];
    let good;
    function expand(t){return Number.isInteger(t)?[t,t+2*r]:t.map(expand)}
    good=expand(tree(range(2*r)));
    let p=fromWord(0,"I".repeat(n));for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]); // coset contains positive I
    for(let [name,T] of [["crossed",bad],["paired",good]]){let B=makeGraph(gs,n,T,p,"A".repeat(n),"A",["A"],prices);
      let d=decoder(B.pre,p,"A".repeat(n),"A",["A"],prices,{stateCap:16,joinCap:16});assert(d.best?.cost===0&&B.tuples===d.joinTuples+d.leafTuples&&B.mins===B.tuples-d.quotientStates);
      if(name==="crossed")assert(B.lower>=2**(2*r)+2,"Bell block lower");
      stress.push(evaluateLarge(B,"Bell-"+name+"-r"+r,0));
    }
  }
  const gaps=oracles.flatMap(x=>x.rows.filter(r=>r.one==="infeasible"&&typeof r.recompute==="number").map(r=>({label:x.label,...r})));
  return {schema:"tgb29-v1",tests,small,oracles,gaps,witness,scale,stress,qpu_seconds:0};
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB29_RECEIPT_VERIFIED");}else process.stdout.write(result);
