"use strict";
// TGB-MT02. Exact finite checks of the interval-packing reduction.
// Node >=18. No dependencies. All fidelity comparisons use BigInt.
function assert(x,msg){if(!x)throw Error(msg)}
function instance(intervals,caps){
  const times=[...new Set(intervals.flat())].sort((a,b)=>a-b);
  const widths=times.slice(1).map((t,j)=>t-times[j]);
  assert(intervals.length>0&&intervals.every(([s,t])=>Number.isSafeInteger(s)&&Number.isSafeInteger(t)&&s<t),"invalid intervals");
  const active=widths.map((_,j)=>intervals.map(([s,t])=>s<=times[j]&&t>=times[j+1]));
  const cap=caps??active.map(row=>row.filter(Boolean).length);
  assert(cap.length===widths.length&&cap.every(x=>Number.isSafeInteger(x)&&x>=0),"invalid caps");
  return {intervals,times,widths,active,cap};
}
function enumerate(I){
  const m=I.intervals.length;
  assert(m<=24,"finite subset enumeration limit");
  const best=Array(m+1).fill(null);best[0]=0n;
  let max=0;
  for(let mask=1;mask<2**m;mask++){
    const ids=Array.from({length:m},(_,i)=>i).filter(i=>mask&(1<<i));
    if(I.active.some((row,j)=>ids.reduce((v,i)=>v+Number(row[i]),0)>I.cap[j]))continue;
    const k=ids.length,c=ids.reduce((v,i)=>v+BigInt(I.intervals[i][1]-I.intervals[i][0]),0n);
    if(best[k]===null||c<best[k])best[k]=c;
    max=Math.max(max,k);
  }
  return {max,best};
}
// Independent dual: enumerate cut sets, maximizing coverage minus capacity.
function dual(I){
  const m=I.intervals.length,n=I.widths.length;
  assert(n<=24,"finite cut enumeration limit");
  let deficit=0,witness=0;
  for(let mask=0;mask<2**n;mask++){
    let cost=0;const hit=Array(m).fill(false);
    for(let j=0;j<n;j++)if(mask&(1<<j)){
      cost+=I.cap[j];for(let i=0;i<m;i++)hit[i]||=I.active[j][i];
    }
    const d=hit.filter(Boolean).length-cost;
    if(d>deficit){deficit=d;witness=mask}
  }
  return {max:m-deficit,deficit,witness};
}
function greedy(I){
  // Third finite check, not used in the proof.
  const kept=new Set();
  for(let j=0;j<I.widths.length;j++){
    for(let i=0;i<I.intervals.length;i++)if(I.intervals[i][0]===I.times[j])kept.add(i);
    const now=[...kept].filter(i=>I.active[j][i]).sort((a,b)=>I.intervals[b][1]-I.intervals[a][1]||b-a);
    while(now.length>I.cap[j])kept.delete(now.shift());
  }
  return kept.size;
}
function hull(costs,m){
  const pts=[];
  for(let k=0;k<costs.length;k++)if(costs[k]!==null){
    const x={p:1n<<BigInt(k),c:costs[k],k};
    while(pts.length>=2){
      const a=pts[pts.length-2],b=pts[pts.length-1];
      if((b.c-a.c)*(x.p-b.p)<(x.c-b.c)*(b.p-a.p))break;
      pts.pop();
    }
    pts.push(x);
  }
  return pts;
}
function gcd(a,b){if(a<0n)a=-a;if(b<0n)b=-b;while(b){[a,b]=[b,a%b]}return a||1n}
function frac(n,d){const g=gcd(n,d);return String(n/g)+(d/g===1n?"":"/"+String(d/g))}
function at(h,m,n,d){
  n=BigInt(n);d=BigInt(d);
  assert(d>0n&&n>=0n&&n<=d,"invalid target");
  const denom=1n<<BigInt(m),f=n*denom;
  if(f<=d*h[0].p)return "0";
  for(let i=1;i<h.length;i++){
    const a=h[i-1],b=h[i];
    if(f<=d*b.p){
      const den=d*(b.p-a.p);
      return frac(a.c*den+(f-d*a.p)*(b.c-a.c),den);
    }
  }
  return "INFEASIBLE";
}
function profile(intervals,caps,n=3,d=4){
  const I=instance(intervals,caps),e=enumerate(I),z=dual(I);
  assert(e.max===z.max&&e.max===greedy(I),"three solvers disagree");
  const m=intervals.length,h=hull(e.best,m);
  return {intervals,caps:I.cap,maximum_routes:e.max,deficit:z.deficit,dual_cut_indices:I.widths.map((_,j)=>j).filter(j=>z.witness&(1<<j)),frontier:h.map(x=>[frac(x.p,1n<<BigInt(m)),String(x.c)]),target:frac(BigInt(n),BigInt(d)),cost:at(h,m,n,d)};
}
function rng(seed){
  let x=seed>>>0;
  return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x%n};
}
// Exact overlap inequality for integer MPS tensors and matching Bell targets.
function testTensor(rand,pairs){
  const m=pairs.length,N=2*m;
  const bonds=[1,...Array.from({length:N-1},()=>1+rand(4)),1];
  const cores=Array.from({length:N},(_,j)=>Array.from({length:bonds[j]*2*bonds[j+1]},()=>BigInt(rand(7)-3)));
  let norm=0n,overlap=0n;
  for(let mask=0;mask<2**N;mask++){
    let row=[1n];
    for(let j=0;j<N;j++){
      const bit=(mask>>j)&1;
      const next=Array(bonds[j+1]).fill(0n);
      for(let a=0;a<bonds[j];a++)for(let b=0;b<bonds[j+1];b++)next[b]+=row[a]*cores[j][(a*2+bit)*bonds[j+1]+b];
      row=next;
    }
    const z=row[0];norm+=z*z;
    if(pairs.every(([a,b])=>((mask>>a)&1)===((mask>>b)&1)))overlap+=z;
  }
  if(norm===0n)return {cuts:0,nonzero:false};
  const square=overlap*overlap;
  let cuts=0;
  for(let mask=0;mask<2**(N-1);mask++){
    let hit=0,prod=1n;
    for(const [a,b] of pairs)if(Array.from({length:b-a},(_,j)=>j+a).some(j=>mask&(1<<j)))hit++;
    for(let j=0;j<N-1;j++)if(mask&(1<<j))prod*=BigInt(bonds[j+1]);
    assert(square<=norm*prod*(1n<<BigInt(m-hit)),"multi-cut tensor inequality failed");
    cuts++;
  }
  const caps=bonds.slice(1,-1).map(r=>r===1?0:r===2?1:2);
  const I=instance(pairs,caps);
  const k=enumerate(I).max;
  assert(square<=norm*(1n<<BigInt(k)),"interval-packing overlap inequality failed");
  return {cuts,nonzero:true};
}
function run(){
  let tests=0,packingCases=0,routeCases=0,tensorCases=0,tensorCuts=0,zeroTensors=0;
  const check=(x,msg)=>{assert(x,msg);tests++};
  const r=rng(20261214);
  const examples={
    crossing:profile([[0,2],[1,3]]),
    crossing_cap_one:profile([[0,2],[1,3]],[1,1,1]),
    crossing_cap_one_half:profile([[0,2],[1,3]],[1,1,1],1,2),
    unequal_durations:profile([[0,1],[1,11]],undefined,1,2),
    three_nested:profile([[0,6],[1,5],[2,4]],undefined,3,4),
    disjoint_eight:profile(Array.from({length:8},(_,i)=>[i,i+1]),undefined,1,2),
    cap_variable:profile([[0,4],[1,3],[2,6],[4,7],[5,8]],[1,2,1,1,2,1,1,1],1,2)
  };
  check(examples.crossing.cost==="8/3","crossing exact cost");
  check(examples.crossing_cap_one.cost==="INFEASIBLE","hard cap infeasible");
  check(examples.crossing_cap_one_half.cost==="2","hard cap feasible cost");
  check(examples.unequal_durations.cost==="1","short port preferred");
  check(examples.disjoint_eight.cost==="1016/255","many-disjoint example");
  const all=[];for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)all.push([a,b]);
  function visit(list,start){
    if(list.length){
      const I0=instance(list);
      const C=4**I0.widths.length;
      for(let code=0;code<C;code++){
        const caps=I0.widths.map((_,j)=>Math.floor(code/4**j)%4),I=instance(list,caps);
        const e=enumerate(I),z=dual(I);
        check(e.max===z.max&&e.max===greedy(I),"exhaustive packing mismatch");packingCases++;
        for(let k=0;k<=e.max;k++){check(e.best[k]!==null,"cardinality hole");routeCases++}
      }
    }
    if(list.length<3)for(let i=start;i<all.length;i++)visit([...list,all[i]],i);
  }
  visit([],0);
  for(let t=0;t<300;t++){
    const m=1+r(8),ints=[];
    for(let i=0;i<m;i++){const a=r(9),b=a+1+r(9-a);ints.push([a,b])}
    const I0=instance(ints),I=instance(ints,I0.widths.map(()=>r(m+1)));
    const e=enumerate(I),z=dual(I);
    check(e.max===z.max&&e.max===greedy(I),"random packing mismatch");packingCases++;
  }
  for(let t=0;t<400&&tensorCases<160;t++){
    const m=2+r(3),legs=Array.from({length:2*m},(_,i)=>i),pairs=[];
    while(legs.length){const a=legs.shift(),b=legs.splice(r(legs.length),1)[0];pairs.push([a,b])}
    const z=testTensor(r,pairs);if(z.nonzero){tensorCases++;tensorCuts+=z.cuts}else zeroTensors++;
  }
  check(tensorCases===160,"nonzero integer tensor fixtures");
  let p=0;
  for(let a=1;a<=3;a++)for(let b=1;b<=3;b++)if(a*b<=8)p=Math.max(p,a*b);
  check(p===6,"nonbinary independent compression counterexample");
  return {status:"PASS",assertions:tests,packing_cases:packingCases,cardinality_checks:routeCases,integer_tensor_cases:tensorCases,integer_tensor_cut_checks:tensorCuts,zero_tensor_draws:zeroTensors,examples,nonbinary:{joint_rank:8,product_rank_max:p,joint_acceptance:"8/9",product_acceptance:"2/3"},qpu_seconds:0};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
