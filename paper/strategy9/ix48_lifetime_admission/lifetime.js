"use strict";
// Generic synthetic signed-shift scalar contractions; no recovery workload.
const {S,ok,basis,kbound,kscore,forward,full,serve,rng,indices,nz}=require('./kernel');
const modes=['forward','proportional','eager','rent','capped','tenure2','lifetime2'];
const shapes=['onebatch','alternating','geometric','regime','fixed_dense','fixed_sparse','proportional'];
const cases=[];
for(const d of [128,512,1024])for(const shape of shapes){
 const E=shape.startsWith('fixed')?40:24,B=shape==='onebatch'?4:shape==='proportional'?6:4;
 cases.push({id:cases.length,d,shape,E,B,seed:4861207+cases.length*977});
}
const mass=a=>a.reduce((s,x)=>s+BigInt(Math.abs(x)),0n);
const score=(d,k,l)=>Math.min(3*k*l+d,kscore(d)+3*d);
function wideK(d){return d<=16?9*d*d+2*d:3*wideK(d/2)+32*d}
const buildQuote=(d,k)=>(3*k*d+d<=kscore(d)+3*d?9*k*d+d:wideK(d)+6*d)+6*d+2*k;
const fQuote=(d,k,l)=>score(d,k,l)+d+16*Math.min(d,k*l);
const gQuote=l=>9*l+8;
const online=m=>['rent','capped','tenure2','lifetime2'].includes(m);
const capped=m=>m!=='rent';
function eligible(mode,age,past,r,B){
 if(mode!=='tenure2'&&mode!=='lifetime2')return true;
 if(age<2)return false;
 if(mode==='tenure2')return true;
 // Conditional lower-median residual tenure, inclusive of the current batch.
 // Only completed epochs, never the current censored lifetime.
 const residual=past.filter(x=>x>=age).map(x=>x-age+1).sort((a,b)=>a-b);
 if(residual.length<3)return true;
 return residual[Math.floor((residual.length-1)/2)]*r>=B;
}
function step(mode,A,L,credit,age,past,F,G,B){
 const r=Math.max(F-G,0),allowed=eligible(mode,age,past,r,B),threshold=F>G&&credit+r>=B,cap=!capped(mode)||4*(A+B+G)<=5*(L+F);
 return {buy:allowed&&threshold&&cap,allowed,threshold,cap};
}
function stream(s){
 const {d,shape,E,B}=s,r=rng(s.seed),life=rng(s.seed+91039),val=()=> (r(2)?1:-1)*(1+r(31)),f=Array(d).fill(0);
 for(const i of indices(d,shape==='fixed_sparse'?d/16:d,r))f[i]=val();
 const fixed=indices(d,d/16,r),part=indices(d,d,r);let ep=0,end=0,seg=0;
 function duration(t){
  if(shape.startsWith('fixed'))return 1000000;
  if(shape==='onebatch')return 1;
  if(shape==='alternating')return [1,2,1,8,1,3,1,12][seg%8];
  if(shape==='geometric'){let n=1;while(n<16&&life(4)!==0)n++;return n}
  if(shape==='regime')return t<8?1:t<16?8:1+life(3);
  return 1+life(5);
 }
 return {next(){if(ep===E)return null;const t=ep++,delta=[];
  if(t===end){if(t){const k=shape==='onebatch'||shape==='regime'&&t<8?d:Math.max(1,d/16);for(const i of indices(d,k,r)){const old=f[i];let x=val();if(x===old)x=-x;f[i]=x;delta.push([i,x-old])}seg++}end=t+duration(t)}
  const fn=nz(f),eta=mass(f),batch=[],p=Array(d).fill(0);if(shape==='proportional')for(const j of fixed)p[j]=(r(2)?1:-1)*(1+r(7));
  for(let q=0;q<B;q++){let h=Array(d).fill(0);if(shape==='proportional')h=p.map(x=>x*[1,-1,2,-3][q%4]);else{const J=shape==='fixed_sparse'||(shape==='onebatch'&&t%2===1)?fixed:part;for(const j of J)h[j]=val()}
   const hn=nz(h),hm=mass(h);batch.push({h,hn,hm,D:2n*S*(eta*hm>0n?eta*hm:1n)})}
  return {t,f,fn,eta,delta,batch};}};
}
function proportional(f,fn,batch,b,c){const groups=new Map(),out=[];const gcd=(a,b)=>{while(b){const x=a%b;a=b;b=x}return a};for(let i=0;i<batch.length;i++){const q=batch[i];let g=0;for(const [,x] of q.hn)g=gcd(g,Math.abs(x));const scale=g?(q.hn[0][1]<0?-g:g):1,key=q.hn.map(([j,x])=>j+':'+x/scale).join(',');c.planVisits+=q.hn.length;let a=groups.get(key);if(!a){const h=q.h.map(x=>x/scale);a=forward(f,h,fn,nz(h),b);groups.set(key,a);c.convolutions++}out.push([a[0]*BigInt(scale),a[1]*BigInt(Math.abs(scale))])}return out}
function solve(s,mode,timer=()=>0,trace=false){
 const start=timer(),d=s.d,b=basis(d),g=stream(s),rows=[],prefix=[],model=[],past=[];ok(2*kbound(d,31,31)<2**53,'narrow bound');
 let z=null,age=0,A=0,L=0,credit=0,Bq=0,setup=timer()-start,genNs=0,workNs=0;
 const c={builds:0,discarded:0,convolutions:0,planVisits:0,forwardBatches:0,cachedBatches:0,fastHits:0,quoteBatches:0,tenureReject:0,lifetimeReject:0,capReject:0,changes:0};
 while(true){const u=timer(),e=g.next();genNs+=timer()-u;if(!e)break;const t0=timer(),{t,f,fn,eta,delta,batch}=e,k=fn.length;
  if(t===0||delta.length){if(t){c.changes++;past.push(age);if(past.length>8)past.shift()}if(z)c.discarded+=d;z=null;age=0;A=L=credit=0;Bq=buildQuote(d,k)}age++;
  let out,action='forward';const direct=()=>{c.forwardBatches++;c.convolutions+=batch.length;return batch.map(q=>forward(f,q.h,fn,q.hn,b))};const cache=()=>{c.cachedBatches++;return batch.map(q=>serve(q.hn,z,(a,j)=>a[j],eta,q.hm,b))};
  let F=0,G=0,decision=null;
  if(mode==='forward')out=direct();
  else if(mode==='proportional'){c.forwardBatches++;out=proportional(f,fn,batch,b,c)}
  else if(mode==='eager'){if(!z){z=full(f,b);c.builds++;action='buy'}else{action='cache';c.fastHits++}out=cache()}
  else if(z&&k>0){action='cache';c.fastHits++;out=cache()}
  else {for(const q of batch){F+=fQuote(d,k,q.hn.length);G+=gQuote(q.hn.length)}c.quoteBatches++;
   if(z){if(G<=F){action='cache';out=cache()}else out=direct()}
   else {decision=step(mode,A,L,credit,age,past,F,G,Bq);if(decision.buy){z=full(f,b);c.builds++;action='buy';A+=Bq+G;out=cache()}else{if(decision.threshold&&!decision.allowed){if(age<2)c.tenureReject++;else c.lifetimeReject++}else if(decision.threshold&&!decision.cap)c.capReject++;credit+=Math.max(F-G,0);A+=F;out=direct()}L+=F}
  }
  for(let i=0;i<out.length;i++){const [v,r]=out[i],D=batch[i].D;ok(200n*r<=D,'radius');rows.push([v,r,D])}
  workNs+=timer()-t0;prefix.push({batch:t+1,queries:rows.length,age,action,wallNs:timer()-start,counts:{...c}});
  if(trace&&online(mode)){F=batch.reduce((a,q)=>a+fQuote(d,k,q.hn.length),0);G=batch.reduce((a,q)=>a+gQuote(q.hn.length),0);model.push({reset:t===0||delta.length>0,age,action,F,G,B:Bq,past:past.slice(),decision})}
 }return {rows,prefix,model,metrics:{wallNs:timer()-start,setup,genNs,workNs,...c}};
}
function verifyModel(m,events){let A=0,L=0,credit=0,base=0,R=0,age=0,B=0,bought=false,past=[],checks=0,maxRatio=0;for(const e of events){if(e.reset){if(age){past.push(age);if(past.length>8)past.shift()}A=L=credit=base=R=age=0;B=e.B;bought=false}age++;ok(e.age===age&&e.B===B&&JSON.stringify(past)===JSON.stringify(e.past),'state history');const r=Math.max(0,e.F-e.G);base+=Math.min(e.F,e.G);R+=r;
 if(bought){ok(e.action===(e.G<=e.F?'cache':'forward'),'post buy action');A+=Math.min(e.F,e.G)}else{const x=step(m,A,L,credit,age,past,e.F,e.G,B);ok(JSON.stringify(x)===JSON.stringify(e.decision),'decision replay');ok(e.action===(x.buy?'buy':'forward'),'buy action');if(x.buy){A+=B+e.G;bought=true}else{A+=e.F;credit+=r}}
 L+=e.F;const opt=base+Math.min(B,R);ok(A>=opt,'offline lower');if(capped(m))ok(4*A<=5*L,'prefix cap');else ok(A-base<=2*Math.min(B,R),'rent factor two');checks+=4;maxRatio=Math.max(maxRatio,opt?A/opt:1)}return {checks,maxRatio};}
function auditCase(s){const a=solve(s,'forward'),arms=[];let checks=0;for(const m of modes.slice(1)){const b=solve(s,m,()=>0,true);ok(a.rows.length===b.rows.length,'rows');for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=b.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,'interval');checks+=4;if(m==='proportional'){ok(t===r,'exact radius');checks++}}
 const p=solve({...s,E:Math.floor(s.E/2)},m,()=>0,true);ok(JSON.stringify(p.prefix)===JSON.stringify(b.prefix.slice(0,p.prefix.length))&&JSON.stringify(p.model)===JSON.stringify(b.model.slice(0,p.model.length)),'prefix nonanticipation');checks+=2;
 const model=b.model.length?verifyModel(m,b.model):null;if(model)checks+=model.checks;if(s.shape==='onebatch'&&(m==='tenure2'||m==='lifetime2')){ok(!b.metrics.builds,'one-batch abstention');checks++}
 arms.push({mode:m,metrics:b.metrics,model,actions:b.prefix.map(x=>x.action)})}return {case:s,queries:a.rows.length,checks,forward:a.metrics,arms};}
function abstract(){const prices=[[0,0],[0,3],[3,0],[4,1],[1,4],[7,2],[2,7]],histories=[[],[1,1,1],[2,2,2],[2,3,8],[8,8,8,1]],ms=['rent','capped','tenure2','lifetime2'];let checks=0,sequences=0,maxCap=0,maxDelayedExcess=0;
 for(const B of [0,1,4,9])for(let n=0;n<7**4;n++)for(const m of ms)for(const hist of histories){let code=n,A=0,L=0,C=0,R=0,base=0,bought=false;for(let age=1;age<=4;age++){const [F,G]=prices[code%7];code=Math.floor(code/7);const r=Math.max(F-G,0);R+=r;base+=Math.min(F,G);if(bought)A+=Math.min(F,G);else{const x=step(m,A,L,C,age,hist,F,G,B);if(x.buy){A+=B+G;bought=true}else{A+=F;C+=r}}L+=F;const opt=base+Math.min(B,R);ok(A>=opt,'offline lower');if(capped(m)){ok(4*A<=5*L,'cap');if(L)maxCap=Math.max(maxCap,A/L)}else ok(A-base<=2*Math.min(B,R),'rent bound');if((m==='tenure2'||m==='lifetime2')&&Math.min(B,R))maxDelayedExcess=Math.max(maxDelayedExcess,(A-base)/Math.min(B,R));checks+=2}sequences++}
 return {checks,sequences,maxCap,maxDelayedExcess,oneBatchCounterexample:{B:1,F:1000000,G:0,delayedExcessRatio:1000000}};}
module.exports={cases,modes,solve,auditCase,abstract};
if(require.main===module){const m=process.argv[2];if(m==='plan')console.log(JSON.stringify({cases,modes}));else if(m==='abstract')console.log(JSON.stringify(abstract()));else if(m==='audit')console.log(JSON.stringify(auditCase(cases[Number(process.argv[3])])));else{const s=cases[Number(process.argv[3])];ok(s&&modes.includes(m),'worker');const cpu=process.cpuUsage(),x=solve(s,m,()=>Number(process.hrtime.bigint())),u=process.cpuUsage(cpu);console.log(JSON.stringify({id:s.id,mode:m,...x.metrics,cpuUs:u.user+u.system,rssKiB:process.resourceUsage().maxRSS,prefix:x.prefix,rows:x.rows},(_,v)=>typeof v==='bigint'?String(v):v))}}
