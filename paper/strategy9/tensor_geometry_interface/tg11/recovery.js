#!/usr/bin/env node
'use strict';
// Reconstructed TG-11 audit: exact original workload slices and kernel.
const K=require('../../ix48_lifetime_admission/kernel');
const G=require('./workloads')(K);
const {createHash}=require('node:crypto');
const {S,ok,basis,forward,full,coordinate,serve,nz,kscore,kbound,rng}=K;
const ARMS=['forward','prop','memo','eager','lazy','dispatch','hybrid'];
const gcd=(a,b)=>{while(b){const c=a%b;a=b;b=c}return a};
function primitive(q){
 let g=0;for(const [,x] of q.hn)g=gcd(g,Math.abs(x));
 if(!g)return {key:'zero',scale:1,h:q.h,hn:q.hn,hm:0n};
 const scale=q.hn[0][1]<0?-g:g, hn=q.hn.map(([i,x])=>[i,x/scale]);
 return {key:hn.map(([i,x])=>`${i}:${x}`).join(','),scale,h:q.h.map(x=>x/scale),hn,hm:q.hm/BigInt(g)};
}
function inverse(a,p){let r=1,e=p-2;while(e){if(e&1)r=r*a%p;a=a*a%p;e=Math.floor(e/2)}return r}
function modRank(rows,d,upper,p){
 const piv=Array(d);let rank=0,updates=0;
 for(const q of rows){
  const v=Int32Array.from(q.h,x=>(x%p+p)%p);
  for(let j=0;j<d;j++){
   const a=v[j];if(!a)continue;
   const r=piv[j];
   if(!r){let b=inverse(a,p);for(let k=j;k<d;k++)v[k]=v[k]*b%p;piv[j]=v;rank++;break}
   v[j]=0;
   for(let k=j+1;k<d;k++){let z=v[k]-a*r[k];z%=p;v[k]=z<0?z+p:z}
   updates+=d-j-1;
  }
  if(rank===upper)break;
 }
 return {rank,updates};
}
function witness(rows,d){
 const mp=new Map(),support=new Set();
 for(const q of rows){if(!q.hn.length)continue;const p=primitive(q);mp.set(p.key,p);for(const [i] of q.hn)support.add(i)}
 const unique=mp.size,s=support.size,hi=Math.min(unique,s);let lo=0,updates=0,prime=251;
 if(hi){let a=modRank(mp.values(),d,hi,251);lo=a.rank;updates=a.updates;if(lo<hi){prime=65521;a=modRank(mp.values(),d,hi,prime);lo=Math.max(lo,a.rank);updates+=a.updates;}}
 return [rows.length,unique,s,lo,hi,prime,updates];
}
function auditRank(){
 const cases=[];
 for(const g of G)for(const s of g.cases){const it=g.stream(s), batches=[], epochs=[];let rows=[];let e;while(e=it.next()){
  ok(e.fn.length>0,'nonzero f');if(e.delta.length&&rows.length){epochs.push(witness(rows,s.d));rows=[]}
  batches.push(witness(e.batch,s.d));rows.push(...e.batch);
 }if(rows.length)epochs.push(witness(rows,s.d));cases.push({study:g.study,id:s.id,d:s.d,shape:s.shape,batches,epochs});}
 return {schema:'tg11-recovery-rank-v1',fields:['queries','primitive','support','lower','upper','lastPrime','updates'],cases};
}
function wide(d){return d<=16?9*d*d+2*d:3*wide(d/2)+32*d}
const buildQuote=(d,k)=>(3*k*d+d<=kscore(d)+3*d?9*k*d+d:wide(d)+6*d)+6*d+2*k;
const fQuote=(d,k,l)=>Math.min(3*k*l+d,kscore(d)+3*d)+d+16*Math.min(d,k*l);
const gQuote=l=>9*l+8;
const coordQuote=(k,missing)=>9*k*missing+missing;
function group(batch,c){const mp=new Map();for(let i=0;i<batch.length;i++){const q=batch[i],p=primitive(q);c.groupVisits+=q.hn.length;let a=mp.get(p.key);if(!a){a={...p,items:[]};mp.set(p.key,a)}a.items.push([i,p.scale]);}return [...mp.values()]}
function solve(s,mode){
 const start=process.hrtime.bigint(),cpu=process.cpuUsage(),d=s.d,b=basis(d),it=G[2].stream(s),rows=[];
 ok(2*kbound(d,31,31)<2**53,'narrow bound');
 let z=null,cache=new Map(),memo=new Map(),previous=new Set(),keyChars=0,e;
 const c={convolutions:0,fullBuilds:0,coordinateBuilds:0,coordinateTerms:0,groupVisits:0,supportVisits:0,forwardBatches:0,cacheBatches:0,groupHits:0,crossBatchMemoHits:0,peakCoordinates:0,peakMemo:0,peakKeyChars:0,changes:0};
 while(e=it.next()){
  const {f,fn,eta,delta,batch}=e,k=fn.length; if(delta.length){z=null;cache.clear();memo.clear();previous.clear();keyChars=0;c.changes++}
  const out=Array(batch.length);
  const direct=q=>{c.convolutions++;return forward(f,q.h,fn,q.hn,b)};
  const cached=q=>serve(q.hn,z||cache,(a,j)=>z?a[j]:a.get(j),eta,q.hm,b);
  const build=missing=>{if(z)return;const B=buildQuote(d,k);if(B<=coordQuote(k,missing.length)){z=full(f,b);c.fullBuilds++;cache.clear()}else for(const j of missing){cache.set(j,coordinate(fn,j,b));c.coordinateBuilds++;c.coordinateTerms+=k}};
  const acquire=()=>{z=full(f,b);cache.clear();c.fullBuilds++};
  const missingFor=qs=>{const a=new Set();if(!z)for(const q of qs)for(const [j] of q.hn){c.supportVisits++;if(!cache.has(j))a.add(j)}return [...a]};
  const retain=mode==='memo'||mode==='hybrid';
  const save=(g,a)=>{if(retain&&!memo.has(g.key)){memo.set(g.key,a);keyChars+=g.key.length}};
  const scale=(a,m)=>[a[0]*BigInt(m),a[1]*BigInt(Math.abs(m))];
  function grouped(gs,useCache){for(const g of gs){let a=retain?memo.get(g.key):undefined;if(a){if(previous.has(g.key))c.crossBatchMemoHits+=g.items.length;else c.groupHits+=g.items.length;}else{a=useCache?cached(g):direct(g);save(g,a);c.groupHits+=g.items.length-1;}for(const [i,m] of g.items)out[i]=scale(a,m)}if(retain)for(const g of gs)previous.add(g.key)}
  if(mode==='forward'){c.forwardBatches++;for(let i=0;i<batch.length;i++)out[i]=direct(batch[i])}
  else if(mode==='prop'||mode==='memo'){c.forwardBatches++;grouped(group(batch,c),false)}
  else if(mode==='eager'||z){if(!z)acquire();c.cacheBatches++;for(let i=0;i<batch.length;i++)out[i]=cached(batch[i])}
  else if(mode==='lazy'){build(missingFor(batch));c.cacheBatches++;for(let i=0;i<batch.length;i++)out[i]=cached(batch[i])}
  else {const gs=group(batch,c);const pending=retain?gs.filter(g=>!memo.has(g.key)):gs;const miss=missingFor(pending);const F=pending.reduce((a,q)=>a+fQuote(d,k,q.hn.length),0),C=Math.min(buildQuote(d,k),coordQuote(k,miss.length))+pending.reduce((a,q)=>a+gQuote(q.hn.length),0);
   if(pending.length&&C<=F){build(miss);c.cacheBatches++;grouped(gs,true)}else{c.forwardBatches++;grouped(gs,false)}
  }
  for(let i=0;i<out.length;i++){const [v,r]=out[i],D=batch[i].D;ok(r>=0n&&200n*r<=D,'directed radius');rows.push([v,r,D]);}
  c.peakCoordinates=Math.max(c.peakCoordinates,z?d:cache.size);c.peakMemo=Math.max(c.peakMemo,memo.size);c.peakKeyChars=Math.max(c.peakKeyChars,keyChars);
 }
 const ns=Number(process.hrtime.bigint()-start),u=process.cpuUsage(cpu);
 return {rows,c,ns,cpuUs:u.user+u.system};
}
function verifyRows(ref,res,mode){let exactR=0;ok(ref.rows.length===res.rows.length,'length');for(let i=0;i<ref.rows.length;i++){const [a,r,D]=ref.rows[i],[b,s,E]=res.rows[i];ok(a===b&&D===E&&s>=r&&200n*s<=E,'matched interval '+mode+' '+i);if(r===s)exactR++;if(['forward','prop','memo'].includes(mode))ok(s===r,'exact radius');}return exactR}
function run(d,reps){const cases=[];for(const s of G[2].cases.filter(c=>c.d===d)){const ref=solve(s,'forward'),record=Object.fromEntries(ARMS.map(m=>[m,{times:[],cpu:[]} ]));for(let rep=0;rep<reps;rep++){const order=ARMS.slice(),r=rng(s.seed+1111+rep);for(let j=order.length-1;j>0;j--){const i=r(j+1);[order[i],order[j]]=[order[j],order[i]]}for(const m of order){const res=solve(s,m),exact=verifyRows(ref,res,m),a=record[m];const digest=createHash('sha256').update(JSON.stringify(res.rows,(_,x)=>typeof x==='bigint'?String(x):x)).digest('hex');const det={c:res.c,exact,digest};if(a.det)ok(JSON.stringify(a.det)===JSON.stringify(det),'determinism');else a.det=det;a.times.push(res.ns);a.cpu.push(res.cpuUs)}}cases.push({s,queries:ref.rows.length,record});}return {schema:'tg11-recovery-timing-v1',d,reps,cases};}
if(require.main===module){const a=process.argv[2];let r;if(a==='rank')r=auditRank();else if(a==='timing')r=run(Number(process.argv[3]),Number(process.argv[4]));else throw Error('rank | timing d reps');console.log(JSON.stringify(r))}
