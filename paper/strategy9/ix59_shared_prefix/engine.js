"use strict";
// IX59 exact shared circuit-prefix contraction and residual sweep.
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
 validate(gates,n);assert(["plain","private","shared"].includes(mode)&&Number.isSafeInteger(capacity)&&capacity>=0,"bad prefix store");
 assert(mode==="plain"||capacity>0,"zero cache capacity");
 const den=[],bound=[],table=new Map(),ownerTables=new Map(),radix=4**n;
 let D=1n,V=0,entries=0,peak=0;
 for(const g of gates){D*=BigInt(g.d);den.push(D);V=1+(g.c&&g.s?2:1)*V;assert(Number.isSafeInteger(V),"prefix visit quote overflow");bound.push(V)}
 const stats={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0};
 function map(owner){if(mode==="shared")return table;if(!ownerTables.has(owner))ownerTables.set(owner,new Map());return ownerTables.get(owner)}
 function evaluate(i,p,owner){
  if(i<0){stats.leaves++;return zOnly(p,n)?1n:0n}
  stats.requests++;const key=i*radix+p;let t;
  if(mode!=="plain"){t=map(owner);stats.lookups++;const hit=t.get(key);if(hit!==undefined){stats.hits++;stats.crossHits+=+(hit.owner!==owner);return hit.value}}
  const g=gates[i],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s),[q,ph]=product(g.p,p,n);stats.visits++;
  let value;
  if(ph%2===0)value=d*evaluate(i-1,p,owner);
  else value=(c?c*evaluate(i-1,p,owner):0n)+(s?s*(ph===1?-1n:1n)*evaluate(i-1,q,owner):0n);
  assert(abs(value)<=den[i],"prefix value norm");
  if(mode!=="plain"){
   // Recursion only descends, so this key was not inserted by children.
   assert(!t.has(key),"recursive duplicate");
   if(t.size===capacity){t.delete(t.keys().next().value);stats.evictions++;entries--}
   t.set(key,{value,owner});stats.writes++;entries++;peak=Math.max(peak,entries)
  }
  return value
 }
 return {gates,n,mode,capacity,evaluate,den:i=>i<0?1n:den[i],bound:i=>i<0?0:bound[i],snapshot:()=>({...stats,entries,peak}),quote(i,fee){const v=i<0?0:bound[i],q=mode==="plain"?v:v*(1+3*fee);assert(Number.isSafeInteger(q),"cache quote overflow");return q}}
}

function delta(a,b,k){return a[k]-b[k]}

function engine(gates,p,n,noiseLo,noiseHi,opt){
 const {prefix=null,cut=-1,owner=0,capacity=1000000}=opt;
 validate(gates,n);assert(Number.isSafeInteger(capacity)&&capacity>=0&&p>0&&p<4**n&&Number.isInteger(noiseLo)&&Number.isInteger(noiseHi)&&0<=noiseLo&&noiseLo<=noiseHi&&noiseHi<=100,"bad engine");
 assert(cut>=-1&&cut<gates.length&&((cut===-1&&prefix===null)||(cut>=0&&prefix&&prefix.gates===gates&&prefix.n===n)),"prefix epoch identity");
 const D=gates.reduce((s,g)=>s*BigInt(g.d),1n),pending=gates.map(()=>new Map());
 let started=false,center=0n,lost=0n,count=0,previousCap=0,last=[-1,1];
 function quote(cap,frontierFee,cacheFee){
  assert(Number.isSafeInteger(cap)&&cap>previousCap&&[frontierFee,cacheFee].every(x=>Number.isSafeInteger(x)&&x>=0),"bad quote");
  let carry=started?0:1,visits=0,traffic=0,prefixWork=0;
  for(let i=gates.length-1;i>=Math.max(0,cut);i--){
   const old=pending[i].size,k=Math.min(cap,carry+old);traffic+=2*old+2*Math.max(0,carry+old-k);
   if(i===cut){prefixWork=k*prefix.quote(i,cacheFee);break}
   visits+=k;carry=Math.min(4**n,k*(gates[i].c&&gates[i].s?2:1))
  }
  const work=visits+frontierFee*traffic+prefixWork;assert(Number.isSafeInteger(work),"quote overflow");return work
 }
 function sweep(cap,frontierFee,cacheFee){
  const quoted=quote(cap,frontierFee,cacheFee),before=prefix?prefix.snapshot():null;
  let carry=new Map(started?[]:[[p,D]]);started=true;previousCap=cap;
  let outerVisits=0,reads=0,clears=0,writes=0,lostTerms=0,leaf=0,peak=0,peakRecords=count,peakActive=carry.size,terminals=0;
  for(let i=gates.length-1;i>=Math.max(0,cut);i--){
   const old=pending[i];reads+=old.size;clears+=old.size;count-=old.size;for(const [k,v] of old)add(carry,k,v);old.clear();peakActive=Math.max(peakActive,carry.size);
   const sorted=[...carry].sort((a,b)=>abs(a[1])>abs(b[1])?-1:abs(a[1])<abs(b[1])?1:a[0]-b[0]),selected=sorted.slice(0,cap);peak=Math.max(peak,selected.length);
   for(const [k,v] of sorted.slice(cap)){if(count<capacity){old.set(k,v);count++;writes++;peakRecords=Math.max(peakRecords,count)}else{lost+=abs(v);lostTerms++}}
   if(i===cut){
    const den=prefix.den(i);for(const [k,v] of selected){assert(v%den===0n,"prefix scale divisibility");center+=v/den*prefix.evaluate(i,k,owner);terminals++}
    carry=new Map();break
   }
   const g=gates[i],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s),next=new Map();
   for(const [k,v] of selected){outerVisits++;const [q,ph]=product(g.p,k,n);if(ph%2===0)add(next,k,v);else{assert(v%d===0n,"scale divisibility");const a=v/d;add(next,k,a*c);add(next,q,a*s*(ph===1?-1n:1n))}}
   carry=next;peakActive=Math.max(peakActive,carry.size)
  }
  for(const [k,v] of carry){leaf++;if(zOnly(k,n))center+=v}
  let mass=lost,actualCount=0;for(const m of pending){actualCount+=m.size;for(const v of m.values())mass+=abs(v)}
  const traffic=reads+clears+writes+actualCount,after=prefix?prefix.snapshot():null,cs={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0};
  if(after)for(const k of Object.keys(cs))cs[k]=delta(after,before,k);
  const cacheTraffic=cs.lookups+cs.writes+cs.evictions,visits=outerVisits+cs.visits,work=visits+frontierFee*traffic+cacheFee*cacheTraffic;
  const raw=box(center,mass,D,noiseLo,noiseHi),interval=[Math.max(last[0],raw[0]),Math.min(last[1],raw[1])];
  assert(interval[0]<=interval[1]&&actualCount===count&&count<=capacity&&actualCount===writes&&work<=quoted&&cs.requests===cs.visits+cs.hits&&cs.crossHits<=cs.hits,"frontier/accounting");last=interval;
  return {interval,raw,visits,outerVisits,prefixVisits:cs.visits,traffic,cacheTraffic,work,reads:reads+actualCount,clears,writes,lostTerms,leaf:leaf+cs.leaves,peak,peakActive,peakRecords,records:count,exactIdeal:mass===0n,exhausted:count===0,dropped:writes+lostTerms,center:String(center),residual:String(mass),lost:String(lost),den:String(D),terminals,...Object.fromEntries(Object.entries(cs).map(([k,v])=>["prefix_"+k,v]))}
 }
 return {quote,sweep,get records(){return count}}
}

function exactBox(P,gates,p,n){return P.certificate(gates,p,4**n,8,8,n).interval}

function ladder(P,old,start,count){
 const roster=P.workload(),rows=[];let checks=0,isolatedChecks=0,equivalentChecks=0,exactChecks=0;
 for(let root=start;root<start+count;root++){
  const c=P.circuit(root),truth=roster.terms.map(t=>exactBox(P,c.gates,t.p,6)),results=[];
  for(const a of LADDER_ARMS){
   const prefix=a.mode==="none"?null:createPrefix(c.gates,6,a.mode,a.cacheCapacity),cut=prefix?cutFor(c.gates,a.branches):-1;
   const sums=CAPS.map(cap=>({cap,...Object.fromEntries(fields.map(k=>[k,0])),exact:0,width:0}));let peakFrontier=0;
   const terms=[];
   // Term-major order, retaining cache across all terms and cap sweeps.
   for(let id=0;id<roster.terms.length;id++){
    const p=roster.terms[id].p,e=engine(c.gates,p,6,8,8,{prefix,cut,owner:id}),baseline=a.name==="isolated"?old.newEngine(c.gates,p,6,8,8):null,steps=[];let last=[-1,1];
    const prev=Object.fromEntries(fields.map(k=>[k,0]));
    for(let j=0;j<CAPS.length;j++){
     const cap=CAPS[j],q=e.quote(cap,1,1),v=e.sweep(cap,1,1);assert(v.work<=q&&v.interval[0]>=last[0]&&v.interval[1]<=last[1]&&v.interval[0]<=truth[id][0]&&v.interval[1]>=truth[id][1],"ladder enclosure/quote");checks+=4;
     assert(v.cacheTraffic===v.prefix_lookups+v.prefix_writes+v.prefix_evictions&&v.work===v.visits+v.traffic+v.cacheTraffic,"ladder work");checks+=2;
     if(baseline){const b=baseline.sweep(cap,1);for(const k of ["visits","traffic","work","center","residual","lost","den","records","exactIdeal","exhausted"]){assert(v[k]===b[k],"parent "+k);isolatedChecks++}assert(same(v.interval,b.interval),"parent interval");isolatedChecks++}
     last=v.interval;for(const k of fields){prev[k]+=v[k];sums[j][k]+=prev[k]}
     sums[j].exact+=+v.exactIdeal;sums[j].width+=v.interval[1]-v.interval[0];peakFrontier=Math.max(peakFrontier,v.peakRecords);
     steps.push({interval:v.interval,center:v.center,residual:v.residual,lost:v.lost,records:v.records,exact:v.exactIdeal,visits:v.visits,traffic:v.traffic,cacheTraffic:v.cacheTraffic})
    }
    assert(steps.at(-1).exact&&same(steps.at(-1).interval,truth[id]),"full ladder exact");exactChecks++;terms.push(steps)
   }
   results.push({name:a.name,cut,peakFrontier,cache:prefix?prefix.snapshot():null,sums,terms})
  }
  for(const b of [2,4]){
   const plain=results.find(x=>x.name==="plain-"+b);
   for(const x of results.filter(x=>x.name!=="plain-"+b&&x.name.endsWith("-"+b)||b===4&&x.name.startsWith("shared-4-"))){
    for(let id=0;id<plain.terms.length;id++)for(let j=0;j<CAPS.length;j++){
     const a=plain.terms[id][j],t=x.terms[id][j];
     assert(same(a.interval,t.interval)&&a.center===t.center&&a.residual===t.residual&&a.lost===t.lost&&a.records===t.records&&a.exact===t.exact,"memo changed arithmetic");equivalentChecks++
    }
   }
  }
  rows.push({root,kind:c.kind,results:results.map(({terms,...x})=>x)})
 }
 const aggregates=LADDER_ARMS.map(a=>{const rr=rows.map(x=>x.results.find(r=>r.name===a.name));return {...a,steps:CAPS.map((cap,j)=>({cap,...Object.fromEntries([...fields,"exact","width"].map(k=>[k,rr.reduce((s,r)=>s+r.sums[j][k],0)]))})),peakFrontier:Math.max(...rr.map(r=>r.peakFrontier)),peakCache:Math.max(...rr.map(r=>r.cache?.peak??0))}});
 return {schema:"ix59-ladder-v1",start,count,terms:count*roster.terms.length,checks,isolatedChecks,equivalentChecks,exactChecks,aggregates,rows}
}

function exactAll(P,start,count){
 const roster=P.workload(),rows=[];let checks=0;
 for(let root=start;root<start+count;root++){
  const c=P.circuit(root),prefix=createPrefix(c.gates,6,"shared",1000000);let direct=0;
  for(let id=0;id<roster.terms.length;id++){
   const p=roster.terms[id].p,z=P.certificate(c.gates,p,4096,8,8,6),num=prefix.evaluate(c.gates.length-1,p,id),b=box(num,0n,prefix.den(c.gates.length-1),8,8);
   assert(z.exactIdeal&&same(b,z.interval),"full prefix equality");checks++;direct+=z.visits
  }
  const s=prefix.snapshot();assert(s.requests===s.visits+s.hits&&s.writes===s.visits&&s.entries===s.writes-s.evictions,"exact cache ledger");checks+=3;
  rows.push({root,kind:c.kind,direct,...s,cacheTraffic:s.lookups+s.writes+s.evictions})
 }
 return {schema:"ix59-exact-shared-v1",start,count,terms:count*roster.terms.length,checks,totals:Object.fromEntries(["direct","requests","visits","lookups","hits","crossHits","writes","evictions","cacheTraffic"].map(k=>[k,rows.reduce((s,r)=>s+r[k],0)])),peak:Math.max(...rows.map(r=>r.peak)),rows}
}

function audit(P,old){
 const l=ladder(P,old,0,6),e=exactAll(P,0,6);let checks=0;
 const g=[{p:2,c:3,s:4,d:5},{p:1,c:3,s:4,d:5}],s=createPrefix(g,1,"shared",16),a=s.evaluate(1,3,0),before=s.snapshot(),b=s.evaluate(1,3,1),after=s.snapshot();
 assert(a===b&&after.crossHits===before.crossHits+1&&after.visits===before.visits,"cross-owner exact hit");checks++;
 // Key is depth-local. Same Pauli at another depth is a separate contraction.
 assert(s.evaluate(0,3,1)!==a,"depth witness");checks++;
 const h=[...g],invalid=()=>engine(h,3,1,0,0,{prefix:s,cut:1});let rejected=false;try{invalid()}catch{rejected=true}assert(rejected,"cross epoch cache");checks++;
 const lossy=engine(g,3,1,0,0,{prefix:createPrefix(g,1,"shared",16),cut:0,capacity:0}),u=lossy.sweep(1,1,1),v=lossy.sweep(4,1,1);
 assert(!v.exactIdeal&&v.lost!=="0"&&v.exhausted&&v.interval[0]>=u.interval[0]&&v.interval[1]<=u.interval[1],"lost mass");checks++;
 return {schema:"ix59-engine-audit-v1",ladderChecks:l.checks,isolatedChecks:l.isolatedChecks,equivalentChecks:l.equivalentChecks,exactChecks:l.exactChecks+e.checks,targetedChecks:checks,crossOwnerWitness:{value:String(a),visitsBefore:before.visits,visitsAfter:after.visits,crossHits:after.crossHits}}
}
module.exports={createPrefix,cutFor,engine,ladder,exactAll,audit};
if(require.main===module){const P=require("../ix56_quantum_observable_notebook/quantum"),old=require("../ix58_resumable_heisenberg/frontier");console.log(JSON.stringify(process.argv[2]==="ladder"?ladder(P,old,0,36):process.argv[2]==="exact"?exactAll(P,0,36):audit(P,old)))}
