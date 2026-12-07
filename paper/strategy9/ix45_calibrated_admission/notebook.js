"use strict";
const {S,ok,basis,kbound,kscore,forward,full,term,coordinate,serve,rng,indices,nz}=require('./kernel');
const {makeMask,makeSnapshot}=require('../ix44_bitmask_history/bitmask');
const modes=['forward','epoch_full','snapshot','bitgate','cal_snapshot','cal_mask'];
const cases=[];
// The arrival contract supplies one current batch; no future epochs are exposed.
for(const d of [128,512,1024])for(const shape of ['reuse','drift','cycle','churn','shift','short'])for(const split of ['cal','confirm']){
 const W=d===128?32:64,E=shape==='short'?8:shape==='churn'?16:24;
 cases.push({id:cases.length,d,W,E,shape,split,seed:(split==='cal'?4510000:4520000)+cases.length*977});
}
const med=a=>{ok(a.length,'empty sample');a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};
const ns=()=>Number(process.hrtime.bigint());
const score=(d,k,l)=>Math.min(3*k*l+d,kscore(d)+3*d);
const wideK=(d,w)=>d<=16?(2*w+1)*d*d+2*d:3*wideK(d/2,w)+(6*w+8)*d;
const wideFull=(d,k)=> (3*k*d+d<=kscore(d)+3*d?9*k*d+d:wideK(d,4)+6*d)+6*d+2*k;
function stream(s){
 const {d,E,shape}=s,r=rng(s.seed),f=Array(d).fill(0),val=()=> (r(2)?1:-1)*(1+r(31));
 ok(2*kbound(d,31,31)<2**53,'integer bound');for(const i of indices(d,['reuse','drift','short'].includes(shape)?d/16:d,r))f[i]=val();
 const init=f.slice(),cycle=indices(d,d/4,r),partition=indices(d,d,r),groups=Array.from({length:32},(_,i)=>partition.slice(i*d/32,(i+1)*d/32));
 let ep=0;
 function next(){if(ep===E)return null;const t=ep++,delta=[];
  if(t){const count=shape==='churn'?d:shape==='cycle'?cycle.length:shape==='shift'&&t%8===0?d:shape==='reuse'?(t%8===0?1:0):shape==='short'?1:4;
   for(const i of shape==='cycle'?cycle:indices(d,count,r)){const x=shape==='cycle'?(t%2?-init[i]:init[i]):val(),old=f[i];f[i]=x;if(x!==old)delta.push([i,x-old])}}
  const fn=nz(f),eta=fn.reduce((a,[,v])=>a+BigInt(Math.abs(v)),0n),batch=[];
  const n=shape==='short'?1:shape==='churn'?2:shape==='reuse'?12:shape==='shift'&&t%8>=4?6:4;
  for(let q=0;q<n;q++){const h=Array(d).fill(0),J=shape==='churn'&&t%4===0||shape==='shift'&&t%8>=4?partition:shape==='reuse'?groups[0]:shape==='cycle'?groups[t%2]:groups[t%16];for(const i of J)h[i]=val();const hn=nz(h),hm=hn.reduce((a,[,v])=>a+BigInt(Math.abs(v)),0n);batch.push({h,hn,hm,D:2n*S*(eta*hm>0n?eta*hm:1n)})}
  return {t,delta,fn,eta,batch,f};
 }return {next};
}
// Calibration uses separate deterministic synthetic vectors. Charge all work.
// A coarse empirical model deliberately preserves uncertainty; no timing certificate.
function calibrate(d,W,seed){
 const b=basis(d),r=rng(seed),val=()=> (r(2)?1:-1)*(1+r(31)),samples={forward:[],coord:[],full:[],serve:[],snapshotInit:[],maskInit:[],snapshotAdvance:[],maskAdvance:[],snapshotRange:[],maskRange:[]};let sink=0n;
 function obs(key,work,fn,reps){const t=ns();for(let i=0;i<reps;i++)fn();samples[key].push({work,ns:Math.max(1,(ns()-t)/reps)})}
 for(const k of [d/16,d/4,d]){
  const f=Array(d).fill(0);for(const i of indices(d,k,r))f[i]=val();const fn=nz(f),eta=fn.reduce((a,[,v])=>a+BigInt(Math.abs(v)),0n);
  for(const l of [d/32,d/4,d]){const h=Array(d).fill(0);for(const j of indices(d,l,r))h[j]=val();const hn=nz(h),hm=hn.reduce((a,[,v])=>a+BigInt(Math.abs(v)),0n),z=full(f,b);
   for(let q=0;q<3;q++){
    obs('forward',score(d,k,l)+d+4*Math.min(d,k*l),()=>{sink+=forward(f,h,fn,hn,b)[0]},8);
    obs('coord',k*l,()=>{for(const [j] of hn)sink+=coordinate(fn,j,b)},Math.max(1,Math.min(8,Math.floor(16384/(k*l)))));
    obs('serve',l,()=>{sink+=serve(hn,z,(a,j)=>a[j],eta,hm,b)[0]},16);
   }
  }
  for(let q=0;q<3;q++)obs('full',wideFull(d,k),()=>{sink+=full(f,b)[0]},2);
 }
 for(const [type,make] of [['snapshot',makeSnapshot],['mask',makeMask]])for(const k of [0,4,d/4,d]){
  const f=Array(d).fill(0),H=make(d,W,f);let ep=0;
  for(let q=0;q<3;q++)obs(type+'Init',d,()=>{sink+=BigInt(make(d,W,f).stats.typedBytes)},16);
  for(let e=1;e<=Math.min(W,16);e++){const delta=[];for(const i of indices(d,k,r)){const old=f[i],x=val();f[i]=x;if(x!==old)delta.push([i,x-old])}
   obs(type+'Advance',type==='snapshot'?d:1+delta.length,()=>H.advance(++ep,delta,f),1);
   const age=Math.min(e,8),s=e-age;obs(type+'Range',type==='snapshot'?d:Math.max(1,Math.min(d,age*k)),()=>{const z=H.pending(s,f);sink+=BigInt(z.length)},1);
  }
 }
 // Use median ns per structural work unit with a fixed, small floor; all samples retained.
 const rates={};for(const [key,a] of Object.entries(samples)){rates[key]=med(a.map(x=>x.ns/Math.max(1,x.work)))}
 return {d,W,seed,rates,samples,sink:String(sink)};
}
function solve(s,mode,quotes,timer=()=>0){
 const start=timer(),b=basis(s.d),g=stream(s),{d,W}=s,rows=[],events=[],cache=new Map(),counts=new Uint32Array(W+1);
 let H=null,origin=0,setup=timer()-start,maintenanceNs=0,queryNs=0,planningNs=0,starts=0,retires=0,discardedEntries=0,forwardBatches=0,cachedBatches=0,builds=0,terms=0,pendingRanges=0,paidHistory=0;
 const cal=mode.startsWith('cal_'),isMask=mode==='bitgate'||mode==='cal_mask',mk=()=>isMask?makeMask(d,W,f):makeSnapshot(d,W,f);
 let f=null,epoch,generationNs=0;
 while(true){const gen=timer();epoch=g.next();generationNs+=timer()-gen;if(epoch===null)break;const t0=timer(),{t,delta,fn,eta,batch}=epoch;f=epoch.f;const k=fn.length,dense=4*delta.length>=d,union=mode==='forward'||mode==='epoch_full'?[]:[...new Set(batch.flatMap(x=>x.hn.map(a=>a[0])))],l=union.length;
  counts[t%(W+1)]=delta.length;
  const isGate=cal||mode==='bitgate';let use=mode!=='forward',chooseFull=mode==='epoch_full',qF=0,qC=0;
  function retire(){if(H){retires++;discardedEntries+=cache.size;H=null;cache.clear()}}
  // Estimate refresh with no history query or cache creation. The age sum is an upper bound on touched indices.
  let U=0,R=0,scan=0;const ages=new Map();
  if(isGate&&!dense){for(const j of union){const e=H?cache.get(j):null;if(e&&e.ep===t)continue;
    if(!e||e.ep<t-W){U+=k;continue}let mass=ages.get(e.ep);if(mass===undefined){mass=0;for(let p=e.ep+1;p<=t;p++)mass+=counts[p%(W+1)];mass=Math.min(d,mass);ages.set(e.ep,mass)}U+=Math.min(k,mass)}R=ages.size;scan=[...ages.values()].reduce((a,v)=>a+Math.max(1,v),0);
   const service=batch.reduce((a,q)=>a+q.hn.length,0),cold=!H;
   if(cal){const rt=quotes.rates,type=isMask?'mask':'snapshot';qF=batch.reduce((a,q)=>a+rt.forward*(score(d,k,q.hn.length)+d+4*Math.min(d,k*q.hn.length)),0);
    const hist=cold?rt[type+'Init']*d:rt[type+'Advance']*(isMask?1+delta.length:d),ranges=rt[type+'Range']*(isMask?scan:R*d),refresh=rt.coord*U,build=rt.full*wideFull(d,k);
    chooseFull=build<refresh; qC=hist+(chooseFull?build:ranges+refresh)+rt.serve*service;
    // Fixed 20% predicted saving margin, frozen before confirmation. No claim of runtime bounds.
    use=qC<=0.8*qF;
   }else{qF=batch.reduce((a,q)=>a+score(d,k,q.hn.length)+d+16*Math.min(d,k*q.hn.length),0);const build=wideFull(d,k);chooseFull=build<9*U+l;qC=Math.min(build,9*U+l)+9*service+8;use=qC<=qF}
  }else if(isGate&&dense)use=false;
  if(!use){retire();forwardBatches++;planningNs+=timer()-t0;const q0=timer();for(const q of batch){const [v,r]=forward(f,q.h,fn,q.hn,b);ok(200n*r<=q.D,'radius');rows.push([v,r,q.D])}queryNs+=timer()-q0;events.push({t,arm:'forward',qF,qC,queries:batch.length,changes:delta.length,selectedNs:timer()-t0});continue}
  cachedBatches++;
  if(mode==='epoch_full'){planningNs+=timer()-t0;const m0=timer(),z=full(f,b);builds++;maintenanceNs+=timer()-m0;const q0=timer();for(const q of batch){const [v,r]=serve(q.hn,z,(a,j)=>a[j],eta,q.hm,b);ok(200n*r<=q.D,'radius');rows.push([v,r,q.D])}queryNs+=timer()-q0;events.push({t,arm:'full',qF,qC,queries:batch.length,changes:delta.length,selectedNs:timer()-t0});continue}
  const t1=timer();planningNs+=t1-t0;
  if(!H){H=mk();origin=t;starts++}else H.advance(t-origin,delta,f);paidHistory++;
  const costs=[];let work=0;const seen=new Set();if(!(isGate&&chooseFull))for(const j of union){const e=cache.get(j);if(e&&e.ep===t)continue;let net=null;if(e&&e.ep>=t-W){net=H.pending(e.ep-origin,f);seen.add(e.ep)}const useDelta=net&&net.length<=k;const c=useDelta?net.length:k;work+=c;costs.push({j,e,net:useDelta?net:null,c})}pendingRanges+=seen.size;
  // Unconditional history baseline uses original arithmetic refresh/rebuild dispatch.
  if(!isGate)chooseFull=wideFull(d,k)<9*work+costs.length;
  if(chooseFull){const z=full(f,b);builds++;cache.clear();for(let j=0;j<d;j++)cache.set(j,{ep:t,v:z[j]})}
  else for(const x of costs){let v;if(x.net){v=x.e.v;for(const [i,dx] of x.net)v+=term(i,x.j,BigInt(dx),b.m)}else v=coordinate(fn,x.j,b);terms+=x.c;cache.set(x.j,{ep:t,v})}
  maintenanceNs+=timer()-t1;const q0=timer();for(const q of batch){const [v,r]=serve(q.hn,cache,(a,j)=>{const e=a.get(j);ok(e&&e.ep===t,'stale cache');return e.v},eta,q.hm,b);ok(200n*r<=q.D,'radius');rows.push([v,r,q.D])}queryNs+=timer()-q0;
  events.push({t,arm:chooseFull?'full':'cache',qF,qC,queries:batch.length,changes:delta.length,selectedNs:timer()-t0});
 }
 return {rows,events,metrics:{wallNs:timer()-start,setup,generationNs,maintenanceNs,queryNs,planningNs,starts,retires,discardedEntries,forwardBatches,cachedBatches,builds,terms,pendingRanges,paidHistory}};
}
function audit(quotes,split='confirm'){let checks=0,queries=0;const details=[];for(const c of cases.filter(x=>x.split===split)){const a=solve(c,'forward'),ds=[];for(const m of modes.slice(1)){const b=solve(c,m,quotes[`${c.d}:${c.W}`]);ok(a.rows.length===b.rows.length,'rows');for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=b.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,'exact interval');checks+=4}if(m==='cal_snapshot'||m==='cal_mask'||m==='bitgate'){const E=Math.max(1,Math.floor(c.E/2)),p=solve({...c,E},m,quotes[`${c.d}:${c.W}`]);ok(JSON.stringify(p.events)===JSON.stringify(b.events.slice(0,E)),'prefix nonanticipation');checks++}ds.push({mode:m,...b.metrics,events:b.events})}queries+=a.rows.length;details.push({case:c,queries:a.rows.length,arms:ds})}return {checks,queries,details}}
module.exports={cases,modes,calibrate,solve,audit};
if(require.main===module){const fs=require('fs'),mode=process.argv[2],q=process.argv[3];const stringify=x=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?String(v):v);
 if(mode==='calibrate'){const d=Number(q),W=d===128?32:64;const t=ns(),cpu=process.cpuUsage(),v=calibrate(d,W,4507000+d),u=process.cpuUsage(cpu);console.log(stringify({...v,wallNs:ns()-t,cpuUs:u.user+u.system,rssKiB:process.resourceUsage().maxRSS}))}
 else if(mode==='audit'){console.log(stringify(audit(JSON.parse(fs.readFileSync(q)).quotes,process.argv[4]||'confirm')))}
 else{const c=cases[Number(q)];ok(c&&modes.includes(mode),'mode');const Q=process.argv[4]?JSON.parse(fs.readFileSync(process.argv[4])).quotes[`${c.d}:${c.W}`]:null,t=ns(),cpu=process.cpuUsage(),v=solve(c,mode,Q,ns),u=process.cpuUsage(cpu);console.log(stringify({id:c.id,mode,...v.metrics,cpuUs:u.user+u.system,rssKiB:process.resourceUsage().maxRSS,events:v.events,rows:v.rows}))}
}
