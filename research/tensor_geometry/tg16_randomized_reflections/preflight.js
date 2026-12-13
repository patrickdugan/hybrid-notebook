"use strict";
// TGB-16 CPU preflight. Node.js, standard library only; also runs in V8.
// Inherited spectrum upper bounds and row/check costs, TGB-15 pinned receipt:
const PARENT = "9c9b78d2f9c78bd1a5ed506ec5e3ee089fb121ba";
const PARENT_RECEIPT_BLOB = "4dab78442c50d678e46d6a1276fd2e2e15882ac1";
const FIXTURES = [
  {
    "q": 11,
    "g": [
      1,
      1,
      1,
      -1,
      -1,
      1,
      -1,
      1,
      1,
      -1,
      -1
    ],
    "levels": [
      "198090199457/1000000000000",
      "198090199457/500000000000",
      "334138454087/500000000000",
      "58999263892981/60500000000000",
      "1"
    ],
    "leak": "1/1024",
    "checks": 280,
    "row": 8578,
    "baseline": "867952/3",
    "oldMirror": 157
  },
  {
    "q": 13,
    "g": [
      1,
      1,
      -1,
      1,
      -1,
      -1,
      -1,
      1,
      1,
      1,
      -1,
      1,
      -1
    ],
    "levels": [
      "2510189651/20000000000",
      "2510189651/10000000000",
      "2510189651/5000000000",
      "416699438473/500000000000",
      "1"
    ],
    "leak": "1/4096",
    "checks": 280,
    "row": 10292,
    "baseline": "869506/3",
    "oldMirror": 157
  },
  {
    "q": 17,
    "g": [
      1,
      -1,
      -1,
      1,
      1,
      1,
      1,
      1,
      -1,
      1,
      -1,
      -1,
      -1,
      -1,
      -1,
      1,
      1
    ],
    "levels": [
      "124603978953/1000000000000",
      "124603978953/500000000000",
      "114850407523/250000000000",
      "111452165071379/144500000000000",
      "288/289",
      "1"
    ],
    "leak": "1/256",
    "checks": 346,
    "row": 8777,
    "baseline": "1195243/3",
    "oldMirror": 192
  },
  {
    "q": 29,
    "g": [
      1,
      1,
      -1,
      1,
      -1,
      1,
      1,
      1,
      -1,
      -1,
      -1,
      1,
      -1,
      1,
      1,
      -1,
      -1,
      1,
      -1,
      1,
      1,
      1,
      -1,
      -1,
      -1,
      1,
      -1,
      1,
      -1
    ],
    "levels": [
      "46062176669/500000000000",
      "46062176669/250000000000",
      "45923254529/125000000000",
      "75444307971/125000000000",
      "371008911037141/420500000000000",
      "1"
    ],
    "leak": "9/1024",
    "checks": 350,
    "row": 11496,
    "baseline": "1202102/3",
    "oldMirror": 196
  }
];

function check(ok, msg) { if (!ok) throw Error(msg); }
function gcd(a,b) { a=a<0n?-a:a; b=b<0n?-b:b; while(b) [a,b]=[b,a%b]; return a; }
class R {
  constructor(a,b=1n) { a=BigInt(a); b=BigInt(b); check(b!==0n,"zero denominator"); if(b<0n){a=-a;b=-b;} const g=gcd(a,b); this.a=a/g; this.b=b/g; }
  static of(x) { if(x instanceof R)return x; const [a,b="1"]=String(x).split("/");return new R(a,b); }
  add(x){x=R.of(x);return new R(this.a*x.b+x.a*this.b,this.b*x.b);}
  sub(x){x=R.of(x);return this.add(new R(-x.a,x.b));}
  mul(x){x=R.of(x);return new R(this.a*x.a,this.b*x.b);}
  div(x){x=R.of(x);return new R(this.a*x.b,this.b*x.a);}
  cmp(x){x=R.of(x); const t=this.a*x.b-x.a*this.b;return t<0n?-1:t>0n?1:0;}
  str(){return this.b===1n?String(this.a):this.a+"/"+this.b;}
  num(){return Number(this.a)/Number(this.b);}
}
const f=R.of, min=(a,b)=>a.cmp(b)<=0?a:b, max=(a,b)=>a.cmp(b)>=0?a:b;
const TV=f("1/1000"), mod=(x,q)=>((x%q)+q)%q;
const bit=(x,i)=>(x>>i)&1;
function price(levelStrings,gap){
  const L=levelStrings.map(f), target=max(f(0),f(1).sub(TV.div(gap)));
  const hard=L.findIndex(v=>v.cmp(target)>=0);
  check(hard>=0,"missing level");
  let best=null;
  if(hard===0)best={mean:f(0),slope:f(0),intercept:f(0),pair:[0,0],p:f(0)};
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){
    if(L[i].cmp(target)>0||L[j].cmp(target)<0||L[i].cmp(L[j])===0)continue;
    const slope=f(j-i).div(L[j].sub(L[i])), intercept=f(i).sub(slope.mul(L[i]));
    if(L.some((v,b)=>intercept.add(slope.mul(v)).cmp(b)>0))continue;
    const p=target.sub(L[i]).div(L[j].sub(L[i])), mean=intercept.add(slope.mul(target));
    check(f(i).add(p.mul(j-i)).cmp(mean)===0,"primal/dual mismatch");
    if(best===null||mean.cmp(best.mean)<0)best={mean,slope,intercept,pair:[i,j],p};
  }
  check(best!==null,"no supporting line");
  return {hard_bits:hard,mean:best.mean.str(),mean_decimal:best.mean.num(),
    dual:[best.intercept.str(),best.slope.str()],primal:[...best.pair,best.p.str()],
    excluded_cap_rejection:hard?gap.mul(f(1).sub(L[hard-1])).str():null};
}
// Exact reversible circuit on canonical inputs. Gate tuples are X, CX, CCX.
// Probe p controls the permutation. Scratch reused by comparator and adder.
function compile(q,c) {
  check(Number.isInteger(q)&&q>=3&&q<2**15&&q%2===1&&c>=0&&c<q&&Number.isInteger(c),"domain");
  const m=Math.ceil(Math.log2(q)), N=2**m, p=2*m+1, carry=2*m, flag=2*m+2;
  const gates=[], reg=Array.from({length:m},(_,i)=>i), src=reg.map(i=>m+i);
  const X=(a)=>gates.push(["X",a]), CX=(a,b)=>gates.push(["CX",a,b]), CCX=(a,b,t)=>gates.push(["CCX",a,b,t]);
  function mcx(cs,t){
    if(cs.length===1){CX(cs[0],t);return;}
    if(cs.length===2){CCX(cs[0],cs[1],t);return;}
    const begin=gates.length;
    CCX(cs[0],cs[1],src[0]);
    for(let i=2;i<cs.length-1;i++)CCX(src[i-2],cs[i],src[i-1]);
    const chain=gates.slice(begin);
    CCX(src[cs.length-3],cs[cs.length-1],t);
    gates.push(...chain.reverse());
  }
  // Disjoint first-differing-bit predicates, XOR into flag.
  function compare(){
    for(let i=m-1;i>=0;i--)if(!bit(c,i)){
      const cs=[i], zeros=[];
      for(let j=i+1;j<m;j++){cs.push(j);if(!bit(c,j))zeros.push(j);}
      zeros.forEach(X); mcx(cs,flag); zeros.forEach(X);
    }
  }
  const split=c!==q-1; // all canonical b<=c in fixed mirror case
  if(split)compare();
  reg.forEach(i=>CX(p,i)); // controlled one's complement
  const u=(c+1)%N,v=(c+1+q)%N;
  const start=gates.length;
  for(let i=0;i<m;i++){
    if(bit(u,i))CX(p,src[i]);
    if(split&&bit(u^v,i))CCX(p,flag,src[i]);
  }
  const load=gates.slice(start);
  // Cuccaro majority/unmajority, discarding final carry (addition modulo 2^m).
  // Full final MAJ/UMA is retained to match the inherited fixed-mirror price.
  for(let i=0;i<m;i++){
    const a=src[i],b=reg[i],k=i?src[i-1]:carry;
    CX(a,b);CX(a,k);CCX(k,b,a);
  }
  for(let i=m-1;i>=0;i--){
    const a=src[i],b=reg[i],k=i?src[i-1]:carry;
    CCX(k,b,a);CX(a,k);CX(k,b);
  }
  gates.push(...load.reverse());
  if(split)compare(); // same flag after reflection, hence cleared
  const hist={X:0,CX:0,CCX:0};
  for(const [op,...ws] of gates){check(new Set(ws).size===ws.length,"aliased gate");hist[op]++;}
  return {m,p,flag,width:split?2*m+3:2*m+2,gates,hist,
    // same model as TGB-15: 15 per CCX, 2 H, m+1 probe/register M, m other shore M
    operations:hist.X+hist.CX+15*hist.CCX+2*m+3,
    T_count:7*hist.CCX,peak:(split?2*m+3:2*m+2)+m};
}
function replay(circuit,b,p){
  let x=b|(p<<circuit.p);
  for(const [op,...ws] of circuit.gates){
    if(ws.slice(0,-1).every(i=>bit(x,i))) x^=1<<ws.at(-1);
  }
  return x;
}
function checkPermutation(q,c,circuit) {
  let n=0;
  for(let p=0;p<2;p++)for(let b=0;b<q;b++){
    const y=p?mod(c-b,q):b;
    check(replay(circuit,b,p)===(y|(p<<circuit.p)),"permutation/garbage q="+q+" c="+c+" b="+b+" p="+p);
    n++;
  }
  // Inactive branch is also clean on all noncanonical words.
  for(let b=q;b<2**circuit.m;b++){check(replay(circuit,b,0)===b,"inactive padding");n++;}
  return n;
}
// Averaging identities: each ordered pair of local coordinates has exactly
// one reflection c=x+y (mod q). Signed row/column numerators are integers.
// Verify commutation P_A P_B=Pi entrywise with unnormalized numerator q^2.
function identities(q,g,d){
  const sign=(a,b)=>g[mod(a+d*b,q)];
  const counts=Array.from({length:q},()=>Array(q).fill(0));
  for(let c=0;c<q;c++)for(let x=0;x<q;x++)counts[x][mod(c-x,q)]++;
  check(counts.every(row=>row.every(v=>v===1)),"reflection coverage");
  let n=0;
  for(let a=0;a<q;a++)for(let b=0;b<q;b++)for(let x=0;x<q;x++)for(let y=0;y<q;y++){
    const target=sign(a,b)*sign(x,y);
    const AB=sign(a,b)*sign(x,b)*sign(x,b)*sign(x,y);
    const BA=sign(a,b)*sign(a,y)*sign(a,y)*sign(x,y);
    check(AB===target&&BA===target,"projector product"); n++;
  }
  return n;
}
function run(){
  const out={status:"CPU_PREFLIGHT",parent:PARENT,parent_receipt_blob:PARENT_RECEIPT_BLOB,
    qpu_seconds:0,fixture_count:FIXTURES.length,canonical_and_inactive_basis_cases:0,
    signed_projector_entry_checks:0,public_scalar_fixtures:0,orders:[]};
  for(const t of FIXTURES){
    const q=t.q, cs=Array.from({length:q},(_,c)=>compile(q,c));
    for(let c=0;c<q;c++)out.canonical_and_inactive_basis_cases+=checkPermutation(q,c,cs[c]);
    check(cs[q-1].operations===t.oldMirror,"fixed reflection inherited cost");
    for(let d=1;d<q;d++){out.signed_projector_entry_checks+=identities(q,t.g,d);out.public_scalar_fixtures++;}
    const avg=f(cs.reduce((s,x)=>s+x.operations,0)).div(q), peak=Math.max(...cs.map(x=>x.peak));
    const eta=f(1).sub(t.leak), w=f(1).div(f(1).add(eta.mul(2))), gamma=eta.mul(w);
    const cases=[["bilateral_mirror",f("1/4"),f(0)],["gap_optimal_hybrid",gamma,w],["two_rows",eta.div(2),f(1)]];
    // Retain the finite TGB-15 row gap using the less expensive mirror.
    const refGap=min(f(1).sub(f(0)),eta).div(3);
    cases.push(["matched_gap_hybrid",refGap,f("1/3")]);
    // Optional q17 cost-driven policy with explicit margin over .289.
    if(q===17){const g=f("3/10");cases.push(["margin_030_hybrid",g,g.div(eta)]);}
    const profiles=cases.map(([name,gap,rowWeight])=>{
      // On canonical inputs, gap=min((1-w)/2,w*eta) for hybrid;
      // both families give perfect completeness, no Fourier readout needed.
      if(name.includes("hybrid"))check(min(f(1).sub(rowWeight).div(2),rowWeight.mul(eta)).cmp(gap)>=0,"hybrid gap");
      const ops=f(2*t.checks).add(f(t.row).mul(rowWeight)).add(avg.mul(f(1).sub(rowWeight)));
      const bound=price(t.levels,gap);
      return {name,gap:gap.str(),row_weight:rowWeight.str(),...bound,mean_ops_upper:ops.str(),
        mean_ops_decimal:ops.num(),improvement_vs_inherited_row:f(t.baseline).div(ops).num()};
    });
    out.orders.push({q,mirror_mean:avg.str(),mirror_min:Math.min(...cs.map(x=>x.operations)),
      mirror_max:Math.max(...cs.map(x=>x.operations)),mirror_peak:peak,mirror_operations_by_c:cs.map(x=>x.operations),
      row_cost_upper:t.row,range_check_cost:2*t.checks,profiles});
  }
  const p=out.orders.find(t=>t.q===17).profiles;
  check(p.find(x=>x.name==="gap_optimal_hybrid").hard_bits===5,"order17 hard bound");
  check(p.find(x=>x.name==="gap_optimal_hybrid").mean==="30989/7500","order17 mean");
  return out;
}
if(typeof module!=="undefined" && require.main===module)console.log(JSON.stringify(run(),null,2));
