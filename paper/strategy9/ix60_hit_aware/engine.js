"use strict";
// IX60: derived from IX59 engine.js at c75c37a6. Bounded prefix work and charged metadata quotes.
const CAPS=[4,16,64,256,4096],LADDER_ARMS=[{"name":"isolated","mode":"none","branches":0,"cacheCapacity":0},{"name":"plain-2","mode":"plain","branches":2,"cacheCapacity":0},{"name":"private-2","mode":"private","branches":2,"cacheCapacity":1000000},{"name":"shared-2","mode":"shared","branches":2,"cacheCapacity":1000000},{"name":"plain-4","mode":"plain","branches":4,"cacheCapacity":0},{"name":"private-4","mode":"private","branches":4,"cacheCapacity":1000000},{"name":"shared-4","mode":"shared","branches":4,"cacheCapacity":1000000},{"name":"shared-4-512","mode":"shared","branches":4,"cacheCapacity":512},{"name":"shared-4-64","mode":"shared","branches":4,"cacheCapacity":64}],fields=["visits","outerVisits","prefixVisits","traffic","cacheTraffic","work","terminals","prefix_requests","prefix_hits","prefix_crossHits","prefix_lookups","prefix_writes","prefix_evictions"];
function assert(x,m){if(!x)throw Error(m)}

function abs(x){return x<0n?-x:x}

function product(p,q,n){let r=0,ph=0;for(let j=0;j<n;j++){const a=(p>>>(2*j))&3,b=(q>>>(2*j))&3;let c;if(!a)c=b;else if(!b)c=a;else if(a===b)c=0;else{c=6-a-b;ph+=(a===1&&b===2||a===2&&b===3||a===3&&b===1)?1:3}r|=c<<(2*j)}return [r,ph&3]}

function zOnly(p,n){for(let j=0;j<n;j++){const a=(p>>>(2*j))&3;if(a===1||a===2)return false}return true}

function floorDiv(a,b){const q=a/b;return a<0n&&a%b!==0n?q-1n:q}

function box(center,err,den,lo,hi){const l=center-err< -den?-den:center-err,h=center+err>den?den:center+err;assert(l<=h,"empty ideal enclosure");const a=BigInt(100-hi),b=BigInt(100-lo),v=[l*a,l*b,h*a,h*b],mn=v.reduce((x,y)=>x<y?x:y),mx=v.reduce((x,y)=>x>y?x:y),unit=1n<<40n,D=den*100n;return [Number(floorDiv(mn*unit,D))/Number(unit),Number(-floorDiv(-mx*unit,D))/Number(unit)]}

function add(map,p,v){if(!v)return;const x=(map.get(p)||0n)+v;if(x)map.set(p,x);else map.delete(p)}

function same(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i])}

function validate(gates,n){assert(gates.length>0&&n>=1&&n<=15,"bad circuit");for(const g of gates)assert(Number.isInteger(g.p)&&g.p>0&&g.p<4**n&&[g.c,g.s,g.d].every(Number.isSafeInteger)&&g.d>0&&g.c*g.c+g.s*g.s===g.d*g.d,"bad rotation")}

function cutFor(gates,b){assert(Number.isSafeInteger(b)&&b>=0,"bad branch budget");let k=0,i=-1;for(let j=0;j<gates.length;j++){if(gates[j].c&&gates[j].s)k++;if(k>b)break;i=j}return i}

function createPrefix(gates,n,mode,capacity){
 validate(gates,n);for(const g of gates)Object.freeze(g);Object.freeze(gates);assert(["plain","private","shared"].includes(mode)&&Number.isSafeInteger(capacity)&&capacity>=0,"bad prefix store");
 assert(mode==="plain"||capacity>0,"zero cache capacity");
 const den=[],bound=[],table=new Map(),ownerTables=new Map(),radix=4**n;
 let D=1n,V=0,entries=0,peak=0;
 for(const g of gates){D*=BigInt(g.d);den.push(D);V=1+(g.c&&g.s?2:1)*V;assert(Number.isSafeInteger(V),"prefix visit quote overflow");bound.push(V)}
 const stats={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0,blocked:0};
 function map(owner){if(mode==="shared")return table;if(!ownerTables.has(owner))ownerTables.set(owner,new Map());return ownerTables.get(owner)}
 function evaluate(i,p,owner,meter=null,fee=0){
  if(i<0){stats.leaves++;return zOnly(p,n)?1n:0n}
  const key=i*radix+p;let t;
  if(mode!=="plain"){
   if(meter&&!meter.take(fee))throw STOP;
   stats.requests++;t=map(owner);stats.lookups++;const hit=t.get(key);
   if(hit!==undefined){stats.hits++;stats.crossHits+=+(hit.owner!==owner);return hit.value}
   if(meter&&!meter.take(1)){stats.blocked++;throw STOP}
  }else{if(meter&&!meter.take(1))throw STOP;stats.requests++}
  const g=gates[i],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s),[q,ph]=product(g.p,p,n);stats.visits++;
  let value;
  if(ph%2===0)value=d*evaluate(i-1,p,owner,meter,fee);
  else value=(c?c*evaluate(i-1,p,owner,meter,fee):0n)+(s?s*(ph===1?-1n:1n)*evaluate(i-1,q,owner,meter,fee):0n);
  assert(abs(value)<=den[i],"prefix value norm");
  if(mode!=="plain"&&(!meter||meter.take(fee*(t.size===capacity?2:1)))){
   // Recursion only descends, so this key was not inserted by children.
   assert(!t.has(key),"recursive duplicate");
   if(t.size===capacity){t.delete(t.keys().next().value);stats.evictions++;entries--}
   t.set(key,{value,owner});stats.writes++;entries++;peak=Math.max(peak,entries)
  }
  return value
 }
 return {gates,n,mode,capacity,evaluate,
  contains:(i,p,owner)=>(mode==="shared"?table:ownerTables.get(owner))?.has(i*radix+p)??false,
  room:owner=>capacity-(mode==="shared"?table.size:(ownerTables.get(owner)?.size??0)),
  version:()=>stats.writes,den:i=>i<0?1n:den[i],bound:i=>i<0?0:bound[i],snapshot:()=>({...stats,entries,peak}),quote(i,fee){const v=i<0?0:bound[i],q=mode==="plain"?v:v*(1+3*fee);assert(Number.isSafeInteger(q),"cache quote overflow");return q}}
}

const STOP=Symbol("prefix budget");
function delta(a,b,k){return a[k]-b[k]}

function engine(gates,p,n,noiseLo,noiseHi,opt){
 const {prefix=null,cut=-1,owner=0,capacity=1000000,policy="legacy",multiplier=16}=opt;
 assert(["legacy","bounded","hit"].includes(policy)&&Number.isSafeInteger(multiplier)&&multiplier>0,"bad policy");
 validate(gates,n);assert(Number.isSafeInteger(capacity)&&capacity>=0&&p>0&&p<4**n&&Number.isInteger(noiseLo)&&Number.isInteger(noiseHi)&&0<=noiseLo&&noiseLo<=noiseHi&&noiseHi<=100,"bad engine");
 assert(cut>=-1&&cut<gates.length&&((cut===-1&&prefix===null)||(cut>=0&&prefix&&prefix.gates===gates&&prefix.n===n)),"prefix epoch identity");
 const D=gates.reduce((s,g)=>s*BigInt(g.d),1n),pending=gates.map(()=>new Map());
 let started=false,center=0n,lost=0n,count=0,previousCap=0,last=[-1,1];
 function quote(cap,frontierFee,cacheFee,planLimit=0){
  assert(Number.isSafeInteger(cap)&&cap>previousCap&&[frontierFee,cacheFee].every(x=>Number.isSafeInteger(x)&&x>=0),"bad quote");
  let carry=started?0:1,visits=0,traffic=0,prefixWork=0,planning=0,knownHits=0,cutCount=0;
  for(let i=gates.length-1;i>=Math.max(0,cut);i--){
   const old=pending[i].size,k=Math.min(cap,carry+old);traffic+=2*old+2*Math.max(0,carry+old-k);
   if(i===cut){
    cutCount=k;const per=prefix.quote(i,cacheFee),full=k*per;prefixWork=full;
    if(policy!=="legacy"){
     // Bounded execution may park selected terms: charge write and norm-scan.
     traffic+=2*k;prefixWork=Math.min(full,Math.max(32,cap*multiplier));
     // Only inspect exact keys known before purchase. Sufficient room guarantees
     // that no observed hit can be evicted during the bounded action.
     if(policy==="hit"&&prefix.mode!=="plain"&&started&&carry===0&&old===k&&k>0&&k<=64&&k<=planLimit&&prefix.room(owner)>=prefixWork){
      for(const p of pending[i].keys()){planning++;knownHits+=+prefix.contains(i,p,owner)}
      prefixWork=Math.min(prefixWork,knownHits*cacheFee+(k-knownHits)*per);
     }
    }
    break
   }
   visits+=k;carry=Math.min(4**n,k*(gates[i].c&&gates[i].s?2:1))
  }
  const work=visits+frontierFee*traffic+prefixWork;assert(Number.isSafeInteger(work),"quote overflow");return {work,prefixLimit:prefixWork,planning,knownHits,cutCount,cap,frontierFee,cacheFee,previousCap,version:prefix?.version()??0}
 }
 function sweep(cap,frontierFee,cacheFee,ticket){
  assert(ticket&&ticket.cap===cap&&ticket.previousCap===previousCap&&ticket.frontierFee===frontierFee&&ticket.cacheFee===cacheFee&&ticket.version===(prefix?.version()??0),"stale quote");
  const quoted=ticket.work,before=prefix?prefix.snapshot():null;
  const meter=policy==="legacy"?null:{left:ticket.prefixLimit,take(v){if(v>this.left)return false;this.left-=v;return true}};
  let deferred=0;
  let carry=new Map(started?[]:[[p,D]]);started=true;previousCap=cap;
  let outerVisits=0,reads=0,clears=0,writes=0,lostTerms=0,leaf=0,peak=0,peakRecords=count,peakActive=carry.size,terminals=0;
  for(let i=gates.length-1;i>=Math.max(0,cut);i--){
   const old=pending[i];reads+=old.size;clears+=old.size;count-=old.size;for(const [k,v] of old)add(carry,k,v);old.clear();peakActive=Math.max(peakActive,carry.size);
   const sorted=[...carry].sort((a,b)=>abs(a[1])>abs(b[1])?-1:abs(a[1])<abs(b[1])?1:a[0]-b[0]),selected=sorted.slice(0,cap);peak=Math.max(peak,selected.length);
   for(const [k,v] of sorted.slice(cap)){if(count<capacity){old.set(k,v);count++;writes++;peakRecords=Math.max(peakRecords,count)}else{lost+=abs(v);lostTerms++}}
   if(i===cut){
    const den=prefix.den(i);for(const [k,v] of selected){
     assert(v%den===0n,"prefix scale divisibility");
     try{const value=prefix.evaluate(i,k,owner,meter,cacheFee);center+=v/den*value;terminals++}
     catch(error){if(error!==STOP)throw error;deferred++;if(count<capacity){old.set(k,v);count++;writes++;peakRecords=Math.max(peakRecords,count)}else{lost+=abs(v);lostTerms++}}
    }
    carry=new Map();break
   }
   const g=gates[i],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s),next=new Map();
   for(const [k,v] of selected){outerVisits++;const [q,ph]=product(g.p,k,n);if(ph%2===0)add(next,k,v);else{assert(v%d===0n,"scale divisibility");const a=v/d;add(next,k,a*c);add(next,q,a*s*(ph===1?-1n:1n))}}
   carry=next;peakActive=Math.max(peakActive,carry.size)
  }
  for(const [k,v] of carry){leaf++;if(zOnly(k,n))center+=v}
  let mass=lost,actualCount=0;for(const m of pending){actualCount+=m.size;for(const v of m.values())mass+=abs(v)}
  const traffic=reads+clears+writes+actualCount,after=prefix?prefix.snapshot():null,cs={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0,blocked:0};
  if(after)for(const k of Object.keys(cs))cs[k]=delta(after,before,k);
  const cacheTraffic=cs.lookups+cs.writes+cs.evictions,visits=outerVisits+cs.visits,work=visits+frontierFee*traffic+cacheFee*cacheTraffic;
  const raw=box(center,mass,D,noiseLo,noiseHi),interval=[Math.max(last[0],raw[0]),Math.min(last[1],raw[1])];
  assert(interval[0]<=interval[1]&&actualCount===count&&count<=capacity&&actualCount===writes&&work<=quoted&&cs.requests===cs.visits+cs.hits+cs.blocked&&cs.crossHits<=cs.hits,"frontier/accounting");if(meter)assert(ticket.prefixLimit-meter.left===cs.visits+cacheFee*cacheTraffic,"prefix meter reconciliation");last=interval;
  return {deferred,interval,raw,visits,outerVisits,prefixVisits:cs.visits,traffic,cacheTraffic,work,reads:reads+actualCount,clears,writes,lostTerms,leaf:leaf+cs.leaves,peak,peakActive,peakRecords,records:count,exactIdeal:mass===0n,exhausted:count===0,dropped:writes+lostTerms,center:String(center),residual:String(mass),lost:String(lost),den:String(D),terminals,...Object.fromEntries(Object.entries(cs).map(([k,v])=>["prefix_"+k,v]))}
 }
 return {quote,sweep,get records(){return count}}
}

module.exports={createPrefix,cutFor,engine};
