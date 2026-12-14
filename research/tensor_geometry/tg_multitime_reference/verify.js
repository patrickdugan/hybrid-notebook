"use strict";
// Exact rational checks for multitime reference-audit memory prices.
// Node.js >= 18, no packages. All frontier calculations use BigInt.
const abs=x=>x<0n?-x:x;
function gcd(a,b){a=abs(a);b=abs(b);while(b){[a,b]=[b,a%b]}return a||1n}
function R(n,d=1n){n=BigInt(n);d=BigInt(d);if(!d)throw Error("zero denominator");if(d<0n){n=-n;d=-d}const g=gcd(n,d);return [n/g,d/g]}
const add=(a,b)=>R(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const sub=(a,b)=>R(a[0]*b[1]-b[0]*a[1],a[1]*b[1]);
const mul=(a,b)=>R(a[0]*b[0],a[1]*b[1]);
const div=(a,b)=>R(a[0]*b[1],a[1]*b[0]);
const cmp=(a,b)=>{const x=a[0]*b[1]-b[0]*a[1];return x<0n?-1:x>0n?1:0};
const str=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const pt=(p,c)=>({p,c});
const show=ps=>ps.map(x=>[str(x.p),str(x.c)]);
function width(d){d=BigInt(d);if(d<1n)throw Error("bad dimension");let b=0;while((1n<<BigInt(b))<d)b++;return b}
function options(d,L){
  d=BigInt(d);L=BigInt(L);if(d<2n||L<=0n)throw Error("bad stage");
  return Array.from({length:width(d)+1},(_,b)=>{
    const k=1n<<BigInt(b);return pt(R(k<d?k:d,d),R(BigInt(b)*L))
  });
}
function hull(points){
  const sorted=points.slice().sort((x,y)=>cmp(x.p,y.p)||cmp(x.c,y.c));
  const out=[];
  for(const x of sorted){
    if(out.length&&cmp(out[out.length-1].p,x.p)===0)continue;
    while(out.length>=2){
      const a=out[out.length-2],b=out[out.length-1];
      if(cmp(mul(sub(b.c,a.c),sub(x.p,b.p)),mul(sub(x.c,b.c),sub(b.p,a.p)))<0)break;
      out.pop();
    }
    out.push(x);
  }
  return out;
}
function at(h,f){
  if(cmp(f,R(0))<0||cmp(f,R(1))>0)throw Error("bad fidelity");
  if(cmp(f,h[0].p)<=0)return h[0].c;
  for(let i=1;i<h.length;i++){
    const a=h[i-1],b=h[i];
    if(cmp(f,b.p)<=0)return add(a.c,mul(div(sub(f,a.p),sub(b.p,a.p)),sub(b.c,a.c)));
  }
  throw Error("unreachable fidelity");
}
function exhaustive(stages){
  let points=[pt(R(1),R(0))];
  for(const [d,L] of stages){
    points=points.flatMap(x=>options(d,L).map(y=>pt(mul(x.p,y.p),add(x.c,mul(x.p,y.c)))));
  }
  return hull(points);
}
function backward(stages){
  let h=[pt(R(1),R(0))];
  for(const [d,L] of stages.slice().reverse()){
    h=hull(options(d,L).flatMap(y=>h.map(x=>pt(mul(y.p,x.p),add(y.c,mul(y.p,x.c))))));
  }
  return h;
}
function single(d,L,f){return at(hull(options(d,L)),f)}
function overlap(intervals,f){
  const times=[...new Set(intervals.flatMap(x=>[x[0],x[1]]))].sort((a,b)=>a-b);
  let lb=R(0),volume=0n,dtotal=1n;
  const cuts=[];
  for(const [s,t,d] of intervals){
    if(!Number.isSafeInteger(s)||!Number.isSafeInteger(t)||s>=t||BigInt(d)<2n)throw Error("bad interval");
    volume+=BigInt(t-s)*BigInt(width(d));dtotal*=BigInt(d);
  }
  for(let i=1;i<times.length;i++){
    const s=times[i-1],t=times[i],d=intervals.filter(x=>x[0]<=s&&x[1]>=t).reduce((p,x)=>p*BigInt(x[2]),1n);
    if(d===1n)continue;
    const cost=single(d,t-s,f);lb=add(lb,cost);
    cuts.push({s,t,dimension:String(d),lower:str(cost)});
  }
  const a=R(1,dtotal),mix=cmp(f,a)<=0?R(0):div(sub(f,a),sub(R(1),a));
  return {cuts,lower:str(lb),all_or_nothing_upper:str(mul(R(volume),mix))};
}
// Joint branch constraints for two crossing qubit port intervals [0,2],[1,3].
// Pure branch tensor order is R1,R2,B1,B2. If both exterior cuts
// have rank one, the exterior legs factor and joint Bell fidelity <=1/4.
function crossingQubitFrontier(){
  const points=[];
  for(let a=0;a<=1;a++)for(let b=0;b<=2;b++)for(let c=0;c<=1;c++){
    let f=R(1);
    for(const g of [R(1n<<BigInt(a),2),R(1n<<BigInt(b),4),R(1n<<BigInt(c),2)]){
      if(cmp(g,f)<0)f=g;
    }
    if(a===0&&c===0)f=R(1,4);
    points.push(pt(f,R(a+b+c)));
  }
  return hull(points);
}
function run(){
  let tests=0;
  function eq(a,b,label){tests++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+": "+JSON.stringify(a)+" != "+JSON.stringify(b))}
  const two=[[2,1],[2,1]],three=[[2,1],[2,1],[2,1]];
  eq(show(backward(two)),[["1/4","0"],["1/2","1/2"],["1","2"]],"two-stage hull");
  eq(str(at(backward(two),R(3,4))),"5/4","global two-stage cost");
  eq(str(add(single(2,1,R(3,4)),single(2,1,R(3,4)))),"1","independent marginal floor");
  eq(show(backward(three)),[["1/8","0"],["1/4","1/4"],["1/2","1"],["1","3"]],"three-stage hull");
  eq(str(at(backward(three),R(3,4))),"2","three-stage at 3/4");
  eq(show(hull(options(257,1))),[["1/257","0"],["256/257","8"],["1","9"]],"nonbinary dimension interior width");
  eq(show(hull(options(289,1))),[["1/289","0"],["1","9"]],"order-17 dimension");
  eq(str(single(289,1,R(999,1000))),"287711/32000","order-17 mean width");
  for(const d of [2,4,8,16])for(let m=1;m<=5;m++){
    const a=R(1,d),c=R(width(d)*3),stages=Array.from({length:m},()=>[d,3]);
    const expected=[];
    for(let k=0;k<=m;k++){let p=R(1);for(let j=0;j<m-k;j++)p=mul(p,a);expected.push(pt(p,mul(mul(R(k),c),p)))}
    eq(show(backward(stages)),show(expected),"equal-stage closed form");
    eq(show(exhaustive(stages)),show(backward(stages)),"forward vs backward");
  }
  const mixed=[[[2,3],[4,1],[8,2]],[[3,2],[5,4],[2,1]],[[257,1],[2,2]],[[7,2],[9,3],[4,5],[3,1]],[[289,4],[257,2],[4,1]]];
  for(const stages of mixed)eq(show(exhaustive(stages)),show(backward(stages)),"heterogeneous forward vs backward");
  const intervals=[[0,2,2],[1,3,2]],o=overlap(intervals,R(3,4)),perfect=overlap(intervals,R(1));
  eq(o.lower,"7/3","overlap lower");eq(o.all_or_nothing_upper,"8/3","overlap upper");
  eq(perfect.lower,"4","perfect overlap");eq(perfect.all_or_nothing_upper,"4","perfect overlap construction");
  const enough=n=>20n*999n**BigInt(n)<=1000n**BigInt(n);
  eq(enough(2994),false,"2994 shots insufficient");eq(enough(2995),true,"2995 shots sufficient");
  const crossing=crossingQubitFrontier();
  eq(show(crossing),[["1/4","0"],["1","4"]],"joint crossing-port rank-vector hull");
  eq(str(at(crossing,R(3,4))),"8/3","exact crossing optimum");
  eq(str(at(crossing,R(1,2))),"4/3","exact crossing optimum at half");
  const ticks=3657905,rate=single(289,1,R(999,1000));
  return {status:"PASS",tests,arithmetic:"exact BigInt fractions",qpu_seconds:0,
    sequential:{two_stage_frontier:show(backward(two)),two_stage_f_3_4:str(at(backward(two),R(3,4))),marginal_floor:"1",three_stage_frontier:show(backward(three)),
      mixed_examples:mixed.map(stages=>({stages,frontier:show(backward(stages))}))},
    overlap:{intervals,f:"3/4",...o,exact_at_one:perfect.lower,joint_rank_frontier:show(crossing),exact_at_f_3_4:str(at(crossing,R(3,4)))},
    order17_exact_channel_reference_audit:{dimension:289,target_f:"999/1000",fixed_qubits:9,mean_qubits:str(rate),conditional_clock_ticks:ticks,mean_qubit_ticks:str(mul(rate,R(ticks))),fixed_qubit_ticks:9*ticks,previous_fourier_fixed_floor:25605335,previous_checkpoint_graph_optimum:406475474},
    binomial:{all_pass_shots:2995,confidence:"95% one-sided",lower_f_target:"999/1000"}};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
