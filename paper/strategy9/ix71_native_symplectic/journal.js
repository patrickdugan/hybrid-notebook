"use strict";
// IX-71: packed native symplectic keys, signed Hermitian Weyl gauge.
const MAX=(1n<<63n)-1n;
function assert(x,m){if(!x)throw Error(m)}
function abs(x){return x<0n?-x:x}
function product(p,q,n){let r=0,ph=0;for(let j=0;j<n;j++){const a=(p>>>(2*j))&3,b=(q>>>(2*j))&3;let c;if(!a)c=b;else if(!b)c=a;else if(a===b)c=0;else{c=6-a-b;ph+=(a===1&&b===2||a===2&&b===3||a===3&&b===1)?1:3}r|=c<<(2*j)}return [r,ph&3]}
function zOnly(p,n){for(let j=0;j<n;j++){const x=(p>>>(2*j))&3;if(x===1||x===2)return false}return true}
function meter(cap,fee){return {cap,fee,spent:0,visits:0,traffic:0,take(v,t){const c=v+fee*t;if(this.spent+c>cap)return false;this.spent+=c;this.visits+=v;this.traffic+=t;return true}}}
function init(gates,n,limit=1000000){
 assert(Number.isInteger(n)&&n>=1&&n<=15&&gates.length>0&&Number.isSafeInteger(limit)&&limit>0,"journal domain");
 let D=1n;const den=[];
 for(const g of gates){assert(Number.isInteger(g.p)&&g.p>0&&g.p<4**n&&[g.c,g.s,g.d].every(Number.isSafeInteger)&&g.d>0&&BigInt(g.c)**2n+BigInt(g.s)**2n===BigInt(g.d)**2n,"rotation");D*=BigInt(g.d);assert(D<=MAX,"journal integer range");den.push(D);Object.freeze(g)}
 Object.freeze(gates);const tables=Array.from({length:gates.length},()=>new Map());
 return {gates,n,den,tables,limit,entries:0,peakEntries:0,valueCount:0,peakValues:0}
}
function cache(cap,admit){
 assert(Number.isSafeInteger(cap)&&cap>0&&["value","both"].includes(admit),"cache options");
 const slots=new Map();return {cap,admit,slots,peak:0,hits:0,valueHits:0,descHits:0,lookups:0,writes:0,evictions:0,skips:0};
}

const SCORE_MAX=0xffffffff;
function packedCache(n,cap,ways,rank){
 assert(Number.isInteger(n)&&n>=1&&n<=15&&Number.isSafeInteger(cap)&&cap>0&&[1,4].includes(ways)&&cap%ways===0&&["fifo","depth","tree","tree-age"].includes(rank),"packed cache options");
 return {n,cap,ways,rank,packed:true,admit:"value",slots:null,setupLeft:4*cap,setupWork:0,epoch:0,peak:0,entries:0,hits:0,valueHits:0,descHits:0,lookups:0,writes:0,evictions:0,skips:0,rejected:0,scanSlots:0,scoreOps:0,admissionReads:0,admissionWrites:0,lookupReads:0,scoreHitSum:0,bytes:0};
}
function keyOf(C,i,p){return 1+i*4**C.n+p}
function bucket(C,i,p){
 let x=(p^Math.imul(i+1,0x9e3779b1))>>>0;
 x=Math.imul(x^(x>>>16),0x85ebca6b)>>>0;x=Math.imul(x^(x>>>13),0xc2b2ae35)>>>0;x^=x>>>16;
 return ((x>>>0)%(C.cap/C.ways))*C.ways;
}
function initPacked(C,m){
 if(C.slots)return true;
 const a=m.fee===0?C.setupLeft:Math.min(C.setupLeft,Math.floor((m.cap-m.spent)/m.fee));
 if(a){assert(m.take(0,a),"packed setup");C.setupLeft-=a;C.setupWork+=a}
 if(C.setupLeft)return false;
 C.slots={key:new Float64Array(C.cap),value:new BigInt64Array(C.cap),score:new Uint32Array(C.cap),age:new Uint32Array(C.cap)};
 C.bytes=24*C.cap;return true;
}
function packedGet(C,i,p,m){
 if(!initPacked(C,m))return false;
 const b=bucket(C,i,p),key=keyOf(C,i,p),a=C.slots;
 C.lookups++;
 for(let j=b;j<b+C.ways;j++){
  if(!m.take(0,1))return false;
  C.scanSlots++;C.lookupReads++;
  if(a.key[j]===key){
   if(!m.take(0,2))return false;
   C.lookupReads+=2;C.hits++;C.valueHits++;C.scoreHitSum+=a.score[j];
   return {value:a.value[j],weight:a.score[j]}
  }
 }
 return null
}
function packedPut(C,i,p,node,m){
 if(node.value===undefined)return;
 assert(C.slots,"packed admission before setup");
 const b=bucket(C,i,p),key=keyOf(C,i,p),a=C.slots,weight=C.rank==="fifo"?1:C.rank==="depth"?i+1:node.weight;
 assert(Number.isSafeInteger(weight)&&weight>=1&&weight<=SCORE_MAX,"packed score");
 // Scan and rank every slot before accessing the corresponding data. Four
 // slots per way cover key/score/epoch reads and the comparison/selection.
 if(!m.take(0,4*C.ways)){C.skips++;return}
 C.admissionReads+=4*C.ways;C.scanSlots+=C.ways;
 let best=-1,worst=Infinity,oldest=Infinity,empty=-1,match=-1;
 const priority=(w,age)=>C.rank==="fifo"?age:C.rank==="tree-age"?w/(1+C.epoch-age):w;
 for(let j=b;j<b+C.ways;j++){
  if(a.key[j]===key){match=j;continue}
  if(!a.key[j]){if(empty<0)empty=j;continue}
  const pri=priority(a.score[j],a.age[j]);
  if(pri<worst||pri===worst&&a.age[j]<oldest){best=j;worst=pri;oldest=a.age[j]}
 }
 const j=match>=0?match:empty>=0?empty:best;
 assert(j>=0,"packed victim");
 if(match<0&&empty<0&&C.rank!=="fifo"&&priority(weight,C.epoch)<worst){C.rejected++;return}
 const evict=a.key[j]!==0&&a.key[j]!==key,isNew=a.key[j]===0;
 // No slot is changed until all writes and optional eviction are paid.
 if(!m.take(0,4+ +evict)){C.skips++;return}
 a.key[j]=key;a.value[j]=node.value;a.score[j]=weight;a.age[j]=C.epoch;
 C.admissionWrites+=4+ +evict;C.writes++;C.evictions+=+evict;C.entries+=+isNew;C.peak=Math.max(C.peak,C.entries);
 assert(C.entries<=C.cap,"packed capacity");
}

function leanCache(n,cap,depth,rank="depth",window=1,band=null){
 assert(Number.isInteger(n)&&n>=1&&n<=15&&Number.isInteger(cap)&&cap>0&&Number.isInteger(depth)&&depth>0&&["fifo","depth"].includes(rank)&&window>0&&window<=1,"lean options");
 return {n,cap,ways:1,rank,lean:true,admit:"value",slots:null,setupLeft:2*cap,setupWork:0,depth,minDepth:Math.floor(depth*(1-window)),band,layerChecks:0,peak:0,entries:0,hits:0,valueHits:0,descHits:0,lookups:0,writes:0,evictions:0,skips:0,rejected:0,filtered:0,scanSlots:0,scoreOps:0,admissionReads:0,admissionWrites:0,lookupReads:0,gateChecks:0,bytes:0};
}
function leanInit(C,m){
 if(C.slots)return true;
 const a=m.fee===0?C.setupLeft:Math.min(C.setupLeft,Math.floor((m.cap-m.spent)/m.fee));
 if(a){assert(m.take(0,a),"lean setup");C.setupLeft-=a;C.setupWork+=a}
 if(C.setupLeft)return false;
 C.slots={key:new Float64Array(C.cap),value:new BigInt64Array(C.cap)};
 C.bytes=16*C.cap;return true;
}
function leanGet(C,i,p,m){
 if(!m.take(0,1))return false;
 C.gateChecks++;
 if(i<C.minDepth){C.filtered++;return null}
 if(!leanInit(C,m))return false;
 if(!m.take(0,1))return false;
 C.lookups++;C.lookupReads++;C.scanSlots++;
 const j=bucket(C,i,p),a=C.slots,key=keyOf(C,i,p);
 if(a.key[j]!==key)return null;
 if(!m.take(0,1))return false;
 C.lookupReads++;C.hits++;C.valueHits++;
 return {value:a.value[j]};
}
function leanPut(C,i,p,node,m){
 if(node.value===undefined)return;
 if(!m.take(0,1)){C.skips++;return}
 C.gateChecks++;
 if(i<C.minDepth){C.filtered++;return}
 if(!leanInit(C,m)){C.skips++;return}
 if(!m.take(0,1)){C.skips++;return}
 C.admissionReads++;C.scanSlots++;
 const j=bucket(C,i,p),a=C.slots,key=keyOf(C,i,p),old=a.key[j];
 if(old!==0&&old!==key&&C.rank==="depth"){
  if(!m.take(0,1)){C.skips++;return}
  C.scoreOps++;
  if(Math.floor((old-1)/4**C.n)>i){C.rejected++;return}
 }
 const evict=old!==0&&old!==key;
 if(!m.take(0,2+ +evict)){C.skips++;return}
 a.key[j]=key;a.value[j]=node.value;C.admissionWrites+=2+ +evict;C.writes++;C.evictions+=+evict;C.entries+=+(old===0);C.peak=Math.max(C.peak,C.entries);
 assert(C.entries<=C.cap,"lean capacity");
}

function baseBlockCache(n,capacity,d,layout,offset){
 assert(Number.isInteger(n)&&n>=1&&n<=15&&Number.isInteger(capacity)&&capacity>=64&&Number.isInteger(d)&&d>1&&["raw","orbit"].includes(layout)&&(offset==="auto"||Number.isInteger(offset)&&offset>0),"block options");
 return {n,cap:capacity,block:true,layout,offset,depth:d,band:null,basis:null,size:0,blocks:0,words:0,slots:null,setupLeft:null,setupWork:0,basisWork:0,groupWork:0,lookupReads:0,admissionReads:0,admissionWrites:0,layerChecks:0,gateChecks:0,scoreOps:0,scanSlots:0,peak:0,entries:0,hits:0,valueHits:0,descHits:0,lookups:0,writes:0,evictions:0,skips:0,rejected:0,filtered:0,bytes:0,peakBlocks:0,liveBlocks:0,blockLookups:0,blockHits:0,blockWrites:0,blockEvictions:0,peakGroups:0,peakRequests:0,chosenOffset:null};
}
function blockCache(n,capacity,d,layout,offset){
 const mode=layout==="orbit-native"?"native":layout==="orbit-weyl"?"weyl":null;
 const C=baseBlockCache(n,capacity,d,mode?"orbit":layout,offset);
 C.nativeMode=mode;C.kernel=null;C.kernelLeft=null;return C;
}
const GAUGE=0x40000000,KEY=GAUGE-1,EVEN=0x55555555;
function xb(p){return (p^(p>>>1))&EVEN}
function zb(p){return (p>>>1)&EVEN}
function parity(p){p^=p>>>16;p^=p>>>8;p^=p>>>4;return (0x6996>>>(p&15))&1}
function ycount(p){return popcount(xb(p)&zb(p))}
function rootSign(p){return (ycount(p)&2)?-1:1}
function shift(v,d){return d>=0?v<<d:v>>>-d}
function segmentData(C){
 const pivots=new Set(C.basis.map(b=>31-Math.clz32(b.bit))),r=C.basis.length,segments=[];
 for(let j=0,out=0;j<2*C.n;){
  if(pivots.has(j)){j++;continue}
  const lo=j,base=out;while(j<2*C.n&&!pivots.has(j)){j++;out++}
  const mask=((2**(j-lo)-1)*2**lo)>>>0;
  segments.push({mask,delta:base-lo,compactMask:shift(mask,base-lo)});
 }
 return segments;
}
function compress(K,q){let z=0;for(let j=0;j<K.segMask.length;j++)z|=shift(q&K.segMask[j],K.segShift[j]);return z}
function expand(K,q){let z=0;for(let j=0;j<K.segMask.length;j++)z|=shift(q&K.segCompact[j],-K.segShift[j]);return z}
function unsignedKey(C,p){
 const K=C.kernel;if(C.nativeMode==="weyl")return p;
 const [q,k]=encode(C,p);return (compress(K,q)<<K.rank)|k;
}
function nativeLabel(C,p){return unsignedKey(C,p)|((ycount(p)&1)?GAUGE:0)}
function decodeNative(C,u){
 const K=C.kernel;u&=KEY;if(C.nativeMode==="weyl")return u;
 let p=expand(K,u>>>K.rank),k=u&(C.size-1);
 for(let j=0;j<K.rank;j++)if((k>>>j)&1)p^=C.basis[j].v;
 return p;
}
function kernelPrepare(C,gates,m){
 if(!C.nativeMode)return true;
 if(C.kernel){assert(C.kernel.gates===gates,"native circuit identity");return true}
 const w=2*C.n,r=C.basis.length;
 // Bound the setup in traffic units: up to three segment words per run,
 // inverse columns and all x/z masks, then per-gate mask pullbacks and
 // coordinate reduction. Prepay before any kernel array is published.
 if(C.kernelLeft===null)C.kernelLeft=16+4*w+8*w*C.n+8*w*gates.length+ (C.nativeMode==="native"?8*(r+1)+4*(2*r+1)*gates.length:0);
 const a=m.fee===0?C.kernelLeft:Math.min(C.kernelLeft,Math.floor((m.cap-m.spent)/m.fee));
 if(a){assert(m.take(0,a),"kernel setup");C.kernelLeft-=a;C.basisWork+=a}
 if(C.kernelLeft)return false;
 const seg=C.nativeMode==="native"?segmentData(C):[];
 const K={rank:C.nativeMode==="native"?r:0,gates,segMask:Uint32Array.from(seg,s=>s.mask),segShift:Int8Array.from(seg,s=>s.delta),segCompact:Uint32Array.from(seg,s=>s.compactMask),x:new Uint32Array(C.n),delta:new Uint32Array(gates.length),anti:new Uint32Array(gates.length),phase:new Uint32Array(gates.length),base:new Uint8Array(gates.length),even:new Uint8Array(gates.length)};
 // Inverse columns are temporary. First r columns are orbit basis vectors;
 // remaining columns are the physical nonpivot unit vectors.
 const columns=[];
 if(C.nativeMode==="native"){
  const pivots=new Set(C.basis.map(b=>b.bit));for(const b of C.basis)columns.push(b.v);
  for(let j=0;j<w;j++)if(!pivots.has(2**j))columns.push(2**j);
 }else for(let j=0;j<w;j++)columns.push(2**j);
 assert(columns.length===w,"invertible dimensions");
 const z=new Uint32Array(C.n);
 for(let j=0;j<w;j++)for(let k=0;k<C.n;k++){
  if((xb(columns[j])>>>(2*k))&1)K.x[k]|=1<<j;
  if((zb(columns[j])>>>(2*k))&1)z[k]|=1<<j;
 }
 // No call can see the partially initialized kernel: synchronous setup and
 // all budget charged before entry. Build using local compress data.
 for(let i=0;i<gates.length;i++){
  const g=gates[i],p=g.p,gy=ycount(p),gx=xb(p),gz=zb(p);
  let anti=0,phase=0;
  for(let k=0;k<C.n;k++){
   if((gx>>>(2*k))&1)anti^=z[k];
   if((gz>>>(2*k))&1){anti^=K.x[k];phase^=K.x[k]}
  }
  let delta=p;
  if(C.nativeMode==="native"){const [q,k]=encode(C,p);delta=(compress(K,q)<<r)|k}
  K.delta[i]=delta|((gy&1)?0:GAUGE);K.anti[i]=anti;K.phase[i]=phase;K.base[i]=((gy+(gy&1))&2)?1:0;K.even[i]=1-(gy&1);
 }
 C.kernel=K;C.bytes+=Object.values(K).filter(ArrayBuffer.isView).reduce((s,a)=>s+a.byteLength,0);
 return true;
}
function nativeNode(C,i,p,g){
 const K=C.kernel,anti=parity(p&K.anti[i]);
 if(!anti)return {left:p,right:-1,kind:0};
 const sign=K.base[i]^(K.even[i]&(p>>>30))^parity(p&K.phase[i]);
 return {left:g.c!==0?p:-1,right:g.s!==0?p^K.delta[i]:-1,kind:sign?-1:1};
}
function nativeLeaf(C,p){
 if(p&GAUGE)return false;
 if(C.nativeMode==="weyl")return xb(p&KEY)===0;
 for(const mask of C.kernel.x)if(parity(p&mask))return false;
 return true;
}
function nativePay(C,m,t){if(!m.take(0,t))return false;C.groupWork+=t;return true}
function blockPrepare(C,gates,m){
 if(C.slots)return true;
 if(C.basis===null){
  const pay=v=>{if(!m.take(0,v))return false;C.basisWork+=v;return true};
  const basis=[],maxOff=Math.min(gates.length-1,C.offset==="auto"?12:C.offset);
  let off=0;
  for(let j=gates.length-1;j>=gates.length-maxOff;j--){
   if(!pay(1))return false;off++;
   if(C.layout==="orbit"&&gates[j].s!==0&&basis.length<6){
    let x=gates[j].p;
    for(const b of basis){if(!pay(2))return false;if(x&b.bit)x^=b.v}
    if(x){if(!pay(3))return false;const bit=2**(31-Math.clz32(x));basis.push({v:x,bit})}
   }
   if(C.offset==="auto"&&basis.length===6)break;
  }
  if(!pay(4))return false;
  C.basis=basis;C.chosenOffset=off;C.band=gates.length-1-off;
  C.size=C.layout==="raw"?64:2**basis.length;C.blocks=Math.floor(C.cap/C.size);C.words=Math.ceil(C.size/32);
  assert(C.blocks>=1&&C.blocks*C.size<=C.cap,"block capacity");
  C.setupLeft=C.blocks*(1+C.words+C.size)
 }
 const a=m.fee===0?C.setupLeft:Math.min(C.setupLeft,Math.floor((m.cap-m.spent)/m.fee));
 if(a){assert(m.take(0,a),"block setup");C.setupLeft-=a;C.setupWork+=a}
 if(C.setupLeft)return false;
 C.slots={tag:new Uint32Array(C.blocks),valid:new Uint32Array(C.blocks*C.words),value:new BigInt64Array(C.blocks*C.size)};
 C.bytes=C.slots.tag.byteLength+C.slots.valid.byteLength+C.slots.value.byteLength;return true
}
function encode(C,p){
 if(C.layout==="raw")return [p>>>6,p&63];
 let q=p,k=0;
 for(let j=0;j<C.basis.length;j++){const b=C.basis[j];if(q&b.bit){q^=b.v;k|=1<<j}}
 return [q,k]
}
function blockSlot(C,key){let x=key>>>0;x=Math.imul(x^(x>>>16),0x85ebca6b)>>>0;x=Math.imul(x^(x>>>13),0xc2b2ae35)>>>0;return ((x^(x>>>16))>>>0)%C.blocks}
function groupLayer(C,current,m){
 const groups=new Map(),hits=new Map(),a=C.slots;
 for(const p of current){
  const native=C.nativeMode==="native",raw=C.nativeMode?(p&KEY):p;
  const work=4+(native?3:C.nativeMode?1+2*C.basis.length:C.layout==="orbit"?2*C.basis.length:0);
  if(!m.take(0,work))return null;C.groupWork+=work;
  const [group,k]=native?[raw>>>C.kernel.rank,raw&(C.size-1)]:encode(C,raw);let g=groups.get(group);
  if(!g){
   // Recover physical representative only once per group to keep IX-69's
   // tag and hash collision schedule identical.
   if(native&&!nativePay(C,m,2*C.kernel.segMask.length+1))return null;
   const key=native?expand(C.kernel,group):group;
   if(!m.take(0,5))return null;C.groupWork+=4;C.lookupReads++;
   const slot=blockSlot(C,key),match=a.tag[slot]===key+1;
   g={key,slot,match,requests:[]};groups.set(group,g);C.blockLookups++;C.blockHits+=+match
  }
  g.requests.push([p,k]);C.lookups++;
  if(g.match){
   if(!m.take(0,1))return null;C.lookupReads++;
   const mask=a.valid[g.slot*C.words+(k>>>5)];
   if((mask>>>(k&31))&1){
    if(!m.take(0,2))return null;C.lookupReads++;C.groupWork++;
    hits.set(p,{value:a.value[g.slot*C.size+k]});C.hits++;C.valueHits++
   }
  }
 }
 C.peakGroups=Math.max(C.peakGroups,groups.size);C.peakRequests=Math.max(C.peakRequests,current.length);
 return {groups:[...groups.values()],hits}
}
function blockExtra(C,p){return p.layers.length+(p.blockGroups??[]).reduce((s,g)=>s+4+2*C.words+5*g.requests.length,0)}
function popcount(v){v=v-((v>>>1)&0x55555555);v=(v&0x33333333)+((v>>>2)&0x33333333);return (Math.imul((v+(v>>>4))&0x0f0f0f0f,0x01010101)>>>24)}
function publishBlocks(C,groups,table,m){
 const a=C.slots,pay=x=>assert(m.take(0,x),"block publication quote");
 for(const g of groups){
  pay(2);C.admissionReads+=2;
  const tag=g.key+1,slot=g.slot,old=a.tag[slot];
  if(old!==tag){
   pay(2*C.words+2);C.admissionWrites+=C.words+2;C.admissionReads+=C.words;
   for(let w=0;w<C.words;w++){const at=slot*C.words+w;C.entries-=popcount(a.valid[at]);a.valid[at]=0}
   C.blockEvictions+=+(old!==0);C.evictions+=+(old!==0);C.liveBlocks+=+(old===0);a.tag[slot]=tag
  }
  for(const [p,k] of g.requests){
   pay(5);C.admissionWrites+=3;C.admissionReads+=2;
   const v=table.get(p)?.value;assert(v!==undefined,"block value missing");
   const at=slot*C.words+(k>>>5),bit=(1<<(k&31))>>>0,prev=a.valid[at];
   if(!(prev&bit))C.entries++;
   a.value[slot*C.size+k]=v;a.valid[at]=(prev|bit)>>>0;C.writes++
  }
  C.blockWrites++;C.peak=Math.max(C.peak,C.entries);C.peakBlocks=Math.max(C.peakBlocks,C.liveBlocks);
  assert(C.entries>=0&&C.entries<=C.blocks*C.size&&C.liveBlocks<=C.blocks,"block capacity")
 }
}
function slot(C,i,p){return (Math.imul(p^Math.imul(i+1,0x9e3779b1),0x85ebca6b)>>>0)%C.cap}
function get(C,i,p,m){
 if(!C)return null;
 if(C.lean)return leanGet(C,i,p,m);
 if(C.packed)return packedGet(C,i,p,m);
 if(!m.take(0,1))return false;
 C.lookups++;const a=C.slots.get(slot(C,i,p));
 if(!a||a.i!==i||a.p!==p)return null;
 C.hits++;if(a.node.value!==undefined)C.valueHits++;else C.descHits++;
 return a.node;
}
function put(C,i,p,node,m){
 if(!C||node.value===undefined&&C.admit==="value")return;
 if(C.lean){leanPut(C,i,p,node,m);return}
 if(C.packed){packedPut(C,i,p,node,m);return}
 const key=slot(C,i,p),old=C.slots.get(key),evict=!!old&&(old.i!==i||old.p!==p);
 // A read of the slot, insertion of the tagged record, and replacement.
 // No admitted record ever references scratch state. Failed optional admission
 // leaves the existing slot untouched.
 if(!m.take(0,2+ +evict)){C.skips++;return}
 C.slots.set(key,{i,p,node:{...node}});C.writes++;C.evictions+=+evict;C.peak=Math.max(C.peak,C.slots.size);
 assert(C.slots.size<=C.cap,"retained capacity");
}
function discover(J,labels,cap,fee,C=null){
 const {gates,n,tables}=J,m=meter(cap,fee),layers=new Array(gates.length);
 let current=labels.slice(),rootSigns=null,rootKeys=labels,rows=0,edges=0,descHits=0,valueHits=0,peakPlan=0,planEntries=0,complete=false,reason="budget",leaf=[],blockGroups=null;
 const result=()=>({complete,reason,spent:m.spent,visits:m.visits,traffic:m.traffic,rows,edges,descHits,valueHits,peakPlan,plan:complete?{layers,leaf,labels:rootKeys,rootSigns,blockGroups}:null});
 if(!m.take(0,labels.length+1))return result();
 if(C?.packed){if(!m.take(0,1))return result();C.epoch++}
 if(C?.block&&(!blockPrepare(C,gates,m)||!kernelPrepare(C,gates,m)))return result();
 if(C?.nativeMode){
  assert(!J.nativeCache||J.nativeCache===C,"journal coordinate identity");J.nativeCache=C;
  rootKeys=[];rootSigns=[];
  for(const p of labels){
   // Phase/sign and packed root publication; rank reduction and segment
   // shifts only for the native quotient representation.
   if(!nativePay(C,m,5+(C.nativeMode==="native"?2*C.basis.length+2*C.kernel.segMask.length:0)))return result();
   rootKeys.push(nativeLabel(C,p));rootSigns.push(rootSign(p));
  }
  current=rootKeys.slice();
 }else assert(!J.nativeCache,"raw journal coordinate identity");
 peakPlan=current.length;
 for(let depth=gates.length-1;depth>=0;depth--){
  const table=tables[depth],next=new Set(),layer=[];layers[depth]=layer;
  if(!m.take(0,1))return result();
  if(C?.band!=null){if(!m.take(0,1))return result();C.layerChecks++}
  const layerCache=C?.block?null:C?.band!=null&&depth!==C.band?null:C;
  let batchHits=null;
  if(C?.block&&depth===C.band){const q=groupLayer(C,current,m);if(!q)return result();blockGroups=q.groups;batchHits=q.hits;peakPlan=Math.max(peakPlan,planEntries+current.length*2+blockGroups.length)}
  for(const p of current){
   if(!m.take(0,2))return result(); // requested key + journal lookup
   let node=table.get(p);
   if(!node&&(layerCache||batchHits)){
    const hit=batchHits?batchHits.get(p):get(layerCache,depth,p,m);if(hit===false)return result();
    if(hit){if(J.entries>=J.limit){reason='journal-cap';return result()}if(!m.take(0,4+ +(hit.value!==undefined)))return result();node={...hit};table.set(p,node);J.entries++;J.peakEntries=Math.max(J.peakEntries,J.entries);if(node.value!==undefined){J.valueCount++;J.peakValues=Math.max(J.peakValues,J.valueCount)}}
   }
   if(node?.value!==undefined){valueHits++;continue}
   if(node){if(!m.take(0,1))return result();descHits++}
   else{
    if(J.entries>=J.limit){reason="journal-cap";return result()}
    if(!m.take(1,1))return result(); // structural row visit + gate read
    const g=gates[depth];
    if(C?.nativeMode)node=nativeNode(C,depth,p,g);
    else{const [r,ph]=product(g.p,p,n),comm=ph%2===0;node={left:comm||g.c!==0?p:-1,right:!comm&&g.s!==0?r:-1,kind:comm?0:ph===1?-1:1}}
    if(!m.take(0,4))return result(); // three descriptor slots + map insert
    table.set(p,node);J.entries++;J.peakEntries=Math.max(J.peakEntries,J.entries);put(layerCache,depth,p,node,m)
   }
   const children=+(node.left>=0)+ +(node.right>=0);
   if(!m.take(0,1+3*children))return result(); // plan append, child reads, dedup+insert
   layer.push(p);planEntries++;rows++;edges+=children;
   if(node.left>=0)next.add(node.left);if(node.right>=0)next.add(node.right);
   peakPlan=Math.max(peakPlan,planEntries+current.length+next.size);
  }
  if(!m.take(0,1))return result();
  current=[...next];
 }
 leaf=current;complete=true;reason="complete";return result();
}
function evalQuote(p,fee,C=null){
 let rows=0;for(const layer of p.layers)rows+=layer.length;
 // Six slots: plan key, journal lookup, three descriptor reads, result write.
 // Up to two child lookups (one per real child; leaf computed inline).
 // A separate two slots per requested value for read and ledger publication.
 const extra=C?.lean?6:C?.packed?4*C.ways+5+((C.rank==='tree'||C.rank==='tree-age')?3:0):C?3:0;
 const indexed=C?.band!=null?p.layers[C.band].length:rows;
 const q=rows+fee*(8*rows+(C?.block?blockExtra(C,p):extra*indexed+(C?.band!=null?p.layers.length:0))+p.layers.length+(p.rootSigns?3:2)*p.labels.length);
 assert(Number.isSafeInteger(q),"journal quote");return q;
}
function evaluate(J,p,cap,fee,C=null){
 const m=meter(cap,fee),pay=(v,t)=>assert(m.take(v,t),"journal evaluation cap");
 const {gates,n,tables,den}=J;assert(evalQuote(p,fee,C)<=cap,"journal admission");
 for(let i=0;i<gates.length;i++){
  const g=gates[i],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s),table=tables[i];
  if(C?.band!=null){pay(0,1);C.layerChecks++}
  const layerCache=C?.block?null:C?.band!=null&&i!==C.band?null:C;
  for(const k of p.layers[i]){
   const a=table.get(k);assert(a&&a.value===undefined,"plan node invalid");
   const ct=+(a.left>=0)+ +(a.right>=0);pay(1,6+ct);
   function val(x){if(x<0)return 0n;if(i===0)return (C?.nativeMode?nativeLeaf(C,x):zOnly(x,n))?1n:0n;const v=tables[i-1].get(x)?.value;assert(v!==undefined,"missing child");return v}
   const x=val(a.left),y=val(a.right),v=a.kind===0?d*x:c*x+(a.kind===1?s:-s)*y;
   if(C?.packed&&(C.rank==='tree'||C.rank==='tree-age')){
    // A tree-size proxy: one node plus each child proxy. Repeated shared
    // subgraphs can be counted twice; this is a ranking, not a cost bound.
    pay(0,1+ct);C.scoreOps+=1+ct;
    function weight(k){if(k<0||i===0)return 0;const u=tables[i-1].get(k)?.weight;assert(Number.isInteger(u)&&u>=1,'missing tree proxy');return u}
    a.weight=Math.min(SCORE_MAX,1+weight(a.left)+weight(a.right));
   }
   assert(abs(v)<=den[i],"journal norm");a.value=v;J.valueCount++;J.peakValues=Math.max(J.peakValues,J.valueCount);put(layerCache,i,k,a,m)
  }
  if(C?.block&&i===C.band&&p.blockGroups)publishBlocks(C,p.blockGroups,table,m);
  pay(0,1)
 }
 const values=p.labels.map((k,j)=>{pay(0,p.rootSigns?3:2);const v=tables.at(-1).get(k)?.value;assert(v!==undefined,"publication missing");return String(p.rootSigns?.[j]===-1?-v:v)});
 assert(m.spent<=evalQuote(p,fee,C),"journal quote");return {...m,values};
}
function session(E,B,gates,n,total,opt){
 const fee=opt.fee??1,alpha=opt.alpha??.25,K=total,full=B.stateQuote(gates,n,K,fee),prep=B.stateQuote(gates,n,0,fee),read=B.stateQuote(gates,n,1,fee)-prep;
 const limit=Math.min(opt.cap??24000000,full+Math.floor(alpha*full));assert(full<=limit,"full-state reserve unavailable");
 assert(["state","fresh","reuse","bounded","packed","block","lean"].includes(opt.policy)&&alpha>=0&&alpha<=1,"arrival policy");
 let state=null,registered=[],revealed=new Set(),done=0,paid=0,visits=0,traffic=0,probeWork=0,stateBuys=0,demandBuys=0,descHits=0,valueHits=0,peakEntries=0,peakValues=0,peakPlan=0,peakStateBytes=0;
 let J=opt.policy==="reuse"?init(gates,n,opt.journalCap??1000000):null;
 const C=opt.policy==="bounded"?cache(opt.capacity??1024,opt.admit??"value"):opt.policy==="packed"?packedCache(n,opt.capacity??1024,opt.ways??4,opt.rank??"tree"):opt.policy==="block"?blockCache(n,opt.capacity??1024,gates.length,opt.layout??"orbit",opt.offset??6):opt.policy==="lean"?leanCache(n,opt.capacity??1024,gates.length,opt.rank??"depth",opt.window??1,opt.bandOffset==null?null:Math.max(0,gates.length-1-opt.bandOffset)):null;
 const trace=[];
 const reserve=()=> (state?0:prep)+(K-done)*read;
 function add(v,t){const work=v+fee*t;paid+=work;visits+=v;traffic+=t;return work}
 function arrive(labels){
  assert(labels.length>0&&done+labels.length<=K&&labels.every(p=>Number.isInteger(p)&&p>0&&p<4**n&&!revealed.has(p))&&new Set(labels).size===labels.length,"arrival domain");
  for(const p of labels)revealed.add(p);
  const before=paid,priorReserve=reserve(),k=labels.length,st=(state?0:prep)+k*read,slack=limit-paid-priorReserve;
  assert(slack>=0,"arrival reserve");
  let p=null,decision="state",values=null,cap=0,quote=null,planEval=0;
  // Prior knowledge is only number of terms, never future labels.
  if(opt.policy!=="state"&&n>=(opt.minN??8)){
   cap=Math.min(Math.floor(alpha*st),slack);
   if(cap>0){
    const journal=J??init(gates,n,opt.journalCap??1000000);
    p=discover(journal,labels,cap,fee,C);probeWork+=add(p.visits,p.traffic);descHits+=p.descHits;valueHits+=p.valueHits;
    peakPlan=Math.max(peakPlan,p.peakPlan);
    if(p.complete){
     quote=evalQuote(p.plan,fee,C);
     // If state is not built yet, its preparation stays reserved for a later
     // arrival. Only current-group read costs are released after publication.
     const available=limit-paid-(priorReserve-k*read);
     if(quote<=st&&quote<=available){
      const out=evaluate(journal,p.plan,quote,fee,C);planEval=add(out.visits,out.traffic);values=out.values;decision="demand";demandBuys++
     }
    }
    peakEntries=Math.max(peakEntries,journal.peakEntries);peakValues=Math.max(peakValues,journal.peakValues)
   }
  }
  if(!values){
   const offset=registered.length;registered.push(...labels);
   if(!state)state=E.createState(gates,n,registered);
   const s0=state.snapshot();let work=0;values=[];
   for(let i=0;i<k;i++){const r=state.advance(offset+i,st-work,fee);assert(r.done,"reserved state read");work+=r.spent;values.push(r.value)}
   const s=state.snapshot(),v=s.visits-s0.visits,t=(s.graphOps-s0.graphOps)+(s.lookups-s0.lookups)+k;
   work+=fee*k;assert(work===st&&work===v+fee*t,"persistent state quote");add(v,t);stateBuys++;
   peakStateBytes=Math.max(peakStateBytes,s.stateBytes)
  }
  done+=k;assert(values.length===k&&paid+reserve()<=limit&&paid===visits+fee*traffic,"post-arrival reserve");
  trace.push({k,decision,spent:paid-before,paid,priorReserve,reserve:reserve(),stateQuote:st,probeCap:cap,probeSpent:p?.spent??0,probeReason:p?.reason??"skipped",evalQuote:quote,evalSpent:planEval,descHits:p?.descHits??0,valueHits:p?.valueHits??0});
  return values;
 }
 return {arrive,snapshot:()=>({limit,full,prep,read,done,paid,visits,traffic,probeWork,stateBuys,demandBuys,descHits,valueHits,peakEntries,peakValues,peakPlan,peakStateBytes,retained:C?{cap:C.cap,admit:C.admit,peak:C.peak,hits:C.hits,valueHits:C.valueHits,descHits:C.descHits,lookups:C.lookups,writes:C.writes,evictions:C.evictions,skips:C.skips,...(C.packed?{rank:C.rank,ways:C.ways,bytes:C.bytes,setupWork:C.setupWork,scanSlots:C.scanSlots,scoreOps:C.scoreOps,rejected:C.rejected,admissionReads:C.admissionReads,admissionWrites:C.admissionWrites,lookupReads:C.lookupReads,scoreHitSum:C.scoreHitSum}: {}),...(C.block?{layout:C.layout,band:C.band,chosenOffset:C.chosenOffset,rank:C.basis?.length??0,blockSize:C.size,blocks:C.blocks,peakBlocks:C.peakBlocks,blockLookups:C.blockLookups,blockHits:C.blockHits,blockEvictions:C.blockEvictions,bytes:C.bytes,basisWork:C.basisWork,groupWork:C.groupWork}:C.lean?{bytes:C.bytes}: {})}:null,reserve:reserve(),trace})}
}
module.exports={init,discover,evalQuote,evaluate,session,cache,packedCache,packedGet,packedPut,leanCache,leanGet,leanPut,blockCache,blockPrepare,kernelPrepare,nativeLabel,decodeNative,nativeNode,nativeLeaf,rootSign,product,zOnly,encode,groupLayer,publishBlocks};
