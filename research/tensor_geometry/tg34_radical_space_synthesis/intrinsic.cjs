"use strict";
function campaign(decSource,factorSource,hybridSource){
  const da=decSource.indexOf("  let rng=seed(20261214),tests="),ha=hybridSource.indexOf("  const small=[],large=[],recursive=[],negative=[];");
  if(da<0||ha<0)throw Error("source anchors");
  const Q=new Function(decSource.slice(0,da)+"  return {assert,bit,range,pop,mod,phase,unit,mul,lab,word,fromWord,restrict,seed,basis,kernel,reducer,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute};\n}\nreturn campaign();")();
  const {assert,bit,range,pop,mod,phase,unit,mul,lab,word,fromWord,restrict,seed,basis,kernel,reducer,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute}=Q;
  const anchor="}return {run}\n  }";
  assert(hybridSource.split(anchor).length===2,"leaf adapter anchor");
  const H=new Function(hybridSource.slice(0,ha).replace(anchor,"}return {run,plan,solve,stats,describe}\n  }")+"  return {context};\n}\nreturn campaign(arguments[0],arguments[1]);")(decSource,factorSource);
  const rng=seed(20261222),prices=[1,1,1,0,1],tests={rootOracles:0,parentChecks:0,signedSlots:0,projectionChecks:0,dualIdentityChecks:0,joinChecks:0,leafCalls:0,leafCacheChecks:0,treeRuns:0,syndromeRuns:0,nonisotropicRejects:0,exactTreeCases:0,treeOracleCases:0,treeOracleTrees:0,gaugeChecks:0,scaleCases:0,capStops:0,oldGaugeCapStops:0,radicalChecks:0,originalCutChecks:0,nonisotropicSyndromeRuns:0,conditionalCosetChecks:0,portfolioChecks:0,radicalGapCases:0,mixedDualCases:0};
  const pow=d=>1n<<BigInt(d),sum=a=>a.reduce((s,x)=>s+x,0n);
  function* masks(bs){assert(bs.length<=20,"ENUM_CAP");for(let i=0;i<2**bs.length;i++){let q=0n;for(let j=0;j<bs.length;j++)if((i>>>j)&1)q^=bs[j];yield q}}
  function lift(bs,a){let r=0n;while(a){let b=a&-a;r^=bs[b.toString(2).length-1];a^=b}return r}
  function ids(a){let r=[];while(a){let b=a&-a;r.push(b.toString(2).length-1);a^=b}return r}
  const comb=xs=>xs.slice(1).reduce((a,b)=>[a,b],xs[0]);
  function keep(row,k,c,a){let v=row.get(k);if(!v||c<v.c||c===v.c&&a<v.a)row.set(k,{c,a})}
  const states=r=>[...r].sort((a,b)=>a[0]-b[0]).map(([k,v])=>[k,v.c]),ident=()=>new Map([[0,{c:0,a:0n}]]);
  function shift(r,h,a){let out=new Map();for(let [k,v] of r)keep(out,2*mod((k>>1)+h)+(k&1),v.c,v.a^a);return out}
  function join(a,b,out,h=0,m=0n){for(let [i,u] of a)for(let [j,v] of b)keep(out,2*mod((i>>1)+(j>>1)+h)+((i|j)&1),u.c+v.c,u.a^v.a^m)}
  function tagged(vs,tags){let piv=new Map();for(let j=0;j<vs.length;j++){let v=vs[j],a=tags[j];while(v){let i=v.toString(2).length-1;if(!piv.has(i)){piv.set(i,[v,a]);break}let [x,b]=piv.get(i);v^=x;a^=b}}
    let rows=[...piv].sort((a,b)=>b[0]-a[0]).map(([i,[v,a]])=>[bit(i),v,a]);
    return {rank:piv.size,reduce(v){let a=0n;for(let [b,w,m] of rows)if(v&b){v^=w;a^=m}return [v,a]}}
  }
  function ctx(gs,n,blocks,loc,site,sites,price,opts={}){
    let all=bit(n)-1n,cols=gs.map(g=>lab(g,n)),k=gs.length,b=blocks.length,bAll=bit(b)-1n,seen=0n,cache=new Map([[0n,unit()]]);
    assert(b>0&&b<=256&&basis(cols).length===k);
    for(let A of blocks){assert(A&&!(A&seen)&&!(A&~all));seen|=A}assert(seen===all);
    const allowed=range(n).reduce((a,i)=>loc[i]===site?a|bit(i):a,0n),mask=A=>A|(A<<BigInt(n));
    function prod(a){if(cache.has(a))return cache.get(a);let g=unit();for(let i of ids(a))g=mul(g,gs[i]);if(cache.size>=4096)cache.clear();cache.set(a,g);return g}
    function supported(A){return kernel(cols.map(v=>v&mask(all^A)))}
    let leaf=blocks.map(A=>{let bs=supported(A),local=tagged(bs.map(a=>lab(prod(a),n)),bs);assert(local.rank===bs.length);return {A,bs,local,d:bs.length}});
    // Normalize all section representatives modulo every supported subcode.
    let normal=cols.map((v,i)=>{let a=bit(i);for(let L of leaf){let [_,m]=L.local.reduce(v&mask(L.A));a^=m}return {m:a,v:lab(prod(a),n)}});
    let E=[],Ems=[],piv=new Map();
    for(let o of normal){let v=o.v;while(v){let j=v.toString(2).length-1;if(!piv.has(j)){piv.set(j,v);E.push(o.v);Ems.push(o.m);break}v^=piv.get(j)}}
    let r=E.length;assert(r===k-leaf.reduce((s,x)=>s+x.d,0)&&basis(leaf.flatMap(x=>x.bs).concat(Ems)).length===k,"section complement");
    // Express the relation in independent coordinates for each local image.
    let total=0;
    for(let L of leaf){L.images=basis(E.map(v=>v&mask(L.A)));L.rho=L.images.length;L.offset=total;total+=L.rho;
      L.coord=tagged(L.images,range(L.rho).map(bit));L.isotropic=true;
      for(let i=0;i<L.rho;i++)for(let j=0;j<i;j++){let u=L.images[i],v=L.images[j];if((pop((u&all)&(v>>BigInt(n)))+pop((v&all)&(u>>BigInt(n))))%2)L.isotropic=false}
      assert(L.rho===basis(cols.map(v=>v&mask(L.A))).length-L.d);tests.projectionChecks++;
    }
    let dual=total-r;assert(dual>=0);
    const sym=(u,v)=>(pop((u&all)&(v>>BigInt(n)))+pop((v&all)&(u>>BigInt(n))))%2;
    // Pairing against all local image directions defines the radical
    // projection without choosing symplectic coordinates.
    let imageBasis=leaf.flatMap(L=>L.images);
    let form=imageBasis.map(u=>imageBasis.reduce((z,v,i)=>sym(u,v)?z|bit(i):z,0n));
    let formRank=basis(form).length;assert(formRank%2===0);let sRank=formRank/2;
    let signatures=E.map(u=>imageBasis.reduce((a,v,i)=>sym(u,v)?a|bit(i):a,0n));
    let K=kernel(signatures),red0=reducer(K),cond=range(r).filter(i=>!red0.p.has(i)).map(bit),jRank=cond.length;
    assert(jRank===r-K.length&&basis(K.concat(cond)).length===r&&jRank<=sRank&&sRank<=dual&&r-jRank<=total-2*sRank,"radical dimension");
    let E0=K.map(a=>lift(E,a)),M0=K.map(a=>lift(Ems,a)),L0=leaf.map(L=>{
      let images=basis(E0.map(v=>v&mask(L.A)));for(let u of images)for(let v of L.images)assert(!sym(u,v),"radical local lift");
      return {L,images,rho:images.length,coord:tagged(images,range(images.length).map(bit)),offset:0}
    });
    let ambient0=0;for(let L of L0){L.offset=ambient0;ambient0+=L.rho}
    const dual0=ambient0-E0.length;assert(dual0>=0&&dual0<=dual-2*sRank+jRank&&jRank+dual0<=dual,"conditioned dual rank");
    function coord0(v){let q=0n;for(let L of L0){let [rem,a]=L.coord.reduce(v&mask(L.L.A));assert(rem===0n);q|=a<<BigInt(L.offset)}return q}
    let rel0=E0.map(coord0),R0=tagged(rel0,range(E0.length).map(bit));assert(R0.rank===E0.length);
    tests.radicalChecks++;
    function coordinates(v){let q=0n;for(let L of leaf){let [rem,a]=L.coord.reduce(v&mask(L.A));assert(rem===0n);q|=a<<BigInt(L.offset)}return q}
    let rel=E.map(coordinates),R=tagged(rel,range(r).map(bit));assert(R.rank===r);
    let coordMasks=leaf.map(L=>((bit(L.rho)-1n)<<BigInt(L.offset))),dimMemo=new Map([[0n,0],[bAll,r]]),coordMemo=new Map([[0n,0n],[bAll,bit(total)-1n]]),rankCalls=0;
    function cm(A){if(coordMemo.has(A))return coordMemo.get(A);let m=0n;for(let i of ids(A))m|=coordMasks[i];coordMemo.set(A,m);return m}
    function dim(A){if(dimMemo.has(A))return dimMemo.get(A);let m=cm(bAll^A),d=r-basis(rel.map(v=>v&m)).length;dimMemo.set(A,d);rankCalls++;return d}
    function lam(A){return r-dim(A)-dim(bAll^A)}
    function t(L,R0,O){return r-dim(L)-dim(R0)-dim(O)}
    for(let i=0;i<b;i++){assert(dim(bit(i))===0&&lam(bit(i))===leaf[i].rho,"maximal block code");}
    // Explicit dual basis for auditing dimensions (in block coordinates).
    let dc=range(total).map(i=>rel.reduce((a,v,j)=>v&bit(i)?a|bit(j):a,0n)),D=kernel(dc);assert(D.length===dual);
    function dd(A){let m=cm(bAll^A);return dual-basis(D.map(v=>v&m)).length}
    function audit(L,R0,O){let A=L|R0,tt=t(L,R0,O),dt=dual-dd(L)-dd(R0)-dd(O);
      for(let B of [L,R0,O]){assert(lam(B)===dual-dd(B)-dd(bAll^B)&&lam(B)<=Math.min(r,dual));tests.dualIdentityChecks++}
      assert(tt+dt===lam(L)+lam(R0)+lam(O)&&tt<=Math.min(r,2*dual)&&dt<=Math.min(dual,2*r),"dual join identity");tests.joinChecks++;
    }
    function metrics(T,check=false){let w=0,j=0,work=0n,depth=0,used=0n;
      function rec(T,h){depth=Math.max(depth,h);if(Number.isInteger(T)){assert(!(used&bit(T)));used|=bit(T);w=Math.max(w,leaf[T].rho);return bit(T)}
        let L=rec(T[0],h+1),R0=rec(T[1],h+1),A=L|R0,u=t(L,R0,bAll^A);w=Math.max(w,lam(A));j=Math.max(j,u);work+=pow(u);if(check)audit(L,R0,bAll^A);return A}
      assert(rec(T,0)===bAll);return {w,j,peak:Math.max(w,j),work,depth,T}
    }
    function exact(){assert(b<=11);let N=1<<b,F=N-1,d=range(N).map(A=>dim(BigInt(A))),s=range(N).map(A=>r-d[A]-d[F^A]),p=new Int16Array(N).fill(32767),j=Array(N).fill(null),ch=new Int32Array(N);p[0]=0;
      for(let A=1;A<N;A++){if(!(A&(A-1))){p[A]=s[A];continue}let low=A&-A;for(let L=(A-1)&A;L;L=(L-1)&A)if(L&low){let R0=A^L,u=r-d[L]-d[R0]-d[F^A];p[A]=Math.min(p[A],Math.max(s[A],u,p[L],p[R0]))}}
      let U=p[F];for(let A=1;A<N;A++){if(s[A]>U)continue;if(!(A&(A-1))){j[A]=0n;continue}let low=A&-A;for(let L=(A-1)&A;L;L=(L-1)&A)if(L&low){let R0=A^L,u=r-d[L]-d[R0]-d[F^A];if(u>U||j[L]===null||j[R0]===null)continue;let c=j[L]+j[R0]+pow(u);if(j[A]===null||c<j[A]){j[A]=c;ch[A]=L}}}
      function recover(A){if(!(A&(A-1)))return 31-Math.clz32(A);let L=ch[A];assert(L);return [recover(L),recover(A^L)]}
      let x=metrics(recover(F));assert(x.peak===U&&x.work===j[F]);tests.exactTreeCases++;return x
    }
    function synth(){if(b<=10)return {...exact(),method:"exact"};
      let idx=range(b),rows=rel.slice(),rr=0;for(let i=0;i<total;i++){let l=rr;while(l<rows.length&&!(rows[l]&bit(i)))l++;if(l===rows.length)continue;[rows[l],rows[rr]]=[rows[rr],rows[l]];for(let j=0;j<rows.length;j++)if(j!==rr&&(rows[j]&bit(i)))rows[j]^=rows[rr];rr++}
      let adj=idx.map(()=>new Set());for(let v of rows){let a=idx.filter(i=>v&coordMasks[i]);if(a.length)for(let j of a.slice(1)){adj[a[0]].add(j);adj[j].add(a[0])}}
      let ord=[],done=new Set();while(ord.length<b){let i=idx.filter(j=>!done.has(j)).sort((a,b)=>adj[a].size-adj[b].size||a-b)[0],q=[i];done.add(i);for(let j=0;j<q.length;j++){let v=q[j];ord.push(v);for(let x of [...adj[v]].sort((a,b)=>adj[a].size-adj[b].size||a-b))if(!done.has(x)){done.add(x);q.push(x)}}}
      let a=[["index-balanced",tree(idx)],["index-comb",comb(idx)],["support-balanced",tree(ord)],["support-comb",comb(ord)]].map(([method,T])=>({...metrics(T),method}));a.sort((x,y)=>x.peak-y.peak||(x.work<y.work?-1:x.work>y.work?1:x.depth-y.depth));return a[0]
    }
    const isIso=leaf.every(L=>L.isotropic);assert(isIso===(sRank===0));const localCalls=sum(leaf.map(L=>pow(L.rho)));
    let perCondition=sum(L0.map(L=>pow(L.rho))),conditionalCalls=perCondition*pow(jRank),synEstimate=perCondition*pow(jRank+dual0),caps={state:opts.state??10,join:opts.join??12,dual:opts.dual??10,work:BigInt(opts.work??2000000)};
    let T=opts.tree?{...metrics(opts.tree),method:"supplied"}:synth();metrics(T.T,true);
    const treeOK=T.w<=caps.state&&T.j<=caps.join&&T.work+localCalls<=caps.work,syndromeOK=jRank+dual0<=caps.dual&&synEstimate<=caps.work&&L0.every(L=>L.rho<=20)&&jRank<=20;
    let hybrid=H.context(gs,n,loc,site,sites,price,{width:10,join:12,enum:10,work:2000000,depth:4});
    function leafPlans(){for(let L of leaf){L.plan=hybrid.plan(L.A,L.bs);if(!L.plan)return false}return true}
    let stats={localCalls:0,joinTuples:0,slotPairs:0,syndromeAssignments:0,syndromePeak:0,oddLeafTargets:0,conditions:0};
    function local(L,target){stats.localCalls++;tests.leafCalls++;if(phase(target)%2)stats.oddLeafTargets++;return hybrid.solve(L.plan,target)}
    function treeEval(p){
      const nodes=[];function visit(t0){let L=null,R0=null,A0;if(Number.isInteger(t0))A0=blocks[t0];else{L=visit(t0[0]);R0=visit(t0[1]);A0=L.A|R0.A}
        let ka=supported(A0),kb=supported(all^A0),split=reducer(ka,kb),qb=range(k).filter(i=>!split.p.has(i)).map(bit),delta=[];
        if(L){let red=reducer(L.ka.concat(R0.ka));delta=basis(ka.map(v=>red.reduce(v)[0]));assert(delta.length===ka.length-L.ka.length-R0.ka.length)}
        let blockSet=blocks.reduce((a,B,i)=>(B&~A0)===0n?a|bit(i):a,0n);
        assert(qb.length===lam(blockSet)&&ka.length===dim(blockSet)+ids(blockSet).reduce((z,i)=>z+leaf[i].d,0),"original cut quotient identity");
        if(L){let ls=blocks.reduce((a,B,i)=>(B&~L.A)===0n?a|bit(i):a,0n);assert(qb.length+delta.length===t(ls,blockSet^ls,bAll^blockSet),"original join exponent")}
        tests.originalCutChecks++;
        let v={A:A0,L,R:R0,ka,qb,split,delta,leafIndex:Number.isInteger(t0)?t0:null};nodes.push(v);return v
      }
      let root=visit(T.T),tables=new Map();
      function D(v,q){let g=prod(q);return restrict({x:p.x^g.x,z:p.z^g.z},v.A)}
      function W(v,q,a){return mul(D(v,q),prod(a))}
      for(let v of nodes){let tab=new Map();
        for(let q of masks(v.qb)){
          let row;if(!v.L){row=local(leaf[v.leafIndex],D(v,q))}
          else{row=new Map();for(let a of masks(v.delta)){stats.joinTuples++;let c=q^a,[l,b0]=v.L.split.reduce(c),[r0,c0]=v.R.split.reduce(c),lhs=W(v,q,a),rhs=mul(W(v.L,l,b0),W(v.R,r0,c0));assert(lhs.x===rhs.x&&lhs.z===rhs.z,"signed join label");
            let x=tables.get(v.L).get(l),y=tables.get(v.R).get(r0);stats.slotPairs+=x.size*y.size;join(x,y,row,mod(lhs.r-rhs.r),a^b0^c0)}}
          tab.set(q,row)
        }
        tables.set(v,tab);if(v.L){tables.delete(v.L);tables.delete(v.R)}
      }
      assert(BigInt(stats.joinTuples)===T.work&&BigInt(stats.localCalls)===localCalls,"tree counts");tests.treeRuns++;return shift(tables.get(root).get(0n),phase(p),0n)
    }
    function syndromeEval(p){
      // H0 lies in the radical of the ambient product of local images.
      // Its local lifts commute. Condition on the remaining jRank bits,
      // keeping their actual globally signed stabilizer lift.
      function localLift(L,a){let g=unit();for(let i of ids(a)){let v=L.images[i];g=mul(g,restrict({x:v&all,z:v>>BigInt(n)},L.L.A))}return g}
      function fullLift(v){let g=unit();for(let L of L0)g=mul(g,localLift(L,(v>>BigInt(L.offset))&(bit(L.rho)-1n)));return g}
      let signs=M0.map((a,j)=>{let g=prod(a),h=fullLift(rel0[j]);assert(g.x===h.x&&g.z===h.z);let s=mod(g.r-h.r);assert(s%2===0);return s===2});
      function sign(a){return 2*(ids(a).filter(i=>signs[i]).length%2)}
      let result=new Map();
      for(let c of masks(cond)){
        stats.conditions++;let section=lift(Ems,c),target=mul(p,prod(section)),dp=new Map([[0n,ident()]]);
        for(let L of L0){
          let factors=[];for(let i=0;i<2**L.rho;i++){let a=BigInt(i),[syn,tag]=R0.reduce(a<<BigInt(L.offset)),g=mul(restrict(target,L.L.A),localLift(L,a));g={...g,r:mod(g.r+sign(tag))};
            factors.push({syn,row:shift(local(L.L,g),0,lift(M0,tag))})
          }
          let next=new Map();for(let [s,row] of dp)for(let f of factors){stats.syndromeAssignments++;let syn=s^f.syn,rr=next.get(syn);if(!rr){rr=new Map();next.set(syn,rr)}stats.slotPairs+=row.size*f.row.size;join(row,f.row,rr)}
          dp=next;stats.syndromePeak=Math.max(stats.syndromePeak,dp.size);assert(BigInt(dp.size)<=pow(dual0))
        }
        let row=shift(dp.get(0n)??new Map(),phase(target),section);for(let [k,v] of row)keep(result,k,v.c,v.a);tests.conditionalCosetChecks++
      }
      assert(BigInt(stats.conditions)===pow(jRank)&&BigInt(stats.localCalls)===conditionalCalls&&BigInt(stats.syndromeAssignments)<=synEstimate,"syndrome counts");tests.syndromeRuns++;if(!isIso)tests.nonisotropicSyndromeRuns++;return result
    }
    function run(p,mode="auto",oracle=false){assert(phase(p)%2===0&&p.x>=0n&&p.z>=0n&&(p.x|p.z)<=all&&["auto","tree","syndrome","commuting","portfolio"].includes(mode));let selected=mode,portfolio=null,whole=null,leavesReady=false;
      if(mode==="portfolio"){
        leavesReady=leafPlans();
        let localProxy=leavesReady?sum(leaf.map(L=>L.plan.estimate*pow(L.rho))):null,options=[];
        if(leavesReady&&treeOK)options.push({method:"tree",proxy:localProxy+T.work+localCalls});
        if(leavesReady&&syndromeOK)options.push({method:"syndrome",proxy:localProxy+synEstimate+conditionalCalls});
        whole=hybrid.plan(all,range(k).map(bit));if(whole)options.push({method:"hybrid",proxy:whole.estimate});
        options.sort((a,b)=>a.proxy<b.proxy?-1:a.proxy>b.proxy?1:a.method.localeCompare(b.method));
        selected=options[0]?.method??"blocked";portfolio=options.map(x=>({method:x.method,proxy:x.proxy.toString()}));tests.portfolioChecks++;
      }
      if(mode==="auto")selected=syndromeOK&&(!treeOK||synEstimate<=T.work+localCalls)?"syndrome":treeOK?"tree":syndromeOK?"syndrome":"blocked";
      if(selected==="commuting"&&!isIso){tests.nonisotropicRejects++;return {blocked:"NONISOTROPIC_LOCAL_IMAGE"}}if(selected==="commuting")selected="syndrome";
      if(selected==="blocked"||selected==="tree"&&!treeOK||selected==="syndrome"&&!syndromeOK||selected!=="hybrid"&&!leavesReady&&!leafPlans()){tests.capStops++;return {blocked:"INTRINSIC_CAP",r,dual,tree:{w:T.w,j:T.j,work:T.work.toString()},isIso}}
      let row=selected==="hybrid"?hybrid.solve(whole,p):selected==="tree"?treeEval(p):syndromeEval(p),best=null;
      for(let [key,v] of row){let g=mul(p,prod(v.a));assert(2*phase(g)+Number(Boolean(g.x|g.z))===key&&localCost(g,n,allowed,price)===v.c,"signed root witness");tests.signedSlots++;if((key>>1)%2)continue;let vec=ledger(g,n,site,sites),cost=score(vec,price);assert(cost===v.c+offset(key>>1,key&1,n,site,sites,price));if(!best||cost<best.cost)best={cost,word:word(g,n),mask:v.a.toString(16)}}
      if(oracle){let truth=new Map();for(let a of masks(range(k).map(bit))){let g=mul(p,prod(a)),c=localCost(g,n,allowed,price);if(c!==null)keep(truth,2*phase(g)+Number(Boolean(g.x|g.z)),c,a)}assert(JSON.stringify(states(row))===JSON.stringify(states(truth)),"full root oracle");tests.rootOracles++}
      if(selected!=="hybrid")for(let L of leaf){assert(BigInt(L.plan.cache.size)===pow(L.rho),"leaf cache count");tests.leafCacheChecks++}
      return {selected,portfolio,wholePlan:selected==="hybrid"?hybrid.describe(whole):null,r,ambient:total,dual,isIso,sRank,jRank,dual0,radicalRank:E0.length,conditionalCalls:conditionalCalls.toString(),localRanks:leaf.map(L=>L.rho),tree:{method:T.method,w:T.w,j:T.j,peak:T.peak,work:T.work.toString(),depth:T.depth},syndromeEstimate:synEstimate.toString(),localCalls:localCalls.toString(),best,rootStates:states(row),stats,leafStats:hybrid.stats,leafKinds:selected==="hybrid"?{}:leaf.reduce((a,L)=>(a[L.plan.kind]=(a[L.plan.kind]??0)+1,a),{}),rankCalls}
    }
    return {run,metrics,exact,dim,lam,r,dual,isIso,T,b,rel,D,sRank,jRank,dual0}
  }
  function solve(gs,n,blocks,p,loc,site,sites,price,mode="auto",oracle=false,opts={}){return ctx(gs,n,blocks,loc,site,sites,price,opts).run(p,mode,oracle)}
  function allTrees(n){let memo=new Map();function f(A){if(memo.has(A))return memo.get(A);let a=[];if(!(A&(A-1)))a.push(31-Math.clz32(A));else{let low=A&-A;for(let L=(A-1)&A;L;L=(L-1)&A)if(L&low)for(let l of f(L))for(let r of f(A^L))a.push([l,r])}memo.set(A,a);return a}return f((1<<n)-1)}
  let small=[],scale=[],negative=[];
  for(let n=2;n<=7;n++)for(let j=0;j<6;j++){
    let gs=graphCode(n,["path","random","complete","empty"][j%4],rng,range(n).filter(()=>rng()%3===0)),H0=BigInt(rng())&(bit(n)-1n),S=BigInt(rng())&(bit(n)-1n);gs=gs.map(g=>localCliff(g,H0,S));
    let p=fromWord(2*(rng()%2),range(n).map(()=> "IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),price=range(5).map(()=>rng()%4),blocks=range(n).map(bit);
    if(j%2&&n>2){blocks[0]|=blocks.pop()}
    let c=ctx(gs,n,blocks,loc,"A",["A","B"],price),a=c.run(p,"tree",true),d=decoder(prepare(gs,n,tree(range(n))),p,loc,"A",["A","B"],price,{stateCap:16,joinCap:16});assert(!a.blocked&&(a.best?.cost??null)===(d.best?.cost??null));tests.parentChecks++;
    let iso=c.isIso,z=solve(scramble(gs,rng,"random"),n,blocks,p,loc,"A",["A","B"],price,"syndrome",true);
    assert(!z.blocked&&JSON.stringify(z.rootStates)===JSON.stringify(a.rootStates),"general syndrome oracle");
    if(c.b<=6){let best=null;for(let T of allTrees(c.b)){let x=c.metrics(T);tests.treeOracleTrees++;if(!best||x.peak<best.peak||x.peak===best.peak&&x.work<best.work)best=x}assert(c.T.peak===best.peak&&c.T.work===best.work);tests.treeOracleCases++}
    small.push({n,j,r:c.r,dual:c.dual,isIso:iso,tree:a.tree,cost:a.best?.cost??null,syndrome:!z.blocked})
  }
  function pairBlocks(b){return range(b).map(i=>bit(i)|bit(i+b))}
  // Construct a high-rate binary coupling relation H with nonzero syndrome
  // columns, so no coupling word can live on one block. Repeated identity
  // columns guarantee full block images.
  function pairs(b,q){assert(b>=2*q);let synd=range(b).map(i=>i<2*q?bit(i%q):1n+(BigInt(rng())%(bit(q)-1n))),gs=range(b).map(i=>({x:0n,z:bit(i)|bit(i+b),r:2*(i%3===0)}));for(let a of kernel(synd)){let x=a|(a<<BigInt(b));gs.push({x,z:0n,r:2*(pop(a)%2)})}return gs}
  function plant(gs,n,p){let g=p,sel=range(gs.length).filter(i=>i%3!==1),odd=sel.filter(i=>(pop(p.x&gs[i].z)+pop(p.z&gs[i].x))%2);if(odd.length%2)sel=sel.filter(i=>i!==odd.at(-1));for(let i of sel)g=mul(g,gs[i]);assert(phase(g)%2===0);return g}
  const brief=a=>a.blocked?a:{selected:a.selected,portfolio:a.portfolio,wholePlan:a.wholePlan?{kind:a.wholePlan.kind,estimate:a.wholePlan.estimate,width:a.wholePlan.width,join:a.wholePlan.join,dualRank:a.wholePlan.dualRank}:null,r:a.r,ambient:a.ambient,dual:a.dual,isIso:a.isIso,sRank:a.sRank,jRank:a.jRank,dual0:a.dual0,radicalRank:a.radicalRank,conditionalCalls:a.conditionalCalls,tree:a.tree,syndromeEstimate:a.syndromeEstimate,cost:a.best?.cost??null,rootStates:a.rootStates,stats:a.stats,leafKinds:a.leafKinds,leafStats:a.leafStats,rankCalls:a.rankCalls};
  for(let [b,q] of [[8,1],[32,1],[128,1],[32,3],[64,6],[128,8]]){
    let n=2*b,gs=pairs(b,q),p0=fromWord(0,"Z".repeat(b)+"I".repeat(b)),p=plant(gs,n,p0),g=scramble(gs,rng,"random"),blocks=pairBlocks(b),loc="A".repeat(n),want=score(ledger(p0,n,"A",["A"]),prices);
    let a=solve(g,n,blocks,p,loc,"A",["A"],prices,"syndrome",b<=8),z=solve(g,n,blocks,p,loc,"A",["A"],prices,"auto");
    assert(!a.blocked&&!z.blocked&&a.r===b-q&&a.dual===q&&a.isIso&&a.best?.cost===want&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates),"high-rate pair relation");
    let treeRun=solve(g,n,blocks,p,loc,"A",["A"],prices,"tree",false);
    if(!treeRun.blocked)assert(JSON.stringify(a.rootStates)===JSON.stringify(treeRun.rootStates));
    let old=null;if(b<=64&&q>=3){let o=H.context(g,n,loc,"A",["A"],prices,{width:3,join:7,work:50000}).run(p,{blocks});old=o.blocked??{cost:o.best?.cost,width:o.plan.width};if(o.blocked)tests.oldGaugeCapStops++;else assert(o.best?.cost===want)}
    tests.scaleCases++;scale.push({kind:"pair-syndrome",n,b,q,expected:want,syndrome:brief(a),auto:brief(z),tree:brief(treeRun),oldWidth3:old})
  }
  // General nonisotropic images: signed graph-path codes, one omitted
  // generator, and multiwire block leaves with genuine supported codes.
  for(let n of [32,64,128,256]){
    let gs=graphCode(n,"path",rng,[n>>1]),p0=fromWord(0,"I".repeat(n>>1)+"Z"+"I".repeat(n-(n>>1)-1)),p=plant(gs,n,p0),g=scramble(gs,rng,"random"),blocks=[];for(let i=0;i<n;i+=8)blocks.push(((bit(Math.min(8,n-i))-1n)<<BigInt(i)));
    let loc="A".repeat(n),a=solve(g,n,blocks,p,loc,"A",["A"],prices,"tree"),z=solve(g,n,blocks,p,loc,"A",["A"],prices,"auto");
    assert(!a.blocked&&!z.blocked&&a.best?.cost===7*n+15&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates));
    let old=decoder(prepare(gs,n,tree(range(n))),p,loc,"A",["A"],prices);assert(old.best?.cost===a.best.cost);tests.parentChecks++;
    let portfolio=n<=64||n===256?solve(g,n,blocks,p,loc,"A",["A"],prices,"portfolio"):null;
    if(portfolio)assert(!portfolio.blocked&&JSON.stringify(portfolio.rootStates)===JSON.stringify(a.rootStates),"portfolio path");
    tests.scaleCases++;scale.push({kind:"path-blocks",n,b:blocks.length,expected:7*n+15,tree:brief(a),auto:brief(z),portfolio:portfolio?brief(portfolio):null,parentTuples:old.joinTuples+old.leafTuples})
  }
  // Local phase noncommutativity cannot be erased by a choice of coupling gauge.
  let gs=graphCode(2,"path",rng),p=fromWord(0,"ZI"),a=solve(gs,2,[1n,2n],p,"AA","A",["A"],prices,"tree",true),z=solve(gs,2,[1n,2n],p,"AA","A",["A"],prices,"commuting"),g0=solve(gs,2,[1n,2n],p,"AA","A",["A"],prices,"syndrome",true);
  assert(!a.blocked&&!a.isIso&&z.blocked==="NONISOTROPIC_LOCAL_IMAGE"&&!g0.blocked&&JSON.stringify(a.rootStates)===JSON.stringify(g0.rootStates)&&g0.jRank===2);negative.push({kind:"Bell-local-noncommutativity",tree:brief(a),commuting:z,generalSyndrome:brief(g0)});
  // Connected non-isotropic image family: an even-parity XX chain on
  // b pairs with one cross X generator connecting the two extra singleton
  // Bell halves, and a cross Z generator. This has q=3, s=j=2, q0=1.
  for(let b of [8,32,128]){
    let n=2*b+2,gs=pairs(b,1),a0=bit(2*b),a1=bit(2*b+1);
    gs.push({x:a0|a1|bit(0)|bit(b),z:0n,r:2},{x:0n,z:a0|a1,r:0});
    let blocks=pairBlocks(b).concat([a0,a1]),p0=fromWord(0,"Z".repeat(b)+"I".repeat(b)+"ZI"),p=plant(gs,n,p0),g=scramble(gs,rng,"random"),loc="A".repeat(n),want=score(ledger(p0,n,"A",["A"]),prices);
    let a=solve(g,n,blocks,p,loc,"A",["A"],prices,"syndrome",false),z=solve(g,n,blocks,p,loc,"A",["A"],prices,"tree"),au=solve(g,n,blocks,p,loc,"A",["A"],prices,"auto");
    assert(!a.blocked&&!z.blocked&&!au.blocked&&a.r===b+1&&a.dual===3&&a.sRank===2&&a.jRank===2&&a.dual0===1&&a.best?.cost===want&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates)&&JSON.stringify(a.rootStates)===JSON.stringify(au.rootStates),"nonisotropic conditioned scale");
    tests.scaleCases++;scale.push({kind:"connected-Bell-radical",n,b,q:3,expected:want,syndrome:brief(a),tree:brief(z),auto:brief(au)})
  }
  // Radical compression can be much smaller than the ambient dual rank.
  for(let [b,m] of [[8,8],[64,64],[96,64]]){
    let n=2*b+m,gs=pairs(b,1),ext=((bit(m)-1n)<<BigInt(2*b));
    gs.push({x:ext|bit(0)|bit(b),z:0n,r:2},{x:0n,z:ext,r:2});
    let blocks=pairBlocks(b).concat(range(m).map(i=>bit(2*b+i))),p0=fromWord(0,"Z".repeat(b)+"I".repeat(b)+"Z"+"I".repeat(m-1)),p=plant(gs,n,p0),g=scramble(gs,rng,"random"),loc="A".repeat(n),want=score(ledger(p0,n,"A",["A"]),prices);
    let a=solve(g,n,blocks,p,loc,"A",["A"],prices,"syndrome"),z=solve(g,n,blocks,p,loc,"A",["A"],prices,"tree"),au=solve(g,n,blocks,p,loc,"A",["A"],prices,"auto");
    assert(!a.blocked&&!z.blocked&&!au.blocked&&JSON.stringify(au.rootStates)===JSON.stringify(a.rootStates)&&a.r===b+1&&a.dual===2*m-1&&a.sRank===m&&a.jRank===2&&a.dual0===1&&a.best?.cost===want&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates),"large radical gap");
    tests.radicalGapCases++;tests.scaleCases++;scale.push({kind:"connected-wide-radical",n,b,m,q:a.dual,expected:want,syndrome:brief(a),tree:brief(z),auto:brief(au)})
  }
  // Two signed dense Z leaves, with one residual Z coupling.
  for(let h of [32,64]){
    let n=2*h,gs=[];
    for(let off of [0,h]){let H0=range(h).map(i=>i<2?bit(i):1n+BigInt(rng()%3));for(let z of kernel(H0))gs.push({x:0n,z:z<<BigInt(off),r:2*(pop(z)%2)})}
    gs.push({x:0n,z:bit(0)|bit(h),r:2});let blocks=[bit(h)-1n,((bit(h)-1n)<<BigInt(h))],p0=fromWord(0,"IZ"+"I".repeat(n-2)),p=plant(gs,n,p0),g=scramble(gs,rng,"random"),loc="A".repeat(n);
    let a=solve(g,n,blocks,p,loc,"A",["A"],prices,"syndrome"),z=solve(g,n,blocks,p,loc,"A",["A"],prices,"tree"),portfolio=solve(g,n,blocks,p,loc,"A",["A"],prices,"portfolio");
    assert(!a.blocked&&!z.blocked&&!portfolio.blocked&&a.best?.cost===7*n+15&&a.leafKinds.dual===2&&a.r===1&&a.stats.localCalls===4&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates)&&JSON.stringify(a.rootStates)===JSON.stringify(portfolio.rootStates),"mixed dual");
    tests.mixedDualCases++;tests.scaleCases++;scale.push({kind:"conditioned-dual-leaves",n,b:2,q:a.dual,expected:7*n+15,syndrome:brief(a),tree:brief(z),auto:brief(portfolio)})
  }
  // Randomize both generator gauge and block order without changing H.
  {let b=24,n=2*b,g=pairs(b,4),p=plant(g,n,fromWord(0,"Z".repeat(b)+"I".repeat(b))),bs=pairBlocks(b),loc="A".repeat(n),a=solve(g,n,bs,p,loc,"A",["A"],prices,"syndrome");let z=solve(scramble(g,rng,"random"),n,bs.slice().reverse(),p,loc,"A",["A"],prices,"syndrome");assert(!a.blocked&&!z.blocked&&a.r===z.r&&a.dual===z.dual&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates)&&a.stats.localCalls===z.stats.localCalls);tests.gaugeChecks++}
  {let b=16,m=8,n=2*b+m,g=pairs(b,1),ext=(bit(m)-1n)<<BigInt(2*b);g.push({x:ext|bit(0)|bit(b),z:0n,r:2},{x:0n,z:ext,r:2});let bs=pairBlocks(b).concat(range(m).map(i=>bit(2*b+i))),p=plant(g,n,fromWord(0,"Z".repeat(b)+"I".repeat(b)+"Z"+"I".repeat(m-1))),loc="A".repeat(n),a=solve(g,n,bs,p,loc,"A",["A"],prices,"syndrome"),z=solve(scramble(g,rng,"random"),n,bs.slice().reverse(),p,loc,"A",["A"],prices,"syndrome");assert(!a.blocked&&!z.blocked&&a.sRank===z.sRank&&a.jRank===z.jRank&&a.dual0===z.dual0&&a.conditionalCalls===z.conditionalCalls&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates));tests.gaugeChecks++}
  for(let n of [24,32]){let gs=graphCode(n,"random",rng,[n>>1]),p=fromWord(0,"Z"+"I".repeat(n-1)),a=solve(gs,n,range(n).map(bit),p,"A".repeat(n),"A",["A"],prices,"auto",false,{state:4,join:6,dual:4});assert(a.blocked==="INTRINSIC_CAP");negative.push({kind:"dense-random",n,...a})}
  return {schema:"tgb32-v1",tests,small,scale,negative,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB32_RECEIPT_VERIFIED");}else process.stdout.write(result);
