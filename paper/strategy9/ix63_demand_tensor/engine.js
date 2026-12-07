"use strict";
// IX61: IX60 residual engine plus persistent agenda/DAG with charged graph operations.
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
 const stats={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0,blocked:0,resumes:0,graphOps:0,crossResumes:0,jobResumes:0,crossJobResumes:0,childHits:0,capacityStops:0,priorityChoices:0,packedCalls:0,packedDeferred:0,packedScans:0,packedPairs:0,packedSingles:0,packedDense:0,packedSparse:0,packedSetup:0,packedLayers:0,demandCalls:0,demandDeferred:0,demandPlan:0,demandEval:0,demandEdges:0,demandGather:0,demandSetup:0,stateCalls:0,stateDeferred:0,stateLanes:0,stateReadLanes:0,stateSetup:0};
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

function createDAG(gates,n,mode,capacity,fanout=false){
 validate(gates,n);assert(["shared","private"].includes(mode)&&Number.isSafeInteger(capacity)&&capacity>0,"DAG options");
 for(const g of gates)Object.freeze(g);Object.freeze(gates);
 const radix=4**n,den=[],bound=[],shared={nodes:new Map(),jobs:new Map(),demand:new Map()},owners=new Map();
 let D=1n,V=0,version=0,entries=0,peak=0,edges=0,peakEdges=0,frames=0,peakFrames=0,jobs=0,peakJobs=0,demandKeys=0,peakDemand=0,finished=0;
 for(const g of gates){D*=BigInt(g.d);den.push(D);V=1+(g.c&&g.s?2:1)*V;assert(Number.isSafeInteger(V),"DAG bound overflow");bound.push(V)}
 const stats={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0,blocked:0,resumes:0,graphOps:0,crossResumes:0,jobResumes:0,crossJobResumes:0,childHits:0,capacityStops:0,priorityChoices:0,packedCalls:0,packedDeferred:0,packedScans:0,packedPairs:0,packedSingles:0,packedDense:0,packedSparse:0,packedSetup:0,packedLayers:0,demandCalls:0,demandDeferred:0,demandPlan:0,demandEval:0,demandEdges:0,demandGather:0,demandSetup:0,stateCalls:0,stateDeferred:0,stateLanes:0,stateReadLanes:0,stateSetup:0};
 function table(owner,create=true){
  if(mode==="shared")return shared;
  if(!owners.has(owner)&&create)owners.set(owner,{nodes:new Map(),jobs:new Map(),demand:new Map()});
  return owners.get(owner)
 }
 function evaluate(i,p,owner,meter=null,fee=0){
  if(i<0){stats.leaves++;return zOnly(p,n)?1n:0n}
  const take=x=>!meter||meter.take(x),pay=x=>{if(!take(x))throw STOP},ops=x=>{pay(x*fee);stats.graphOps+=x};
  const t=table(owner),root=i*radix+p;
  pay(fee);stats.lookups++;stats.requests++;
  const initial=t.nodes.get(root);
  if(initial?.done){
   stats.hits++;stats.crossHits+=+(initial.owner!==owner);
   // A previous purchase can stop between finalizing a node and popping its
   // agenda; another root can also finish our target. Charge cleanup on reuse.
   ops(1);const stale=t.jobs.get(root);
   if(stale){ops(1);frames-=stale.stack.length;jobs--;t.jobs.delete(root);version++}
   return initial.value
  }
  // Initial root check is metadata rather than a gate request.
  stats.lookups--;stats.requests--;stats.graphOps++;
  ops(1);let job=t.jobs.get(root);
  if(job){stats.jobResumes++;stats.crossJobResumes+=+(job.owner!==owner)}
  else{
   if(t.jobs.size>=capacity){stats.capacityStops++;throw STOP}
   ops(2);job={owner,stack:[root]};t.jobs.set(root,job);jobs++;frames++;peakJobs=Math.max(peakJobs,jobs);peakFrames=Math.max(peakFrames,frames);version++
  }
  const stack=job.stack;
  while(stack.length){
   ops(1);const key=stack.at(-1),depth=Math.floor(key/radix),q=key%radix;
   pay(fee);stats.lookups++;stats.requests++;
   let node=t.nodes.get(key);
   if(node?.done){
    stats.hits++;stats.crossHits+=+(node.owner!==owner);
    ops(stack.length===1?2:1);stack.pop();frames--;version++;
    if(!stack.length){t.jobs.delete(root);jobs--;return node.value}
    continue
   }
   if(node){stats.resumes++;stats.crossResumes+=+(node.owner!==owner)}
   else{
    if(t.nodes.size>=capacity){stats.blocked++;stats.capacityStops++;throw STOP}
    const extra=fanout?2:0;
    if(!take(1+fee*(1+extra))){stats.blocked++;throw STOP}
    stats.visits++;stats.writes++;stats.graphOps+=extra;
    const g=gates[depth],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s),[r,ph]=product(g.p,q,n);
    const children=ph%2===0?[{p:q,a:d}]:[...(c?[{p:q,a:c}]:[]),...(s?[{p:r,a:s*(ph===1?-1n:1n)}]:[])];
    node={owner,children,mask:0,value:0n,done:false};t.nodes.set(key,node);
    entries++;edges+=children.length;peak=Math.max(peak,entries);peakEdges=Math.max(peakEdges,edges);version++;
    if(fanout&&depth>0)for(const child of children){const ck=(depth-1)*radix+child.p;if(!t.demand.has(ck)){demandKeys++;peakDemand=Math.max(peakDemand,demandKeys)}t.demand.set(ck,(t.demand.get(ck)||0)+1)}
   }
   const remaining=node.children.map((_,j)=>j).filter(j=>!(node.mask&(1<<j)));
   if(!remaining.length){
    ops(1);assert(abs(node.value)<=den[depth],"DAG norm");node.done=true;finished++;version++;continue
   }
   let j=remaining[0];
   if(fanout&&remaining.length>1&&depth>0){
    ops(remaining.length);const priority=k=>t.demand.get((depth-1)*radix+node.children[k].p)||0;
    const a=priority(j),b=priority(remaining[1]);if(b>a){j=remaining[1];stats.priorityChoices++}
   }
   ops(1);const child=node.children[j];
   if(depth===0){
    ops(1);stats.leaves++;node.value+=child.a*(zOnly(child.p,n)?1n:0n);node.mask|=1<<j;version++;continue
   }
   const ck=(depth-1)*radix+child.p;
   ops(1);const sub=t.nodes.get(ck);
   if(sub?.done){ops(1);stats.childHits++;node.value+=child.a*sub.value;node.mask|=1<<j;version++}
   else{ops(1);stack.push(ck);frames++;peakFrames=Math.max(peakFrames,frames);version++}
  }
  throw Error("empty agenda")
 }
 function advance(i,p,owner,budget,fee){
  const meter={left:budget,take(v){if(v>this.left)return false;this.left-=v;return true}};
  try{return {done:true,value:String(evaluate(i,p,owner,meter,fee)),spent:budget-meter.left}}
  catch(err){if(err!==STOP)throw err;return {done:false,spent:budget-meter.left}}
 }
 return {gates,n,mode,capacity,evaluate,advance,
  contains:(i,p,owner)=>table(owner,false)?.nodes.get(i*radix+p)?.done??false,
  room:owner=>capacity-(table(owner,false)?.nodes.size??0),
  version:()=>version,den:i=>i<0?1n:den[i],bound:i=>i<0?0:bound[i],
  snapshot:()=>({...stats,entries,peak,finished,edges,peakEdges,frames,peakFrames,jobs,peakJobs,demandKeys,peakDemand}),
  quote(i,fee){const v=i<0?0:bound[i],q=v*(1+32*fee)+4*fee;assert(Number.isSafeInteger(q),"DAG quote overflow");return q}
 }
}


function createPacked(gates,n,cut,opt={}){
 validate(gates,n);assert(Number.isInteger(n)&&n>=1&&n<=10&&Number.isInteger(cut)&&cut>=0&&cut<gates.length,"packed dimensions");
 const {format="f64",threshold=.5,setupFee=true}=opt;
 assert(["f64","i64"].includes(format)&&Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"packed options");
 assert(gates.every(g=>BigInt(g.c)*BigInt(g.c)+BigInt(g.s)*BigInt(g.s)===BigInt(g.d)*BigInt(g.d)),"exact rotation");
 const L=4**n,limit=format==="f64"?BigInt(Number.MAX_SAFE_INTEGER):(1n<<63n)-1n,den=[];
 let D=1n;
 for(let j=0;j<=cut;j++){D*=BigInt(gates[j].d);assert(D<=limit,"packed integer range");den.push(D)}
 for(const g of gates)Object.freeze(g);Object.freeze(gates);
 const Z=format==="f64"?0:0n,O=format==="f64"?1:1n,convert=x=>format==="f64"?x:BigInt(x);
 let a=null,active=null,next=null,stamp=null,init=0,setupLeft=setupFee?4*L:0,k=0,m=0,layer=0,cursor=0,dense=false,started=false,version=0,peakSupport=0;
 const stats={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0,blocked:0,resumes:0,graphOps:0,crossResumes:0,jobResumes:0,crossJobResumes:0,childHits:0,capacityStops:0,priorityChoices:0,packedCalls:0,packedDeferred:0,packedScans:0,packedPairs:0,packedSingles:0,packedDense:0,packedSparse:0,packedSetup:0,packedLayers:0,demandCalls:0,demandDeferred:0,demandPlan:0,demandEval:0,demandEdges:0,demandGather:0,demandSetup:0,stateCalls:0,stateDeferred:0,stateLanes:0,stateReadLanes:0,stateSetup:0};
 const ready=()=>layer>cut;
 function take(meter,v){if(!meter||meter.take(v))return true;return false}
 function pay(meter,fee,ops,visits=0){if(!take(meter,fee*ops+visits))throw STOP;stats.graphOps+=ops;stats.visits+=visits;stats.requests+=visits}
 function advanceTable(meter,fee){
  if(!a){
   // Charge modeled zero initialization before allocating typed buffers.
   const amount=fee===0?setupLeft:Math.min(setupLeft,meter?Math.floor(meter.left/fee):setupLeft);
   if(amount){pay(meter,fee,amount);stats.packedSetup+=amount;setupLeft-=amount;version++}
   if(setupLeft)throw STOP;
   a=format==="f64"?new Float64Array(L):new BigInt64Array(L);
   active=new Uint32Array(L);next=new Uint32Array(L);stamp=new Uint32Array(L);version++;
  }
  while(init<2**n){
   pay(meter,fee,2);
   let p=0;for(let j=0;j<n;j++)if(init&(1<<j))p|=3<<(2*j);
   a[p]=O;active[k++]=p;init++;version++;
  }
  peakSupport=Math.max(peakSupport,k);
  while(layer<=cut){
   if(!started){pay(meter,fee,1);dense=threshold===0||k/L>threshold;started=true;cursor=0;m=0;version++}
   const g=gates[layer],d=convert(g.d),c=convert(g.c),s=convert(g.s),scanLimit=dense?L:k;
   while(cursor<scanLimit){
    pay(meter,fee,dense?1:2);stats.packedScans++;
    const p=dense?cursor:active[cursor],[r,ph]=product(g.p,p,n),anti=ph%2!==0,key=anti?Math.min(p,r):p;
    assert(r===(p^g.p),"unsigned Pauli product");
    if(dense?anti&&p>r:stamp[key]===layer+1){cursor++;version++;continue}
    const lanes=anti?2:1;
    // Reserve 3 array/list slots per lane (read, write, potential support append),
    // and one stamp write in sparse mode. Unused output slots remain charged.
    pay(meter,fee,3*lanes+(dense?0:1),lanes);
    const x=a[p],y=anti?a[r]:Z;
    let u,v=Z;
    if(anti){const t=ph===1?-s:s;u=c*x+t*y;v=c*y-t*x;stats.packedPairs++}
    else{u=d*x;stats.packedSingles++}
    if(format==="f64")assert(Number.isSafeInteger(u)&&Number.isSafeInteger(v),"noninteger packed result");
    assert(abs(BigInt(u))<=den[layer]&&abs(BigInt(v))<=den[layer],"packed norm");
    a[p]=u;if(u!==Z)next[m++]=p;
    if(anti){a[r]=v;if(v!==Z)next[m++]=r}
    if(!dense)stamp[key]=layer+1;
    cursor++;version++;
   }
   pay(meter,fee,1);
   [active,next]=[next,active];k=m;peakSupport=Math.max(peakSupport,k);
   stats.packedLayers++;if(dense)stats.packedDense++;else stats.packedSparse++;
   layer++;started=false;version++;
  }
 }
 function evaluate(i,p,owner,meter=null,fee=0){
  assert(i===cut&&p>=0&&p<L,"packed key");
  stats.packedCalls++;
  try{
   advanceTable(meter,fee);
   if(!take(meter,fee))throw STOP;
   stats.requests++;stats.lookups++;stats.hits++;
   return BigInt(a[p]);
  }catch(err){if(err!==STOP)throw err;stats.packedDeferred++;throw err}
 }
 function advance(budget,fee){
  assert(Number.isSafeInteger(budget)&&budget>=0&&Number.isSafeInteger(fee)&&fee>=0,"packed budget");
  const meter={left:budget,take(v){if(v>this.left)return false;this.left-=v;return true}};
  try{advanceTable(meter,fee)}catch(err){if(err!==STOP)throw err}
  return {ready:ready(),spent:budget-meter.left,layer,cursor,support:k}
 }
 function quote(i,fee){
  assert(i===cut,"packed quote cut");
  if(ready())return fee;
  // Worst remaining total, ignoring paid partial-layer progress except setup.
  // 2 scans per label, <= L scalar lane visits, <= 3L array slots plus L stamps.
  const q=(cut-layer+1)*(L*(1+6*fee)+2*fee)+fee*(setupLeft+2*(2**n-init)+1);
  assert(Number.isSafeInteger(q),"packed quote overflow");return q
 }
 function snapshot(){
  return {...stats,entries:0,peak:0,packedBytes:a?20*L:0,packedPeakSupport:peakSupport,packedReady:+ready(),packedDepth:layer,packedSupport:k}
 }
 return {gates,n,mode:"shared",kind:"packed",capacity:L,evaluate,advance,quote,snapshot,
  contains:(i,p)=>i===cut&&ready(),room:()=>0,version:()=>version,den:i=>i<0?1n:den[i],bound:i=>quote(i,0),ready,
  value:p=>{assert(ready(),"partial packed layer");return BigInt(a[p])},
  support:()=>{assert(ready(),"partial packed layer");return Array.from(active.subarray(0,k))}
 }
}


const NONE=0xffffffff;
function createDemand(gates,n,labels,opt={}){
 validate(gates,n);assert(n<=15&&labels.length>0&&new Set(labels).size===labels.length&&labels.every(p=>Number.isInteger(p)&&p>=0&&p<4**n),"demand roster");
 const {batch=5,format="f64"}=opt,cut=gates.length-1,L=4**n;
 assert(Number.isSafeInteger(batch)&&batch>0&&["f64","i64"].includes(format),"demand options");
 const den=[],limit=format==="f64"?BigInt(Number.MAX_SAFE_INTEGER):(1n<<63n)-1n;let D=1n;
 for(const g of gates){assert(BigInt(g.c)**2n+BigInt(g.s)**2n===BigInt(g.d)**2n,"exact rotation");D*=BigInt(g.d);assert(D<=limit,"demand integer range");den.push(D);Object.freeze(g)}Object.freeze(gates);
 const Z=format==="f64"?0:0n,conv=x=>format==="f64"?x:BigInt(x),newValues=k=>format==="f64"?new Float64Array(k):new BigInt64Array(k);
 const jobs=new Map();let version=0,bytes=0,peakBytes=0,meta=0,peakMeta=0,readyTerms=0,readyJobs=0,peakWidth=0;
 const stats=extendedStats();
 function mem(b,m=0){bytes+=b;meta+=m;assert(bytes>=0&&meta>=0,"memory accounting");peakBytes=Math.max(peakBytes,bytes);peakMeta=Math.max(peakMeta,meta)}
 function pay(meter,fee,ops,visits=0){if(meter&&!meter.take(ops*fee+visits))throw STOP;stats.graphOps+=ops;stats.visits+=visits;stats.requests+=visits}
 function setup(job,meter,fee,slots){
  if(job.setup===null)job.setup=slots;
  const amount=fee===0?job.setup:Math.min(job.setup,meter?Math.floor(meter.left/fee):job.setup);
  if(amount){pay(meter,fee,amount);stats.demandSetup+=amount;job.setup-=amount;version++}
  if(job.setup)throw STOP;
  job.setup=null;
 }
 function advance(job,meter,fee){
  while(job.phase==="discover"){
   const k=job.labels.length;peakWidth=Math.max(peakWidth,k);
   if(!job.desc){
    setup(job,meter,fee,3*k+1);
    job.desc={left:new Uint32Array(k),right:new Uint32Array(k),kind:new Int8Array(k)};
    job.layers[job.depth]=job.desc;job.next=[];job.index=new Map();mem(9*k);version++;
   }
   const g=gates[job.depth],a=job.desc;
   while(job.cursor<k){
    const p=job.labels[job.cursor],[r,ph]=product(g.p,p,n),comm=ph%2===0,left=comm||g.c!==0,right=!comm&&g.s!==0;
    const children=+left+ +right;
    // Prepay per-row label read and descriptor writes, plus lookup/insertion/
    // append slots for every potential child (unused slots stay charged).
    pay(meter,fee,4+3*children,1);stats.demandPlan++;stats.demandEdges+=children;
    function index(x){let id=job.index.get(x);if(id===undefined){id=job.next.length;job.index.set(x,id);job.next.push(x);mem(0,2)}return id}
    a.left[job.cursor]=left?index(p):NONE;a.right[job.cursor]=right?index(r):NONE;a.kind[job.cursor]=comm?0:ph===1?-1:1;
    job.cursor++;version++;
   }
   pay(meter,fee,1);
   mem(0,-k-job.index.size);job.labels=job.next;job.next=null;job.index=null;job.desc=null;job.cursor=0;job.depth--;version++;
   if(job.depth<0){job.phase="leaf";break}
  }
  if(job.phase==="leaf"){
   if(!job.prev){setup(job,meter,fee,job.labels.length);job.prev=newValues(job.labels.length);mem(job.prev.byteLength);version++}
   while(job.cursor<job.labels.length){
    pay(meter,fee,2);job.prev[job.cursor]=zOnly(job.labels[job.cursor],n)?conv(1):Z;stats.leaves++;job.cursor++;version++;
   }
   pay(meter,fee,1);mem(0,-job.labels.length);job.labels=null;job.phase="forward";job.depth=0;job.cursor=0;version++;
  }
  while(job.phase==="forward"){
   const a=job.layers[job.depth],k=a.kind.length,g=gates[job.depth],d=conv(g.d),c=conv(g.c),s=conv(g.s);
   if(!job.out){setup(job,meter,fee,k);job.out=newValues(k);mem(job.out.byteLength);version++}
   while(job.cursor<k){
    const j=job.cursor,l=a.left[j],r=a.right[j],kind=a.kind[j],gathers=+(l!==NONE)+ +(r!==NONE);
    pay(meter,fee,4+gathers,1);stats.demandEval++;stats.demandGather+=gathers;
    const x=l===NONE?Z:job.prev[l],y=r===NONE?Z:job.prev[r];
    const v=kind===0?d*x:c*x+(kind===1?s:-s)*y;
    if(format==="f64")assert(Number.isSafeInteger(v),"demand exact integer");
    assert(abs(BigInt(v))<=den[job.depth],"demand norm");job.out[j]=v;job.cursor++;version++;
   }
   pay(meter,fee,1);mem(-job.prev.byteLength-9*k);job.prev=job.out;job.out=null;job.layers[job.depth]=null;job.depth++;job.cursor=0;version++;
   if(job.depth>cut){job.phase="ready";readyJobs++;readyTerms+=job.prev.length;version++;break}
  }
 }
 function evaluate(i,p,owner,meter=null,fee=0){
  assert(i===cut&&labels[owner]===p,"demand owner key");stats.demandCalls++;
  try{
   const cohort=Math.floor(owner/batch),start=cohort*batch,count=Math.min(batch,labels.length-start);
   let job=jobs.get(cohort);
   if(!job){
    // Atomic cohort metadata setup. Largest registered cohort is 30 labels.
    pay(meter,fee,1+count);job={owner,start,phase:"discover",depth:cut,labels:labels.slice(start,start+count),layers:[],desc:null,next:null,index:null,prev:null,out:null,cursor:0,setup:null};jobs.set(cohort,job);mem(0,count);version++;
   }
   if(job.phase!=="ready")advance(job,meter,fee);
   if(meter&&!meter.take(fee))throw STOP;
   stats.requests++;stats.lookups++;stats.hits++;stats.crossHits+=+(job.owner!==owner);
   return BigInt(job.prev[owner-start]);
  }catch(err){if(err!==STOP)throw err;stats.demandDeferred++;throw err}
 }
 function quote(i,fee,owner){
  assert(i===cut,"demand quote");
  const cohort=Math.floor(owner/batch),job=jobs.get(cohort);
  if(job?.phase==="ready")return fee;
  let width=Math.min(batch,labels.length-cohort*batch),rows=0;
  for(let j=cut;j>=0;j--){rows+=width;width=Math.min(L,width*(gates[j].c&&gates[j].s?2:1))}
  const q=2*rows+fee*(24*rows+4*width+4*gates.length+batch+3);
  assert(Number.isSafeInteger(q),"demand quote overflow");return q
 }
 return {gates,n,mode:"shared",kind:"demand",capacity:L,evaluate,quote,version:()=>version,den:i=>i<0?1n:den[i],
  contains:(i,p,owner)=>i===cut&&labels[owner]===p&&jobs.get(Math.floor(owner/batch))?.phase==="ready",room:()=>0,
  snapshot:()=>({...stats,entries:0,peak:0,demandBytes:bytes,demandPeakBytes:peakBytes,demandMeta:meta,demandPeakMeta:peakMeta,demandPeakWidth:peakWidth,demandReadyTerms:readyTerms,demandReadyJobs:readyJobs}),
  advance(owner,budget,fee){const m={left:budget,take(x){if(x>this.left)return false;this.left-=x;return true}};try{return {done:true,value:String(evaluate(cut,labels[owner],owner,m,fee)),spent:budget-m.left}}catch(err){if(err!==STOP)throw err;return {done:false,spent:budget-m.left}}},
 }
}
function extendedStats(){
 return {requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0,blocked:0,resumes:0,graphOps:0,crossResumes:0,jobResumes:0,crossJobResumes:0,childHits:0,capacityStops:0,priorityChoices:0,packedCalls:0,packedDeferred:0,packedScans:0,packedPairs:0,packedSingles:0,packedDense:0,packedSparse:0,packedSetup:0,packedLayers:0,demandCalls:0,demandDeferred:0,demandPlan:0,demandEval:0,demandEdges:0,demandGather:0,demandSetup:0,stateCalls:0,stateDeferred:0,stateLanes:0,stateReadLanes:0,stateSetup:0};
}
function gcd(a,b){a=abs(a);b=abs(b);while(b){const r=a%b;a=b;b=r}return a}
function masks(p,n){let x=0,z=0,y=0;for(let j=0;j<n;j++){const a=(p>>>(2*j))&3;if(a===1||a===2)x|=1<<j;if(a===2||a===3)z|=1<<j;if(a===2)y++}return [x,z,y&3]}
function parity(x){x^=x>>>16;x^=x>>>8;x^=x>>>4;return (0x6996>>>(x&15))&1}
function rotate(r,i,ph){return ph===0?[r,i]:ph===1?[-i,r]:ph===2?[-r,-i]:[i,-r]}
function createState(gates,n,labels){
 validate(gates,n);assert(n<=15&&labels.length>0&&labels.every(p=>Number.isInteger(p)&&p>=0&&p<4**n),"state roster");
 const cut=gates.length-1,L=2**n,den=[],coeff=[];let D=1n,N=1n;
 for(const g of gates){
  const c=BigInt(g.c),s=BigInt(g.s),d=BigInt(g.d);assert(c*c+s*s===d*d,"state rotation");
  let a=d+c,b=s;if(!a&&!b){a=0n;b=1n}else{const h=gcd(a,b);a/=h;b/=h}
  N*=a*a+b*b;D*=d;assert(N<=((1n<<63n)-1n)**2n,"state amplitude range");
  den.push(D);coeff.push({a,b,mask:masks(g.p,n),N});Object.freeze(g);
 }Object.freeze(gates);
 let re=null,im=null,setupLeft=2*L+1,depth=0,cursor=0,version=0,peakBytes=0,finished=0,peakMeta=0;
 const reads=new Map(),stats=extendedStats();
 function pay(meter,fee,ops,visits=0){if(meter&&!meter.take(ops*fee+visits))throw STOP;stats.graphOps+=ops;stats.visits+=visits;stats.requests+=visits}
 function advance(meter,fee){
  if(!re){
   const a=fee===0?setupLeft:Math.min(setupLeft,meter?Math.floor(meter.left/fee):setupLeft);
   if(a){pay(meter,fee,a);setupLeft-=a;stats.stateSetup+=a;version++}
   if(setupLeft)throw STOP;
   re=new BigInt64Array(L);im=new BigInt64Array(L);re[0]=1n;peakBytes=16*L;version++;
  }
  while(depth<=cut){
   const {a,b,mask,N:bound}=coeff[depth],[x,z,y]=mask;
   while(cursor<L){
    pay(meter,fee,1);const j=cursor,k=j^x;
    if(k<j){cursor++;version++;continue}
    const lanes=x?2:1;
    pay(meter,fee,4*lanes,lanes);stats.stateLanes+=lanes;
    const rj=re[j],ij=im[j],rk=re[k],ik=im[k];
    const [u,v]=rotate(rk,ik,(y+2*parity(k&z)+3)&3),nr=a*rj+b*u,ni=a*ij+b*v;
    assert(nr*nr+ni*ni<=bound,"state norm component");
    if(x){const [u2,v2]=rotate(rj,ij,(y+2*parity(j&z)+3)&3),nr2=a*rk+b*u2,ni2=a*ik+b*v2;assert(nr2*nr2+ni2*ni2<=bound,"state norm partner");re[k]=nr2;im[k]=ni2}
    re[j]=nr;im[j]=ni;cursor++;version++;
   }
   pay(meter,fee,1);depth++;cursor=0;version++;
  }
 }
 function evaluate(i,p,owner,meter=null,fee=0){
  assert(i===cut&&labels[owner]===p,"state owner key");stats.stateCalls++;
  try{
   advance(meter,fee);
   let job=reads.get(owner);
   if(!job){pay(meter,fee,2);job={p,cursor:0,num:0n,done:false};reads.set(owner,job);peakMeta=Math.max(peakMeta,reads.size);version++}
   if(!job.done){
    const [x,z,y]=masks(p,n);
    while(job.cursor<L){
     const j=job.cursor,k=j^x;
     pay(meter,fee,4,1);stats.stateReadLanes++;
     const [u,v]=rotate(re[j],im[j],(y+2*parity(j&z))&3);
     job.num+=re[k]*u+im[k]*v;job.cursor++;version++;
    }
    pay(meter,fee,1);const a=job.num*D;assert(a%N===0n&&abs(job.num)<=N,"state denominator compatibility");job.num=a/N;job.done=true;finished++;version++;
   }
   if(meter&&!meter.take(fee))throw STOP;
   stats.requests++;stats.lookups++;stats.hits++;return job.num;
  }catch(err){if(err!==STOP)throw err;stats.stateDeferred++;throw err}
 }
 function quote(i,fee,owner){
  assert(i===cut,"state quote");
  const j=reads.get(owner);if(j?.done)return fee;
  const q=(cut-depth+1)*(L*(1+5*fee)+fee)+fee*setupLeft+(L-(j?.cursor??0))*(1+4*fee)+4*fee;
  assert(Number.isSafeInteger(q),"state quote overflow");return q
 }
 return {gates,n,mode:"shared",kind:"state",capacity:L,evaluate,quote,version:()=>version,den:i=>i<0?1n:den[i],
  contains:(i,p,owner)=>i===cut&&labels[owner]===p&&reads.get(owner)?.done===true,room:()=>0,
  snapshot:()=>({...stats,entries:0,peak:0,stateBytes:peakBytes,statePeakMeta:peakMeta,stateReady:+(depth>cut),stateReadyTerms:finished}),
  advance(owner,budget,fee){const m={left:budget,take(x){if(x>this.left)return false;this.left-=x;return true}};try{return {done:true,value:String(evaluate(cut,labels[owner],owner,m,fee)),spent:budget-m.left}}catch(err){if(err!==STOP)throw err;return {done:false,spent:budget-m.left}}},
 }
}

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
    cutCount=k;const per=prefix.quote(i,cacheFee,owner),full=k*per;prefixWork=full;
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
  const traffic=reads+clears+writes+actualCount,after=prefix?prefix.snapshot():null,cs={requests:0,visits:0,lookups:0,hits:0,crossHits:0,writes:0,evictions:0,leaves:0,blocked:0,resumes:0,graphOps:0,crossResumes:0,jobResumes:0,crossJobResumes:0,childHits:0,capacityStops:0,priorityChoices:0,packedCalls:0,packedDeferred:0,packedScans:0,packedPairs:0,packedSingles:0,packedDense:0,packedSparse:0,packedSetup:0,packedLayers:0,demandCalls:0,demandDeferred:0,demandPlan:0,demandEval:0,demandEdges:0,demandGather:0,demandSetup:0,stateCalls:0,stateDeferred:0,stateLanes:0,stateReadLanes:0,stateSetup:0};
  if(after)for(const k of Object.keys(cs))cs[k]=delta(after,before,k);
  const cacheTraffic=cs.lookups+cs.writes+cs.evictions+cs.graphOps,visits=outerVisits+cs.visits,work=visits+frontierFee*traffic+cacheFee*cacheTraffic;
  const raw=box(center,mass,D,noiseLo,noiseHi),interval=[Math.max(last[0],raw[0]),Math.min(last[1],raw[1])];
  assert(interval[0]<=interval[1]&&actualCount===count&&count<=capacity&&actualCount===writes&&work<=quoted&&cs.requests===cs.visits+cs.hits+cs.blocked+cs.resumes&&cs.crossHits<=cs.hits,"frontier/accounting");if(meter)assert(ticket.prefixLimit-meter.left===cs.visits+cacheFee*cacheTraffic,"prefix meter reconciliation");last=interval;
  return {deferred,interval,raw,visits,outerVisits,prefixVisits:cs.visits,traffic,cacheTraffic,work,reads:reads+actualCount,clears,writes,lostTerms,leaf:leaf+cs.leaves,peak,peakActive,peakRecords,records:count,exactIdeal:mass===0n,exhausted:count===0,dropped:writes+lostTerms,center:String(center),residual:String(mass),lost:String(lost),den:String(D),terminals,...Object.fromEntries(Object.entries(cs).map(([k,v])=>["prefix_"+k,v]))}
 }
 return {quote,sweep,get records(){return count}}
}

module.exports={createPrefix,createDAG,createPacked,createDemand,createState,cutFor,engine};
