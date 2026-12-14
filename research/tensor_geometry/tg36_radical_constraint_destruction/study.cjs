"use strict";
function campaign(decSource,factorSource,hybridSource,intrinsicSource,partitionSource){
  const da=decSource.indexOf("  let rng=seed(20261214),tests="),pa=partitionSource.indexOf("  let small=[],large=[],negative=[];");
  if(da<0||pa<0)throw Error("source anchors");
  const Q=new Function(decSource.slice(0,da)+"  return {assert,bit,range,pop,fromWord,seed,basis,kernel,scramble,localCliff,ledger,score,prepare,decoder,tree};\n}\nreturn campaign();")();
  const P=new Function(partitionSource.slice(0,pa)+"  return {model,plant,permute,auditParent};\n}\nreturn campaign(arguments[0],arguments[1],arguments[2],arguments[3]);")(decSource,factorSource,hybridSource,intrinsicSource);
  const {assert,bit,range,pop,fromWord,seed,basis,kernel,scramble,localCliff,ledger,score,prepare,decoder,tree}=Q;
  const rng=seed(20261214),price=[1,1,1,0,1],pow=d=>1n<<BigInt(d),cmp=(a,b)=>a<b?-1:a>b?1:0;
  const tests={recognized:0,gaugeChecks:0,profileChecks:0,pivotChecks:0,residualBounds:0,destructionBounds:0,exhaustivePartitions:0,smallCases:0,smallFullRootOracles:0,fullActivationCertificates:0,lowerCertificates:0,largeRootReplays:0,referenceReplays:0,thresholdChecks:0,negativeControls:0};
  function ids(x){let a=[];while(x){let b=x&-x;a.push(b.toString(2).length-1);x^=b}return a}
  function canon(vs){let a=basis(vs).sort((x,y)=>y.toString(2).length-x.toString(2).length);for(let i=a.length-1;i>=0;i--){let b=bit(a[i].toString(2).length-1);for(let j=0;j<i;j++)if(a[j]&b)a[j]^=a[i]}return a}
  const sort=bs=>bs.slice().sort(cmp);
  function reduce(v,B){for(let b of B)if(v&bit(b.toString(2).length-1))v^=b;return v}
  function coordinates(v,B){let z=0n;for(let i=0;i<B.length;i++){let b=B[i];if(v&bit(b.toString(2).length-1)){v^=b;z|=bit(i)}}assert(!v,"coordinate residual");return z}
  function* partitions(n){let a=[];function* f(i){if(i===n){yield a.slice();return}for(let j=0;j<a.length;j++){a[j]|=bit(i);yield* f(i+1);a[j]^=bit(i)}a.push(bit(i));yield* f(i+1);a.pop()}yield* f(0)}
  function recognize(M){
    let classes=new Map();for(let i=0;i<M.n;i++){let v=canon(M.block(bit(i)).v);if(v.length!==2)return {blocked:"PROJECTION_RANK"};let key=v.join(","),a=classes.get(key);if(!a){a={A:0n,v};classes.set(key,a)}a.A|=bit(i)}
    let C=[...classes.values()].sort((a,b)=>cmp(a.A,b.A)),h=C.length;if(C.some(c=>pop(c.A)%2))return {blocked:"ODD_CLASS"};
    // Identify the unique shared line by intersection with all other
    // class spaces. The remaining private directions must be independent.
    for(let i=0;i<h;i++){let c=C[i],other=canon(C.filter((_,j)=>i!==j).flatMap(d=>d.v)),lines=[c.v[0],c.v[1],c.v[0]^c.v[1]].filter(x=>reduce(x,other)===0n);if(lines.length!==1)return {blocked:"SHARED_LINE_NOT_UNIQUE"};c.shared=lines[0];c.private=c.v.find(x=>x!==c.shared)}
    let X=canon(C.map(c=>c.shared)),ell=X.length;
    if(M.k!==h+ell||basis(X.concat(C.map(c=>c.private))).length!==M.k)return {blocked:"PRIVATE_COMPLEMENT"};
    for(let c of C)c.x=coordinates(c.shared,X);
    let by=new Map();for(let i=0;i<h;i++){let x=C[i].x;if(!by.has(x))by.set(x,[]);by.get(x).push(i)}
    tests.recognized++;return {C,h,ell,types:[...by].map(([x,ix])=>({x,ix})).sort((a,b)=>cmp(a.x,b.x))}
  }
  function balancedE(N,b){assert(b>0&&N>=b);let u=Math.floor(N/b),v=N%b;return BigInt(b-v)*pow(u+1)+BigInt(v)*pow(u+2)}
  function lowerResidual(N,l,a){
    assert(N>0&&a<l);let best=null,bestBlocks=0;
    for(let b=1;b<=N;b++){let e=Math.max(2*a,3*a+b-l),F=balancedE(N,b)+BigInt(b)*pow(e);if(best===null||F<best){best=F;bestBlocks=b}}
    return {N,a,F:best,blocks:bestBlocks}
  }
  function bestArity(l){let t=1;while(BigInt(t-1)*pow(t+1)<pow(2*l))t++;return {t,num:pow(t+1)+pow(2*l),den:BigInt(t)}}
  function inspect(M,T,blocks,compare=true){
    let {C,h,ell:l}=T,all=bit(h)-1n,wireSeen=0n,touch=Array(h).fill(0),oddActive=0n,Xrows=[],Zrows=[],rows=[];
    for(let B of blocks){assert(B&&!(B&wireSeen));wireSeen|=B;let mask=0n,odd=0n,x=[];
      for(let i=0;i<h;i++){let cnt=pop(B&C[i].A);if(cnt){mask|=bit(i);touch[i]++;x.push(C[i].x);if(cnt%2){odd|=bit(i);oddActive|=bit(i);Xrows.push(C[i].x)}}}
      for(let j=0;j<l;j++)Zrows.push(ids(odd).reduce((z,i)=>C[i].x&bit(j)?z|bit(i):z,0n));
      let r=basis(x).length;rows.push({B,mask,odd,t:pop(mask),r});
    }
    assert(wireSeen===M.all&&touch.every(v=>v>=1));
    let XB=canon(Xrows),ZB=canon(Zrows),a=XB.length,z=ZB.length,j=a+z,delta=touch.reduce((s,x)=>s+x-1,0);
    assert(z>=a&&a<=Math.min(l,delta)&&j<=2*delta,"active rank");
    let sumP=0,sumP0=0,sumU=0,sumZ=0,sumRho=0,E=0n,G=0n,rs=[],rb=0;
    let pivot=ZB.map(v=>v.toString(2).length-1);
    for(let R of rows){let U=basis(XB.concat(ids(R.mask).map(i=>C[i].x))).length-a,I=z-basis(ZB.map(v=>v&(all^R.mask))).length;
      let pivotCount=pivot.filter(i=>R.mask&bit(i)).length;assert(I<=pivotCount);tests.pivotChecks++;
      let rest=C.reduce((v,c,i)=>c.A&~R.B?v|bit(i):v,0n),d=M.k-pop(rest)-basis(ids(rest).map(i=>C[i].x)).length;
      let p=R.t+R.r,p0=R.t+U-I,rho0=p0-d;assert(d>=0&&rho0>=0&&rho0<=p-d);sumP+=p;sumP0+=p0;sumU+=U;sumZ+=I;sumRho+=rho0;E+=pow(p);G+=pow(rho0);if(U)rb++;
      rs.push({p,p0,d,rho0,U,I,t:R.t,r:R.r})
    }
    let q=sumP-M.k,q0=sumP0-M.k+j,e=j+q0,outer=pow(e)*G,extraZ=sumZ-z,qX=sumU-(l-a),N=C.filter(c=>reduce(c.x,XB)!==0n).length;
    assert(extraZ<=delta&&qX>=0&&q0===qX+delta-extraZ&&e>=2*a+qX&&q0>=0,"radical accounting");
    assert(q-e===rows.reduce((s,R,i)=>s+R.r-rs[i].U,0)+extraZ-2*a-z&&q-e<=a*blocks.length+delta-3*a,"destruction bound");tests.destructionBounds++;
    let F=E+outer;
    if(a<l){assert(N>=1&&rb>=1&&qX>=rb-(l-a));let lb=lowerResidual(N,l,a);assert(F>=lb.F,"residual count lower");tests.residualBounds++}
    else{let t=bestArity(l);assert(t.den*F>=t.num*BigInt(h+l),"full activation lower");tests.residualBounds++}
    if(compare){let v=M.profile(blocks);assert(v.q===q&&v.q0===q0&&v.ex===e&&v.j===j&&v.cost===F&&v.E===E&&v.A===outer&&v.rho0.join(",")===rs.map(x=>x.rho0).join(","),"rank decomposition oracle");tests.profileChecks++}
    return {a,z,j,q,q0,e,delta,extraZ,qX,N,rb,F,E,A:outer,blocks:blocks.length,incidences:h+delta,destruction:q-e,odd:pop(oddActive)}
  }
  function makeCode(dirs,sizes){
    let h=dirs.length,l=basis(dirs).length;assert(dirs.every(x=>x>0n)&&l===Math.max(...dirs.map(x=>x.toString(2).length))&&sizes.length===h&&sizes.every(x=>x>=2&&x%2===0));
    let at=0,C=sizes.map(s=>{let B=(bit(s)-1n)<<BigInt(at);at+=s;return B}),n=at;
    let gs=C.map((z,i)=>({x:0n,z,r:2*Number(i%3===0)}));for(let j=0;j<l;j++)gs.push({x:C.reduce((a,B,i)=>dirs[i]&bit(j)?a|B:a,0n),z:0n,r:2*(j%2)});
    let p0=fromWord(0,range(n).map(i=>C.some(B=>(B&-B)===bit(i))?"Z":"I").join(""));
    return {gs,C,n,l,h,p0}
  }
  function shuffleCode(dirs,sizes){
    let z=makeCode(dirs,sizes),p=P.plant(z.gs,z.p0),perm=range(z.n);for(let i=z.n-1;i>0;i--){let j=rng()%(i+1);[perm[i],perm[j]]=[perm[j],perm[i]]}
    let pp=P.permute(z.gs,perm),gs=scramble(pp.gs,rng,"random"),M=P.model(gs,z.n),T=recognize(M);assert(!T.blocked&&T.ell===z.l&&T.h===z.h&&sort(T.C.map(c=>c.A)).join(",")===sort(z.C.map(pp.mask)).join(","),"recognition");
    let H=BigInt(rng())&(bit(z.n)-1n),S=BigInt(rng())&(bit(z.n)-1n),rot=P.model(gs.map(g=>localCliff(g,H,S)),z.n),U=recognize(rot);
    assert(!U.blocked&&U.ell===T.ell&&U.C.map(c=>String(c.A)).join(",")===T.C.map(c=>String(c.A)).join(",")&&U.types.map(t=>t.ix.join(",")).sort().join(";")===T.types.map(t=>t.ix.join(",")).sort().join(";"));tests.gaugeChecks++;
    return {M,T,rot,U,gs,n:z.n,p:pp.pauli(p),want:score(ledger(z.p0,z.n,"A",["A"]),price)};
  }
  function activation(T,groupSize=1,aligned=false){
    let {types,C,ell:l}=T,piv=[],selected=new Set();
    // In the aligned family, the deficient type sizes identify the
    // intended basis; recover that basis without the planted labels.
    let order=aligned?types.filter(c=>c.ix.length%groupSize===groupSize-1):types;
    for(let t of order){if(basis(piv.concat(t.x)).length>piv.length){piv.push(t.x);selected.add(t.ix[0])}}
    assert(piv.length===l);
    let blocks=[];
    for(let t of types){let units=t.ix.map(i=>C[i].A),split=t.ix.findIndex(i=>selected.has(i));
      if(split>=0){let B=units.splice(split,1)[0],a=B&-B;units.unshift(a);units.push(B^a)}
      if(aligned)assert(units.length%groupSize===0);
      // Keep the two pieces separated even for small classes.
      let g=groupSize;if(split>=0&&units.length<=g)g=units.length-1;
      for(let i=0;i<units.length;i+=g)blocks.push(units.slice(i,i+g).reduce((a,b)=>a|b,0n))
    }
    return sort(blocks)
  }
  function summary(v){return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,typeof x==="bigint"?String(x):x]))}
  function replay(x,B,oracle=false){
    let v=x.M.profile(B),r=P.auditParent(x.gs,x.n,B,x.p,"A".repeat(x.n),"A",["A"],price,v,"syndrome",oracle);assert(r.cost===x.want,"physical support certificate");
    return {cost:r.cost,rootStates:r.rootStates,localCandidates:r.leafStats.enumCandidates,treeTuples:r.leafStats.treeTuples,dualTransitions:r.leafStats.dualTransitions,syndromeAssignments:r.stats.syndromeAssignments,peakSyndrome:r.stats.syndromePeak,conditions:r.stats.conditions,slotPairs:r.stats.slotPairs}
  }
  // An exact comparison within whole-class homogeneous blocks, for all
  // nonzero direction types present and rank >=2. Every complement of
  // a homogeneous block contains the other types spanning X.
  function homogeneous(M,T){
    const {types,ell:l}=T;assert(l>=2&&types.length===2**l-1);
    let dp=new Map([[0,{E:0n,counts:[]}]]);for(let t of types){let next=new Map();for(let [b,o] of dp)for(let k=1;k<=t.ix.length;k++){let z=b+k,E=o.E+balancedE(t.ix.length,k),old=next.get(z);if(!old||E<old.E)next.set(z,{E,counts:o.counts.concat(k)})}dp=next}
    let best=null;for(let [b,o] of dp){let q=b-l,F=o.E+BigInt(b)*pow(q+1);if(!best||F<best.F)best={...o,b,q,F}}
    let blocks=[];for(let i=0;i<types.length;i++){let t=types[i],b=best.counts[i],u=Math.floor(t.ix.length/b),v=t.ix.length%b,at=0;for(let j=0;j<b;j++){let size=u+Number(j<v);blocks.push(t.ix.slice(at,at+size).reduce((a,c)=>a|T.C[c].A,0n));at+=size}}
    blocks=sort(blocks);let z=inspect(M,T,blocks);assert(z.a===0&&z.q===best.q&&z.F===best.F,"homogeneous reference");return {blocks,profile:z};
  }
  let small=[],scale=[],negative=[];
  for(let [dirs0,sizes] of [[[1,2,3],[2,2,2]],[[1,1,2,2],[2,2,2,2]],[[1,2,3,3],[2,2,2,2]],[[1,2,4,7],[2,2,2,2]],[[1,1,1,2,3],[2,2,2,2,2]],[[1,2,3],[4,2,2]]]){
    let x=shuffleCode(dirs0.map(BigInt),sizes),best=null,byA=Array(x.T.ell+1).fill(null),visits=0,maxDestruction=-Infinity,minPartition=null;
    for(let B of partitions(x.n)){let v=inspect(x.rot,x.U,B);visits++;if(best===null||v.F<best){best=v.F;minPartition=B}if(byA[v.a]===null||v.F<byA[v.a])byA[v.a]=v.F;maxDestruction=Math.max(maxDestruction,v.destruction)}
    tests.exhaustivePartitions+=visits;tests.smallCases++;
    // Same physical wire partition on original gauge, despite different
    // class basis coordinates after Clifford conjugation.
    let b=activation(x.T),u=inspect(x.M,x.T,b),z=inspect(x.M,x.T,minPartition);
    assert(u.a===x.T.ell&&u.z===x.T.ell&&u.e===2*x.T.ell&&u.q0===0&&u.delta===x.T.ell&&u.F===BigInt(x.T.h+x.T.ell)*(4n+pow(2*x.T.ell))&&z.F===best,"generic construction");
    tests.fullActivationCertificates++;
    let r=replay(x,minPartition,true),s=replay(x,b,true);assert(JSON.stringify(r.rootStates)===JSON.stringify(s.rootStates));tests.smallFullRootOracles+=2;
    small.push({n:x.n,h:x.T.h,ell:x.T.ell,visits,best:String(best),byActivation:byA.map(v=>v===null?null:String(v)),fullActivation:summary(u),maxDestruction,physicalCost:r.cost})
  }
  // Full nonzero-direction design, with balanced class incidences after
  // splitting one class from each of l independent directions.
  for(let [l,m,extra] of [[1,5,0],[2,4,0],[2,6,0],[2,8,0],[2,12,0],[2,14,0],[2,14,8],[3,2,0],[3,3,0],[3,4,0],[4,2,0]]){
    let ar=bestArity(l),dirs=[],sizes=[];for(let d=1;d<2**l;d++){let isBasis=(d&(d-1))===0,count=ar.t*m-Number(isBasis);for(let i=0;i<count;i++){dirs.push(BigInt(d));sizes.push(2)}}sizes[0]+=extra;
    let x=shuffleCode(dirs,sizes),B=activation(x.T,ar.t,true),v=inspect(x.M,x.T,B),vr=inspect(x.rot,x.U,B),target=BigInt((2**l-1)*m)*ar.num;
    assert(v.F===target&&vr.F===target&&v.a===l&&v.z===l&&v.j===2*l&&v.q0===0&&v.delta===l&&v.extraZ===l&&v.destruction===B.length-2*l,"aligned full activation");
    let lower=range(l).map(a=>lowerResidual((2**l-2**a)*ar.t*m-l,l,a));
    assert(lower.every(x=>x.F>=target),"global finite certificate");tests.lowerCertificates++;tests.fullActivationCertificates++;
    let run=replay(x,B);tests.largeRootReplays++;
    let ref=null,refRun=null;
    if(l>=2){let w=homogeneous(x.M,x.T);assert(w.profile.F>=target);ref={...summary(w.profile),partition:w.blocks.map(b=>b.toString(16))};if(w.profile.e<=12&&w.profile.A<=2000000n){refRun=replay(x,w.blocks);assert(JSON.stringify(refRun.rootStates)===JSON.stringify(run.rootStates));tests.referenceReplays++}else refRun={blocked:"REFERENCE_SYNDROME_CAP"}}
    scale.push({ell:l,m,n:x.n,h:x.T.h,k:x.M.k,arity:ar.t,globalF:String(target),zeroJLower:String(lower[0].F),partialLower:lower.map(summary),chosen:{...summary(v),partition:B.map(b=>b.toString(16))},run,homogeneous:ref,referenceRun:refRun})
  }
  // A rank-two finite-threshold certificate: exact integer lower bounds
  // checked over a wide range, alongside the analytic tail proof.
  for(let m=4;m<=128;m++){let h=9*m-2,F=96n*BigInt(m),z=lowerResidual(h,2,0),a=lowerResidual(6*m-2,2,1);assert(z.F>F&&a.F>F);tests.thresholdChecks++}
  // A coloop direction prevents unique recognition of a shared line.
  {let z=makeCode([1n,1n,2n],[2,2,2]),M=P.model(z.gs,z.n),a=recognize(M);assert(a.blocked==="SHARED_LINE_NOT_UNIQUE");tests.negativeControls++;negative.push({kind:"coloop-direction",...a})}
  {let z=makeCode([1n,2n,3n],[2,2,2]),M=P.model(z.gs,z.n),T=recognize(M);assert(!T.blocked);let B=T.C.map(c=>c.A),v=inspect(M,T,B);assert(v.a===0&&v.q0===v.q);tests.negativeControls++;negative.push({kind:"zero-J-with-dependencies",...summary(v)})}
  return {schema:"tgb36-v1",tests,small,scale,negative,qpu_seconds:0}
}
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const result=JSON.stringify(campaign(read("decoder.cjs"),read("factor.cjs"),read("hybrid.cjs"),read("intrinsic.cjs"),read("partition.cjs")),null,2)+"\n";
if(process.argv.includes("--verify")){if(read("receipt.json")!==result)throw Error("receipt mismatch");console.log("TGB36_RECEIPT_VERIFIED");}else process.stdout.write(result);
