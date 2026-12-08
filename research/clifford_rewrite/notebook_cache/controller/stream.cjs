"use strict";
const J=require("../separator/ix69.cjs");
const assert=require("node:assert/strict");
const LET="IXYZ";
const BITS=[[0,0],[1,0],[1,1],[0,1]],fromBits=(x,z)=>x?(z?2:1):(z?3:0);
const ONE={
 h:["I","Z","y","X"],s:["I","y","X","Z"],sdg:["I","Y","x","Z"],
 x:["I","X","y","z"],y:["I","x","Y","z"],z:["I","x","y","Z"],
 sx:["I","X","z","Y"],sxdg:["I","X","Z","y"]
};
const INVERSE={h:"h",x:"x",y:"y",z:"z",s:"sdg",sdg:"s",sx:"sxdg",sxdg:"sx",cx:"cx",cz:"cz",swap:"swap"};
function get(p,q){return (p>>>(2*q))&3}
function put(p,q,v){return ((p&~(3<<(2*q)))|(v<<(2*q)))>>>0}
function pull(gs,p){let neg=false;
 function one(op,q){const v=ONE[op][get(p,q)];neg=neg!== (v!==v.toUpperCase());p=put(p,q,LET.indexOf(v.toUpperCase()))}
 function cx(c,t){const [xc,zc]=BITS[get(p,c)],[xt,zt]=BITS[get(p,t)];neg=neg!==!!(xc&zt&(xt^zc^1));p=put(put(p,c,fromBits(xc,zc^zt)),t,fromBits(xt^xc,zt))}
 for(let i=gs.length-1;i>=0;i--){const [op,a,b]=gs[i];if(ONE[op])one(op,a);else if(op==="cx")cx(a,b);else if(op==="cz"){one("h",b);cx(a,b);one("h",b)}else if(op==="swap"){const v=get(p,a);p=put(put(p,a,get(p,b)),b,v)}else throw Error("unsupported suffix")}
 return [p,neg?-1n:1n];
}
function invert(gs){return gs.slice().reverse().map(([op,...q])=>[INVERSE[op],...q])}
const tails=[
 [],[["h",0],["h",0]],[["z",0]],[["cx",0,1]],[["h",1],["cz",0,1],["h",1]],
 [["s",0]],[["sdg",0]],[["sx",0]],[["sxdg",0]],[["swap",0,1]]
];
function rng(seed){let x=seed>>>0;return m=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%m}}
function base(n,depth,seed){
 const rand=rng(seed),ps=[],gates=[],amps=[];let basis=[];
 for(let i=0;i<depth;i++){
  let p=0;
  if(i>=depth-6){
   while(true){p=1+rand(4**n-1);let x=p;for(const v of basis)if(x&v.bit)x^=v.p;if(x){basis.push({p:x,bit:2**(31-Math.clz32(x))});break}}
  }else p=1+rand(4**n-1);
  const a=rand(2)?3:4,b=(a===3?4:3)*(rand(2)?1:-1);
  ps.push(p);amps.push({p,a,b,d:5});gates.push({p,c:a*a-b*b,s:2*a*b,d:25});
 }
 assert.equal(basis.length,6);
 return {n,depth,seed,gates,amps,den:25n**BigInt(depth)};
}
function fixture(B,pattern){
 const random=rng(B.seed+701),max=4**B.n,arrivals=[],seen=new Set();
 function fresh(){let p;do{p=1+random(max-1)}while(seen.has(p));seen.add(p);return p}
 const first=Array.from({length:8},fresh),cones=Array.from({length:2},fresh);
 const suffix=B.gates.slice(-6).map(g=>g.p);
 for(let t=0;t<8;t++){
  let roots=[];
  if(pattern==="repeat")roots=first.slice();
  else if(pattern==="cone"){
   // Disjoint positive roots in two constructed rank-six suffix cosets.
   // Branch dependencies can overlap at the separator; no asserted full orbit.
   for(let i=0;i<8;i++){let p=cones[t%2],k=4*(t>>1)+(i>>1);for(let b=0;b<6;b++)if((k>>b)&1)p^=suffix[b];p^=(i&1)?suffix[5]:0;roots.push(p>>>0)}
  }else if(pattern==="disjoint")roots=Array.from({length:8},fresh);
  else throw Error(pattern);
  assert.equal(new Set(roots).size,roots.length);
  arrivals.push(roots.map((root,i)=>{
    const tail=(t*3+i)%tails.length,p=pull(invert(tails[tail]),root)[0],back=pull(tails[tail],p);
    assert.equal(back[0],root);return {tail,p};
  }));
 }
 return arrivals;
}
function parity(x){x^=x>>>16;x^=x>>>8;x^=x>>>4;return (0x6996>>>(x&15))&1}
function masks(p,n){let flip=0,z=0,y=0;for(let q=0;q<n;q++){const v=get(p,q);if(v===1||v===2)flip|=1<<q;if(v===2||v===3)z|=1<<q;if(v===2)y++}return [flip,z,y]}
function iph(a,b,k){return k===0?[a,b]:k===1?[-b,a]:k===2?[-a,-b]:[b,-a]}
function blank(n){return {r:new BigInt64Array(2**n),i:new BigInt64Array(2**n),den:1n}}
function bytes(S){return S.r.byteLength+S.i.byteLength}
function norm(S){let a=0n;for(let j=0;j<S.r.length;j++)a+=S.r[j]**2n+S.i[j]**2n;return a}
function prepare(B){
 let S=blank(B.n);S.r[0]=1n;
 for(const g of B.amps){const T=blank(B.n),a=BigInt(g.a),b=BigInt(g.b),[f,z,y]=masks(g.p,B.n);
  for(let j=0;j<S.r.length;j++){
   const x=S.r[j],w=S.i[j],k=j^f,[r,i]=iph(x,w,(y+2*parity(z&j)+3)&3);
   T.r[j]+=a*x;T.i[j]+=a*w;T.r[k]+=b*r;T.i[k]+=b*i;
  }
  T.den=S.den*25n;S=T;
 }
 assert.equal(norm(S),B.den);S.den=B.den;return S;
}
function expect(S,p,n){const [f,z,y]=masks(p,n);let r=0n,i=0n;
 for(let j=0;j<S.r.length;j++){const k=j^f,[a,b]=iph(S.r[j],S.i[j],(y+2*parity(z&j))&3),c=S.r[k],d=S.i[k];r+=c*a+d*b;i+=c*b-d*a}
 assert.equal(i,0n);assert(r<=S.den&&r>=-S.den);return r;
}
// Independent suffix reference: exact Gaussian integer gate action in the
// computational basis, avoiding any signed tableau in the reference.
function applyGate(S,g,n){const [op,a,b]=g,T=blank(n),f=1<<a;
 const add=(j,r,i)=>{T.r[j]+=r;T.i[j]+=i};
 for(let j=0;j<S.r.length;j++){
  const r=S.r[j],i=S.i[j],u=!!(j&f);
  if(op==="h"){add(j&~f,r,i);add(j|f,u?-r:r,u?-i:i)}
  else if(op==="s"||op==="sdg"){const [x,y]=iph(r,i,u?(op==="s"?1:3):0);add(j,x,y)}
  else if(op==="sx"||op==="sxdg"){add(j,r,i);const [x,y]=iph(r,i,op==="sx"?3:1);add(j^f,x,y)}
  else if(op==="x")add(j^f,r,i);
  else if(op==="y"){const [x,y]=iph(r,i,u?3:1);add(j^f,x,y)}
  else if(op==="z")add(j,u?-r:r,u?-i:i);
  else if(op==="cx")add(u?j^(1<<b):j,r,i);
  else if(op==="cz"){const neg=u&&!!(j&(1<<b));add(j,neg?-r:r,neg?-i:i)}
  else if(op==="swap")add(u!==!!(j&(1<<b))?j^f^(1<<b):j,r,i);
  else throw Error(op);
 }
 T.den=S.den*(["h","sx","sxdg"].includes(op)?2n:1n);
 assert.equal(norm(T),T.den);return T;
}
function oracle(B,arrivals){const S=prepare(B),states=tails.map(gs=>gs.reduce((v,g)=>applyGate(v,g,B.n),S));
 return arrivals.map(rows=>rows.map(({tail,p})=>{const v=states[tail],x=expect(v,p,B.n)*B.den;assert.equal(x%v.den,0n);return String(x/v.den)}));
}
function hash(x){x=Math.imul(x^(x>>>16),0x85ebca6b)>>>0;x=Math.imul(x^(x>>>13),0xc2b2ae35)>>>0;return (x^(x>>>16))>>>0}
class Roots{
 constructor(budget){this.capacity=Math.floor(budget/12);this.tags=new Uint32Array(this.capacity);this.values=new BigInt64Array(this.capacity);this.bytes=this.tags.byteLength+this.values.byteLength;this.hits=0;this.reads=0;this.writes=0;this.evictions=0}
 get(key){if(!this.capacity)return null;this.reads++;const j=hash(key)%this.capacity;if(this.tags[j]!==key)return null;this.reads++;this.hits++;return this.values[j]}
 put(key,v){if(!this.capacity)return;const j=hash(key)%this.capacity;this.reads++;this.evictions+=+(this.tags[j]!==0&&this.tags[j]!==key);this.tags[j]=key;this.values[j]=v;this.writes+=2}
}
function newBlock(B,budget,layout){const blocks=Math.floor(budget/524);if(!blocks)return null;
 const C=J.blockCache(B.n,64*blocks,B.depth,layout,6);
 const m={cap:Number.MAX_SAFE_INTEGER,fee:1,spent:0,take(v,t){this.spent+=v+t;return true}};
 assert(J.blockPrepare(C,B.gates,m));assert.equal(C.bytes,524*blocks);
 if(layout==="orbit")assert.equal(C.basis.length,6);
 return {C,setup:m.spent};
}
function createSession(B,arm,budget){
 const count={requests:0,canonical_gate_steps:0,canonical_words:0,root_hits:0,
  distinct_miss_roots:0,discovery_visits:0,evaluation_visits:0,journal_traffic:0,journal_work:0,
  peak_journal_entries:0,peak_plan_entries:0,block_setup_units:0,block_hits:0,
  root_setup_units:0,root_reads:0,root_writes:0,root_evictions:0,
  state_build_amplitudes:0,state_read_amplitudes:0,peak_state_scratch_bytes:0};
 let rootBudget=0,blockBudget=0,S=null,R=null,BC=null;
 const stateBytes=16*2**B.n;
 if(arm==="state"&&stateBytes>budget)return null;
 if(arm==="syntax"||arm==="root")rootBudget=budget;
 if(arm==="raw"||arm==="orbit")blockBudget=budget;
 if(arm==="split"){blockBudget=Math.floor(budget/2);rootBudget=budget-524*Math.floor(blockBudget/524)}
 if(arm==="state"){S=prepare(B);count.state_build_amplitudes=B.depth*2**B.n;count.peak_state_scratch_bytes=bytes(S);rootBudget=budget-bytes(S)}
 if(rootBudget){R=new Roots(rootBudget);count.root_setup_units=2*R.capacity}
 if(blockBudget){BC=newBlock(B,blockBudget,arm==="raw"?"raw":"orbit");assert(BC);count.block_setup_units=BC.setup}
 const C=BC?.C??null,retained=(S?bytes(S):0)+(R?.bytes??0)+(C?.bytes??0);
 assert(retained<=budget,"retained typed-byte ceiling");
 const radix=4**B.n;
 function arrive(rows){
  const misses=new Set(),pending=[],values=new Array(rows.length);
  for(let i=0;i<rows.length;i++){
   const {tail,p}=rows[i];count.requests++;
   // Syntax hits retain signed endpoint values. All other root keys carry
   // positive pulled Pauli and apply the current sign on retrieval.
   const syntactic=arm==="syntax",syntaxKey=1+tail*radix+p;
   let h=syntactic?R.get(syntaxKey):null;
   if(h!==null){values[i]=String(h);count.root_hits++;continue}
   const [q,s]=pull(tails[tail],p);count.canonical_words++;count.canonical_gate_steps+=tails[tail].length;
   const key=syntactic?syntaxKey:q+1;
   if(!syntactic&&R)h=R.get(key);
   if(h!==null){values[i]=String(s*h);count.root_hits++;continue}
   misses.add(q);pending.push({i,q,s,key,syntactic});
  }
  count.distinct_miss_roots+=misses.size;
  const got=new Map();
  if(misses.size&&S){
   for(const q of misses){got.set(q,expect(S,q,B.n));count.state_read_amplitudes+=S.r.length}
  }else if(misses.size){
   // Original IX-69 discovery, quote, evaluation, group reads and block
   // publication, with a cold transient journal each arrival.
   const journal=J.init(B.gates,B.n),labels=[...misses];
   const D=J.discover(journal,labels,12000000,1,C);assert(D.complete,D.reason);
   const Q=J.evalQuote(D.plan,1,C),E=J.evaluate(journal,D.plan,Q,1,C);
   assert(E.spent<=Q);
   for(let i=0;i<labels.length;i++)got.set(labels[i],BigInt(E.values[i]));
   count.discovery_visits+=D.visits;count.evaluation_visits+=E.visits;
   count.journal_traffic+=D.traffic+E.traffic;count.journal_work+=D.spent+E.spent;
   count.peak_journal_entries=Math.max(count.peak_journal_entries,journal.peakEntries);
   count.peak_plan_entries=Math.max(count.peak_plan_entries,D.peakPlan);
  }
  for(const x of pending){const v=got.get(x.q);assert.notEqual(v,undefined);
   values[x.i]=String(x.s*v);if(R)R.put(x.key,x.syntactic?x.s*v:v);
  }
  return values;
 }
 function snapshot(){
 assert.equal(count.journal_work,count.discovery_visits+count.evaluation_visits+count.journal_traffic);
 if(R){count.root_reads=R.reads;count.root_writes=R.writes;count.root_evictions=R.evictions;assert.equal(count.root_hits,R.hits)}
 if(C){count.block_hits=C.hits;assert.equal(C.bytes,524*C.blocks)}
 const charged=count.journal_work+count.block_setup_units+count.root_setup_units+count.root_reads+count.root_writes+
   count.canonical_words+count.canonical_gate_steps+count.requests+count.state_build_amplitudes+count.state_read_amplitudes;
 return {...count,charged_units:charged,retained_typed_bytes:retained,root_bytes:R?.bytes??0,block_bytes:C?.bytes??0,state_bytes:S?bytes(S):0};
 }
 return {arrive,snapshot};
}
function meterRun(B,arrivals,arm,budget){const s=createSession(B,arm,budget);if(!s)return null;const out=arrivals.map(rows=>s.arrive(rows));return {out,ledger:s.snapshot()}}
module.exports={base,fixture,oracle,meterRun,createSession,pull,invert,tails,prepare,expect,applyGate};
