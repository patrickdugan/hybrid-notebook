"use strict";
function campaign(decSource,factorSource,hybridSource,intrinsicSource,partitionSource){
  const da=decSource.indexOf("  let rng=seed(20261214),tests="),pa=partitionSource.indexOf("  let small=[],large=[],negative=[];");
  if(da<0||pa<0)throw Error("source anchors");
  const Q=new Function(decSource.slice(0,da)+"  return {assert,bit,range,pop,phase,mul,word,fromWord,seed,basis,kernel,tree,graphCode,scramble,localCliff,ledger,score,prepare,decoder};\n}\nreturn campaign();")();
  const P=new Function(partitionSource.slice(0,pa)+"  return {model,partitions,plant,permute,auditParent};\n}\nreturn campaign(arguments[0],arguments[1],arguments[2],arguments[3]);")(decSource,factorSource,hybridSource,intrinsicSource);
  const {assert,bit,range,pop,phase,mul,word,fromWord,seed,basis,kernel,tree,graphCode,scramble,localCliff,ledger,score,prepare,decoder}=Q;
  const rng=seed(20261214),prices=[1,1,1,0,1],tests={signatureChecks:0,signatureOracleMasks:0,fixedExact:0,fixedMixedExact:0,fixedInfeasible:0,spaceClosureCases:0,spaceOracleCases:0,partitionOracleVisits:0,dpWitnesses:0,largeKernelCases:0,twinCertificates:0,twinExhaustivePartitions:0,twinGaugeChecks:0,signedReplays:0,fullRootOracles:0,capStops:0,atomOracleCases:0,atomOraclePartitions:0,nonzeroLargeSpaces:0,fixedGaugeChecks:0};
  const pow=d=>1n<<BigInt(d),cmp=(a,b)=>a<b?-1:a>b?1:0;
  function ids(x){let a=[];while(x){let b=x&-x;a.push(b.toString(2).length-1);x^=b}return a}
  function canon(vs){let a=basis(vs).sort((x,y)=>y.toString(2).length-x.toString(2).length);
    for(let i=a.length-1;i>=0;i--){let b=bit(a[i].toString(2).length-1);for(let j=0;j<i;j++)if(a[j]&b)a[j]^=a[i]}return a}
  const skey=vs=>canon(vs).map(v=>v.toString(16)).join(",");
  function red(v,bs){for(let b of bs)if(v&bit(b.toString(2).length-1))v^=b;return v}
  function coord(v,bs){let q=0;for(let i=0;i<bs.length;i++){let b=bs[i];if(v&bit(b.toString(2).length-1)){v^=b;q|=1<<i}}assert(!v);return q}
  function Jof(M,blocks){return canon(blocks.flatMap(B=>M.block(B).w))}
  function signatures(M,J){
    return range(M.n).map(i=>M.form(bit(i)).reduce((s,v,j)=>s|(red(v,J)<<BigInt(j*M.k)),0n))
  }
  function maskSpan(bs){let a=[0n];for(let v of bs)a=a.concat(a.map(x=>x^v));return a.sort(cmp)}
  function formSpace(M,J){let sig=signatures(M,J),K=kernel(sig);assert(basis(K).length===K.length);
    for(let b of K){let v=0n;for(let i of ids(b))v^=sig[i];assert(!v&&M.block(b).w.every(w=>!red(w,J)),"signature kernel")}
    tests.signatureChecks++;return {sig,K,g:K.length}
  }
  // A subspace of J, in coordinates, is represented by the set of all its
  // vectors as bits of a BigInt. At j<=4 this is at most 16 bits.
  function spanBits(xs){let s=1n;for(let x of xs){let a=s;for(let i of ids(a))s|=bit(i^x)}return s}
  let joinMemo=new Map();
  function sj(a,b){let key=a<=b?a+":"+b:b+":"+a;if(joinMemo.has(key))return joinMemo.get(key);
    let s=0n;for(let i of ids(a))for(let j of ids(b))s|=bit(i^j);joinMemo.set(key,s);return s}
  function fixed(M,J,mixed=false,opts={}){
    J=canon(J);const j=J.length,cap=opts.kernelCap??14,rankCap=opts.rankCap??4;
    if(j>rankCap){tests.capStops++;return {blocked:"RADICAL_RANK_CAP",j}}
    let {K,g}=formSpace(M,J);if(g>cap){tests.capStops++;return {blocked:"SIGNATURE_NULLITY_CAP",j,g}}
    let masks=maskSpan(K),full=pow(2**j)-1n,blocks=new Map(),first=new Map(),localRejected=0;
    for(let B of masks){if(!B)continue;let a=M.block(B),outside=B===M.all?[]:M.block(M.all^B).v;
      assert(a.w.every(v=>!red(v,J)));
      if(basis(outside.concat(J)).length!==outside.length){localRejected++;continue}
      let p0=basis(a.v.concat(J)).length-j,rho0=p0-a.d;assert(rho0>=0&&rho0<=a.p-a.d);
      let s=spanBits(a.w.map(w=>coord(w,J))),E=mixed?M.menu(B).cost:a.E,G=pow(rho0);
      blocks.set(B,{s,p0,E,G});let i=ids(B&-B)[0];if(!first.has(i))first.set(i,[]);first.get(i).push(B)
    }
    // Map remaining support -> (span of forms, total restricted rank)
    // -> Pareto frontier of (additive leaf cost, additive radical rows).
    let dp=new Map([[0n,new Map([["1:0",{s:1n,t:0,front:[{E:0n,G:0n,P:[]}]}]])]]);
    let pairs=0,kept=1,pruned=0,peak=1,splitChecks=0,totalStates=1;
    function insert(tab,s,t,c){
      let key=s+":"+t,z=tab.get(key);if(!z){z={s,t,front:[]};tab.set(key,z)}
      if(z.front.some(x=>x.E<=c.E&&x.G<=c.G)){pruned++;return}
      let prev=z.front.length;z.front=z.front.filter(x=>!(c.E<=x.E&&c.G<=x.G));pruned+=prev-z.front.length;z.front.push(c);kept++;peak=Math.max(peak,z.front.length)
    }
    for(let A of masks){if(!A)continue;let tab=new Map(),i=ids(A&-A)[0];
      for(let B of first.get(i)??[]){if(B&~A)continue;splitChecks++;let b=blocks.get(B),src=dp.get(A^B);assert(src);
        for(let z of src.values())for(let x of z.front){pairs++;insert(tab,sj(z.s,b.s),z.t+b.p0,{E:x.E+b.E,G:x.G+b.G,P:[B,...x.P]})}
      }
      dp.set(A,tab);totalStates+=tab.size;
      if(kept>(opts.stateCap??250000)||pairs>(opts.transitionCap??3000000)){tests.capStops++;return {blocked:"FIXED_SPACE_STATE_CAP",j,g,kept,pairs}}
    }
    let best=null,final=dp.get(M.all);for(let z of final.values())if(z.s===full){
      let e=z.t-M.k+2*j;assert(e>=j);
      for(let x of z.front){let A=pow(e)*x.G,cost=x.E+A;if(best===null||cost<best.cost)best={...x,e,A,cost}}
    }
    const info={j,g,admissibleMasks:masks.length-1,admissibleBlocks:blocks.size,localRejected,splitChecks,states:totalStates,transitions:pairs,retainedInsertions:kept,dominated:pruned,peakFrontier:peak};
    if(!best){tests.fixedInfeasible++;return {infeasible:true,...info}}
    let v=M.profile(best.P),w=mixed?M.mixed(best.P,v):v;
    assert(skey(Jof(M,best.P))===skey(J)&&best.e===v.ex&&best.E===w.E&&best.A===v.A&&best.cost===w.cost,"fixed J witness");
    tests.dpWitnesses++;if(mixed)tests.fixedMixedExact++;else tests.fixedExact++;
    return {...best,...info,profile:v}
  }
  // Every admissible zero-signature mask is constant on equivalence
  // classes of coordinate functionals of the signature kernel.
  function atomOracle(M,J){
    let {K,g}=formSpace(M,J),by=new Map();
    for(let i=0;i<M.n;i++){let v=K.reduce((a,b,j)=>b&bit(i)?a|bit(j):a,0n);assert(v,"all-wire mask in kernel");by.set(v,(by.get(v)??0n)|bit(i))}
    let atoms=[...by.values()];assert(atoms.length<=2**g-1);
    if(atoms.length>9)return {skipped:"ATOM_ORACLE_CAP",atoms:atoms.length,g};
    let best=null,mixed=null,valid=0,visits=0;
    for(let B of P.partitions(atoms.length)){let p=B.map(a=>ids(a).reduce((s,i)=>s|atoms[i],0n)),v=M.profile(p);visits++;tests.atomOraclePartitions++;
      if(skey(Jof(M,p))!==skey(J))continue;valid++;let m=M.mixed(p,v);if(best===null||v.cost<best)best=v.cost;if(mixed===null||m.cost<mixed)mixed=m.cost
    }
    tests.atomOracleCases++;return {atoms:atoms.length,g,visits,valid,best:best===null?null:String(best),mixed:mixed===null?null:String(mixed)}
  }
  function summary(x){
    if(x.blocked||x.infeasible)return x;
    const {P,E,G,A,cost,profile,...z}=x;
    return {...z,E:String(E),G:String(G),A:String(A),cost:String(cost),P:P.map(v=>v.toString(16)),r:profile.r,q:profile.q,s:profile.s,q0:profile.q0};
  }
  // Exhaustive closure of admissible row spaces up to a given rank.
  // Each realizable J of this rank is a sum of some block row spaces.
  function spaces(M,cap){
    let generators=new Map();for(let B=1n;B<=M.all;B++){let w=canon(M.block(B).w);if(w.length&&w.length<=cap)generators.set(skey(w),w)}
    let seen=new Map([["",[]]]),queue=[[]];
    for(let i=0;i<queue.length;i++)for(let v of generators.values()){
      let z=canon(queue[i].concat(v)),k=skey(z);if(z.length<=cap&&!seen.has(k)){seen.set(k,z);queue.push(z)}
    }
    tests.spaceClosureCases++;return queue;
  }
  function exactOracle(M,cap=null){
    const map=new Map();let best=null,bestMix=null;
    for(let B of P.partitions(M.n)){let J=Jof(M,B),key=skey(J),v=M.profile(B),m=M.mixed(B,v);tests.partitionOracleVisits++;
      assert(J.length===v.j);if(cap!==null&&v.j>cap)continue;
      let old=map.get(key);if(!old){old={J,F:v.cost,M:m.cost};map.set(key,old)}else{if(v.cost<old.F)old.F=v.cost;if(m.cost<old.M)old.M=m.cost}
      if(best===null||v.cost<best)best=v.cost;if(bestMix===null||m.cost<bestMix)bestMix=m.cost
    }return {map,best,bestMix}
  }
  let small=[],large=[],twins=[],negative=[];
  for(let n=2;n<=7;n++)for(let j=0;j<4;j++){
    let gs=graphCode(n,["path","random","complete","empty"][j],rng,range(n).filter(()=>rng()%4===0)),H=BigInt(rng())&(bit(n)-1n),S=BigInt(rng())&(bit(n)-1n);gs=gs.map(g=>localCliff(g,H,S));gs=scramble(gs,rng,"random");
    let M=P.model(gs,n),cap=n<=5?3:2,oracle=exactOracle(M,cap),candidates=spaces(M,cap);
    assert(candidates.some(x=>!x.length)&&[...oracle.map.keys()].every(k=>candidates.some(x=>skey(x)===k)),"all realized spaces covered");
    let min=null,minMix=null,feasible=0,checks=0,maxG=0;
    for(let J of candidates){
      let sig=formSpace(M,J);maxG=Math.max(maxG,sig.g);
      for(let B=1n;B<=M.all;B++){let f=0n;for(let i of ids(B))f^=sig.sig[i];assert((f===0n)===M.block(B).w.every(v=>!red(v,J)),"all subset signatures");tests.signatureOracleMasks++}
      let a=fixed(M,J),b=fixed(M,J,true),truth=oracle.map.get(skey(J));assert(!a.blocked&&!b.blocked,"unexpected fixed cap");
      if(!truth){assert(a.infeasible&&b.infeasible,"fixed infeasible oracle");continue}
      assert(!a.infeasible&&!b.infeasible&&a.cost===truth.F&&b.cost===truth.M,"fixed space exact oracle");feasible++;checks+=a.transitions+b.transitions;
      if(!min||a.cost<min.cost)min=a;if(!minMix||b.cost<minMix.cost)minMix=b
    }
    assert(min.cost===oracle.best&&minMix.cost===oracle.bestMix,"rank-capped partition optimum");tests.spaceOracleCases++;
    let p=fromWord(2*(rng()%2),range(n).map(()=> "IXZY"[rng()%4]).join("")),loc=range(n).map(()=>rng()%2?"A":"B").join(""),price=range(5).map(()=>rng()%4);
    let a=P.auditParent(gs,n,min.P,p,loc,"A",["A","B"],price,min.profile,"syndrome",true),b=P.auditParent(gs,n,minMix.P,p,loc,"A",["A","B"],price,minMix.profile,"syndrome",true);
    assert(JSON.stringify(a.rootStates)===JSON.stringify(b.rootStates));tests.signedReplays+=2;tests.fullRootOracles+=2;
    small.push({n,case:j,k:gs.length,rankCap:cap,spaces:candidates.length,feasible,maxG,transitions:checks,F:summary(min),mixed:summary(minMix),physicalCost:a.cost})
  }
  // Nontrivial exact fixed-space instances with n well beyond the old
  // ten-wire cap. A full connected graph state has zero-sum kernel
  // dimension one for J=0. A disconnected code has one bit per component.
  for(let [n,kind,groups] of [[32,"path",1],[128,"path",1],[256,"path",1],[64,"random",1],[48,"components",6],[96,"components",8]]){
    let gs=[];if(groups===1)gs=graphCode(n,kind,rng);else{let h=n/groups;for(let j=0;j<groups;j++)gs.push(...graphCode(h,"path",rng).map(g=>({x:g.x<<BigInt(j*h),z:g.z<<BigInt(j*h),r:g.r})))}
    let M=P.model(scramble(gs,rng,"random"),n),a=fixed(M,[]),b=fixed(M,[],true);
    assert(!a.blocked&&!b.blocked&&!a.infeasible&&!b.infeasible&&a.g===groups&&b.cost<=a.cost);
    if(groups===1)assert(a.cost===pow(n)+1n&&a.P.length===1);
    else assert(a.P.length===groups&&a.cost===BigInt(groups)*(pow(n/groups)+1n),"direct component optimum");
    tests.largeKernelCases++;
    let p=fromWord(0,"Z".repeat(n)),run=null;
    // Execute the selected mixed partition with the whole-code portfolio
    // for the structured paths, not exponential enumeration of F.
    if(kind!=="random"){
      let a0=P.auditParent(gs,n,b.P,p,"A".repeat(n),"A",["A"],prices,b.profile,"portfolio");
      let z=decoder(prepare(gs,n,tree(range(n))),p,"A".repeat(n),"A",["A"],prices);
      assert(!z.blocked&&a0.cost===z.best?.cost);tests.signedReplays++;run={selected:a0.selected,cost:a0.cost,leafStats:a0.leafStats,rootStates:a0.rootStates}
    }
    let oracle=n<=64?atomOracle(M,[]):null;
    if(oracle&&!oracle.skipped)assert(oracle.best===String(a.cost)&&oracle.mixed===String(b.cost),"large atom oracle");
    large.push({kind,n,groups,F:summary(a),mixed:summary(b),run,atomOracle:oracle})
  }
  // Nonzero radical row spaces on long, connected graph paths.
  // The target J is prescribed by a single or two separated singleton
  // cuts; every admissible mask is discovered from its signature kernel.
  for(let [n,marks] of [[32,[0]],[128,[0,127]],[256,[64,192]]]){
    let gs=graphCode(n,"path",rng),g=scramble(gs,rng,"random"),M=P.model(g,n),singles=marks.map(bit),A=singles.reduce((a,b)=>a|b,0n),given=singles.concat(M.all^A),J=Jof(M,given);
    assert(J.length>0&&J.length<=4);
    let a=fixed(M,J),b=fixed(M,J,true),o=atomOracle(M,J);
    assert(!a.blocked&&!b.blocked&&!a.infeasible&&!b.infeasible&&!o.skipped&&o.best===String(a.cost)&&o.mixed===String(b.cost)&&a.cost<=M.profile(given).cost);
    let h=BigInt(rng())&(bit(n)-1n),s=BigInt(rng())&(bit(n)-1n),M2=P.model(g.map(x=>localCliff(x,h,s)),n),J2=Jof(M2,given),z=fixed(M2,J2,true);
    assert(!z.blocked&&!z.infeasible&&z.cost===b.cost&&z.j===b.j&&z.g===b.g);tests.fixedGaugeChecks++;tests.nonzeroLargeSpaces++;
    let p=fromWord(0,"Z".repeat(n)),run=P.auditParent(g,n,b.P,p,"A".repeat(n),"A",["A"],prices,b.profile,"portfolio");
    let truth=decoder(prepare(gs,n,tree(range(n))),p,"A".repeat(n),"A",["A"],prices);
    assert(!truth.blocked&&run.cost===truth.best?.cost);tests.signedReplays++;
    large.push({kind:"prescribed-nonzero-J",n,marks,F:summary(a),mixed:summary(b),atomOracle:o,run:{selected:run.selected,cost:run.cost,leafStats:run.leafStats,rootStates:run.rootStates}})
  }
  // Recognize the even-size projection-twin theorem from the code alone.
  function certificate(M){
    let classes=new Map();for(let i=0;i<M.n;i++){let v=canon(M.block(bit(i)).v);if(v.length!==2)return {rejected:"WIRE_PROJECTION_RANK"};let key=skey(v),a=classes.get(key);if(!a){a={B:0n,v};classes.set(key,a)}a.B|=bit(i)}
    let groups=[...classes.values()].sort((a,b)=>cmp(a.B,b.B)),g=groups.length;
    if(groups.some(x=>pop(x.B)%2))return {rejected:"ODD_TWIN_CLASS"};
    let C=groups.flatMap(x=>x.v),K=kernel(C);
    assert(C.length===2*g&&basis(C).length===M.k);
    let type,lower;
    if(!K.length){type="independent";lower=5n*BigInt(g)}
    else if(K.length===1&&g>=3&&groups.every((_,i)=>K[0]&(3n<<BigInt(2*i)))){type="single-full-dependency";lower=8n*BigInt(g)}
    else return {rejected:"RELATION_NOT_SUPPORTED",g,defect:K.length};
    let blocks=groups.map(x=>x.B),v=M.profile(blocks);assert(v.cost===lower&&v.s===0&&v.j===0&&v.q===(type==="independent"?0:1),"analytic certificate");
    tests.twinCertificates++;
    return {type,g,lower,blocks,profile:v,dependency:K[0]?.toString(16)??null};
  }
  function groupCode(sizes,type){
    let n=sizes.reduce((s,x)=>s+x,0),blocks=[],start=0;for(let s of sizes){blocks.push((bit(s)-1n)<<BigInt(start));start+=s}
    let gs=blocks.map((z,i)=>({x:0n,z,r:2*Number(i%3===0)}));
    if(type==="independent")gs.push(...blocks.map((x,i)=>({x,z:0n,r:2*(i%2)})));
    else for(let i=0;i<blocks.length-1;i++)gs.push({x:blocks[i]|blocks[i+1],z:0n,r:2*(i%2)});
    let p0=fromWord(0,range(n).map(i=>blocks.some(B=>(B&-B)===bit(i))?"Z":"I").join(""));return {n,gs,blocks,p0}
  }
  function twinRun(sizes,type,exhaustive=false){
    let {n,gs,blocks,p0}=groupCode(sizes,type),p=P.plant(gs,p0),want=score(ledger(p0,n,"A",["A"]),prices),perm=range(n);
    for(let i=n-1;i>0;i--){let j=rng()%(i+1);[perm[i],perm[j]]=[perm[j],perm[i]]}
    let pp=P.permute(gs,perm),g=scramble(pp.gs,rng,"random"),M=P.model(g,n),a=certificate(M);
    assert(!a.rejected&&a.type===type&&a.blocks.map(String).sort().join(",")===blocks.map(pp.mask).map(String).sort().join(","));
    let h=BigInt(rng())&(bit(n)-1n),s=BigInt(rng())&(bit(n)-1n),cg=g.map(x=>localCliff(x,h,s)),CM=P.model(cg,n),b=certificate(CM);
    assert(!b.rejected&&a.lower===b.lower&&a.blocks.map(String).join(",")===b.blocks.map(String).join(","));tests.twinGaugeChecks++;
    if(exhaustive){let min=null,opts=0;for(let B of P.partitions(n)){let v=CM.profile(B);tests.twinExhaustivePartitions++;assert(v.cost>=b.lower,"twin global bound");if(v.cost===b.lower){opts++;assert(B.map(String).sort().join(",")===b.blocks.map(String).sort().join(","),"unique optimum")}}
      assert(opts===1)}
    let run=P.auditParent(g,n,a.blocks,pp.pauli(p),"A".repeat(n),"A",["A"],prices,a.profile,"syndrome",exhaustive);assert(run.cost===want);tests.signedReplays++;if(exhaustive)tests.fullRootOracles++;
    twins.push({type,n,k:g.length,g:a.g,sizes,certifiedF:String(a.lower),exponent:a.profile.ex,projectionDependency:a.dependency,leafCandidates:run.leafStats.enumCandidates,syndromeAssignments:run.stats.syndromeAssignments,physicalCost:run.cost,partition:a.blocks.map(x=>x.toString(16)),exhaustive})
  }
  for(let sizes of [[2,2,2],[2,2,4],[2,2,2,2]])for(let kind of ["independent","single-full-dependency"])twinRun(sizes,kind,true);
  for(let [sizes,type] of [[Array(128).fill(2),"independent"],[Array(128).fill(2),"single-full-dependency"],[Array(64).fill(2).concat(64),"single-full-dependency"],[Array(96).fill(2).concat(64),"single-full-dependency"]])twinRun(sizes,type);
  // Negative controls: a rank-one row-space is unrealizable because every
  // nonzero alternating form has even rank; cap the all-zero form kernel.
  {let M=P.model(graphCode(4,"path",rng),4),a=fixed(M,[bit(0)]);assert(a.infeasible);negative.push({kind:"unrealizable-rank-one",...a})}
  {let M=P.model(range(24).map(i=>({x:0n,z:bit(i),r:0})),24),a=fixed(M,[]);assert(a.blocked==="SIGNATURE_NULLITY_CAP");negative.push({kind:"large-zero-signature-space",...a})}
  return {schema:"tgb34-v1",tests,small,large,twins,negative,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs"),read("intrinsic.cjs"),read("partition.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB34_RECEIPT_VERIFIED");}else process.stdout.write(result);
