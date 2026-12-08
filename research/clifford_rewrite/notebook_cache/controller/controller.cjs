"use strict";
const assert=require("node:assert/strict"),E=require("./stream.cjs");
const MODES=["fresh","syntax","root","raw","orbit","split","state"];
const HISTORY=32,FEATURE_BYTES=4*(HISTORY+6),INTERVAL=4;
function rng(seed){let x=seed>>>0;return m=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%m}}
function mixed(B,seed,kind){
 const rand=rng(seed),max=4**B.n,seen=new Set(),usedCone=new Set(),arrivals=[],privatePattern=[];
 function fresh(){let p;do{p=1+rand(max-1)}while(seen.has(p));seen.add(p);return p}
 const suffix=B.gates.slice(-6).map(g=>g.p);
 let repeat=[],cone=[],phase=0;
 // 24 groups, hidden phases of 2..5 groups; repeat/cone/disjoint selected
 // independently of controller. Burst creates a rapid-switch stress trace.
 while(arrivals.length<24){
  const mode=kind==="burst"?rand(3):((phase===0?rand(3):rand(3)));
  const len=kind==="burst"?1:2+rand(4);phase++;
  repeat=Array.from({length:8},fresh);
  const c=fresh(),others=suffix.map(x=>x);
  cone=Array.from({length:64},(_,k)=>{let p=c;for(let i=0;i<6;i++)if(k&(1<<i))p^=others[i];return p>>>0}).filter(x=>x!==0);
  // Fresh phases vary their common coset; each cone group has distinct roots.
  let index=0;
  for(let l=0;l<len&&arrivals.length<24;l++){
   let roots=mode===0?repeat:mode===1?cone.slice(index,index+8):Array.from({length:8},fresh);
   if(mode===1){index+=8;for(const x of roots)usedCone.add(x)}
   assert.equal(roots.length,8);assert.equal(new Set(roots).size,8);
   arrivals.push(roots.map((q,i)=>{const tail=rand(E.tails.length),p=E.pull(E.invert(E.tails[tail]),q)[0];return {tail,p}}));
   privatePattern.push(["repeat","cone","disjoint"][mode]);
  }
 }
 return {arrivals,privatePattern};
}
function fixed(B,arrivals,mode,budget){
 // A state policy is fixed except the deterministic feasibility fallback.
 const selected=mode==="state"&&16*2**B.n>budget?"fresh":mode;
 const r=E.meterRun(B,arrivals,selected,budget);
 assert(r);return {out:r.out,ledger:{...r.ledger,selected,segments:1,switches:0,controller_units:0,feature_bytes:0},choices:arrivals.map(()=>selected)}
}
class Controller{
 constructor(B,budget){
  assert(budget>FEATURE_BYTES+524);this.B=B;this.budget=budget;
  this.history=new Uint32Array(HISTORY);this.basis=new Uint32Array(6);
  this.used=0;this.cursor=0;this.units=HISTORY+6;
  let rank=0;
  for(const g of B.gates.slice(-6)){let x=g.p;this.units++;
   for(let i=0;i<rank;i++){const a=this.basis[i];this.units+=2;if(x&(2**(31-Math.clz32(a))))x^=a}
   assert(x);this.basis[rank++]=x;this.units++;
  }
  assert.equal(rank,6);
  this.session=null;this.mode=null;this.segments=[];this.choices=[];this.discoveries=[];
 }
 quotient(x){for(const a of this.basis){this.units+=2;if(x&(2**(31-Math.clz32(a))))x^=a}return x}
 features(rows){
  const q=rows.map(({tail,p})=>{this.units+=1+E.tails[tail].length;return E.pull(E.tails[tail],p)[0]});
  let repeat=0,cone=0;
  const quot=q.map(x=>this.quotient(x));
  for(let i=0;i<q.length;i++){
   let hit=false,overlap=false;
   for(let j=0;j<this.used;j++){this.units++;if(this.history[j]===q[i])hit=true}
   for(let j=0;j<this.used;j++){this.units++;if(this.quotient(this.history[j])===quot[i])overlap=true}
   // Same-arrival coset overlap is visible before selecting an evaluator.
   for(let j=0;j<quot.length;j++){this.units++;if(j!==i&&quot[j]===quot[i])overlap=true}
   repeat+=+hit;cone+=+overlap;
  }
  return {q,repeat,cone};
 }
 choose(f,n){
  // Pre-registered thresholds, no fit to test timings or private pattern.
  if(f.repeat*2>=n)return "root";
  if(16*2**this.B.n<=this.budget-FEATURE_BYTES)return "state";
  if(f.cone*2>=n)return "orbit";
  return "fresh";
 }
 arrive(rows){
  const t=this.choices.length;let q;
  if(t%INTERVAL===0){
   const f=this.features(rows);q=f.q;const next=this.choose(f,rows.length);
   this.discoveries.push({arrival:t,repeat:f.repeat,cone:f.cone,choice:next,observed_history:this.used});
   this.units+=4;
   if(next!==this.mode){
    if(this.session){this.segments.push({mode:this.mode,ledger:this.session.snapshot()});this.session=null;this.units+=1}
    this.mode=next;this.session=E.createSession(this.B,next,this.budget-FEATURE_BYTES);
    assert(this.session);this.units+=1;
   }
  }else{
   q=rows.map(({tail,p})=>{this.units+=1+E.tails[tail].length;return E.pull(E.tails[tail],p)[0]});
  }
  const out=this.session.arrive(rows);
  this.choices.push(this.mode);
  for(const x of q){this.history[this.cursor]=x;this.cursor=(this.cursor+1)%HISTORY;this.used=Math.min(HISTORY,this.used+1);this.units+=3}
  return out;
 }
 finish(){
  assert(this.session);const segments=this.segments.concat([{mode:this.mode,ledger:this.session.snapshot()}]);
  const totals={};
  const peakKeys=new Set(["peak_journal_entries","peak_plan_entries","peak_state_scratch_bytes","retained_typed_bytes","root_bytes","block_bytes","state_bytes"]);
  for(const s of segments)for(const [k,v] of Object.entries(s.ledger)){assert.equal(typeof v,"number");totals[k]=peakKeys.has(k)?Math.max(totals[k]??0,v):(totals[k]??0)+v}
  totals.retained_typed_bytes+=FEATURE_BYTES;assert(totals.retained_typed_bytes<=this.budget);
  totals.charged_units+=this.units;
  return {ledger:{...totals,controller_units:this.units,feature_bytes:FEATURE_BYTES,segments:segments.length,switches:segments.length-1},choices:this.choices.slice(),discoveries:this.discoveries.slice(),segments};
 }
}
function adaptive(B,arrivals,budget){const c=new Controller(B,budget),out=[];for(const r of arrivals)out.push(c.arrive(r));return {out,...c.finish()}}
module.exports={MODES,FEATURE_BYTES,INTERVAL,E,Controller,mixed,fixed,adaptive};
