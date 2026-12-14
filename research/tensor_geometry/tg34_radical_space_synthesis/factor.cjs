"use strict";
function campaign(parentSource){
  const anchor=parentSource.indexOf("  let rng=seed(20261214),tests=");
  if(anchor<0)throw Error("decoder anchor");
  const Q=new Function(parentSource.slice(0,anchor)+"  return {assert,bit,range,pop,mod,phase,unit,mul,same,lab,word,fromWord,restrict,seed,basis,kernel,reducer,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute};\n}\nreturn campaign();")();
  const {assert,bit,range,pop,mod,phase,unit,mul,same,lab,word,fromWord,restrict,seed,basis,kernel,reducer,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute}=Q;
  const rng=seed(20261220),prices=[1,1,1,0,1],tests={signedRows:0,rootCosts:0,bruteCases:0,parentCases:0,partitionChecks:0,componentInvariance:0,componentOraclePartitions:0,predictionChecks:0,scaleCases:0,capStops:0,oddStates:0,cacheChecks:0,cosetTransportChecks:0,oddTransportChecks:0,allLocalChecks:0,gaugeCacheChecks:0,fallbackChecks:0,cutAdditivityChecks:0};
  const count=d=>1n<<BigInt(d);
  function* masks(bs){assert(bs.length<=20,"ENUMERATION_CAP");for(let i=0;i<2**bs.length;i++){let q=0n;for(let j=0;j<bs.length;j++)if((i>>>j)&1)q^=bs[j];yield q}}
  function validate(gs,n){let all=bit(n)-1n,cols=gs.map(g=>lab(g,n));assert(basis(cols).length===gs.length,"dependent stabilizers");
    for(let i=0;i<gs.length;i++){let g=gs[i];assert(g.x>=0n&&g.z>=0n&&(g.x|g.z)<=all&&phase(g)%2===0);for(let j=0;j<i;j++)assert((pop(g.x&gs[j].z)+pop(g.z&gs[j].x))%2===0,"noncommuting stabilizers")}
    return cols
  }
  function rref(cols,order){let a=cols.slice(),j=0;for(let c of order){let i=j;while(i<a.length&&!(a[i]&bit(c)))i++;if(i===a.length)continue;[a[i],a[j]]=[a[j],a[i]];for(let l=0;l<a.length;l++)if(l!==j&&(a[l]&bit(c)))a[l]^=a[j];j++;if(j===a.length)break}assert(j===a.length);return a}
  function components(rows,n){let d=range(n);function find(i){while(i!==d[i]){d[i]=d[d[i]];i=d[i]}return i}
    const all=bit(n)-1n;for(let r of rows){let s=(r&all)|(r>>BigInt(n));if(!s)continue;let a=(s&-s).toString(2).length-1;s^=bit(a);while(s){let b=s&-s,i=b.toString(2).length-1;d[find(i)]=find(a);s^=b}}
    let blocks=new Map();for(let i=0;i<n;i++){let j=find(i);blocks.set(j,(blocks.get(j)??0n)|bit(i))}return [...blocks.values()].sort((a,b)=>a<b?-1:1)
  }
  function partitionModel(cols,n,blocks){
    const k=cols.length,all=bit(n)-1n;let seen=0n,parts=[];
    for(let A of blocks){assert(A>0n&&!(A&seen)&&!(A&~all),"partition");seen|=A;let B=all^A,mask=B|(B<<BigInt(n));let bs=kernel(cols.map(v=>v&mask));parts.push({A,bs,d:bs.length})}
    assert(seen===all,"partition coverage");let inside=parts.flatMap(x=>x.bs),red=reducer(inside);assert(red.p.size===inside.length);let ex=range(k).filter(i=>!red.p.has(i)).map(bit),r=ex.length;assert(r+inside.length===k&&basis(inside.concat(ex)).length===k,"complement");
    for(let x of parts){let mask=x.A|(x.A<<BigInt(n));x.rawRank=basis(ex.map(a=>cols[a.toString(2).length-1]&mask)).length;x.rank=basis(cols.map(v=>v&mask)).length-x.d;assert(x.rank===k-x.d-kernel(cols.map(v=>v&mask)).length&&x.rank>=0&&x.rank<=x.rawRank&&x.rawRank<=r)}
    let candidates=parts.reduce((s,x)=>s+count(x.d+x.rank),0n),folds=BigInt(parts.length)*count(r);
    tests.partitionChecks++;return {parts,ex,r,candidates,rawCandidates:parts.reduce((s,x)=>s+count(x.d+x.rawRank),0n),folds,estimate:candidates+folds}
  }
  function choose(cols,n){
    let x=range(n),z=x.map(i=>i+n),orders=[x.concat(z),z.concat(x),x.flatMap(i=>[i,n+i])],candidates=[],seen=new Set();
    function add(blocks,name){let key=blocks.map(String).join(",");if(seen.has(key))return;seen.add(key);let p=partitionModel(cols,n,blocks);candidates.push({...p,name})}
    add([bit(n)-1n],"one-block");let base=null;
    for(let i=0;i<orders.length;i++){let rows=rref(cols,orders[i]),p=components(rows,n);if(!base)base=p;else assert(p.join(",")===base.join(","),"canonical factors");add(p,"direct-components");
      let all=bit(n)-1n,weight=r=>pop((r&all)|(r>>BigInt(n))),top=range(rows.length).sort((a,b)=>weight(rows[b])-weight(rows[a])||a-b).slice(0,6);
      for(let j of top)add(components(rows.filter((_,k)=>k!==j),n),"delete-one-rref-"+i);
      for(let k=2;k<=Math.min(4,top.length);k++){let drop=new Set(top.slice(0,k));add(components(rows.filter((_,j)=>!drop.has(j)),n),"delete-top-"+k+"-rref-"+i)}
    }
    let best=candidates.sort((a,b)=>a.estimate<b.estimate?-1:a.estimate>b.estimate?1:a.r-b.r||a.parts.length-b.parts.length)[0];
    return {best,base,candidatePartitions:candidates.length}
  }
  function product(gs,a){let g=unit();while(a){let x=a&-a;g=mul(g,gs[x.toString(2).length-1]);a^=x}return g}
  // Canonical quotient-label reduction tagged by original stabilizer masks.
  function labelReducer(gs,n,bs){
    let piv=new Map();for(let m of bs){let v=lab(product(gs,m),n),a=m;
      while(v){let i=v.toString(2).length-1;if(!piv.has(i)){piv.set(i,[v,a]);break}let [b,c]=piv.get(i);v^=b;a^=c}assert(v,"dependent local label")
    }
    let rows=[...piv].sort((a,b)=>b[0]-a[0]).map(([i,[v,a]])=>[bit(i),v,a]);
    return v=>{let s=0n;for(let [b,l,a] of rows)if(v&b){v^=l;s^=a}return [v,s]}
  }
  function keep(row,k,c,a){let old=row.get(k);if(!old||c<old.c||(c===old.c&&a<old.a))row.set(k,{c,a})}
  const keyOf=g=>2*phase(g)+Number(Boolean(g.x|g.z));
  function truthRow(gs,n,p,allowed,price){let row=new Map();for(let a of masks(range(gs.length).map(bit))){let g=mul(p,product(gs,a)),c=localCost(g,n,allowed,price);if(c!==null)keep(row,keyOf(g),c,a)}return row}
  function factor(gs,n,p,loc,site,sites,price,partition=null,opts={}){
    let cols=validate(gs,n),all=bit(n)-1n;assert(phase(p)%2===0&&p.x>=0n&&p.z>=0n&&(p.x|p.z)<=all&&loc.length===n&&sites.includes(site)&&[...loc].every(s=>sites.includes(s))&&price.length===5&&price.every(x=>Number.isSafeInteger(x)&&x>=0));
    assert(Number.isSafeInteger(score([6*n+1,n*(10*n+8)+7,10*n+8,0,15],price)),"unsafe price");
    let allowed=range(n).reduce((a,i)=>loc[i]===site?a|bit(i):a,0n),chosen=choose(cols,n),model=partition?{...partitionModel(cols,n,partition),name:"supplied"}:chosen.best,{parts,ex,r}=model;
    let meta={method:model.name,components:chosen.base.length,blocks:parts.length,couplingRank:r,maxLocalRank:Math.max(...parts.map(x=>x.d)),maxProjectedRank:Math.max(...parts.map(x=>x.rank)),predictedCandidates:model.candidates.toString(),rawLabelCandidates:model.rawCandidates.toString(),predictedFolds:model.folds.toString(),candidatePartitions:chosen.candidatePartitions,blockDimensions:parts.map(x=>({size:pop(x.A),local:x.d,projection:x.rank,rawProjection:x.rawRank}))};
    if(r>(opts.rankCap??12)||meta.maxLocalRank>(opts.localCap??14)||model.estimate>BigInt(opts.workCap??1000000)){tests.capStops++;return {blocked:"FACTOR_CONTRACTION_CAP",...meta}}
    let caches=parts.map(()=>new Map()),locals=parts.map(x=>[...masks(x.bs)].map(a=>({a,g:product(gs,a)}))),row=new Map(),evaluations=0,folds=0,slotPairs=0,hits=0,misses=0,oddLocal=0,peakCached=0,transportPhases=[0,0,0,0],reducers=parts.map(B=>labelReducer(gs,n,B.bs));
    for(let a of masks(ex)){
      let target=mul(p,product(gs,a)),agg=new Map([[0,{c:0,a:0n}]]);
      for(let i=0;i<parts.length;i++){
        let B=parts[i],D=restrict(target,B.A),[normal,shiftMask]=reducers[i](lab(D,n)),R=restrict({x:normal&all,z:normal>>BigInt(n)},B.A),lift=mul(R,product(gs,shiftMask));
        assert(lift.x===D.x&&lift.z===D.z,"coset representative labels");
        let shift=mod(D.r-lift.r),key=normal.toString(),local=caches[i].get(key);
        transportPhases[shift]++;tests.cosetTransportChecks++;if(shift%2)tests.oddTransportChecks++;
        if(local){hits++}else{
          misses++;local=new Map();for(let {a:b,g} of locals[i]){
            let w=mul(R,g);evaluations++;assert(!((w.x|w.z)&~B.A));let c=localCost(w,n,allowed,price);
            if(c!==null)keep(local,keyOf(w),c,b)
          }
          for(let k of local.keys())if((k>>1)%2)oddLocal++;
          caches[i].set(key,local);peakCached++;
        }
        let next=new Map();folds++;
        for(let [l,u] of agg)for(let [j,v] of local){slotPairs++;let k=2*mod((l>>1)+(j>>1)+shift)+((l|j)&1);keep(next,k,u.c+v.c,u.a^v.a^shiftMask)}
        agg=next;
      }
      for(let [k,v] of agg)keep(row,2*mod((k>>1)+phase(target))+(k&1),v.c,v.a^a)
    }
    assert(BigInt(evaluations)===model.candidates&&BigInt(folds)===model.folds,"exact work prediction");tests.predictionChecks++;
    assert(caches.every((c,i)=>BigInt(c.size)===count(parts[i].rank)),"cache cardinalities");tests.cacheChecks++;
    let best=null;for(let [k,v] of row){let g=mul(p,product(gs,v.a));assert(keyOf(g)===k&&localCost(g,n,allowed,price)===v.c,"signed witness");tests.signedRows++;if((k>>1)%2){tests.oddStates++;continue}let vec=ledger(g,n,site,sites),c=score(vec,price);assert(c===v.c+offset(k>>1,k&1,n,site,sites,price),"root ledger");if(!best||c<best.cost)best={cost:c,word:word(g,n),coefficients:v.a.toString(16),ledger:vec}}
    if(opts.oracle){let truth=truthRow(gs,n,p,allowed,price);assert(row.size===truth.size&&[...truth].every(([k,v])=>row.get(k)?.c===v.c),"full signed aggregate oracle");tests.bruteCases++}
    return {...meta,evaluations,folds,slotPairs,hits,misses,peakCached,oddLocal,transportPhases,rootStates:[...row].sort((a,b)=>a[0]-b[0]).map(([k,v])=>[k,v.c]),best}
  }
  // Direct-product labels at every wire cut of the original tree.
  // Check on explicit parent prepare data, including high-width crossed cuts,
  // without enumerating the product rows.
  function cutAdditivity(gs,n,T,blocks){
    let full=prepare(gs,n,T),cols=gs.map(g=>lab(g,n)),all=bit(n)-1n,ps=partitionModel(cols,n,blocks);assert(ps.r===0);
    let blockCols=ps.parts.map(B=>B.bs.map(a=>lab(product(gs,a),n)));
    function dim(cs,A){let B=all^A,m=B|(B<<BigInt(n));return kernel(cs.map(v=>v&m)).length}
    for(let v of full.nodes){let w=0,t=0;for(let cs of blockCols){let k=cs.length,A=v.A,O=all^A;w+=k-dim(cs,A)-dim(cs,O);t+=v.L?k-dim(cs,v.L.A)-dim(cs,v.R.A)-dim(cs,O):k-dim(cs,O)}
      assert(w===v.qb.length&&t===v.qb.length+(v.L?v.delta.length:v.ka.length),"cut additivity");tests.cutAdditivityChecks++
    }
  }
  function stats(pre){let W=0n,S=0n,localFloor=1n,tmax=0,wmax=0;for(let v of pre.nodes){let w=v.qb.length,t=w+(v.L?v.delta.length:v.ka.length);W+=count(t);S+=count(w);tmax=Math.max(tmax,t);wmax=Math.max(wmax,w);if(v.L){let l=v.L.qb.length,r=v.R.qb.length;let m=count(t-Math.max(l,r))+2n;if(m>localFloor)localFloor=m}}return {tupleWork:W.toString(),chargedTasks:(2n*W-S).toString(),stateWidth:wmax,joinExponent:tmax,oneShotLower:localFloor.toString()}}
  function allPartitions(n){let out=[];function rec(i,bs){if(i===n){out.push(bs.slice());return}for(let j=0;j<bs.length;j++){let b=bs[j];bs[j]|=bit(i);rec(i+1,bs);bs[j]=b}bs.push(bit(i));rec(i+1,bs);bs.pop()}rec(0,[]);return out}
  const small=[],scale=[],negative=[];
  for(let n=1;n<=7;n++)for(let j=0;j<12;j++){
    let gs=graphCode(n,["path","random","complete","empty"][j%4],rng,range(n).filter(()=>rng()%3===0)),H=BigInt(rng())&(bit(n)-1n),S=BigInt(rng())&(bit(n)-1n);gs=gs.map(g=>localCliff(g,H,S));let scrambled=scramble(gs,rng,"random"),cols=validate(gs,n),xs=range(n),base=components(rref(cols,xs.concat(xs.map(x=>x+n))),n);
    let other=components(rref(validate(scrambled,n),xs.concat(xs.map(x=>x+n))),n);assert(base.join(",")===other.join(","));tests.componentInvariance++;
    if(n<=5){for(let bs of allPartitions(n)){let m=partitionModel(cols,n,bs);if(m.r===0)assert(base.every(A=>bs.some(B=>!(A&~B))),"finest direct partition");tests.componentOraclePartitions++}}
    let p=fromWord(2*(rng()%2),range(n).map(()=> "IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),price=range(5).map(()=>rng()%4),part=[0n,0n,0n];for(let i=0;i<n;i++)part[rng()%3]|=bit(i);part=part.filter(Boolean);
    let a=factor(gs,n,p,loc,"A",["A","B"],price,null,{oracle:true}),b=factor(scrambled,n,p,loc,"A",["A","B"],price,part,{oracle:true}),d=decoder(prepare(gs,n,tree(range(n))),p,loc,"A",["A","B"],price,{stateCap:16,joinCap:16});
    assert(!a.blocked&&!b.blocked&&!d.blocked&&JSON.stringify(a.rootStates)===JSON.stringify(b.rootStates)&&(a.best?.cost??null)===(d.best?.cost??null));tests.rootCosts+=2;tests.parentCases++;
    small.push({n,j,components:a.components,coupling:a.couplingRank,randomPartitionCoupling:b.couplingRank,rootStates:a.rootStates,cost:a.best?.cost??null})
  }
  function bell(b){let n=2*b;return range(n).map(i=>({x:bit(i),z:bit((i+b)%n),r:2*Number(i%3===0)}))}
  function coupled(b,r){let gs=range(b).map(i=>({x:0n,z:bit(i)|bit(i+b),r:2*Number(i%3===0)}));for(let j=0;j<r;j++){let x=0n;for(let i=0;i<b;i++){let type=r===1?1:(i%((1<<r)-1))+1;if(type&(1<<j))x|=bit(i)|bit(i+b)}gs.push({x,z:0n,r:2*(j%2)})}return gs}
  function plant(gs,n,b){let q=fromWord(0,"Z".repeat(b)+"I".repeat(b));let ids=range(gs.length).filter(i=>i%3!==1),bad=ids.filter(i=>(pop(q.x&gs[i].z)+pop(q.z&gs[i].x))%2);if(bad.length%2)ids=ids.filter(i=>i!==bad.at(-1));let p=q;for(let i of ids)p=mul(p,gs[i]);assert(phase(p)%2===0,"Hermitian planted target");return {p,q}}
  function large(kind,b,r=0){
    let n=2*b,gs=kind==="bell"?bell(b):coupled(b,r),{p,q}=plant(gs,n,b),scrambled=scramble(gs,rng,"star"),blocks=range(b).map(i=>bit(i)|bit(i+b)),loc="A".repeat(b)+"B".repeat(b),bad=tree(range(n)),good=tree(range(b));function expand(t){return Number.isInteger(t)?[t,t+b]:t.map(expand)}
    let reference=score(ledger(q,n,"A",["A","B"]),prices),a=factor(scrambled,n,p,loc,"A",["A","B"],prices),c=factor(scrambled,n,p,loc,"A",["A","B"],prices,blocks);assert(!c.blocked&&c.best?.cost===reference&&c.couplingRank===r);
    if(kind==="bell"||r===1){assert(!a.blocked&&a.best?.cost===reference&&a.couplingRank===r);assert(a.components===(r===0?b:1))}
    if(!a.blocked)assert(a.best?.cost===reference);
    let old=stats(prepare(scrambled,n,bad)),paired=stats(prepare(scrambled,n,expand(good)));if(kind==='bell'&&n<=32)cutAdditivity(scrambled,n,bad,blocks);
    if(n<=12){let d=decoder(prepare(scrambled,n,bad),p,loc,"A",["A","B"],prices,{stateCap:16,joinCap:16});assert(!d.blocked&&d.best?.cost===reference);tests.parentCases++}
    tests.scaleCases++;return {kind,n,k:gs.length,reference,crossed:old,paired,auto:a,supplied:c}
  }
  for(let b of [4,8,16,32,64,128])scale.push(large("bell",b));
  for(let b of [8,16,32,64,128])scale.push(large("coupled",b,1));
  for(let r of [2,3])for(let b of [16,64])scale.push(large("coupled",b,r));
  const allLocal=[];
  for(let [kind,b,r] of [["bell",32,0],["bell",128,0],["coupled",32,1],["coupled",128,1],["coupled",64,3]]){
    let n=2*b,gs=kind==="bell"?bell(b):coupled(b,r),{p,q}=plant(gs,n,b),blocks=range(b).map(i=>bit(i)|bit(i+b)),loc="A".repeat(n);
    let a=factor(gs,n,p,loc,"A",["A"],prices,blocks),z=factor(scramble(gs,rng,"star"),n,p,loc,"A",["A"],prices,blocks);
    let expected=score(ledger(q,n,"A",["A"]),prices);
    assert(!a.blocked&&!z.blocked&&a.best?.cost===expected&&z.best?.cost===expected&&a.evaluations===z.evaluations&&a.folds===z.folds&&JSON.stringify(a.rootStates)===JSON.stringify(z.rootStates),"all-local gauge");
    tests.allLocalChecks+=2;tests.gaugeCacheChecks++;
    // Multiple feasible states and nontrivial support: no site-projection shortcut.
    assert(a.rootStates.length>=2&&a.best.word[1].split("I").length-1===n-b);
    allLocal.push({kind,n,r,reference:expected,rootStates:a.rootStates,evaluations:a.evaluations,folds:a.folds,slotPairs:a.slotPairs,cache:a.peakCached,transportPhases:a.transportPhases,raw:a.rawLabelCandidates,scrambledRaw:z.rawLabelCandidates,scrambledSlotPairs:z.slotPairs})
  }
  // Generic connected negative controls: a low-rank deletion heuristic is
  // not a general solver for large connected codes.
  for(let [n,kind] of [[32,"path"],[32,"random"],[64,"random"]]){
    let gs=graphCode(n,kind,rng,[n>>1]),p=fromWord(0,"I".repeat(n>>1)+"Z"+"I".repeat(n-(n>>1)-1)),a=factor(gs,n,p,"A".repeat(n),"A",["A"],prices);
    if(!a.blocked)assert(a.best?.cost===7*n+15);let fallback=null;if(kind==='path'){let d=decoder(prepare(gs,n,tree(range(n))),p,'A'.repeat(n),'A',['A'],prices);assert(!d.blocked&&d.best?.cost===7*n+15);fallback={cost:d.best.cost,tupleWork:d.joinTuples+d.leafTuples};tests.fallbackChecks++}negative.push({n,kind,result:a,fallback})
  }
  // Explicit phase/identity regression, including target anticommuting
  // with stabilizer and cancellation of odd block phases across blocks.
  const cases=[["XZ",["ZZ"],"AB",null],["-ZI",["-ZZ"],"AA",41],["-Z",["-Z"],"A",0],["Y",[],"A",43],["-I",[],"A",25],["XX",["Z I".replace(" ",""),"IZ"],"AA",null]];
  let controls=[];for(let [p,gs,loc,want] of cases){let parse=x=>fromWord(x.startsWith("-")?2:0,x.replace("-","")),g=gs.map(parse),n=loc.length,a=factor(g,n,parse(p),loc,"A",["A","B"],prices,null,{oracle:true});let d=decoder(prepare(g,n,tree(range(n))),parse(p),loc,"A",["A","B"],prices);assert((a.best?.cost??null)===(d.best?.cost??null));tests.parentCases++;controls.push({p,gs,loc,cost:a.best?.cost??null,rootStates:a.rootStates})}
  return {schema:"tgb30-v1",tests,small,scale,allLocal,negative,controls,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB30_RECEIPT_VERIFIED");}else process.stdout.write(result);
