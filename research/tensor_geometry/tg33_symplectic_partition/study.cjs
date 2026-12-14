"use strict";
function campaign(decSource,factorSource,hybridSource,intrinsicSource){
  const da=decSource.indexOf("  let rng=seed(20261214),tests="),ia=intrinsicSource.indexOf("  let small=[],scale=[],negative=[];");
  if(da<0||ia<0)throw Error("source anchors");
  const Q=new Function(decSource.slice(0,da)+"  return {assert,bit,range,pop,mod,phase,unit,mul,lab,word,fromWord,restrict,seed,basis,kernel,reducer,tree,graphCode,scramble,localCliff,prepare,ledger,score,localCost,offset,decoder,brute};\n}\nreturn campaign();")();
  const I=new Function(intrinsicSource.slice(0,ia)+"  return {ctx,solve};\n}\nreturn campaign(arguments[0],arguments[1],arguments[2]);")(decSource,factorSource,hybridSource);
  const {assert,bit,range,pop,phase,unit,mul,lab,word,fromWord,seed,basis,kernel,tree,graphCode,scramble,localCliff,prepare,ledger,score,decoder}=Q;
  const rng=seed(20261214),prices=[1,1,1,0,1],tests={profiles:0,rankOracles:0,mergeChecks:0,exactSearches:0,exhaustivePartitions:0,branchPrunes:0,exactMatches:0,parentProfiles:0,fullRootOracles:0,gaugeChecks:0,largeRuns:0,portfolioRuns:0,nonmonotone:0,lowerChecks:0,mixedExactMatches:0,mixedSearches:0,mixedPrunes:0,mixedMenuChecks:0,mixedPortfolioRuns:0,mixedRootOracles:0,referenceRuns:0,mediumExactChecks:0};
  const pow=d=>1n<<BigInt(d),sum=a=>a.reduce((z,x)=>z+x,0n);
  function ids(x){let a=[];while(x){let b=x&-x;a.push(b.toString(2).length-1);x^=b}return a}
  function add(p,v){while(v){let i=v.toString(2).length-1;if(!p.has(i)){p.set(i,v);return}v^=p.get(i)}}
  function rb(vs){let p=new Map();for(let v of vs)add(p,v);return p}
  function canonical(gs,n){let a=gs.map(g=>lab(g,n)),j=0;for(let c=0;c<2*n;c++){let i=j;while(i<a.length&&!(a[i]&bit(c)))i++;if(i===a.length)continue;[a[i],a[j]]=[a[j],a[i]];for(let l=0;l<a.length;l++)if(l!==j&&(a[l]&bit(c)))a[l]^=a[j];if(++j===a.length)break}assert(j===a.length);return a}
  const cmpBig=(a,b)=>a<b?-1:a>b?1:0;
  const sortBlocks=bs=>bs.slice().sort(cmpBig),keyOf=bs=>sortBlocks(bs).join(",");
  function partitions(n){let a=[];function visit(i,bs){if(i===n){a.push(bs.slice());return}for(let j=0;j<bs.length;j++){bs[j]|=bit(i);visit(i+1,bs);bs[j]^=bit(i)}bs.push(bit(i));visit(i+1,bs);bs.pop()}visit(0,[]);return a}
  function model(gs,n){
    const k=gs.length,all=bit(n)-1n,rows=canonical(gs,n),cols=range(2*n).map(i=>rows.reduce((v,g,j)=>g&bit(i)?v|bit(j):v,0n));
    const atom=range(n).map(i=>{let x=cols[i],z=cols[n+i];return range(k).map(j=>((x&bit(j))?z:0n)^((z&bit(j))?x:0n))});
    assert(range(k).every(j=>atom.reduce((v,a)=>v^a[j],0n)===0n),"global isotropy");
    let projections=new Map([[0n,[]]]),blocks=new Map(),forms=new Map([[0n,range(k).map(()=>0n)]]);
    function proj(A){let p=projections.get(A);if(p)return p;let m=new Map();for(let i of ids(A)){add(m,cols[i]);add(m,cols[i+n])}p=[...m.values()];projections.set(A,p);return p}
    function form(A){let f=forms.get(A);if(f)return f;f=range(k).map(()=>0n);for(let i of ids(A))for(let j=0;j<k;j++)f[j]^=atom[i][j];forms.set(A,f);return f}
    function block(A){if(blocks.has(A))return blocks.get(A);assert(A&&!(A&~all));let v=proj(A),f=form(A),w=[...rb(f).values()],d=k-proj(all^A).length;assert(w.length%2===0&&d>=0&&d<=v.length);let z={A,p:v.length,d,v,w,half:w.length/2,E:pow(v.length)};blocks.set(A,z);return z}
    function profile(P){let seen=0n,ps=P.map(block),J=new Map(),e=0n,d=0,p=0,s=0;for(let B of ps){assert(!(B.A&seen));seen|=B.A;e+=B.E;d+=B.d;p+=B.p;s+=B.half;for(let v of B.w)add(J,v)}assert(seen===all);
      let j=J.size,r=k-d,q=p-k,dimK=k-j,rad=0,f=0n,rho=[],rho0=[];
      for(let B of ps){let V=new Map(J);for(let v of B.v)add(V,v);let z=V.size-j-B.d;assert(z>=0&&z<=B.p-B.d);rho.push(B.p-B.d);rho0.push(z);rad+=z;f+=pow(z)}
      let q0=rad-(r-j),ex=j+q0,A=pow(ex)*f,L=pow(j)*f;
      assert(0<=j&&j<=s&&s<=q&&q0>=0&&ex<=q-2*s+2*j&&ex<=q);
      tests.profiles++;return {r,q,s,j,q0,ex,rho,rho0,E:e,A,L,cost:e+A,maxLocal:Math.max(...ps.map(B=>B.d)),maxProjection:Math.max(...ps.map(B=>B.p)),maxRho:Math.max(...rho),blocks:P.length}
    }
    function oracle(P){let a=profile(P),J=rb(P.flatMap(B=>form(B))),signatures=range(k).map(i=>[...J.values()].reduce((v,r,j)=>r&bit(i)?v|bit(j):v,0n)),K=kernel(signatures);
      assert(K.length===k-a.j);for(let [i,B] of P.entries()){let f=block(B),m=rb(f.v.map(v=>K.reduce((x,c,j)=>pop(v&c)%2?x|bit(j):x,0n)));assert(m.size-f.d===a.rho0[i]);tests.rankOracles++}
      return a
    }
    function lower(){let best=null;
      for(let b=1;b<=n;b++){let u=Math.floor(k/b),v=k%b,z=BigInt(b-v)*pow(u)+BigInt(v)*pow(u+1)+BigInt(b);if(best===null||z<best)best=z}
      return best
    }
    // A fixed, target-independent leaf menu. All counts are exact
    // for its chosen representation, with syndrome state counts as
    // an upper proxy before slot constants. No parent planner is timed.
    let menus=new Map();
    function menu(B){
      if(menus.has(B))return menus.get(B);
      let b=block(B),w=ids(B),d=b.d,opts=[{method:"enum",work:pow(d)}],dim=A=>k-proj(all^A).length;
      function treeCost(T){if(Number.isInteger(T)){let A=bit(T);return [A,pow(d-dim(B^A))]}
        let [L,a]=treeCost(T[0]),[R,c]=treeCost(T[1]),A=L|R,t=d-dim(L)-dim(R)-dim(B^A);
        assert(t>=0);return [A,a+c+pow(t)]}
      let comb=w.slice(1).reduce((a,b)=>[a,b],w[0]);opts.push({method:"tree-comb",work:treeCost(comb)[1]},{method:"tree-balanced",work:treeCost(tree(w))[1]});
      let p=rb(proj(all^B)),rank=p.size;for(let i of w)add(p,cols[i]);
      if(p.size===rank)opts.push({method:"dual-Z",work:BigInt(w.length)*pow(w.length-d)});
      opts.sort((a,b)=>cmpBig(a.work,b.work));let best={...opts[0],cost:opts[0].work*pow(b.p-d)};assert(best.cost<=b.E);menus.set(B,best);tests.mixedMenuChecks++;return best;
    }
    function mixed(P,v=null){v=v??profile(P);let leaf=sum(P.map(B=>menu(B).cost)),cost=leaf+v.A;assert(cost<=v.cost);return {...v,enumCost:v.cost,E:leaf,cost,leafMethods:P.reduce((a,B)=>(a[menu(B).method]=(a[menu(B).method]??0)+1,a),{})}}
    function exact(initial,mixedMode=false){assert(n<=10,"EXACT_PARTITION_CAP");let best=initial,visits=0,prunes=0,leaves=0,subMemo=new Map([[0n,0n]]);
      // Independent additive relaxation for the unassigned wires.
      function minE(A){if(subMemo.has(A))return subMemo.get(A);let low=A&-A,v=null;for(let B=A;B;B=(B-1n)&A)if(B&low){let e=(mixedMode?menu(B).cost:block(B).E)+minE(A^B);if(v===null||e<v)v=e}subMemo.set(A,v);return v}
      function search(R,P,fixedE,J){
        visits++;if(!R){leaves++;P=sortBlocks(P);let x=mixedMode?mixed(P):profile(P);if(x.cost<best.cost)best={...x,P:sortBlocks(P),method:"exact"};return}
        // The final common pairing-row space contains the span of every
        // finished block plus the pairing of the remaining union.
        let lowerJ=new Map(J);for(let v of block(R).w)add(lowerJ,v);
        let bound=fixedE+minE(R)+pow(lowerJ.size)*BigInt(P.length+1);
        if(bound>=best.cost){prunes++;return}
        let low=R&-R,cands=[];for(let B=R;B;B=(B-1n)&R)if(B&low)cands.push(B);
        cands.sort((a,b)=>cmpBig((mixedMode?menu(a).cost:block(a).E)+minE(R^a),(mixedMode?menu(b).cost:block(b).E)+minE(R^b))||cmpBig(a,b));
        for(let B of cands){let Z=new Map(J);for(let v of block(B).w)add(Z,v);search(R^B,P.concat(B),fixedE+(mixedMode?menu(B).cost:block(B).E),Z)}
      }
      search(all,[],0n,new Map());if(mixedMode){tests.mixedSearches++;tests.mixedPrunes+=prunes}else{tests.exactSearches++;tests.branchPrunes+=prunes}return {...best,visits,prunes,leaves,relaxation:minE(all)}
    }
    function supportComponents(xs){let d=range(n);function find(i){while(i!==d[i]){d[i]=d[d[i]];i=d[i]}return i}
      for(let v of xs){let a=ids((v&all)|(v>>BigInt(n)));if(a.length)for(let i of a.slice(1))d[find(i)]=find(a[0])}
      let p=new Map();for(let i=0;i<n;i++){let a=find(i);p.set(a,(p.get(a)??0n)|bit(i))}return sortBlocks([...p.values()])
    }
    function chunk(order,w){let a=[];for(let i=0;i<order.length;i+=w)a.push(order.slice(i,i+w).reduce((z,j)=>z|bit(j),0n));return a}
    function proposals(){
      let out=[],seen=new Set();function put(P,method){P=sortBlocks(P);let key=keyOf(P);if(seen.has(key))return;seen.add(key);out.push({...profile(P),P,method})}
      put(range(n).map(bit),"singletons");put([all],"whole");
      for(let w of [2,4,8,16])if(w<n)put(chunk(range(n),w),"index-"+w);
      put(supportComponents(rows),"direct");
      for(let w of [1,2,3,4,6,8])put(supportComponents(rows.filter(v=>pop((v&all)|(v>>BigInt(n)))<=w)),"support-"+w);
      // Pair equal nonzero local alternating forms; retaining larger
      // groups as singleton wires protects the low-radical alternative.
      let classes=new Map();for(let i=0;i<n;i++){let key=atom[i].join(",");if(!classes.has(key))classes.set(key,[]);classes.get(key).push(i)}
      for(let mode of ["pair-size-two","pair-all","whole-class"]){
        let P=[];for(let group of classes.values()){
          if(!atom[group[0]].some(Boolean)||(mode==="pair-size-two"&&group.length!==2))P.push(...group.map(bit));
          else if(mode==="whole-class")P.push(group.reduce((v,i)=>v|bit(i),0n));
          else P.push(...chunk(group,2))
        }put(P,"form-"+mode)
      }
      // A basis-free projection-space overlap ordering. Each edge's
      // score is dim(V_i intersection V_j); test a greedy matching.
      let single=range(n).map(i=>block(bit(i))),edges=[];
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let z=rb(single[i].v.concat(single[j].v)).size,over=single[i].p+single[j].p-z;if(over)edges.push({i,j,over,cancel:atom[i].every((x,k)=>x===atom[j][k])})}
      edges.sort((a,b)=>Number(b.cancel)-Number(a.cancel)||b.over-a.over||a.i-b.i||a.j-b.j);
      let used=new Set(),match=[];for(let {i,j} of edges)if(!used.has(i)&&!used.has(j)){used.add(i);used.add(j);match.push(bit(i)|bit(j))}
      put(match.concat(range(n).filter(i=>!used.has(i)).map(bit)),"projection-matching");
      // Bounded exact-score agglomeration of the best candidate.
      out.sort((a,b)=>cmpBig(a.cost,b.cost)||a.blocks-b.blocks);
      if(n<=14){let cur=out[0];for(let pass=0;pass<3;pass++){
        let best=cur;for(let i=0;i<cur.P.length;i++)for(let j=i+1;j<cur.P.length;j++){
          let P=cur.P.filter((_,l)=>l!==i&&l!==j).concat(cur.P[i]|cur.P[j]),v=profile(P);if(v.cost<best.cost)best={...v,P:sortBlocks(P),method:"greedy-merge"}
        }if(best===cur)break;cur=best;put(cur.P,cur.method)
      }}
      out.sort((a,b)=>cmpBig(a.cost,b.cost)||a.blocks-b.blocks);return out
    }
    return {n,k,all,profile,oracle,lower,exact,proposals,block,form,mixed,menu}
  }
  function compact(v){return {method:v.method,blocks:v.blocks,r:v.r,q:v.q,s:v.s,j:v.j,q0:v.q0,ex:v.ex,E:String(v.E),A:String(v.A),L:String(v.L),cost:String(v.cost),maxLocal:v.maxLocal,maxProjection:v.maxProjection,maxRho:v.maxRho,leafMethods:v.leafMethods,enumCost:v.enumCost===undefined?undefined:String(v.enumCost),partition:v.P?.map(x=>x.toString(16))}}
  function auditParent(gs,n,P,p,loc,site,sites,price,v,mode="syndrome",oracle=false){
    let a=I.solve(gs,n,P,p,loc,site,sites,price,mode,oracle,{dual:12,state:10,join:12,work:2000000});
    assert(!a.blocked,"parent solver "+JSON.stringify(a));
    assert(a.r===v.r&&a.dual===v.q&&a.sRank===v.s&&a.jRank===v.j&&a.dual0===v.q0&&a.localRanks.join(",")===v.rho.join(",")&&a.syndromeEstimate===String(v.A)&&a.conditionalCalls===String(v.L),"rank profile parent");
    if(a.selected==="syndrome"){assert(BigInt(a.stats.localCalls)===v.L&&BigInt(a.stats.syndromeAssignments)<=v.A);}
    tests.parentProfiles++;if(oracle)tests.fullRootOracles++;
    return {selected:a.selected,cost:a.best?.cost??null,rootStates:a.rootStates,stats:a.stats,leafStats:a.leafStats,leafKinds:a.leafKinds,portfolio:a.portfolio??null,wholePlan:a.wholePlan?{kind:a.wholePlan.kind,estimate:a.wholePlan.estimate}:null,tree:a.tree};
  }
  function permute(gs,perm){let p=x=>ids(x).reduce((a,i)=>a|bit(perm[i]),0n);return {gs:gs.map(g=>({x:p(g.x),z:p(g.z),r:g.r})),mask:p,pauli:g=>({x:p(g.x),z:p(g.z),r:g.r})}}
  function plant(gs,p){let sel=range(gs.length).filter(i=>i%3!==1),bad=sel.filter(i=>(pop(p.x&gs[i].z)+pop(p.z&gs[i].x))%2);if(bad.length%2)sel=sel.filter(i=>i!==bad.at(-1));for(let i of sel)p=mul(p,gs[i]);assert(phase(p)%2===0);return p}
  let small=[],large=[],negative=[];
  for(let n=2;n<=8;n++)for(let j=0;j<6;j++){
    let gs=graphCode(n,["path","random","complete","empty"][j%4],rng,range(n).filter(()=>rng()%4===0)),h=BigInt(rng())&(bit(n)-1n),s=BigInt(rng())&(bit(n)-1n);gs=gs.map(g=>localCliff(g,h,s));
    let m=model(gs,n),pro=m.proposals(),best=m.exact(pro[0]),lb=m.lower();assert(lb<=best.cost);tests.lowerChecks++;
    let mc=pro.map(x=>m.mixed(x.P,x)).sort((a,b)=>cmpBig(a.cost,b.cost))[0],mb=m.exact(mc,true);
    let truth=null,mt=null;for(let P of partitions(n)){let v=m.profile(P),w=m.mixed(P,v);if(!truth||v.cost<truth.cost)truth=v;if(!mt||w.cost<mt.cost)mt=w;tests.exhaustivePartitions++}
    assert(best.cost===truth.cost&&mb.cost===mt.cost&&mb.cost<=best.cost,"partition optimum");tests.exactMatches++;tests.mixedExactMatches++;
    let o=m.oracle(best.P);assert(o.cost===best.cost);
    // Test monotone coarsening of q,j,s, without assuming the same of e.
    let P=range(n).map(bit),v=m.profile(P);while(P.length>1){let i=rng()%P.length,j=rng()%(P.length-1);if(j>=i)j++;P=P.filter((_,l)=>l!==i&&l!==j).concat(P[i]|P[j]);let w=m.profile(P);assert(w.q<=v.q&&w.j<=v.j&&w.s<=v.s);v=w;tests.mergeChecks++}
    let g=scramble(gs,rng,"random"),m2=model(g,n),v2=m2.profile(best.P);assert(v2.cost===best.cost&&v2.ex===best.ex&&v2.rho.join(",")===best.rho.join(","));tests.gaugeChecks++;
    let p=fromWord(2*(rng()%2),range(n).map(()=> "IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),price=range(5).map(()=>rng()%4),a=auditParent(g,n,best.P,p,loc,"A",["A","B"],price,best,"syndrome",true);
    let d=decoder(prepare(gs,n,tree(range(n))),p,loc,"A",["A","B"],price,{stateCap:16,joinCap:16});assert(a.cost===(d.best?.cost??null));
    let ma=auditParent(g,n,mb.P,p,loc,"A",["A","B"],price,m.profile(mb.P),"syndrome",true);assert(JSON.stringify(ma.rootStates)===JSON.stringify(a.rootStates));tests.mixedRootOracles++;
    small.push({n,j,k:gs.length,heuristic:compact(pro[0]),optimal:compact(best),lower:String(lb),visits:best.visits,prunes:best.prunes,leaves:best.leaves,physicalCost:a.cost,mixedOptimal:compact(mb),mixedVisits:mb.visits,mixedPrunes:mb.prunes});
  }
  // Strict nonmonotonicity: merging the two noncommuting wires makes
  // local commutators vanish, while returning a repeated radical label.
  for(let m0 of [3,8,16]){
    let n=m0+2,gs=[{x:bit(n)-1n,z:0n,r:0},{x:0n,z:bit(m0)|bit(m0+1),r:0}],M=model(gs,n),fine=range(n).map(bit),coarse=range(m0).map(bit).concat(bit(m0)|bit(m0+1)),a=M.oracle(fine),b=M.oracle(coarse);
    assert(a.ex===2&&b.ex===m0&&a.j===2&&b.j===0&&b.q<a.q&&b.s<a.s&&b.cost>a.cost);tests.nonmonotone++;
    negative.push({kind:"radical-nonmonotone",n,fine:compact({...a,P:fine}),coarse:compact({...b,P:coarse})})
  }
  function pairCode(b,q){assert(b>=2*q);let synd=range(b).map(i=>i<2*q?bit(i%q):1n+BigInt(rng())%(bit(q)-1n)),gs=range(b).map(i=>({x:0n,z:bit(i)|bit(i+b),r:2*(i%3===0)}));for(let a of kernel(synd))gs.push({x:a|(a<<BigInt(b)),z:0n,r:2*(pop(a)%2)});return gs}
  function pairBlocks(b){return range(b).map(i=>bit(i)|bit(i+b))}
  function scale(kind,b,q=1,m0=0){
    let n=2*b+m0,gs,known=pairBlocks(b);
    if(kind==="Bell"){gs=range(n).map(i=>({x:bit(i),z:bit((i+b)%n),r:2*(i%3===0)}))}
    else{gs=pairCode(b,q);if(m0){let ext=(bit(m0)-1n)<<BigInt(2*b);gs.push({x:ext|bit(0)|bit(b),z:0n,r:2},{x:0n,z:ext,r:2});known=known.concat(range(m0).map(i=>bit(2*b+i)))}}
    let p0=fromWord(0,"Z".repeat(b)+"I".repeat(b)+(m0?"Z"+"I".repeat(m0-1):"")),p=plant(gs,p0),expected=score(ledger(p0,n,"A",["A"]),prices),perm=range(n);
    for(let i=n-1;i;i--){let j=rng()%(i+1);[perm[i],perm[j]]=[perm[j],perm[i]]}
    let pp=permute(gs,perm),g=scramble(pp.gs,rng,"random");p=pp.pauli(p);known=sortBlocks(known.map(pp.mask));
    let M=model(g,n),cand=M.proposals(),best=cand[0],ref=M.profile(known),lb=M.lower();
    assert(lb<=best.cost&&best.cost<=ref.cost,"large candidate against planted reference");tests.lowerChecks++;
    let v=M.profile(best.P),loc="A".repeat(n),a=auditParent(g,n,best.P,p,loc,"A",["A"],prices,v);
    assert(a.cost===expected,"independent planted physical optimum");tests.largeRuns++;
    let referenceRun=null;if(kind==="wide-radical"){referenceRun=auditParent(g,n,known,p,loc,"A",["A"],prices,ref);assert(JSON.stringify(referenceRun.rootStates)===JSON.stringify(a.rootStates));tests.referenceRuns++}
    let portfolio=null;if(n<=64||n===256){portfolio=auditParent(g,n,best.P,p,loc,"A",["A"],prices,v,"portfolio");assert(JSON.stringify(a.rootStates)===JSON.stringify(portfolio.rootStates));tests.portfolioRuns++}
    let baseline=cand.find(x=>x.method==="singletons"),idx=cand.find(x=>x.method==="index-2");
    let mixed=cand.map(x=>M.mixed(x.P,x)).sort((a,b)=>cmpBig(a.cost,b.cost))[0];assert(mixed.cost<=best.cost);
    large.push({kind,n,k:g.length,b,m:m0,q,expected,mixed:compact(mixed),chosen:compact(best),reference:compact({...ref,P:known,method:"planted"}),lower:String(lb),singleton:compact(baseline),indexPairs:idx?compact(idx):null,candidates:cand.map(x=>({method:x.method,cost:String(x.cost),ex:x.ex,blocks:x.blocks})),run:a,portfolio,referenceRun})
  }
  for(let b of [16,64,128])scale("Bell",b);
  for(let [b,q] of [[16,1],[64,1],[128,1],[32,3],[64,6],[128,8]])scale("pair-syndrome",b,q);
  for(let [b,m] of [[8,8],[64,64],[96,64]])scale("wide-radical",b,1,m);
  // Unstructured path and random controls: report search bounds and use
  // the portfolio where feasible rather than forcing a high-work scheme.
  for(let [n,kind] of [[32,"path"],[64,"path"],[24,"random"],[32,"random"]]){
    let g=graphCode(n,kind,rng,[n>>1]),M=model(g,n),cand=M.proposals(),v=cand[0],mixed=cand.map(x=>M.mixed(x.P,x)).sort((a,b)=>cmpBig(a.cost,b.cost))[0],p=fromWord(0,"I".repeat(n>>1)+"Z"+"I".repeat(n-(n>>1)-1)),loc="A".repeat(n),a=I.solve(g,n,v.P,p,loc,"A",["A"],prices,"portfolio",false,{dual:8,state:6,join:8,work:100000});
    if(!a.blocked){assert(a.best?.cost===7*n+15);tests.portfolioRuns++}
    let mixRun=null;if(kind==="path"){let z=I.solve(g,n,mixed.P,p,loc,"A",["A"],prices,"portfolio",false,{dual:8,state:6,join:8,work:100000});assert(!z.blocked&&z.best?.cost===7*n+15&&JSON.stringify(z.rootStates)===JSON.stringify(a.rootStates));mixRun={selected:z.selected,cost:z.best.cost,stats:z.leafStats,portfolio:z.portfolio};tests.mixedPortfolioRuns++}
    negative.push({kind,n,mixed:compact(mixed),mixedRun:mixRun,selected:compact(v),lower:String(M.lower()),result:a.blocked??{selected:a.selected,cost:a.best?.cost,wholePlan:a.wholePlan?.kind,leafStats:a.leafStats,portfolio:a.portfolio}})
  }
  const medium=[];
  for(let n of [9,10]){
    let gs=graphCode(n,"random",rng,[n>>1]),m=model(gs,n),pro=m.proposals(),a=m.exact(pro[0]),c=pro.map(x=>m.mixed(x.P,x)).sort((a,b)=>cmpBig(a.cost,b.cost))[0],b=m.exact(c,true);
    if(n===9){let ea=null,eb=null;for(let P of partitions(n)){let v=m.profile(P),w=m.mixed(P,v);if(ea===null||v.cost<ea)ea=v.cost;if(eb===null||w.cost<eb)eb=w.cost;tests.exhaustivePartitions++}assert(a.cost===ea&&b.cost===eb);tests.exactMatches++;tests.mixedExactMatches++}
    let p=fromWord(0,"I".repeat(n>>1)+"Z"+"I".repeat(n-(n>>1)-1)),loc="A".repeat(n),x=auditParent(gs,n,a.P,p,loc,"A",["A"],prices,m.profile(a.P),"syndrome",true),z=auditParent(gs,n,b.P,p,loc,"A",["A"],prices,m.profile(b.P),"syndrome",true);
    assert(x.cost===7*n+15&&JSON.stringify(x.rootStates)===JSON.stringify(z.rootStates));tests.mediumExactChecks++;tests.lowerChecks++;assert(m.lower()<=a.cost);
    medium.push({n,k:gs.length,heuristic:compact(pro[0]),optimal:compact(a),mixedOptimal:compact(b),lower:String(m.lower()),visits:a.visits,prunes:a.prunes,mixedVisits:b.visits,mixedPrunes:b.prunes,physicalCost:x.cost})
  }
  return {schema:"tgb33-v1",tests,small,medium,large,negative,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs"),read("intrinsic.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB33_RECEIPT_VERIFIED");}else process.stdout.write(result);
