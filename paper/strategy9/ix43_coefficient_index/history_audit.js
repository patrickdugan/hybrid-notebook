"use strict";
const {makeIndex}=require('./index');
const ok=(x,m)=>{if(!x)throw Error(m)};
function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n}}
function indices(d,k,r){const a=Array.from({length:d},(_,i)=>i);for(let i=0;i<k;i++){const j=i+r(d-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
function merge(lists,stats,key){const m=new Map();for(const list of lists)for(const [i,x] of list){stats[key]++;const y=(m.get(i)||0)+x;if(y)m.set(i,y);else m.delete(i)}return [...m]}
function makeBaseline(mode,d,W,initial){
 const log=new Map(),snap=new Map([[0,initial.slice()]]),levels=Array.from({length:Math.log2(W)+1},()=>new Map()),memo=new Map();let t=0;
 const stats={appendReads:0,queryReads:0,snapshotWrites:mode==='snapshot'?d:0,blocksRead:0,peakSlots:0,rangeQueries:0};
 function advance(ep,delta,f){t=ep;memo.clear();if(mode==='snapshot'){snap.set(t,f.slice());stats.snapshotWrites+=d;snap.delete(t-W-1);stats.peakSlots=Math.max(stats.peakSlots,snap.size*d);return}
 if(mode==='scan'){log.set(t,delta);log.delete(t-W);stats.peakSlots=Math.max(stats.peakSlots,[...log.values()].reduce((s,a)=>s+a.length,0));return}
 levels[0].set(t,delta);for(let l=1,L=2;L<=W&&t%L===0;l++,L*=2){levels[l].set(t,merge([levels[l-1].get(t-L/2),levels[l-1].get(t)],stats,'appendReads'))}
 let slots=0;for(let l=0;l<levels.length;l++){const M=levels[l];for(const [e,a] of M){if(e-2**l<t-W)M.delete(e);else slots+=a.length}}stats.peakSlots=Math.max(stats.peakSlots,slots);
 }
 function pending(s,f){if(memo.has(s))return memo.get(s);let net;
 if(mode==='snapshot'){const a=snap.get(s);net=[];for(let i=0;i<d;i++){stats.queryReads++;if(f[i]!==a[i])net.push([i,f[i]-a[i]])}stats.blocksRead++}
 else{const lists=[];let e=t;while(e>s){let L=1,l=0;if(mode==='dyadic')while(2*L<=e-s&&e%(2*L)===0){L*=2;l++}lists.push(mode==='scan'?log.get(e):levels[l].get(e));e-=L;stats.blocksRead++}net=merge(lists,stats,'queryReads')}
 stats.rangeQueries++;memo.set(s,net);return net;}
 return {advance,pending,stats};
}
const modes=['scan','dyadic','snapshot','index'];
const cases=[];for(const d of [128,512,2048])for(const W of [32,128])for(const shape of ['sparse','hot','cycle','dense','idle'])cases.push({id:cases.length,d,W,shape,T:256,seed:4361207+cases.length*911});
function input(c){const {d,W,T,shape}=c,r=rng(c.seed),f=Array.from({length:d},()=>r(63)-31),init=f.slice(),hot=indices(d,Math.max(1,d/16),r),steps=[];
 for(let t=1;t<=T;t++){const delta=[],count=shape==='dense'?d:shape==='hot'?hot.length:shape==='cycle'?hot.length:shape==='idle'&&t%8!==0?0:4;
 const js=shape==='hot'||shape==='cycle'?hot:indices(d,count,r);
 for(const i of js){const old=f[i],x=shape==='cycle'?(t%2?-init[i]:init[i]):r(63)-31;f[i]=x;if(x!==old)delta.push([i,x-old])}
 const ages=[1,Math.min(t,W),1+r(Math.min(t,W)),1+r(Math.min(t,W))],starts=[...new Set(ages.map(a=>t-a))];steps.push({t,delta,starts,f:f.slice()})}
 return {init,steps};}
function run(c,mode,verify=false){const {d,W}=c,{init,steps}=input(c),H=mode==='index'?makeIndex(d,W,init):makeBaseline(mode,d,W,init);let checksum=0n,queries=0,checks=0;
 for(const {t,delta,starts,f} of steps){H.advance(t,delta,f);for(const s of starts){const a=H.pending(s,f);queries++;for(const [i,x] of a)checksum+=BigInt(i+1)*BigInt(x)*BigInt(t+s+1);
 if(verify){const old=s===0?init:steps[s-1].f,m=new Map(a);ok(m.size===a.length,'unique indices');for(let i=0;i<d;i++){ok((m.get(i)||0)===f[i]-old[i],`difference ${c.id} ${mode} ${s} ${t} ${i}`);checks++}}
 }}return {id:c.id,mode,queries,checks,checksum:String(checksum),stats:H.stats};}
function audit(){let checks=0,queries=0;const rows=[];for(const c of cases){const a=modes.map(m=>run(c,m,true));for(const z of a){checks+=z.checks;queries+=z.queries;ok(z.checksum===a[0].checksum,'checksum')}rows.push({case:c,arms:a})}return {checks,queries,rows};}
module.exports={modes,cases,run,audit};
if(require.main===module){const mode=process.argv[2];if(mode==='audit')console.log(JSON.stringify(audit()));else{const c=cases[Number(process.argv[3])];ok(c&&modes.includes(mode),'arguments');const t=process.hrtime.bigint(),cpu=process.cpuUsage(),r=run(c,mode),u=process.cpuUsage(cpu);r.wallNs=Number(process.hrtime.bigint()-t);r.cpuUs=u.user+u.system;r.rssKiB=process.resourceUsage().maxRSS;console.log(JSON.stringify(r));}}
