"use strict";
function campaign(decSource,factorSource,hybridSource,intrinsicSource,partitionSource){
  const da=decSource.indexOf("  let rng=seed(20261214),tests="),pa=partitionSource.indexOf("  let small=[],large=[],negative=[];");
  if(da<0||pa<0)throw Error("source anchors");
  const Q=new Function(decSource.slice(0,da)+"  return {assert,bit,range,pop,phase,mul,word,fromWord,seed,basis,kernel,tree,graphCode,scramble,localCliff,ledger,score,prepare,decoder};\n}\nreturn campaign();")();
  const P=new Function(partitionSource.slice(0,pa)+"  return {model,plant,permute,auditParent};\n}\nreturn campaign(arguments[0],arguments[1],arguments[2],arguments[3]);")(decSource,factorSource,hybridSource,intrinsicSource);
  const {assert,bit,range,pop,fromWord,seed,basis,kernel,scramble,localCliff,ledger,score,prepare,decoder,tree}=Q;
  const rng=seed(20261214),price=[1,1,1,0,1],pow=d=>1n<<BigInt(d),cmp=(a,b)=>a<b?-1:a>b?1:0;
  const tests={recognitions:0,rankFormulaChecks:0,repairJ0Checks:0,repairHighExponentChecks:0,dpCases:0,dpTransitions:0,classOraclePartitions:0,classOracleChecks:0,fullWirePartitions:0,fullWireOracleCases:0,commonLineCertificates:0,commonLineProfileChecks:0,commonLineExhaustiveCases:0,gaugeChecks:0,rootReplays:0,fullRootOracles:0,largeRuns:0,rejectionControls:0,thresholdChecks:0,largeRespectingReplays:0};
  function ids(x){let a=[];while(x){let b=x&-x;a.push(b.toString(2).length-1);x^=b}return a}
  function canon(vs){let a=basis(vs).sort((x,y)=>y.toString(2).length-x.toString(2).length);
    for(let i=a.length-1;i>=0;i--){let b=bit(a[i].toString(2).length-1);for(let j=0;j<i;j++)if(a[j]&b)a[j]^=a[i]}return a}
  const sort=P=>P.slice().sort(cmp);
  function* partitions(n){
    const a=[];
    function* rec(i){if(i===n){yield a.slice();return}for(let j=0;j<a.length;j++){a[j]|=bit(i);yield* rec(i+1);a[j]^=bit(i)}a.push(bit(i));yield* rec(i+1);a.pop()}
    yield* rec(0)
  }
  function identify(M){
    let classes=new Map();
    for(let i=0;i<M.n;i++){let v=canon(M.block(bit(i)).v);if(v.length!==2)return {rejected:"WIRE_PROJECTION_RANK"};let key=v.join(",");let a=classes.get(key);if(!a){a={A:0n,v};classes.set(key,a)}a.A|=bit(i)}
    let C=[...classes.values()].sort((a,b)=>cmp(a.A,b.A)),h=C.length;
    if(C.some(x=>pop(x.A)%2))return {rejected:"ODD_CLASS"};
    assert(basis(C.flatMap(x=>x.v)).length===M.k);
    let D=2*h-M.k;assert(D>=0);
    let common=[C[0].v[0],C[0].v[1],C[0].v[0]^C[0].v[1]];
    for(let a of C.slice(1)){let set=new Set([a.v[0],a.v[1],a.v[0]^a.v[1]]);common=common.filter(v=>set.has(v))}
    let star=h>=2&&common.length===1&&M.k===h+1;
    tests.recognitions++;return {C,h,D,star,common:common.length===1?common[0]:null}
  }
  function wirePartition(C,B){return sort(B.map(x=>ids(x).reduce((a,i)=>a|C[i].A,0n)))}
  function repair(C,P0){
    let B=P0.map(()=>0n);
    for(let c of C){let i=P0.findIndex(a=>a&c.A);assert(i>=0);B[i]|=c.A}
    return sort(B.filter(Boolean))
  }
  function checkRepair(M,T,P0,v){
    let z=repair(T.C,P0),a=M.profile(z);
    assert(a.j===0&&a.s===0&&a.E<=v.E&&a.q<=T.D);
    if(v.j===0){assert(a.q<=v.q&&a.A<=v.A&&a.cost<=v.cost,"J0 uncrossing");tests.repairJ0Checks++}
    if(v.ex>=2*T.D){assert(a.A<=v.A&&a.cost<=v.cost,"high-exponent uncrossing");tests.repairHighExponentChecks++}
    return a
  }
  function classProfile(M,T,P0){
    let {C,h,D}=T,all=bit(h)-1n,rank=A=>basis(ids(A).flatMap(i=>C[i].v)).length;
    let k=M.k,ps=P0.map(rank),rho=P0.map((A,i)=>ps[i]+rank(all^A)-k),q=ps.reduce((a,b)=>a+b,0)-k;
    assert(q>=0&&q<=D&&rho.every(v=>v>=0&&v<=D));
    let E=ps.reduce((a,b)=>a+pow(b),0n),G=rho.reduce((a,b)=>a+pow(b),0n),A=pow(q)*G,cost=E+A;
    return {q,ps,rho,E,A,cost}
  }
  // Exact optimization over whole classes. Condition on the total
  // projection rank k+q, so all remaining costs are additive.
  function classDP(M,T){
    const {C,h,D}=T;assert(h<=12,"CLASS_DP_CAP");
    let N=1<<h,F=N-1,k=M.k,ps=range(N).map(A=>basis(ids(BigInt(A)).flatMap(i=>C[i].v)).length),rho=range(N).map(A=>ps[A]+ps[F^A]-k);
    let best=null,transitions=0,states=0;
    for(let q=0;q<=D;q++){
      let total=k+q,dp=Array.from({length:N},()=>new Map());dp[0].set(0,{cost:0n,B:0});
      let weight=ps.map((p,A)=>pow(p)+pow(q+rho[A]));
      for(let A=1;A<N;A++){let low=A&-A;for(let B=A;B;B=(B-1)&A)if(B&low){
        for(let [t,u] of dp[A^B]){let t1=t+ps[B];if(t1>total)continue;transitions++;let c=u.cost+weight[B],old=dp[A].get(t1);if(!old||c<old.cost)dp[A].set(t1,{cost:c,B})}
      }states+=dp[A].size}
      let a=dp[F].get(total);if(a&&(!best||a.cost<best.cost)){
        let A=F,t=total,P0=[];while(A){let x=dp[A].get(t);assert(x&&x.B);P0.push(BigInt(x.B));A^=x.B;t-=ps[x.B]}assert(t===0);
        best={cost:a.cost,q,classParts:P0,blocks:wirePartition(C,P0)}
      }
    }
    assert(best,"no class partition");let a=M.profile(best.blocks),b=classProfile(M,T,best.classParts);assert(a.cost===best.cost&&a.j===0&&b.cost===a.cost&&b.q===best.q,"DP witness");
    tests.rankFormulaChecks++;tests.dpCases++;tests.dpTransitions+=transitions;return {...best,transitions,states,profile:a}
  }
  function classOracle(M,T,z){let best=null,visits=0;
    for(let B of partitions(T.h)){let v=classProfile(M,T,B),w=M.profile(wirePartition(T.C,B));assert(v.cost===w.cost&&v.q===w.q&&w.j===0,"class rank formula");tests.rankFormulaChecks++;visits++;if(best===null||v.cost<best)best=v.cost}
    assert(best===z.cost,"class oracle");tests.classOraclePartitions+=visits;tests.classOracleChecks++;return visits
  }
  function fullOracle(M,T,expected=null){
    let best=null,j0=null,nonzero=null,visits=0,splitOpt=0,repairSample=0;
    for(let B of partitions(M.n)){let v=M.profile(B);visits++;if(expected&&T.star){assert(v.cost>=expected.global,"star global bound");if(v.j===0)assert(v.cost>=expected.respecting,"star zero bound");else assert(v.cost>=expected.split,"star split bound");tests.commonLineProfileChecks++}
      if(visits<=20||visits%997===0){checkRepair(M,T,B,v);repairSample++}
      if(best===null||v.cost<best){best=v.cost;splitOpt=Number(v.j>0)}else if(v.cost===best&&v.j>0)splitOpt++;
      if(v.j===0){if(j0===null||v.cost<j0)j0=v.cost}else if(nonzero===null||v.cost<nonzero)nonzero=v.cost
    }
    tests.fullWirePartitions+=visits;tests.fullWireOracleCases++;
    if(expected){assert(best===expected.global&&j0===expected.respecting&&nonzero===expected.split,"star full oracle");tests.commonLineExhaustiveCases++}
    return {best:String(best),j0:String(j0),nonzero:nonzero===null?null:String(nonzero),visits,nonzeroMinimizers:splitOpt,repairSample}
  }
  function starFormula(M,T){
    assert(T.star&&T.h>=2);let h=T.h,best=null;
    for(let b=1;b<=h;b++){
      let u=Math.floor(h/b),v=h%b,E=BigInt(b-v)*pow(u+1)+BigInt(v)*pow(u+2),A=b===1?1n:BigInt(b)*pow(b),cost=E+A;
      if(!best||cost<best.cost){let parts=[],at=0;for(let j=0;j<b;j++){let t=u+Number(j<v);parts.push(T.C.slice(at,at+t).reduce((a,c)=>a|c.A,0n));at+=t}best={cost,b,parts:sort(parts),E,A}}
    }
    let c=T.C[0].A,a=c&-c,units=[a,T.C[1].A,c^a,...T.C.slice(2).map(x=>x.A)],split=[];
    for(let i=0;i<units.length;i+=2)split.push(units[i]|(units[i+1]??0n));split=sort(split);
    let F=6n*BigInt(h+1)+BigInt(h%2===0?2:0),v=M.profile(split),u=M.profile(best.parts);
    assert(v.j===2&&v.q0===0&&v.ex===2&&v.rho0.every(x=>!x)&&v.cost===F&&u.cost===best.cost&&u.j===0,"analytic star witnesses");
    assert(h>=7?F<best.cost:F>best.cost,"threshold");
    tests.commonLineCertificates++;return {global:F<best.cost?F:best.cost,respecting:best.cost,split:F,wholeParts:best.parts,wholeBlocks:best.b,splitParts:split,splitProfile:v,wholeProfile:u,chosen:F<best.cost?split:best.parts}
  }
  function randomPerm(n){let p=range(n);for(let i=n-1;i>0;i--){let j=rng()%(i+1);[p[i],p[j]]=[p[j],p[i]]}return p}
  function groups(sizes){let n=sizes.reduce((a,b)=>a+b,0),at=0,C=sizes.map(s=>{let B=(bit(s)-1n)<<BigInt(at);at+=s;return B});return {n,C}}
  function code(sizes,kind,q=1){
    let {n,C}=groups(sizes),h=C.length,gs=C.map((z,i)=>({x:0n,z,r:2*(i%3===0)})),directions;
    if(kind==="star")directions=[bit(h)-1n];
    else if(kind==="independent")directions=range(h).map(bit);
    else{assert(h>=2*q);let H=range(h).map(i=>i<2*q?bit(i%q):1n+(BigInt(rng())%(bit(q)-1n)));directions=kernel(H)}
    for(let [i,v] of directions.entries())gs.push({x:ids(v).reduce((a,j)=>a|C[j],0n),z:0n,r:2*(i%2)});
    let p0=fromWord(0,range(n).map(i=>C.some(B=>(B&-B)===bit(i))?"Z":"I").join(""));
    return {n,C,gs,p0}
  }
  function shuffled(sizes,kind,q=1){
    let z=code(sizes,kind,q),p=P.plant(z.gs,z.p0),want=score(ledger(z.p0,z.n,"A",["A"]),price),pp=P.permute(z.gs,randomPerm(z.n)),gs=scramble(pp.gs,rng,"random"),M=P.model(gs,z.n),T=identify(M);
    assert(!T.rejected&&T.h===sizes.length&&sort(T.C.map(x=>x.A)).join(",")===sort(z.C.map(pp.mask)).join(","),"class recovery");
    if(kind==="star")assert(T.star);
    let H=BigInt(rng())&(bit(z.n)-1n),S=BigInt(rng())&(bit(z.n)-1n),rot=P.model(gs.map(g=>localCliff(g,H,S)),z.n),R=identify(rot);
    assert(!R.rejected&&T.D===R.D&&T.star===R.star&&T.C.map(x=>String(x.A)).join(",")===R.C.map(x=>String(x.A)).join(","));tests.gaugeChecks++;
    return {gs,M,T,rot,R,p:pp.pauli(p),want,n:z.n}
  }
  function replay(x,P0,oracle=false){
    let v=x.M.profile(P0),r=P.auditParent(x.gs,x.n,P0,x.p,"A".repeat(x.n),"A",["A"],price,v,"syndrome",oracle);
    assert(r.cost===x.want,"physical certificate");tests.rootReplays++;if(oracle)tests.fullRootOracles++;
    return {physicalCost:r.cost,rootStates:r.rootStates,localCandidates:r.leafStats.enumCandidates,treeTuples:r.leafStats.treeTuples,dualTransitions:r.leafStats.dualTransitions,syndromeAssignments:r.stats.syndromeAssignments,peakSyndrome:r.stats.syndromePeak,conditions:r.stats.conditions,slotPairs:r.stats.slotPairs}
  }
  function compact(M,P0){let v=M.profile(P0);return {F:String(v.cost),E:String(v.E),A:String(v.A),j:v.j,q:v.q,q0:v.q0,e:v.ex,b:P0.length,partition:P0.map(x=>x.toString(16))}}
  const small=[],stars=[],general=[],negative=[];
  for(let sizes of [[2,2],[2,2,2],[4,2,2],[2,2,2,2],[2,2,2,2,2]]){
    let x=shuffled(sizes,"star"),a=starFormula(x.M,x.T),b=starFormula(x.rot,x.R),dp=classDP(x.M,x.T);
    assert(a.global===b.global&&a.respecting===b.respecting&&a.split===b.split&&dp.cost===a.respecting);
    let c=classOracle(x.M,x.T,dp),f=fullOracle(x.rot,x.R,b),run=replay(x,a.chosen,true),splitRun=replay(x,a.splitParts,true);assert(JSON.stringify(run.rootStates)===JSON.stringify(splitRun.rootStates));
    small.push({kind:"common-line",n:x.n,h:x.T.h,k:x.M.k,defect:x.T.D,global:String(a.global),respecting:String(a.respecting),nonzero:String(a.split),classOracle:c,fullOracle:f,chosen:compact(x.M,a.chosen),run})
  }
  // Arbitrary binary coupling defects, including multi-dependency
  // parity checks with unrelated supports. Class DP is exact for J=0.
  for(let [h,q,kind] of [[3,1,"independent"],[3,1,"syndrome"],[4,2,"syndrome"],[4,2,"syndrome"],[5,2,"syndrome"],[6,3,"syndrome"],[7,2,"syndrome"],[8,3,"syndrome"],[9,4,"syndrome"]]){
    let x=shuffled(Array(h).fill(2),kind,q),a=classDP(x.M,x.T),v=classOracle(x.M,x.T,a),z=classDP(x.rot,x.R);assert(z.cost===a.cost);
    let f=h<=4?fullOracle(x.rot,x.R):null;if(f)assert(f.j0===String(a.cost),"general J0 optimum");
    for(let j=0;j<32;j++){let B=Array(1+rng()%Math.min(x.n,8)).fill(0n);for(let i=0;i<x.n;i++)B[rng()%B.length]|=bit(i);B=B.filter(Boolean);checkRepair(x.M,x.T,B,x.M.profile(B))}
    let run=replay(x,a.blocks,h<=4);general.push({kind,n:x.n,h,k:x.M.k,defect:x.T.D,cost:String(a.cost),q:a.q,blocks:a.blocks.length,states:a.states,transitions:a.transitions,classOracle:v,fullOracle:f,run})
  }
  // The genuine counterexamples start at seven classes. No full wire
  // enumeration is required for the proved closed form at large size.
  for(let sizes of [Array(6).fill(2),Array(7).fill(2),Array(8).fill(2),Array(16).fill(2),Array(32).fill(2),Array(64).fill(2),Array(128).fill(2),Array(96).fill(2).concat(64)]){
    let x=shuffled(sizes,"star"),a=starFormula(x.M,x.T),z=starFormula(x.rot,x.R);assert(z.global===a.global&&z.respecting===a.respecting&&z.split===a.split);
    let dp=x.T.h<=8?classDP(x.M,x.T):null;if(dp){assert(dp.cost===a.respecting);classOracle(x.M,x.T,dp)}
    let run=replay(x,a.chosen,false);tests.largeRuns++;
    let old=x.M.proposals()[0];assert(old.cost>=a.global);
    let respectingRun=replay(x,a.wholeParts,false);assert(JSON.stringify(respectingRun.rootStates)===JSON.stringify(run.rootStates));if(x.T.h>8)tests.largeRespectingReplays++;
    stars.push({n:x.n,h:x.T.h,k:x.M.k,defect:x.T.D,global:String(a.global),respecting:String(a.respecting),nonzero:String(a.split),wholeBlocks:a.wholeBlocks,chosen:compact(x.M,a.chosen),respectingProfile:compact(x.M,a.wholeParts),oldHeuristic:{F:String(old.cost),method:old.method},run,respectingRun})
  }
  // Independent scalar scan of the closed form, including the threshold.
  for(let h=2;h<=512;h++){let best=null;for(let b=1;b<=h;b++){let u=Math.floor(h/b),v=h%b,f=BigInt(b-v)*pow(u+1)+BigInt(v)*pow(u+2)+(b===1?1n:BigInt(b)*pow(b));if(best===null||f<best)best=f}
    let split=6n*BigInt(h+1)+BigInt(h%2===0?2:0);assert(h>=7?split<best:split>best);assert(best>=pow(Math.floor(Math.sqrt(h))));tests.thresholdChecks++
  }
  {let z=code([2,2,2],"independent"),M=P.model(z.gs,z.n),T=identify(M);assert(!T.rejected&&!T.star);tests.rejectionControls++;negative.push({kind:"independent-not-common-line",h:T.h,k:M.k})}
  {let M=P.model([{x:0n,z:1n,r:0}],1),a=identify(M);assert(a.rejected==="WIRE_PROJECTION_RANK");tests.rejectionControls++;negative.push({kind:"rank-one-wire",...a})}
  {let M=P.model([{x:3n,z:0n,r:0},{x:0n,z:3n,r:0}],3),a=identify(M);assert(a.rejected==="WIRE_PROJECTION_RANK");tests.rejectionControls++}
  return {schema:"tgb35-v1",tests,small,general,stars,negative,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs"),read("intrinsic.cjs"),read("partition.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB35_RECEIPT_VERIFIED");}else process.stdout.write(result);
