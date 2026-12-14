"use strict";
function campaign(decSource,factorSource){
  const da=decSource.indexOf("  let rng=seed(20261214),tests="),fa=factorSource.indexOf("  const small=[],scale=[],negative=[];");
  if(da<0||fa<0)throw Error("parent export anchors");
  const Q=new Function(decSource.slice(0,da)+"  return {assert,bit,range,pop,mod,phase,unit,mul,lab,word,fromWord,restrict,seed,basis,kernel,reducer,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute};\n}\nreturn campaign();")();
  const {assert,bit,range,pop,mod,phase,unit,mul,lab,word,fromWord,restrict,seed,basis,kernel,reducer,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute}=Q;
  const A=new Function(factorSource.slice(0,fa)+"  return {validate,rref,components,product,labelReducer,truthRow,factor,stats};\n}\nreturn campaign(arguments[0]);")(decSource);
  // Expose the actual parent quotient root aggregate, before root phase and
  // gadget-offset handling. This adapter does not change the bundled source.
  const marker="    let best=null;for(let [key,v] of tables.get(root).get(0n))";
  assert(decSource.split(marker).length===2,"root adapter anchor");
  const rawSource=decSource.slice(0,da).replace(marker,"    return {row:tables.get(root).get(0n),tuples:jcount+leafCount,rows:qcount};\n"+marker);
  const rawDecoder=new Function(rawSource+"  return decoder;\n}\nreturn campaign();")();
  const rng=seed(20261221),prices=[1,1,1,0,1],tests={oracleCases:0,parentCases:0,signedSlots:0,transportChecks:0,oddTransports:0,scopeChecks:0,sectionChecks:0,cacheBounds:0,recursivePlans:0,treeLeafCalls:0,enumLeafCalls:0,factorCalls:0,scaleCases:0,capStops:0,gaugeChecks:0,oldFactorChecks:0,dualCalls:0,dualOracleCases:0,dualScaleCases:0,recursiveCouplingChecks:0,sparseGaugeControls:0,overlapScopeCases:0,conditionedDualCases:0};
  const pow=d=>1n<<BigInt(d),sum=(xs)=>xs.reduce((a,b)=>a+b,0n);
  function* masks(bs){assert(bs.length<=20,"ENUM_CAP");for(let i=0;i<2**bs.length;i++){let q=0n;for(let j=0;j<bs.length;j++)if((i>>>j)&1)q^=bs[j];yield q}}
  function lift(bs,a){let z=0n;while(a){let b=a&-a;z^=bs[b.toString(2).length-1];a^=b}return z}
  function ids(A){let out=[];while(A){let a=A&-A;out.push(a.toString(2).length-1);A^=a}return out}
  const comb=xs=>xs.slice(1).reduce((a,b)=>[a,b],xs[0]);
  function keep(row,k,c,a){let old=row.get(k);if(!old||c<old.c||(c===old.c&&a<old.a))row.set(k,{c,a})}
  function addRows(dest,src){for(let [k,v] of src)keep(dest,k,v.c,v.a)}
  const identity=()=>new Map([[0,{c:0,a:0n}]]);
  const states=row=>[...row].sort((a,b)=>a[0]-b[0]).map(([k,v])=>[k,v.c]);
  const sameStates=(a,b)=>JSON.stringify(states(a))===JSON.stringify(states(b));
  function rrefTagged(cols,order){let a=cols.map((v,i)=>({v,m:bit(i)})),j=0;for(let c of order){let p=j;while(p<a.length&&!(a[p].v&bit(c)))p++;if(p===a.length)continue;[a[j],a[p]]=[a[p],a[j]];for(let i=0;i<a.length;i++)if(i!==j&&(a[i].v&bit(c)))a[i]={v:a[i].v^a[j].v,m:a[i].m^a[j].m};j++;if(j===a.length)break}assert(j===a.length);return a}
  function supportOrder(rows,n,A0){let wires=ids(A0),adj=new Map(wires.map(i=>[i,new Set()])),all=bit(n)-1n;
    for(let row of rows){let x=row&all,z=row>>BigInt(n),s=ids((x|z)&A0);if(s.length<2)continue;let pivot=pop(x)===1?ids(x)[0]:s[0];for(let j of s)if(j!==pivot){adj.get(j).add(pivot);adj.get(pivot).add(j)}}
    let seen=new Set(),out=[];while(out.length<wires.length){let first=wires.filter(i=>!seen.has(i)).sort((a,b)=>adj.get(a).size-adj.get(b).size||a-b)[0],q=[first];seen.add(first);for(let i=0;i<q.length;i++){let v=q[i];out.push(v);for(let j of [...adj.get(v)].sort((a,b)=>adj.get(a).size-adj.get(b).size||a-b))if(!seen.has(j)){seen.add(j);q.push(j)}}}return out
  }
  function partsFromRows(rows,n,A0){return A.components(rows,n).map(x=>x&A0).filter(Boolean).sort((a,b)=>a<b?-1:1)}
  function orderGraph(r,scopes,cap=12){
    let adj=range(r).map(()=>new Set()),max=0;
    for(let s of scopes){if(s.length>cap+1)return null;for(let i of s)for(let j of s)if(i!==j)adj[i].add(j)}
    let live=new Set(range(r)),order=[],buckets=[];
    while(live.size){let v=-1;for(let i of live)if(v<0||adj[i].size<adj[v].size||adj[i].size===adj[v].size&&i<v)v=i;
      let ns=[...adj[v]].sort((a,b)=>a-b);max=Math.max(max,ns.length);if(max>cap)return null;
      buckets.push(1+ns.length);order.push(v);for(let i of ns){adj[i].delete(v);for(let j of ns)if(i!==j)adj[i].add(j)}live.delete(v)
    }return {order,width:max,buckets,assignments:sum(buckets.map(pow))}
  }
  function context(gs,n,loc,site,sites,price,opts={}){
    A.validate(gs,n);assert(loc.length===n&&sites.includes(site)&&[...loc].every(s=>sites.includes(s))&&price.length===5&&price.every(x=>Number.isSafeInteger(x)&&x>=0));
    const all=bit(n)-1n,allowed=range(n).reduce((s,i)=>loc[i]===site?s|bit(i):s,0n),wordCache=new Map([[0n,unit()]]),stats={enumCandidates:0,treeTuples:0,treeRows:0,dualTransitions:0,dualPeakStates:0,tableAssignments:0,eliminationAssignments:0,slotPairs:0,folds:0,cacheMisses:0,cacheHits:0,transports:0,oddTransports:0},cfg={width:opts.width??10,join:opts.join??12,enum:opts.enum??10,work:BigInt(opts.work??2000000),depth:opts.depth??5,sparse:opts.sparse??true,dualCap:opts.dualCap??12};
    assert(Number.isSafeInteger(score([6*n+1,n*(10*n+8)+7,10*n+8,0,15],price)));
    function product(a){let g=wordCache.get(a);if(g)return g;g=A.product(gs,a);if(wordCache.size>=4096)wordCache.clear();wordCache.set(a,g);return g}
    function normalizeFactory(bs){let p=new Map();for(let a of bs){let v=lab(product(a),n),m=a;while(v){let i=v.toString(2).length-1;if(!p.has(i)){p.set(i,[v,m]);break}let [w,s]=p.get(i);v^=w;m^=s}assert(v)}
      let rows=[...p].sort((a,b)=>b[0]-a[0]).map(([i,[v,m]])=>[bit(i),v,m]);return v=>{let a=0n;for(let [b,w,m] of rows)if(v&b){v^=w;a^=m}return [v,a]}
    }
    function supported(cols,bs,B){let outside=all^B,mask=outside|(outside<<BigInt(n));return kernel(cols.map(v=>v&mask)).map(a=>lift(bs,a))}
    function compact(g,wires){let x=0n,z=0n;for(let j=0;j<wires.length;j++){let i=wires[j];if(g.x&bit(i))x|=bit(j);if(g.z&bit(i))z|=bit(j)}return {x,z,r:g.r}}
    function treeCandidate(base,order){let wires=ids(base.A),idx=new Map(wires.map((i,j)=>[i,j])),localGs=base.bs.map(a=>compact(product(a),wires)),xs=order.map(i=>idx.get(i)),winner=null;
      for(let [name,T] of [["balanced",tree(xs)],["comb",comb(xs)]]){
        let pre=prepare(localGs,wires.length,T),est=0n;for(let v of pre.nodes)est+=pow(v.qb.length+(v.L?v.delta.length:v.ka.length));
        if(pre.width<=cfg.width&&Math.max(pre.joinWidth,pre.leafWidth)<=cfg.join&&(!winner||est<winner.estimate))winner={...base,kind:"tree",estimate:est,pre,wires,shape:name,treeWidth:pre.width,joinWidth:Math.max(pre.joinWidth,pre.leafWidth)}
      }return winner
    }
    function partition(base,blocks,tag){
      let seen=0n,parts=[];for(let B of blocks){assert(B&&!(seen&B)&&!(B&~base.A));seen|=B;let bs=supported(base.cols,base.bs,B);parts.push({A:B,bs,normalize:normalizeFactory(bs),d:bs.length})}assert(seen===base.A);
      let r=base.bs.length-parts.reduce((s,x)=>s+x.d,0);assert(r>=0);let rd=parts.map(x=>x.normalize);
      function normalizeMask(m){let v=lab(product(m),n),a=m,support=[];
        for(let i=0;i<parts.length;i++){let B=parts[i].A,mask=B|(B<<BigInt(n)),[w,b]=rd[i](v&mask);a^=b;if(w)support.push(i)}
        let g=product(a);assert(parts.every((B,i)=>Boolean((g.x|g.z)&B.A)===support.includes(i)),"normalized block support");
        return {m:a,v:lab(g,n),g,support}
      }
      const coords=ids(base.A),orders=[coords.concat(coords.map(i=>i+n)),coords.map(i=>i+n).concat(coords),coords.flatMap(i=>[i,i+n])];
      let initial=base.bs.slice(),canonical=rrefTagged(base.cols,orders[0]).map(x=>lift(base.bs,x.m)),extra=[],neighbor=[];
      // Recover a sparse quotient gauge by testing subcodes supported on
      // neighboring block unions. For <=16 blocks, also try every pair.
      if(cfg.sparse&&parts.length<=128&&r>0){
        for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
          if(parts.length>16&&j!==i+1)continue;
          let q=supported(base.cols,base.bs,parts[i].A|parts[j].A);extra.push(...q);if(j===i+1)neighbor.push(...q)
        }
        for(let i=1;i<canonical.length;i++)extra.push(canonical[i-1]^canonical[i]);
      }
      let raw=initial.concat(canonical,extra),unique=new Map();
      for(let m of raw){if(!m)continue;let a=normalizeMask(m);if(a.v&&!unique.has(a.v))unique.set(a.v,a)}
      let pool=[...unique.values()];
      function pick(candidates,name){let piv=new Map(),gs=[];for(let a of candidates){let v=a.v;while(v){let i=v.toString(2).length-1;if(!piv.has(i)){piv.set(i,v);gs.push(a);break}v^=piv.get(i)}if(gs.length===r)break}if(r===0)gs=[];assert(gs.length===r,"quotient section rank");
        let scopes=parts.map((B,i)=>range(r).filter(j=>gs[j].support.includes(i))),o=orderGraph(r,scopes,cfg.width);if(!o)return null;
        let entries=sum(scopes.map(x=>pow(x.length))),e=entries+BigInt(r)*2n+o.assignments;
        return {gs,scopes,...o,entries,estimate:e,name}
      }
      let sorted=pool.slice().sort((a,b)=>a.support.length-b.support.length||pop(a.g.x|a.g.z)-pop(b.g.x|b.g.z)||(a.v<b.v?-1:1));
      let ns=neighbor.map(normalizeMask).filter(x=>x.v);let options=[pick(pool,"input"),pick(sorted,"sparse-supported"),...(cfg.sparse?[pick(ns.concat(sorted),"neighbor-supported")]:[])].filter(Boolean);if(!options.length)return null;
      let gauge=options.sort((a,b)=>a.estimate<b.estimate?-1:a.estimate>b.estimate?1:a.width-b.width)[0];
      let locals=parts.flatMap(B=>B.bs);assert(basis(locals.concat(gauge.gs.map(g=>g.m))).length===base.bs.length,"complement spans");
      for(let B of parts){let mask=B.A|(B.A<<BigInt(n));B.rho=basis(base.cols.map(v=>v&mask)).length-B.d;assert(B.rho>=0&&B.rho<=r)}
      for(let i=0;i<parts.length;i++){let mask=parts[i].A|(parts[i].A<<BigInt(n));assert(basis(gauge.gs.map(x=>x.v&mask)).length===parts[i].rho,"intrinsic projection rank");tests.scopeChecks++}
      tests.sectionChecks++;
      return {parts,r,gauge,tag,rough:gauge.estimate+sum(parts.map(B=>pow(B.rho+B.d)))}
    }
    const planned=new Map();
    function plan(A0,bs,level=0,force=null){
      let cacheKey=A0.toString()+':'+level;if(!force&&planned.has(cacheKey))return planned.get(cacheKey);
      let cols=bs.map(a=>lab(product(a),n)),wires=ids(A0),base={A:A0,bs,cols,normalize:normalizeFactory(bs),cache:new Map()},rank=bs.length,options=[];
      if(rank<=cfg.enum&&!force&&!opts.dualOnly)options.push({...base,kind:"enum",estimate:pow(rank)});
      if(!force&&bs.every(a=>product(a).x===0n)&&wires.length-rank<=cfg.dualCap){
        let columns=wires.map(i=>{let [v,m]=base.normalize(bit(i)<<BigInt(n)),g=product(m);assert(g.x===0n&&phase(g)%2===0);return {i,v,m,sign:phase(g)}});
        let dual={...base,kind:"dual",estimate:BigInt(wires.length)*pow(wires.length-rank),columns,dualRank:wires.length-rank};
        options.push(dual)
      }
      let coords=wires.concat(wires.map(i=>i+n)),rows=rrefTagged(cols,coords).map(x=>x.v);
      if(!force&&rank>0&&!opts.dualOnly){let ord=supportOrder(rows,n,A0),tr=treeCandidate(base,ord);if(tr)options.push(tr)}
      if((level<cfg.depth&&rank>cfg.enum&&!opts.dualOnly)||force){
        let candidates=[],seen=new Set();
        function add(B,tag,childForces=null){if(B.length<=1)return;let key=B.map(String).sort().join(",");if(seen.has(key))return;seen.add(key);let m=partition(base,B,tag);if(m)candidates.push({...m,childForces})}
        if(force)add(force.blocks,"supplied",force.children??null);
        else{
          add(partsFromRows(rows,n,A0),"direct");
          for(let t of [1,2,4,8])add(partsFromRows(rows.filter(v=>pop((v&all)|(v>>BigInt(n)))<=t),n,A0),"support-"+t);
          let ord=supportOrder(rows,n,A0);
          if(ord.length>=4)for(let size of [Math.ceil(ord.length/2),8]){let B=[];for(let i=0;i<ord.length;i+=size)B.push(ord.slice(i,i+size).reduce((a,j)=>a|bit(j),0n));add(B,"order-"+size)}
        }
        candidates.sort((a,b)=>a.rough<b.rough?-1:a.rough>b.rough?1:a.gauge.width-b.gauge.width);
        for(let c of candidates.slice(0,force?1:2)){
          let children=[],good=true;
          for(let i=0;i<c.parts.length;i++){let B=c.parts[i],f=c.childForces?.[i]??null,z=plan(B.A,B.bs,level+1,f);if(!z){good=false;break}children.push(z)}
          if(good){let estimate=c.gauge.estimate+sum(children.map((x,i)=>x.estimate*pow(c.parts[i].rho)));options.push({...base,kind:"factor",estimate,...c,children})}
        }
      }
      let best=options.filter(x=>x.estimate<=cfg.work).sort((a,b)=>a.estimate<b.estimate?-1:a.estimate>b.estimate?1:0)[0]??null;
      if(!force)planned.set(cacheKey,best);return best
    }
    function convolve(a,b){let out=new Map();stats.folds++;for(let [i,u] of a)for(let [j,v] of b){stats.slotPairs++;keep(out,2*mod((i>>1)+(j>>1))+((i|j)&1),u.c+v.c,u.a^v.a)}return out}
    function shiftRow(row,shift,mask){let out=new Map();for(let [k,v] of row)keep(out,2*mod((k>>1)+shift)+(k&1),v.c,v.a^mask);return out}
    // Signed Z-subcode dual DP. Each Z-column is its syndrome plus the
    // sign of the tagged supported lift of that column. X support is fixed.
    function dualRows(P,R){
      tests.dualCalls++;
      let [want,m0]=P.normalize(R.z<<BigInt(n)),sign0=phase(product(m0));assert(sign0%2===0);
      let dp=new Map([[0n,identity()]]);
      for(let col of P.columns){
        let next=new Map(),b=bit(col.i),x=Boolean(R.x&b);
        for(let [syn,row] of dp)for(let [key,u] of row)for(let z of [0,1]){
          stats.dualTransitions++;let w={x:x?b:0n,z:z?b:0n,r:0},cost=localCost(w,n,allowed,price);if(cost===null)continue;
          let dest=syn^(z?col.v:0n),a=next.get(dest);if(!a){a=new Map();next.set(dest,a)}
          let k=2*mod((key>>1)+(z?col.sign:0)-Number(x&&z)) + ((key&1)|Number(x||z));
          keep(a,k,u.c+cost,u.a^(z?col.m:0n))
        }
        dp=next;stats.dualPeakStates=Math.max(stats.dualPeakStates,[...dp.values()].reduce((s,x)=>s+x.size,0));assert(dp.size<=2**P.dualRank,"dual syndrome rank");
      }
      return shiftRow(dp.get(want)??new Map(),mod(R.r-sign0),m0)
    }
    function solve(plan0,target){
      let [v,a]=plan0.normalize(lab(target,n)),R=restrict({x:v&all,z:v>>BigInt(n)},plan0.A),g=mul(R,product(a));assert(g.x===target.x&&g.z===target.z,"transport labels");
      let h=mod(target.r-g.r),key=v.toString(),row=plan0.cache.get(key);stats.transports++;tests.transportChecks++;if(h%2){stats.oddTransports++;tests.oddTransports++}
      if(row){stats.cacheHits++}else{
        stats.cacheMisses++;
        if(plan0.kind==="enum"){tests.enumLeafCalls++;row=new Map();for(let b of masks(plan0.bs)){stats.enumCandidates++;let w=mul(R,product(b)),c=localCost(w,n,allowed,price);if(c!==null)keep(row,2*phase(w)+Number(Boolean(w.x|w.z)),c,b)}}
        else if(plan0.kind==="dual"){row=dualRows(plan0,R)}
        else if(plan0.kind==="tree"){
          tests.treeLeafCalls++;let loc0=plan0.wires.map(i=>loc[i]).join(""),d=rawDecoder(plan0.pre,compact(R,plan0.wires),loc0,site,sites,[price[0],0,n*price[1]+price[2],0,0],{stateCap:cfg.width,joinCap:cfg.join});
          assert(!d.blocked&&d.row,"tree leaf cap");row=new Map();for(let [k,v] of d.row)keep(row,k,v.cost,lift(plan0.bs,v.a));stats.treeTuples+=d.tuples;stats.treeRows+=d.rows
        }else{
          tests.factorCalls++;let {gauge,r,parts,children}=plan0,factors=[];
          for(let i=0;i<parts.length;i++){
            let B=parts[i],scope=gauge.scopes[i],table=[];
            for(let v=0;v<2**scope.length;v++){stats.tableAssignments++;let g=restrict(R,B.A);
              for(let j=0;j<scope.length;j++)if((v>>>j)&1)g=mul(g,restrict(gauge.gs[scope[j]].g,B.A));
              table.push(solve(children[i],g))
            }factors.push({scope,table})
          }
          for(let j=0;j<r;j++){let g=gauge.gs[j],v=new Map([[2*phase(g.g),{c:0,a:g.m}]]);factors.push({scope:[j],table:[identity(),v]})}
          for(let v of gauge.order){
            let bucket=factors.filter(f=>f.scope.includes(v));factors=factors.filter(f=>!f.scope.includes(v));assert(bucket.length);
            let scope=[...new Set(bucket.flatMap(f=>f.scope))].sort((a,b)=>a-b),pos=new Map(scope.map((x,i)=>[x,i])),vi=pos.get(v),rest=scope.filter(x=>x!==v),table=range(2**rest.length).map(()=>new Map());
            assert(scope.length<=gauge.width+1);
            let maps=bucket.map(f=>({table:f.table,positions:f.scope.map(x=>pos.get(x))}));
            for(let a=0;a<2**scope.length;a++){
              stats.eliminationAssignments++;let row=identity();
              for(let f of maps){let q=0;for(let j=0;j<f.positions.length;j++)q|=((a>>>f.positions[j])&1)<<j;row=convolve(row,f.table[q]);if(!row.size)break}
              let idx=(a&((1<<vi)-1))|((a>>>(vi+1))<<vi);addRows(table[idx],row)
            }
            factors.push({scope:rest,table})
          }
          row=identity();for(let f of factors){assert(!f.scope.length);row=convolve(row,f.table[0])}
        }
        plan0.cache.set(key,row)
      }
      return shiftRow(row,h,a)
    }
    function describe(p){let x={kind:p.kind,wires:pop(p.A),rank:p.bs.length,estimate:p.estimate.toString(),cache:p.cache.size};if(p.kind==="tree")Object.assign(x,{width:p.treeWidth,join:p.joinWidth,shape:p.shape});if(p.kind==="dual")x.dualRank=p.dualRank;if(p.kind==="factor")Object.assign(x,{r:p.r,width:p.gauge.width,section:p.gauge.name,partition:p.tag,blocks:p.parts.length,children:p.children.map(describe)});return x}
    function summary(p){let t={factor:0,tree:0,enum:0,dual:0,maxR:0,maxWidth:0,depth:0,cacheRows:0};function f(a,d){t[a.kind]++;t.depth=Math.max(t.depth,d);t.cacheRows+=a.cache.size;if(a.kind==="factor"){t.maxR=Math.max(t.maxR,a.r);t.maxWidth=Math.max(t.maxWidth,a.gauge.width);for(let i=0;i<a.children.length;i++){let c=a.children[i];assert(BigInt(c.cache.size)<=BigInt(a.cache.size)*pow(a.parts[i].rho),"conditional cache cardinality");tests.cacheBounds++;f(c,d+1)}}}f(p,0);return t}
    function run(p,force=null,oracle=false){
      assert(phase(p)%2===0&&p.x>=0n&&p.z>=0n&&(p.x|p.z)<=all);
      let z=plan(all,range(gs.length).map(bit),0,force);if(!z){tests.capStops++;return {blocked:"HYBRID_CAP"}}
      let row=solve(z,p),best=null;for(let [k,v] of row){let g=mul(p,product(v.a));assert(2*phase(g)+Number(Boolean(g.x|g.z))===k&&localCost(g,n,allowed,price)===v.c,"signed aggregate witness");tests.signedSlots++;if((k>>1)%2)continue;let vec=ledger(g,n,site,sites),c=score(vec,price);assert(c===v.c+offset(k>>1,k&1,n,site,sites,price));if(!best||c<best.cost)best={cost:c,word:word(g,n),mask:v.a.toString(16),ledger:vec}}
      if(oracle){let truth=A.truthRow(gs,n,p,allowed,price);assert(sameStates(row,new Map([...truth].map(([k,v])=>[k,{c:v.c,a:v.a}]))),"full root oracle");tests.oracleCases++}
      let sm=summary(z);if(sm.depth>=2)tests.recursivePlans++;
      return {best,rootStates:states(row),plan:describe(z),summary:sm,stats}
    }return {run}
  }
  function solve(gs,n,p,loc,site,sites,price,force=null,oracle=false,opts={}){return context(gs,n,loc,site,sites,price,opts).run(p,force,oracle)}
  const small=[],large=[],recursive=[],negative=[];
  // Force a partition in the oracle arm so all signed factor paths are tested,
  // even when exhaustive enumeration would be the cheapest small solver.
  for(let n=2;n<=8;n++)for(let j=0;j<8;j++){
    let gs=graphCode(n,["path","random","complete","empty"][j%4],rng,range(n).filter(()=>rng()%3===0)),H=BigInt(rng())&(bit(n)-1n),S=BigInt(rng())&(bit(n)-1n);gs=gs.map(g=>localCliff(g,H,S));let p=fromWord(2*(rng()%2),range(n).map(()=> "IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),price=range(5).map(()=>rng()%4),blocks=[0n,0n,0n];for(let i=0;i<n;i++)blocks[rng()%3]|=bit(i);blocks=blocks.filter(Boolean);if(blocks.length===1)blocks=[bit(0),(bit(n)-1n)^bit(0)];
    let a=solve(gs,n,p,loc,"A",["A","B"],price,null,true),b=solve(scramble(gs,rng,"random"),n,p,loc,"A",["A","B"],price,{blocks},true),d=decoder(prepare(gs,n,tree(range(n))),p,loc,"A",["A","B"],price,{stateCap:16,joinCap:16});
    assert(!a.blocked&&!b.blocked&&JSON.stringify(a.rootStates)===JSON.stringify(b.rootStates)&&(a.best?.cost??null)===(d.best?.cost??null),"small hybrid oracle");tests.parentCases++;small.push({n,j,cost:a.best?.cost??null,r:b.plan.r,width:b.plan.width,rootStates:a.rootStates})
  }
  // Each pair has ZZ. Neighboring pair XX patterns generate the even-parity
  // coupling code, r=b-1, with only two coupling variables per block.
  function chain(b){let n=2*b,gs=range(b).map(i=>({x:0n,z:bit(i)|bit(i+b),r:2*Number(i%3===0)}));for(let i=0;i<b-1;i++)gs.push({x:bit(i)|bit(i+b)|bit(i+1)|bit(i+1+b),z:0n,r:2*(i%2)});return gs}
  function pairBlocks(b){return range(b).map(i=>bit(i)|bit(i+b))}
  function plant(gs,n,b){let q=fromWord(0,"Z".repeat(b)+"I".repeat(b)),p=q;for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);assert(phase(p)%2===0);return {p,q}}
  function compactSummary(a){return a.blocked?a:{cost:a.best?.cost??null,rootStates:a.rootStates,plan:{kind:a.plan.kind,r:a.plan.r,width:a.plan.width,dualRank:a.plan.dualRank,partition:a.plan.partition,section:a.plan.section,estimate:a.plan.estimate,blocks:a.plan.blocks},summary:a.summary,stats:a.stats}}
  for(let b of [4,8,16,32,64,128]){
    let n=2*b,gs=chain(b),{p,q}=plant(gs,n,b),g=scramble(gs,rng,"star"),loc="A".repeat(n),expected=score(ledger(q,n,"A",["A"]),prices),f={blocks:pairBlocks(b)};
    let a=solve(g,n,p,loc,"A",["A"],prices,f,b<=4),z=solve(g,n,p,loc,"A",["A"],prices,null,b<=4);
    assert(!a.blocked&&a.best?.cost===expected&&a.plan.r===b-1&&a.plan.width===1&&a.stats.eliminationAssignments===4*b-6,"large sparse quotient");
    assert(!z.blocked&&z.best?.cost===expected&&JSON.stringify(z.rootStates)===JSON.stringify(a.rootStates),"auto chain");
    let old=A.stats(prepare(g,n,tree(range(n))));
    if(b<=8){let d=A.factor(g,n,p,loc,"A",["A"],prices,pairBlocks(b),{rankCap:12,localCap:14});assert(!d.blocked&&JSON.stringify(d.rootStates)===JSON.stringify(a.rootStates));tests.oldFactorChecks++}
    tests.scaleCases++;large.push({kind:"even-X-pair-chain",n,k:g.length,r:b-1,oldCrossed:old,oldCouplingAssignments:pow(b-1).toString(),forced:compactSummary(a),auto:compactSummary(z)})
  }
  // Recursive hierarchy: a direct sum of two connected pair-chain codes.
  // Top-level factors are deliberately supplied, with local tree and factor
  // alternatives available inside each block. Also run the auto dispatcher.
  for(let b of [8,24,48]){
    let n=4*b,gs=[],blocks=[],forces=[];
    for(let g=0;g<2;g++){let sub=chain(b),shift=BigInt(g*2*b);gs.push(...sub.map(x=>({x:x.x<<shift,z:x.z<<shift,r:x.r})));let A0=(bit(2*b)-1n)<<shift;blocks.push(A0);forces.push({blocks:pairBlocks(b).map(B=>B<<shift)})}
    let q=fromWord(0,("Z".repeat(b)+"I".repeat(b)).repeat(2)),p=q;for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);
    let g=scramble(gs,rng,"star"),loc="A".repeat(n),expected=score(ledger(q,n,"A",["A"]),prices);
    let a=solve(g,n,p,loc,"A",["A"],prices,{blocks,children:forces}),z=solve(g,n,p,loc,"A",["A"],prices);
    assert(!a.blocked&&a.best?.cost===expected&&a.summary.depth===2&&a.summary.factor===3&&!z.blocked&&z.best?.cost===expected&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates),"recursive product");
    recursive.push({kind:"two-connected-components",n,expected,forced:compactSummary(a),auto:compactSummary(z)})
  }
  // One residual coupling at the root and high-rank couplings in both
  // children: all conditional child target classes are exercised.
  for(let b of [8,24,48]){
    let n=4*b,gs=[],blocks=[],forces=[];
    for(let g=0;g<2;g++){let shift=BigInt(g*2*b);gs.push(...chain(b).map(x=>({x:x.x<<shift,z:x.z<<shift,r:x.r})));blocks.push((bit(2*b)-1n)<<shift);forces.push({blocks:pairBlocks(b).map(B=>B<<shift)})}
    gs.push({x:bit(0)|bit(b)|bit(2*b)|bit(3*b),z:0n,r:2});
    let q=fromWord(0,("Z".repeat(b)+"I".repeat(b)).repeat(2)),p=q;for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);
    let loc="A".repeat(n),g=scramble(gs,rng,"random"),expected=score(ledger(q,n,"A",["A"]),prices);
    let a=solve(g,n,p,loc,"A",["A"],prices,{blocks,children:forces}),z=solve(g,n,p,loc,"A",["A"],prices);
    assert(!a.blocked&&a.best?.cost===expected&&a.plan.r===1&&a.summary.depth===2&&a.summary.factor===3&&!z.blocked&&z.best?.cost===expected&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates),"nested connected coupling");
    tests.recursiveCouplingChecks++;recursive.push({kind:"connected-two-level",n,expected,forced:compactSummary(a),auto:compactSummary(z)})
  }
  // Force a large connected path block as a conditioned leaf, including
  // full eight-state output; this exercises the original quotient decoder
  // on a subproblem with global prices. The other block is a separate path.
  for(let n of [32,64]){
    let h=n/2,g0=graphCode(h,"path",rng,[h>>1]),g1=graphCode(h,"path",rng,[h>>1]).map(g=>({x:g.x<<BigInt(h),z:g.z<<BigInt(h),r:g.r})),gs=g0.concat(g1);
    let missing=graphCode(h,"path",rng).find(g=>g.x===bit(h>>1));gs.push({x:missing.x|(missing.x<<BigInt(h)),z:missing.z|(missing.z<<BigInt(h)),r:2});
    let q=fromWord(0,("I".repeat(h>>1)+"Z"+"I".repeat(h-(h>>1)-1)).repeat(2)),p=q;for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);
    let loc="A".repeat(n),f={blocks:[bit(h)-1n,(bit(n)-1n)^(bit(h)-1n)]},g=scramble(gs,rng,"star"),a=solve(g,n,p,loc,"A",["A"],prices,f),d=decoder(prepare(g,n,tree(range(n))),p,loc,"A",["A"],prices);
    assert(!a.blocked&&a.best?.cost===d.best?.cost&&a.plan.r===1&&a.summary.tree>=2&&a.stats.treeTuples>0,"conditioned tree leaf oracle");tests.parentCases++;recursive.push({kind:"conditioned-tree-leaves",n,expected:d.best.cost,forced:compactSummary(a)})
  }
  // Same high-rank quotient with original and permuted/gauged coordinates.
  let b=16,n=2*b,gs=chain(b),{p,q}=plant(gs,n,b),blocks=pairBlocks(b),a=solve(gs,n,p,"A".repeat(n),"A",["A"],prices,{blocks}),perm=range(n);for(let i=n-1;i;i--){let j=rng()%(i+1);[perm[i],perm[j]]=[perm[j],perm[i]]}
  function permMask(v){let s=0n;for(let i of ids(v))s|=bit(perm[i]);return s}
  let pg=g=>({x:permMask(g.x),z:permMask(g.z),r:g.r}),z=solve(scramble(gs.map(pg),rng,"random"),n,pg(p),"A".repeat(n),"A",["A"],prices,{blocks:blocks.map(permMask)});
  assert(!a.blocked&&!z.blocked&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates)&&a.plan.r===z.plan.r&&a.plan.width===z.plan.width,"permuted gauge "+JSON.stringify([a.plan?.width,z.plan?.width,z.blocked]));tests.gaugeChecks++;
  const dual=[];
  // Dense signed Z codes with small dual rank, including arbitrary X/Y targets.
  function zcode(n,d){let H=range(n).map(i=>i<d?bit(i):BigInt(rng())&(bit(d)-1n)),sign=BigInt(rng())|(BigInt(rng())<<32n)|(BigInt(rng())<<64n)|(BigInt(rng())<<96n);return {H,gs:kernel(H).map(z=>({x:0n,z,r:2*(pop(z&sign)%2)}))}}
  for(let n=2;n<=9;n++)for(let j=0;j<8;j++){let d=Math.min(n-1,1+j%4),{gs}=zcode(n,d),g=scramble(gs,rng,"random"),p=fromWord(2*(rng()%2),range(n).map(()=> "IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%3?"A":"B").join(""),price=range(5).map(()=>rng()%4),a=solve(g,n,p,loc,"A",["A","B"],price,null,true,{dualOnly:true,dualCap:10});assert(!a.blocked&&a.plan.kind==="dual"&&a.plan.dualRank===d);tests.dualOracleCases++}
  for(let [n,d] of [[64,3],[128,6],[256,8]]){let {gs}=zcode(n,d),g=scramble(gs,rng,"random"),q=fromWord(0,"Z"+"I".repeat(n-1)),p=q;for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);let loc="A".repeat(n),a=solve(g,n,p,loc,"A",["A"],prices),b=solve(g,n,p,loc,"A",["A"],prices,null,false,{dualOnly:true});assert(!a.blocked&&!b.blocked&&a.best?.cost===7*n+15&&JSON.stringify(a.rootStates)===JSON.stringify(b.rootStates)&&b.plan.kind==="dual");tests.dualScaleCases++;dual.push({n,d,k:gs.length,auto:compactSummary(a),forced:compactSummary(b)})}
  // A systematic coupling code: one private pair per variable and a ring
  // of triple-overlap checks. Every X generator acts on four pairs.
  const overlap=[];
  for(let r of [4,8,16,32]){
    let b=2*r,n=2*b,gs=range(b).map(i=>({x:0n,z:bit(i)|bit(i+b),r:2*(i%3===0)}));
    for(let j=0;j<r;j++){let x=0n;for(let i of [j,r+j,r+(j+r-1)%r,r+(j+r-2)%r])x|=bit(i)|bit(i+b);gs.push({x,z:0n,r:2*(j%2)})}
    let {p,q}=plant(gs,n,b),g=scramble(gs,rng,"random"),loc="A".repeat(n),blocks=pairBlocks(b),a=solve(g,n,p,loc,"A",["A"],prices,{blocks},r===4),z=solve(g,n,p,loc,"A",["A"],prices);
    let expected=score(ledger(q,n,"A",["A"]),prices);
    assert(!a.blocked&&!z.blocked&&a.plan.r===r&&a.plan.width>=2&&a.plan.width<=6&&a.best?.cost===expected&&z.best?.cost===expected&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates),"overlap scope");
    if(r<=8){let d=A.factor(g,n,p,loc,"A",["A"],prices,blocks);assert(!d.blocked&&JSON.stringify(a.rootStates)===JSON.stringify(d.rootStates));tests.oldFactorChecks++}
    tests.overlapScopeCases++;overlap.push({n,r,forced:compactSummary(a),auto:compactSummary(z)})
  }
  // Two conditioned signed Z-code leaves. The cross Z generator changes
  // both local syndromes, so each dual solver runs twice.
  for(let h of [16,32]){
    let n=2*h,a0=zcode(h,2).gs,a1=zcode(h,2).gs.map(g=>({x:0n,z:g.z<<BigInt(h),r:g.r})),gs=a0.concat(a1,[{x:0n,z:bit(0)|bit(h),r:2}]),q=fromWord(0,"IZ"+"I".repeat(n-2)),p=q;for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);
    let loc="A".repeat(n),f={blocks:[bit(h)-1n,(bit(n)-1n)^(bit(h)-1n)]},g=scramble(gs,rng,"random"),a=solve(g,n,p,loc,"A",["A"],prices,f,false,{dualOnly:true}),d=decoder(prepare(g,n,tree(range(n))),p,loc,"A",["A"],prices);
    assert(!a.blocked&&!d.blocked&&a.best?.cost===7*n+15&&a.best?.cost===d.best?.cost&&a.plan.r===1&&a.summary.dual===2&&a.stats.cacheMisses===5,"conditioned dual leaves");tests.conditionedDualCases++;tests.parentCases++;
    recursive.push({kind:"conditioned-dual-leaves",n,expected:d.best.cost,forced:compactSummary(a)})
  }
  // Dense generator scrambling is a real gauge obstacle. The same supplied
  // partition is capped without sparse supported-union recovery.
  {let b=32,n=2*b,gs=chain(b),{p}=plant(gs,n,b),g=scramble(gs,rng,"random"),blocks=pairBlocks(b),loc="A".repeat(n),a=solve(g,n,p,loc,"A",["A"],prices,{blocks},false,{width:3}),z=solve(g,n,p,loc,"A",["A"],prices,{blocks},false,{width:3,sparse:false});assert(!a.blocked&&a.plan.width===1&&a.best?.cost===score(ledger(fromWord(0,"Z".repeat(b)+"I".repeat(b)),n,"A",["A"]),prices)&&z.blocked==="HYBRID_CAP","sparse gauge control");tests.sparseGaugeControls++;negative.push({n,kind:"dense-gauge-without-recovery",...z,recovered:compactSummary(a)})}
  for(let n of [24,32]){let g=graphCode(n,"random",rng,[n>>1]),p=fromWord(0,"I".repeat(n>>1)+"Z"+"I".repeat(n-(n>>1)-1)),a=solve(g,n,p,"A".repeat(n),"A",["A"],prices,null,false,{width:5,join:7,enum:6,work:50000,depth:3});assert(a.blocked==="HYBRID_CAP","negative cap");negative.push({n,...a})}
  return {schema:"tgb31-v1",tests,small,large,recursive,dual,overlap,gauge:{original:compactSummary(a),permuted:compactSummary(z)},negative,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs"),read("factor.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB31_RECEIPT_VERIFIED");}else process.stdout.write(result);
