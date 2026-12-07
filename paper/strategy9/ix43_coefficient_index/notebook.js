"use strict";
// IX39: generic synthetic integer signed-shift scalar contractions.
const S=1n<<96n, ab=x=>x<0n?-x:x;
const ok=(b,m)=>{if(!b)throw Error(m)};
function isqrt(n){if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));for(;;){const y=(x+n/x)>>1n;if(y>=x)return x;x=y}}
function basis(d){let a=[[S,S],[0n,0n],[-S,-S],[0n,0n]];while(a.length<8*d){const n=a.length,b=[];for(let j=0;j<2*n;j++){if(!(j&1)){b.push(a[j/2]);continue}const [l,u]=a[j%n],lo=isqrt((S+l)*S/2n),v=(S+u)*S/2n,hi=isqrt(v),z=hi+BigInt(hi*hi!==v);b.push(n<2*j&&2*j<3*n?[-z,-lo]:[lo,z])}a=b}let k=1;const m=[],r=[];for(let j=0;j<d;j++){m.push(a[k][0]+a[k][1]);r.push(a[k][1]-a[k][0]);k=k*5%(8*d)}ok(k===1+4*d,"signed basis");return {m,r,R:r.reduce((x,y)=>x>y?x:y,0n)}}
function kbound(n,M,N){return n<=16?Math.max(M,N,n*M*N):Math.max(2*M,2*N,5*kbound(n/2,2*M,2*N))}
function karat(a,b,z0){const n=a.length,z=Array(2*n).fill(z0);if(n<=16){for(let i=0;i<n;i++)for(let j=0;j<n;j++)z[i+j]+=a[i]*b[j];return z}const k=n/2,a0=a.slice(0,k),a1=a.slice(k),b0=b.slice(0,k),b1=b.slice(k),p=karat(a0,b0,z0),q=karat(a1,b1,z0),r=karat(a0.map((x,i)=>x+a1[i]),b0.map((x,i)=>x+b1[i]),z0);for(let i=0;i<n;i++){z[i]+=p[i];z[i+n]+=q[i];z[i+k]+=r[i]-p[i]-q[i]}return z}
function kscore(n){return n<=16?3*n*n+2*n:3*kscore(n/2)+14*n}
function conv(a,b,an,bn,wide){const d=a.length,z0=wide?0n:0;if(3*an.length*bn.length+d<=kscore(d)+3*d){const z=Array(d).fill(z0);for(const [i,x] of an)for(const [j,y] of bn){const k=i+j;z[k%d]+=(k>=d?-x:x)*y}return z}const u=karat(a,b,z0);return Array.from({length:d},(_,i)=>u[i]-u[i+d])}
const nz=a=>a.flatMap((x,i)=>x===0||x===0n?[]:[[i,x]]);
function forward(f,h,fn,hn,b){const z=conv(f,h,fn,hn,false);let v=0n,r=0n;for(let j=0;j<z.length;j++)if(z[j]){const x=BigInt(z[j]);v+=x*b.m[j];r+=ab(x)*b.r[j]}return [v,r]}
function full(f,b){const d=f.length,a=f.map((x,i)=>BigInt(i===0?x:-f[d-i]));return conv(a,b.m,nz(a),nz(b.m),true)}
function term(i,j,x,m){const k=i+j;return (k>=m.length?-x:x)*m[k%m.length]}
function coordinate(fn,j,b){let v=0n;for(const [i,x] of fn)v+=term(i,j,BigInt(x),b.m);return v}
function updateAll(z,delta,b){for(const [i,x] of delta)for(let j=0;j<z.length;j++)z[j]+=term(i,j,x,b.m)}
function updateLazy(z,delta,b){for(const [i,x] of delta)for(const [j,v] of z)z.set(j,v+term(i,j,x,b.m))}
function serve(hn,z,get,eta,hm,b){let v=0n;for(const [j,x] of hn)v+=BigInt(x)*get(z,j);return [v,eta*hm*b.R]}
function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n}}
function indices(d,k,r){const a=Array.from({length:d},(_,i)=>i);for(let i=0;i<k;i++){const j=i+r(d-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
// IX43: matched IX42 replay with a sparse per-coefficient index and prospective fallback.
const {makeIndex}=require('./index');
const W=32, WIDE=4;
const modes=['forward','dispatch_full','scan4','scan32','dyadic32','snapshot32','index32','index_gate'];
const cases=[];
for(const d of [128,512,1024])for(const shape of ['hot','drift','cycle','churn','expiry','shift']){
 const E=shape==='churn'?32:64,Q=shape==='churn'?32:E*2;
 cases.push({id:cases.length,d,shape,E,Q,seed:4261207+cases.length*911});
}
function convQuote(d,k,l){return Math.min(3*k*l+d,kscore(d)+3*d)}
function fullQuote(d,k){return convQuote(d,k,d)+6*d+2*k}
function wideK(d,w){return d<=16?(2*w+1)*d*d+2*d:3*wideK(d/2,w)+(6*w+8)*d}
function wideFull(d,k){const w=WIDE;return (3*k*d+d<=kscore(d)+3*d?(2*w+1)*k*d+d:wideK(d,w)+(w+2)*d)+6*d+2*k}
function merge(lists,stats,key){const m=new Map();for(const list of lists)for(const [i,x] of list){stats[key]++;const y=(m.get(i)||0)+x;if(y)m.set(i,y);else m.delete(i)}return [...m]}
function makeHistory(mode,d,initial){
 const window=mode==='scan4'?4:W,levels=Array.from({length:Math.log2(window)+1},()=>new Map()),snap=new Map(),memo=new Map();let t=0,slots=0,blocks=0;
 const stats={appendReads:0,queryReads:0,snapshotWrites:0,queryBlocks:0,rangeQueries:0,maxCover:0,peakSlots:0,peakBlocks:0,peakMemo:0,retired:0};
 if(mode==='snapshot32'){snap.set(0,initial.slice());slots=d;stats.snapshotWrites=d;stats.peakSlots=d;stats.peakBlocks=1}
 function put(l,e,a){ok(!levels[l].has(e),'unique block');levels[l].set(e,a);slots+=a.length;blocks++}
 function advance(ep,delta,f){ok(ep===t+1,'consecutive epochs');t=ep;memo.clear();
  if(mode==='snapshot32'){snap.set(t,f.slice());slots+=d;stats.snapshotWrites+=d;while(snap.keys().next().value<t-window){snap.delete(snap.keys().next().value);slots-=d;stats.retired++}stats.peakBlocks=Math.max(stats.peakBlocks,snap.size)}
  else{put(0,t,delta);if(mode==='dyadic32')for(let l=1,L=2;L<=window&&t%L===0;l++,L*=2){const a=levels[l-1].get(t-L/2),b=levels[l-1].get(t);ok(a&&b,'children present');put(l,t,merge([a,b],stats,'appendReads'))}
   for(let l=0;l<levels.length;l++){const M=levels[l],L=2**l;while(M.size){const e=M.keys().next().value;if(e-L>=t-window)break;slots-=M.get(e).length;M.delete(e);blocks--;stats.retired++}}
   stats.peakBlocks=Math.max(stats.peakBlocks,blocks);ok(blocks<2*window,'block cap');}
  stats.peakSlots=Math.max(stats.peakSlots,slots);ok(slots<=(mode==='snapshot32'?(window+1)*d:(2*window-1)*d),'history slots');
 }
 function pending(s,f){if(memo.has(s))return memo.get(s);ok(s<t&&s>=t-window,'history valid');let net,count=0;
  if(mode==='snapshot32'){const old=snap.get(s);ok(old,'snapshot present');net=[];for(let i=0;i<d;i++){stats.queryReads++;if(f[i]!==old[i])net.push([i,f[i]-old[i]])}count=1}
  else{const lists=[];let e=t;while(e>s){let L=1,l=0;if(mode==='dyadic32')while(2*L<=e-s&&e%(2*L)===0){L*=2;l++}const a=levels[l].get(e);ok(a!==undefined,'range block present');lists.push(a);e-=L;count++}net=merge(lists,stats,'queryReads');if(mode==='dyadic32')ok(count<=2*Math.log2(window)+1,'dyadic cover cap')}
  stats.rangeQueries++;stats.queryBlocks+=count;stats.maxCover=Math.max(stats.maxCover,count);memo.set(s,net);stats.peakMemo=Math.max(stats.peakMemo,[...memo.values()].reduce((a,x)=>a+x.length,0));return net;
 }
 return {advance,pending,window,stats};
}
function historyAudit(){let checks=0,maxCover=0,dyadicMax=0;for(const shape of ['random','cycle','empty']){const d=17,r=rng(42000+shape.length),f=Array.from({length:d},()=>r(63)-31),init=f.slice(),snap=[f.slice()],hist=['scan4','scan32','dyadic32','snapshot32'].map(m=>makeHistory(m,d,f));
 for(let t=1;t<=96;t++){const delta=[];for(const i of indices(d,shape==='empty'?0:shape==='cycle'?d:1+r(d),r)){const old=f[i],x=shape==='cycle'?(t%2?-init[i]:init[i]):r(63)-31;f[i]=x;if(x!==old)delta.push([i,x-old])}snap.push(f.slice());for(const H of hist){H.advance(t,delta,f);for(let s=Math.max(0,t-H.window);s<t;s++){const net=new Map(H.pending(s,f));for(let i=0;i<d;i++){ok((net.get(i)||0)===f[i]-snap[s][i],'independent snapshot difference');checks++}}maxCover=Math.max(maxCover,H.stats.maxCover)}dyadicMax=Math.max(dyadicMax,hist[2].stats.maxCover)}
 }return {checks,maxCover,dyadicMax};}
function solve(s,mode,timer=()=>0){
 const start=timer(),{d,E,Q,shape}=s,r=rng(s.seed),b=basis(d),f=Array(d).fill(0),val=()=> (r(2)?1:-1)*(1+r(31));
 ok(2*kbound(d,31,31)<2**53,'forward integer bound');for(const i of indices(d,shape==='hot'?d/16:d,r))f[i]=val();
 const init=f.slice(),cycle=indices(d,d/4,r),partition=indices(d,d,r),groups=Array.from({length:32},(_,i)=>partition.slice(i*d/32,(i+1)*d/32));
 let fn=nz(f),eta=fn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n),z=null;
 const H=mode.startsWith('index')?makeIndex(d,W,f):mode.startsWith('scan')||mode==='dyadic32'||mode==='snapshot32'?makeHistory(mode,d,f):null,entries=new Map(),rows=[];
 const c={terms:0,expired:0,refreshes:0,zeroNet:0,misses:0,recomputed:0,builds:0,updates:0,updateTerms:0,planVisits:0,peakEntries:0,gateFallbacks:0,denseFallbacks:0,quoteFallbacks:0};
 let setup=timer()-start,maintenanceNs=0,queryNs=0;
 function rebuild(){z=full(f,b);c.builds++}
 if(mode==='dispatch_full'){const t=timer();rebuild();maintenanceNs+=timer()-t}
 for(let ep=0;ep<E;ep++){
  let change=0;
  if(ep){const t=timer(),delta=[],k=shape==='churn'?d:shape==='cycle'?cycle.length:shape==='shift'?(ep%8===0?d:4):shape==='drift'?1:4;
   const js=shape==='cycle'?cycle:indices(d,k,r);
   for(const i of js){const old=f[i],x=shape==='cycle'?(ep%2?-init[i]:init[i]):val();f[i]=x;eta+=BigInt(Math.abs(x)-Math.abs(old));if(x!==old)delta.push([i,x-old])}fn=nz(f);
   change=delta.length;
   if(H)H.advance(ep,delta,f);
   else if(mode==='dispatch_full'&&delta.length){if(3*d*delta.length<=fullQuote(d,fn.length)){updateAll(z,delta.map(([i,x])=>[i,BigInt(x)]),b);c.updates++;c.updateTerms+=d*delta.length}else rebuild()}
   maintenanceNs+=timer()-t;
  }
  for(let q=0;q<Q/E;q++){const t=timer(),h=Array(d).fill(0);let J;
   if(shape==='hot')J=groups[0];else if(shape==='expiry')J=ep===0||ep===E-1?groups[0]:groups[1];
   else if(shape==='shift'&&ep%16>=12)J=partition;else if(shape==='churn'&&ep%4===0)J=partition;
   else J=groups[ep%16];
   for(const i of J)h[i]=val();const hn=nz(h),hm=hn.reduce((a,[,x])=>a+BigInt(Math.abs(x)),0n);let a;
   if(mode==='forward')a=forward(f,h,fn,hn,b);
   else if(mode==='dispatch_full')a=serve(hn,z,(m,j)=>m[j],eta,hm,b);
   else if(mode==='index_gate'&&4*change>=d){c.gateFallbacks++;c.denseFallbacks++;a=forward(f,h,fn,hn,b)}
   else{
    const tasks=[];let cost=0;
    for(const [j] of hn){c.planVisits++;const e=entries.get(j);if(e&&e.ep===ep)continue;let net=null,why=e?'expired':'missing';
     if(e&&e.ep>=ep-H.window){net=H.pending(e.ep,f);why=net.length<=fn.length?'delta':'recompute'}
     const k=why==='delta'?net.length:fn.length;cost+=(1+2*WIDE)*k+1;tasks.push({j,e,net,why,k});
    }
    const buildQuote=wideFull(d,fn.length),fQuote=convQuote(d,fn.length,hn.length)+d+4*WIDE*Math.min(d,fn.length*hn.length),candidate=Math.min(buildQuote,cost)+(1+2*WIDE)*hn.length+2*WIDE;
    if(mode==='index_gate'&&candidate>fQuote){c.gateFallbacks++;c.quoteFallbacks++;a=forward(f,h,fn,hn,b)}
    else {
    if(buildQuote<cost){rebuild();entries.clear();for(let j=0;j<d;j++)entries.set(j,{v:z[j],ep});z=null}
    else for(const {j,e,net,why,k} of tasks){let v;if(why==='delta'){v=e.v;for(const [i,x] of net)v+=term(i,j,BigInt(x),b.m);c.refreshes++;if(!net.length)c.zeroNet++}
     else{v=coordinate(fn,j,b);if(why==='missing')c.misses++;else if(why==='expired')c.expired++;else c.recomputed++}
     c.terms+=k;entries.set(j,{v,ep});}
    c.peakEntries=Math.max(c.peakEntries,entries.size);a=serve(hn,entries,(m,j)=>{const e=m.get(j);ok(e&&e.ep===ep,'stale read');return e.v},eta,hm,b);
    }
   }
   const D=2n*S*(eta*hm>0n?eta*hm:1n);ok(200n*a[1]<=D,'directed radius');rows.push([a[0],a[1],D]);queryNs+=timer()-t;
  }
 }
 return {rows,metrics:{setup,maintenanceNs,queryNs,...c,history:H?.stats??null,wallNs:timer()-start}};
}
function verify(){const history=historyAudit();let checks=0,queries=0;const rows=[];for(const s of cases){const a=solve(s,'forward'),rs=modes.slice(1).map(m=>solve(s,m));for(const b of rs)for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=b.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,'paired interval');checks+=4}
 for(const k of ['terms','expired','refreshes','zeroNet','misses','recomputed','builds']){ok(rs[2].metrics[k]===rs[3].metrics[k]&&rs[3].metrics[k]===rs[4].metrics[k]&&rs[4].metrics[k]===rs[5].metrics[k],'same-window execution '+k);checks++}
 if(s.shape==='churn'){ok(rs[6].metrics.denseFallbacks>0,'dense fallback');checks++}
 if(s.shape==='cycle'){ok(rs[3].metrics.zeroNet>0,'cycle cancellation');checks++}if(s.shape==='expiry'){ok(rs[3].metrics.expired>0,'expiry');checks++}
 queries+=a.rows.length;rows.push({id:s.id,Q:s.Q,metrics:rs.map(x=>x.metrics)})}return {cases:cases.length,queries,checks,history,rows}}
module.exports={cases,modes,solve,verify};
if(require.main===module){const mode=process.argv[2];if(mode==='verify')console.log(JSON.stringify(verify()));else{const spec=cases[Number(process.argv[3])];ok(modes.includes(mode)&&spec,'worker arguments');const cpu=process.cpuUsage(),res=solve(spec,mode,()=>Number(process.hrtime.bigint())),used=process.cpuUsage(cpu);let rss=process.resourceUsage().maxRSS;try{const m=require('node:fs').readFileSync('/proc/self/status','utf8').match(/^VmHWM:\s+(\d+)\s+kB/m);if(m)rss=Number(m[1])}catch{}console.log(JSON.stringify({id:spec.id,mode,...res.metrics,cpuUs:used.user+used.system,rssKiB:rss,rows:res.rows},(_,x)=>typeof x==='bigint'?String(x):x))}}
