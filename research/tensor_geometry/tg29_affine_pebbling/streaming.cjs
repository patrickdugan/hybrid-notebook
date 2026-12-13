"use strict";
function campaign(parentSource){
  const end=parentSource.indexOf("  let rng=seed(20261214),tests=");
  if(end<0)throw Error("parent export anchor");
  const Q=new Function(parentSource.slice(0,end)+"  return {assert,bit,range,pop,mod,phase,unit,mul,word,fromWord,restrict,seed,span,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute};\n}\nreturn campaign();")();
  const {assert,bit,range,mod,phase,unit,mul,word,fromWord,restrict,seed,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute}=Q;
  const rng=seed(20261218),prices=[1,1,1,0,1];
  function* masks(bs){for(let i=0;i<2**bs.length;i++){let q=0n;for(let j=0;j<bs.length;j++)if((i>>>j)&1)q^=bs[j];yield q}}
  function comb(xs){return xs.slice(1).reduce((a,b)=>[a,b],xs[0])}
  function index(pre){
    const nodes=pre.nodes,info=new Map(nodes.map((v,i)=>[v,{i,depth:0,uses:1,rows:2**v.qb.length,exp:v.L?v.delta.length:v.ka.length}]));
    const visit=(v,h)=>{const a=info.get(v);a.depth=h;assert(v.qb.length+a.exp<=20,"STREAM_EXPONENT_CAP");if(v.L)for(let w of [v.L,v.R]){let b=info.get(w);b.uses=2**(v.qb.length+a.exp-w.qb.length);assert(Number.isInteger(b.uses)&&b.uses>=1);visit(w,h+1)}};visit(pre.root,0);
    return info;
  }
  const tests={rootChecks:0,bruteChecks:0,directRows:0,relationJoins:0,relationTuples:0,localOrderOracles:0,localOrderTraces:0,streamCases:0,workChecks:0,materializedChecks:0,affinePartitionChecks:0,uncachedPredictionChecks:0,deltaTelescopeChecks:0,pricedScheduleChecks:0};
  // Verify quotient-relation injectivity and uniform incidence without relying
  // on the signed recurrence. Also expose row-use masks for local scheduling.
  function relation(v,info){
    const qlist=[...masks(v.qb)],ls=[...masks(v.L.qb)],rs=[...masks(v.R.qb)],li=new Map(ls.map((q,i)=>[q,i])),ri=new Map(rs.map((q,i)=>[q,i]));
    let left=ls.map(()=>0n),right=rs.map(()=>0n),pairs=new Set(),d=2**v.delta.length,lg=new Map(),rg=new Map(),blocks=new Map();
    for(let j=0;j<qlist.length;j++){let seenL=new Set(),seenR=new Set();
      for(let a of masks(v.delta)){let c=qlist[j]^a,l=li.get(v.L.split.reduce(c)[0]),r=ri.get(v.R.split.reduce(c)[0]);assert(l!==undefined&&r!==undefined);
        assert(!seenL.has(l)&&!seenR.has(r)&&!pairs.has(l+":"+r),"pair injection");seenL.add(l);seenR.add(r);pairs.add(l+":"+r);left[l]|=bit(j);right[r]|=bit(j)}
      assert(seenL.size===d&&seenR.size===d);
      let a=[...seenL].sort((x,y)=>x-y).join(','),b=[...seenR].sort((x,y)=>x-y).join(',');
      for(let i of seenL){assert(!lg.has(i)||lg.get(i)===a,'left affine coset partition');lg.set(i,a)}
      for(let i of seenR){assert(!rg.has(i)||rg.get(i)===b,'right affine coset partition');rg.set(i,b)}
      let key=a+'|'+b;blocks.set(key,(blocks.get(key)??0)+1);
    }
    assert(left.every(x=>Q.pop(x)===info.get(v.L).uses)&&right.every(x=>Q.pop(x)===info.get(v.R).uses),"uniform fanout");
    assert(new Set(lg.values()).size===ls.length/d&&new Set(rg.values()).size===rs.length/d);let sizes=[...blocks.values()],multiplicity=sizes[0];assert(sizes.every(x=>x===multiplicity&&x<=d&&Number.isInteger(Math.log2(x))),'affine block multiplicity');
    tests.affinePartitionChecks++;tests.relationJoins++;tests.relationTuples+=pairs.size;return {q:qlist.length,left,right,matching:d,blockMultiplicity:multiplicity,blocks:blocks.size};
  }
  // All input rows ready initially, all output rows retained at end. One
  // output accumulator plus one tuple scratch row reserved for the next row.
  // Exact row-order memory optimum for q<=16. The planner is excluded from
  // evaluator row storage; its own exponential state count is reported.
  const planMemo=new Map();
  function localPlan(rel){
    let {q,left,right}=rel,inputs=left.concat(right),key=q+":"+inputs.map(String).sort().join(",");
    if(planMemo.has(key))return planMemo.get(key);
    const n=inputs.length,base=Math.max(n+2,q),full=bit(q)-1n;
    function stage(A){return inputs.reduce((s,u)=>s+Number(Boolean(u&~A)),0)+Q.pop(A)+2}
    let order=[],best,states=0;
    if(q<=16){
      let N=2**q,dp=new Int32Array(N).fill(0x3fffffff),last=new Int16Array(N).fill(-1);dp[0]=0;
      for(let A=0;A<N-1;A++){let z=Math.max(dp[A],stage(BigInt(A)));for(let j=0;j<q;j++)if(!(A&(1<<j))){let B=A|(1<<j);if(z<dp[B]){dp[B]=z;last[B]=j}}}
      let A=N-1;while(A){let j=last[A];assert(j>=0);order.push(j);A^=1<<j}order.reverse();best=Math.max(dp[N-1],q);states=N;
      if(q<=4){let brute=Infinity;function rec(A,peak){if(A===full){brute=Math.min(brute,Math.max(peak,q));return}for(let i=0;i<q;i++)if(!(A&bit(i)))rec(A|bit(i),Math.max(peak,stage(A)))}rec(0n,0);assert(brute===best,"local order oracle");tests.localOrderOracles++}
    }else{let A=0n;best=0;for(let j=0;j<q;j++){best=Math.max(best,stage(A));order.push(j);A|=bit(j)}best=Math.max(best,q)}
    let A=0n,tracePeak=0;for(let i of order){assert(!(A&bit(i)));tracePeak=Math.max(tracePeak,stage(A));A|=bit(i)}
    assert(A===full&&Math.max(tracePeak,q)===best&&best>=base&&best<=n+q+1);
    tests.localOrderTraces++;let result={peak:best,lower:base,states,certified:q<=16||best===base,order};planMemo.set(key,result);return result
  }
  // Explicit balanced binary row-min DAG. No in-place reuse: every task
  // writes a fresh output row, and inputs release at ideal round end.
  // Slow each ideal round into batches of P tasks for a feasible finite-P
  // upper certificate at the same conservative row reservation.
  function pricedPlan(pre,info){
    let done=new Map(),rounds=[];
    function add(i,c,f){let a=rounds[i]??(rounds[i]={tasks:0,release:0});a.tasks+=c;a.release+=f}
    for(let v of pre.nodes){
      let a=info.get(v),start=v.L?Math.max(done.get(v.L),done.get(v.R)):0,c=a.rows*2**a.exp;
      add(start,c,v.L?info.get(v.L).rows+info.get(v.R).rows:0);
      for(let j=1;j<=a.exp;j++){c/=2;add(start+j,c,2*c)}assert(c===a.rows);done.set(v,start+1+a.exp)
    }
    let live=0,peak=0,work=0,P=0;for(let a of rounds){peak=Math.max(peak,live+a.tasks);assert(live>=a.release,"round release ownership");live+=a.tasks-a.release;work+=a.tasks;P=Math.max(P,a.tasks)}
    assert(live===1&&done.get(pre.root)===rounds.length);
    let finite=[1,2,4,8,16].map(p=>({P:p,lower:Math.max(Math.ceil(work/p),rounds.length),upper:rounds.reduce((s,a)=>s+Math.ceil(a.tasks/p),0)}));assert(finite.every(a=>a.upper>=a.lower)&&finite[0].upper===work);
    tests.pricedScheduleChecks++;
    return {rounds:rounds.length,processors:P,rows:peak,work,finite}
  }
  // Serial depth-first table-materializing family with exact local destructive
  // row ordering (or an explicitly uncertified fallback above q=16).
  function staticMemory(pre){
    let info=index(pre),res=new Map(),plans=new Map(),maxLocalRows=0,maxPlannerStates=0,allCertified=true,tupleWork=0,reductionWork=0,rootSpan=0,depth=0,localPinnedFloor=0,maxFanout=0,maxMatching=0,maxBlockMultiplicity=0,sumDelta=0;
    for(let v of pre.nodes){let a=info.get(v),c=a.rows*2**a.exp;tupleWork+=c;reductionWork+=c-a.rows;sumDelta+=a.exp;depth=Math.max(depth,a.depth);maxFanout=Math.max(maxFanout,a.uses);localPinnedFloor=Math.max(localPinnedFloor,a.rows+(v.L?info.get(v.L).rows+info.get(v.R).rows:0));
      if(!v.L){res.set(v,{pin:a.rows+1,stream:a.rows+1,span:1+a.exp,serialSpan:c+(c-a.rows)});continue}
      let l=res.get(v.L),r=res.get(v.R),ls=info.get(v.L).rows,rs=info.get(v.R).rows,rel=relation(v,info),local=localPlan(rel);maxMatching=Math.max(maxMatching,rel.matching);maxBlockMultiplicity=Math.max(maxBlockMultiplicity,rel.blockMultiplicity);allCertified&&=local.certified;maxPlannerStates=Math.max(maxPlannerStates,local.states);maxLocalRows=Math.max(maxLocalRows,local.peak);
      let combine=(x,y,j)=>Math.min(Math.max(x,ls+y,j),Math.max(y,rs+x,j));
      plans.set(v,{leftFirst:Math.max(l.stream,ls+r.stream,local.peak)<=Math.max(r.stream,rs+l.stream,local.peak),order:local.order});
      res.set(v,{pin:combine(l.pin,r.pin,ls+rs+a.rows+1),stream:combine(l.stream,r.stream,local.peak),span:Math.max(l.span,r.span)+1+a.exp,serialSpan:Math.max(l.serialSpan,r.serialSpan)+c+(c-a.rows)})
    }
    let uncachedTuples=0n,uncachedRows=0n;function tally(v,visits){let count=visits*(1n<<BigInt(info.get(v).exp));uncachedRows+=visits;uncachedTuples+=count;if(v.L){tally(v.L,count);tally(v.R,count)}}tally(pre.root,1n);assert(sumDelta===pre.gs.length,'delta telescope');tests.deltaTelescopeChecks++;
    const root=res.get(pre.root),priced=pricedPlan(pre,info);assert(priced.rounds===root.span&&priced.work===tupleWork+reductionWork,'priced plan invariant');return {...root,priced,tupleWork,reductionWork,totalRowWork:tupleWork+reductionWork,depth,localPinnedFloor,maxFanout,maxMatching,maxBlockMultiplicity,sumDelta,uncachedTuples:uncachedTuples.toString(),uncachedRows:uncachedRows.toString(),allCertified,maxPlannerStates,maxLocalRows,plans,tableRows:pre.nodes.reduce((s,v)=>s+info.get(v).rows,0)}
  }
  // Demand-driven exact signed recurrence. Live row objects are counted
  // by reference ownership: active call, cache entry, or tuple scratch.
  // Cache modes: none, bounded LRU, or retain until analytically last use.
  function evaluate(pre,p,loc,site,sites,price,mode,opts={}){
    const {gs,n,root,nodes}=pre,info=index(pre),allowed=range(n).reduce((a,i)=>loc[i]===site?a|bit(i):a,0n);
    let live=0,peak=0,tuples=0,merges=0,rows=0,hits=0,misses=0,evictions=0,cache=new Map(),wordCache=new Map([[0n,unit()]]),cap=opts.maxTuples??120000,wordCap=64;
    function alloc(){live++;peak=Math.max(peak,live);return {data:new Map(),refs:1}}
    function retain(x){assert(x.refs>0);x.refs++;return x}
    function drop(x){assert(x.refs>0);if(--x.refs===0)live--}
    function stabilize(a){let g=wordCache.get(a);if(g){wordCache.delete(a);wordCache.set(a,g);return g}
      g=unit();let t=a;while(t){let b=t&-t,i=b.toString(2).length-1;g=mul(g,gs[i]);t^=b}
      wordCache.set(a,g);if(wordCache.size>wordCap)wordCache.delete(wordCache.keys().next().value);return g
    }
    function D(v,q){let g=stabilize(q);return restrict({x:p.x^g.x,z:p.z^g.z},v.A)}
    function W(v,q,a){let g=stabilize(a);assert(!((g.x|g.z)&~v.A));return mul(D(v,q),g)}
    function keep(row,key,c,a){let old=row.get(key);if(!old||c<old.cost||(c===old.cost&&a<old.a))row.set(key,{cost:c,a})}
    function update(dest,src,i){if(i>0)merges++;for(let [k,v] of src.data)keep(dest.data,k,v.cost,v.a)}
    function consume(x){if(mode==="last"){assert(x.remaining>0);if(--x.remaining===0){assert(cache.get(x.key)===x);cache.delete(x.key);drop(x)}}drop(x)}
    function get(v,q,children=null){
      let a=info.get(v),key=a.i+":"+q,old=cache.get(key);
      if(old){hits++;if(mode==="lru"){cache.delete(key);cache.set(key,old)}return retain(old)}
      misses++;rows++;let out=alloc();out.key=key;out.remaining=a.uses;let i=0;
      for(let d of masks(v.L?v.delta:v.ka)){
        if(++tuples>cap)throw Error("STREAM_TUPLE_CAP");
        let z;
        if(!v.L){z=alloc();let g=W(v,q,d),c=localCost(g,n,allowed,price);if(c!==null)keep(z.data,2*phase(g)+Number(Boolean(g.x|g.z)),c,d)}
        else{
          let c=q^d,[l,b0]=v.L.split.reduce(c),[r,c0]=v.R.split.reduce(c),lhs=W(v,q,d),rhs=mul(W(v.L,l,b0),W(v.R,r,c0));assert(lhs.x===rhs.x&&lhs.z===rhs.z,"join labels");let shift=mod(lhs.r-rhs.r);
          let left=children?children[0].get(l):get(v.L,l),right=children?children[1].get(r):get(v.R,r);assert(left&&right,"live child row");z=alloc();
          for(let [lk,lv] of left.data)for(let [rk,rv] of right.data){let h=mod((lk>>1)+(rk>>1)+shift),k=(lk|rk)&1;keep(z.data,2*h+k,lv.cost+rv.cost,d^b0^c0^lv.a^rv.a)}
          if(children){for(let [x,tab,q0] of [[left,children[0],l],[right,children[1],r]]){assert(x.remaining>0);if(--x.remaining===0){tab.delete(q0);drop(x)}}}else{consume(left);consume(right)}
        }
        update(out,z,i++);drop(z)
      }
      if(opts.direct){let truth=new Map();for(let a of masks(v.ka)){let g=W(v,q,a),c=localCost(g,n,allowed,price);if(c!==null)keep(truth,2*phase(g)+Number(Boolean(g.x|g.z)),c,a)}
        assert(truth.size===out.data.size,"direct row domain");for(let [k,z] of out.data){let g=W(v,q,z.a);assert(truth.get(k)?.cost===z.cost&&2*phase(g)+Number(Boolean(g.x|g.z))===k&&localCost(g,n,allowed,price)===z.cost,"direct row witness")}tests.directRows++}
      if(mode==="last"||(mode==="lru"&&(opts.cacheRows??0)>0)){
        cache.set(key,retain(out));
        if(mode==="lru"&&cache.size>opts.cacheRows){let k=cache.keys().next().value,x=cache.get(k);cache.delete(k);drop(x);evictions++}
      }
      return out
    }
    function materialize(v){
      let children=null,order=null;if(v.L){let plan=opts.plans.get(v);assert(plan);let l,r;if(plan.leftFirst){l=materialize(v.L);r=materialize(v.R)}else{r=materialize(v.R);l=materialize(v.L)}children=[l,r];order=plan.order}
      const qs=[...masks(v.qb)],tab=new Map();for(let j of order??range(qs.length))tab.set(qs[j],get(v,qs[j],children));
      if(children)assert(children[0].size===0&&children[1].size===0,"unconsumed table");return tab;
    }
    try{
      let row=mode==="materialized"?materialize(root).get(0n):get(root,0n),best=null;
      for(let [key,v] of row.data){let h=mod((key>>1)+phase(p)),k=key&1;if(h%2)continue;let g=mul(p,stabilize(v.a));assert(phase(g)===h&&Number(Boolean(g.x|g.z))===k&&!((g.x|g.z)&~allowed));let vec=ledger(g,n,site,sites),cost=score(vec,price);assert(cost===v.cost+offset(h,k,n,site,sites,price),"root ledger");if(!best||cost<best.cost)best={cost,pauli:word(g,n),ledger:vec,coefficients:v.a.toString(16)}}
      consume(row);if(mode==="last")assert(cache.size===0,"unconsumed last-use rows");for(let x of cache.values())drop(x);cache.clear();assert(live===0);
      if(mode==="none"||mode==="lru"){let depth=Math.max(...[...info.values()].map(x=>x.depth));assert(peak<=2*depth+2+(mode==="lru"?opts.cacheRows:0),"depth row bound")}
      return {mode,cacheRows:mode==="lru"?opts.cacheRows:null,tuples,merges,rows,hits,misses,evictions,peak,best}
    }catch(e){if(e.message!=="STREAM_TUPLE_CAP")throw e;return {mode,cacheRows:opts.cacheRows??null,blocked:e.message,tuples:tuples-1,peak}}
  }
  const small=[],large=[];
  function check(pre,p,loc,site,sites,price,label,opts){
    let base=decoder(pre,p,loc,site,sites,price,{stateCap:16,joinCap:16});assert(!base.blocked);
    let {plans,...stats}=staticMemory(pre);assert(stats.tupleWork===base.joinTuples+base.leafTuples&&stats.tableRows===base.quotientStates);
    let runs=[];for(let [mode,cacheRows,maxTuples] of [["materialized",0,120000],...opts.modes]){
      let r=evaluate(pre,p,loc,site,sites,price,mode,{cacheRows,maxTuples,direct:opts.direct,plans});
      if(mode==='none'){assert(r.blocked?BigInt(stats.uncachedTuples)>BigInt(maxTuples):BigInt(r.tuples)===BigInt(stats.uncachedTuples)&&BigInt(r.rows)===BigInt(stats.uncachedRows),'uncached work prediction');tests.uncachedPredictionChecks++}
      if(!r.blocked){assert((r.best?.cost??null)===(base.best?.cost??null),"stream root mismatch");tests.rootChecks++;assert(r.tuples>=stats.tupleWork&&r.merges===r.tuples-r.rows,"work count");
        if(mode==="last"||mode==="materialized"){assert(r.tuples===stats.tupleWork&&r.rows===stats.tableRows&&r.merges===stats.reductionWork,"one-shot work");tests.workChecks++;if(mode==="materialized"){assert(r.peak===stats.stream,"materialized memory certificate");tests.materializedChecks++}}}
      else assert(mode!=="last"&&mode!=="materialized","one-shot unexpectedly capped");
      tests.streamCases++;runs.push({...r,best:r.best?{cost:r.best.cost,weight:pre.n-r.best.pauli[1].split("I").length+1}:r.best})
    }
    if(opts.direct){let b=brute(pre.gs,p,pre.n,loc,site,sites,price);assert((base.best?.cost??null)===b);tests.bruteChecks++}
    return {label,n:pre.n,k:pre.gs.length,width:pre.width,joinWidth:pre.joinWidth,baseCost:base.best?.cost??null,...stats,runs};
  }
  for(let n=1;n<=7;n++)for(let j=0;j<10;j++){
    let g=graphCode(n,j%3===0?"path":j%3===1?"random":"complete",rng,range(n).filter(()=>rng()%4===0));let H=BigInt(rng())&(bit(n)-1n),S=BigInt(rng())&(bit(n)-1n);g=g.map(x=>localCliff(x,H,S));g=scramble(g,rng,"random");
    let p=fromWord(2*(rng()%2),range(n).map(()=>"IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),price=range(5).map(()=>rng()%4),T=j%2?comb(range(n)):tree(range(n));
    small.push(check(prepare(g,n,T),p,loc,"A",["A","B"],price,"small-"+j,{direct:true,modes:[["last",0,20000],["none",0,20000],["lru",3,20000]]}))
  }
  // Balanced path and complete graph, dense random codes, and a comb
  // stress case where bounded cache eviction can cause exponential rework.
  for(let [kind,n,shape,missing] of [["path",32,"balanced",16],["path",128,"balanced",64],["path",256,"balanced",128],["path",32,"comb",16],["path",128,"comb",64],["path",256,"comb",128],["complete",64,"balanced",32],["random",10,"balanced",5],["random",12,"balanced",6]]){
    let gs=graphCode(n,kind,rng,[missing]),p=fromWord(0,"I".repeat(missing)+"Z"+"I".repeat(n-missing-1));for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);
    let T=shape==="comb"?comb(range(n)):tree(range(n)),pre=prepare(gs,n,T);
    let modes=shape==="comb"&&n===256?[["last",0,120000]]:[["last",0,120000],["lru",16,30000],["lru",64,30000],["none",0,kind==="random"?50000:10000]];
    let r=check(pre,p,"A".repeat(n),"A",["A"],prices,kind+"-"+shape,{direct:false,modes});
    assert(r.baseCost===7*n+15,"planted cost");large.push(r);
  }
  return {schema:"tgb28-v1",tests,small,large,localPlanPatterns:planMemo.size,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB28_RECEIPT_VERIFIED");}else process.stdout.write(result);
