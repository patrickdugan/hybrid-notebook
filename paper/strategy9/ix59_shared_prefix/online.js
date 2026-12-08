"use strict";
// IX59: matched IX58 allocator with exact prefix sharing and charged cache traffic.
const LEVELS=[128,256,512,1024,2048,4096],EPS=0.1,ALPHA=0.05,CONF_EVENTS=4320,SHOT_UNIT=16,STAGES=[4,16,64,256,4096],WEIGHTS=[1,4,16,64],BUDGETS=[16384,32768],MODES=["shots","fixed-4","fixed-16","fixed-64","fixed-full","adaptive","reserved"];
const logK=Math.log(2*CONF_EVENTS/ALPHA),target=LEVELS.find(n=>Math.sqrt(2*logK/n)+1e-12<=EPS);
const SCENARIOS=[{"id":0,"name":"ideal","noise":0,"lo":0,"hi":0},{"id":1,"name":"known-depolarizing","noise":8,"lo":8,"hi":8},{"id":2,"name":"bounded-depolarizing","noise":8,"lo":0,"hi":12}];
function assert(x,m){if(!x)throw Error(m)}

function seedFor(...a){let s=2166136261;for(const v of a){s=Math.imul(s^(v>>>0),16777619)>>>0;s^=s>>>13}return s>>>0}

function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296}}

function parity(x){x^=x>>>16;x^=x>>>8;x^=x>>>4;x&=15;return (0x6996>>>x)&1}

function masks(p,n){let x=0,z=0,y=0;for(let j=0;j<n;j++){const a=(p>>>(2*j))&3;if(a===1||a===2)x|=1<<j;if(a===2||a===3)z|=1<<j;if(a===2)y++}return [x,z,y&3]}

function expectation(st,p,n){const [x,z,y]=masks(p,n);let real=0,imag=0;for(let j=0;j<st.re.length;j++){const i=j^x,phase=(y+2*parity(j&z))&3;let r=st.re[j],q=st.im[j];if(phase===1){const t=r;r=-q;q=t}else if(phase===2){r=-r;q=-q}else if(phase===3){const t=r;r=q;q=-t}real+=st.re[i]*r+st.im[i]*q;imag+=st.re[i]*q-st.im[i]*r}assert(Math.abs(imag)<1e-10,"nonreal expectation");return real}

function probs(st,basis,noise,n){const re=Float64Array.from(st.re),im=Float64Array.from(st.im),h=Math.SQRT1_2;for(let q=0;q<n;q++){const a=basis[q];if(a===3)continue;if(a===2)for(let j=0;j<re.length;j++)if(j&(1<<q)){const t=re[j];re[j]=im[j];im[j]=-t}for(let j=0;j<re.length;j++)if(!(j&(1<<q))){const k=j|(1<<q),r=re[j],i=im[j];re[j]=(r+re[k])*h;im[j]=(i+im[k])*h;re[k]=(r-re[k])*h;im[k]=(i-im[k])*h}}const p=Array.from(re,(x,i)=>(1-noise)*(x*x+im[i]*im[i])+noise/re.length),sum=p.reduce((a,b)=>a+b,0);assert(Math.abs(sum-1)<1e-10,"probability norm");return p.map(x=>x/sum)}

function width(b){return b[1]-b[0]}

function queryBox(q,boxes){let lo=0,hi=0,t=0;for(const {id,w} of q){const b=boxes[id];lo+=w>=0?w*b[0]:w*b[1];hi+=w>=0?w*b[1]:w*b[0];t+=Math.abs(w)}return [Math.max(-1,lo/t-1e-12),Math.min(1,hi/t+1e-12)]}

function truthQuery(q,truth){return q.reduce((s,x)=>s+x.w*truth[x.id],0)/q.reduce((s,x)=>s+Math.abs(x.w),0)}

function intersect(a,b){const lo=Math.max(a[0],b[0]),hi=Math.min(a[1],b[1]);return lo<=hi?[lo,hi]:null}

function visitBound(gates,cap){let count=1,total=0;for(let i=gates.length-1;i>=0;i--){const g=gates[i];total+=count;if(g.c&&g.s)count=Math.min(cap,2*count)}return total}

function stream(p,seed,g,roster){const cdf=[];let s=0;for(const v of p){s+=v;cdf.push(s)}cdf[cdf.length-1]=1;const r=rng(seed),counts=new Int32Array(p.length),ids=roster.groups[g];let n=0,level=0;return(next)=>{assert(next===LEVELS[level++]&&next>n,"unregistered measurement look");for(let j=n;j<next;j++){const u=r();let lo=0,hi=cdf.length-1;while(lo<hi){const m=(lo+hi)>>1;if(u<cdf[m])hi=m;else lo=m+1}counts[lo]++}n=next;return ids.map(id=>{const mask=roster.terms[id].mask;let plus=0;for(let j=0;j<counts.length;j++)if(!parity(j&mask))plus+=counts[j];return {id,mean:2*plus/n-1}})}}

function rad(n){return n?Math.sqrt(2*logK/n):1}

const CAPS=[4,16,64,256,4096],SCENARIOS58=[{id:0,name:"ideal",noise:0,lo:0,hi:0},{id:1,name:"known-depolarizing",noise:8,lo:8,hi:8},{id:2,name:"bounded-depolarizing",noise:8,lo:0,hi:12}];
function allocate(roster,gates,readClassical,readQuantum,quoteClassical,opt){
 const {mode,w,budget}=opt,limit=budget*SHOT_UNIT,reserved=mode==="reserved",adaptive=reserved||mode==="adaptive",fixed=mode.startsWith("fixed-")?(mode==="fixed-full"?4096:Number(mode.slice(6))):0;
 assert(MODES.includes(mode)&&WEIGHTS.includes(w)&&Number.isSafeInteger(limit)&&limit>=0,"invalid arm");
 const boxes=roster.terms.map(()=>[-1,1]),n=roster.groups.map(()=>0),stage=roster.terms.map(()=>-1),done=roster.terms.map(()=>false),last=roster.terms.map(()=>.25),seen=roster.terms.map(()=>false),bounds=new Map(STAGES.map(c=>[c,visitBound(gates,c)]));
 let paid=0,shots=0,visits=0,looks=0,calls=0,drops=0,peak=0,conflicts=0,retro=0,issued=0,certified=0,zeroGain=0,rejected=0,steps=0;
 const capCounts=Object.fromEntries(STAGES.map(c=>[c,0])),rows=[],trace=[];
 const reserve=()=>n.reduce((s,x)=>s+Math.max(0,target-x)*SHOT_UNIT,0),initialFeasible=limit>=reserve();
 const affordable=(price,kind,delta=0)=>paid+price<=limit&&(!reserved||kind==="Q"&&(!initialFeasible||paid+price+reserve()-delta*SHOT_UNIT<=limit)||kind==="C"&&initialFeasible&&paid+price+reserve()<=limit);
 const install=(id,b)=>{assert(Array.isArray(b)&&b.length===2&&b.every(Number.isFinite)&&b[0]<=b[1],"bad interval");const v=intersect(boxes[id],b);if(!v){conflicts++;return false}boxes[id]=v;return true};
 function classical(id,cap,qi){
  const upper=quoteClassical(id,cap)*w;assert(affordable(upper,"C"),"unaffordable classical");
  const before=width(boxes[id]),costBefore=paid,reserveBefore=reserve(),out=readClassical(id,cap);
  assert(Number.isSafeInteger(out.visits)&&out.visits>=0&&out.visits*w<=upper,"classical quote violated");
  calls++;capCounts[cap]++;visits+=out.visits;paid+=out.visits*w;drops+=out.dropped;peak=Math.max(peak,out.peak);seen[id]=true;stage[id]=STAGES.indexOf(cap);done[id]=out.exactIdeal||out.exhausted||stage[id]===STAGES.length-1;
  install(id,out.interval);const gain=Math.max(0,before-width(boxes[id]));if(gain<=1e-12)zeroGain++;last[id]=before?gain/before:0;
  steps++;if(opt.trace)trace.push({qi,kind:"C",id,cap,upper,actual:out.visits*w,costBefore,reserveBefore,paid,gain,visits:out.visits});
  assert(paid<=limit&&(!reserved||!initialFeasible||paid+reserve()<=limit),"classical budget invariant");
 }
 function quantum(g,qi){
  const next=LEVELS.find(x=>x>n[g]);assert(next!==undefined&&next<=target,"invalid shot target");const delta=next-n[g],cost=delta*SHOT_UNIT;assert(affordable(cost,"Q",delta),"unaffordable quantum");
  const costBefore=paid,reserveBefore=reserve(),obs=readQuantum(g,next);n[g]=next;shots+=delta;paid+=cost;looks++;steps++;const r=rad(next);
  assert(obs.length===roster.groups[g].length&&obs.every((x,i)=>x.id===roster.groups[g][i]&&Number.isFinite(x.mean)&&Math.abs(x.mean)<=1),"bad measurement response");
  for(const {id,mean} of obs){if(!install(id,[Math.max(-1,mean-r-1e-12),Math.min(1,mean+r+1e-12)]))break}
  if(opt.trace)trace.push({qi,kind:"Q",g,next,upper:cost,actual:cost,costBefore,reserveBefore,paid});
  assert(paid<=limit&&(!reserved||!initialFeasible||paid+reserve()<=limit),"quantum budget invariant");
 }
 for(let qi=0;qi<roster.queries.length;qi++){
  const q=roster.queries[qi],startPaid=paid,startShots=shots,startVisits=visits,startCalls=calls,startLooks=looks;
  if(fixed&&!conflicts)for(const {id} of q)if(!seen[id]){if(affordable(quoteClassical(id,fixed)*w,"C"))classical(id,fixed,qi);else rejected++;if(conflicts)break}
  let box=queryBox(q,boxes);
  while(!conflicts&&width(box)/2>EPS){
   const groups=[...new Set(q.map(x=>roster.terms[x.id].g))].sort((a,b)=>a-b),candidates=[];
   for(const g of groups){
    const next=LEVELS.find(x=>x>n[g]);if(next===undefined||next>target)continue;const cost=(next-n[g])*SHOT_UNIT;
    if(!affordable(cost,"Q",next-n[g])){rejected++;continue}
    const gain=q.filter(x=>roster.terms[x.id].g===g).reduce((s,x)=>{const b=width(boxes[x.id]),certain=Math.max(0,b-2*rad(next)-2e-12),proxy=.125*Math.min(b,2*rad(n[g]))*(1-rad(next)/Math.max(rad(n[g]),rad(next)));return s+Math.abs(x.w)*Math.max(certain,proxy)},0);
    candidates.push({kind:"Q",g,score:gain/cost,cost})
   }
   if(adaptive)for(const {id,w:coef} of q){
    if(done[id]||width(boxes[id])<=2e-12)continue;const cap=STAGES[stage[id]+1];if(!cap)continue;const cost=quoteClassical(id,cap)*w;if(!affordable(cost,"C")){rejected++;continue}
    const fraction=stage[id]<0?.5:Math.max(.0625,Math.min(.75,1.5*last[id]));candidates.push({kind:"C",id,cap,score:Math.abs(coef)*width(boxes[id])*fraction/cost,cost})
   }
   if(!candidates.length)break;
   candidates.sort((a,b)=>b.score-a.score||a.cost-b.cost||((a.kind==="Q"?0:1)-(b.kind==="Q"?0:1))||(a.id??a.g)-(b.id??b.g));
   const choice=candidates[0];if(choice.kind==="C")classical(choice.id,choice.cap,qi);else quantum(choice.g,qi);box=queryBox(q,boxes)
  }
  const ok=!conflicts&&width(box)/2<=EPS;issued++;certified+=+ok;
  rows.push({qi,box,certified:ok,paid:paid-startPaid,shots:shots-startShots,visits:visits-startVisits,calls:calls-startCalls,looks:looks-startLooks,totalPaid:paid});
 }
 let finalCertified=0;if(!conflicts)for(const row of rows){row.final=queryBox(roster.queries[row.qi],boxes);assert(width(row.final)<=width(row.box)+1e-10,"retro widening");retro+=+(width(row.final)<width(row.box)-1e-10);finalCertified+=+(width(row.final)/2<=EPS)}
 assert(paid===shots*SHOT_UNIT+w*visits,"cost reconciliation");assert(!reserved||!initialFeasible||conflicts||certified===issued,"reserved completion");
 return {mode,w,budget,initialFeasible,paid,shots,visits,looks,calls,drops,peak,conflicts,issued,certified,finalCertified,retro,zeroGain,rejected,steps,capCounts,n,rows,...(opt.trace?{trace}:{})};
}

function fixture(P,root,s){
 const roster=P.workload(),c=P.circuit(root),st=P.statevector(c.gates),n=roster.bases[0].length,truth=roster.terms.map(t=>(1-s.noise/100)*expectation(st,t.p,n)),pp=roster.bases.map(b=>probs(st,b,s.noise/100,n)),cache=new Map();let checks=0;
 const classical=(id,cap)=>{const key=id+":"+cap;if(!cache.has(key)){const out=P.certificate(c.gates,roster.terms[id].p,cap,s.lo,s.hi,n);assert(out.interval[0]-1e-10<=truth[id]&&truth[id]<=out.interval[1]+1e-10&&out.visits<=visitBound(c.gates,cap),"parent truth/quote");checks+=2;cache.set(key,out)}return cache.get(key)};
 const measurement=()=>{const streams=pp.map((p,g)=>stream(p,seedFor(561337,root,s.id,g,0),g,roster));return (g,next)=>streams[g](next)};
 return {roster,c,n,truth,classical,measurement,s,get checks(){return checks}}
}

const ARMS=[{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"private-4","cacheMode":"private","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-expensive","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":4,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-2","cacheMode":"shared","branches":2,"cacheCapacity":1000000,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-512","cacheMode":"shared","branches":4,"cacheCapacity":512,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"private-4","cacheMode":"private","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-expensive","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":4,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-2","cacheMode":"shared","branches":2,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-512","cacheMode":"shared","branches":4,"cacheCapacity":512,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"private-4","cacheMode":"private","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-expensive","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":4,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-2","cacheMode":"shared","branches":2,"cacheCapacity":1000000,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-512","cacheMode":"shared","branches":4,"cacheCapacity":512,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000}],METRICS=["rawVisits","outerVisits","prefixVisits","traffic","cacheTraffic","prefix_requests","prefix_hits","prefix_crossHits","prefix_lookups","prefix_writes","prefix_evictions","terminals","lostTerms","leaf"];
function run59(E,f,opt){
 const prefix=opt.cacheMode==="none"?null:E.createPrefix(f.c.gates,f.n,opt.cacheMode,opt.cacheCapacity),cut=prefix?E.cutFor(f.c.gates,opt.branches):-1,engines=new Map();
 const count=Object.fromEntries(METRICS.map(k=>[k,0]));
 let retained=0,peakFrontier=0,peakCache=0,peakPerTerm=0,quoteChecks=0,enclosureChecks=0;
 const create=id=>E.engine(f.c.gates,f.roster.terms[id].p,f.n,f.s.lo,f.s.hi,{prefix,cut,owner:id,capacity:opt.capacity});
 const quote=(id,cap)=>(engines.get(id)||create(id)).quote(cap,opt.frontierFee,opt.cacheFee);
 const buy=(id,cap)=>{
  const bound=quote(id,cap);
  if(!engines.has(id))engines.set(id,create(id));
  const e=engines.get(id),old=e.records,v=e.sweep(cap,opt.frontierFee,opt.cacheFee);
  count.rawVisits+=v.visits;for(const k of METRICS.slice(1))count[k]+=v[k];
  peakFrontier=Math.max(peakFrontier,retained-old+v.peakRecords);retained+=v.records-old;peakPerTerm=Math.max(peakPerTerm,v.peakRecords);
  peakCache=Math.max(peakCache,prefix?.snapshot().peak??0);
  assert(v.work<=bound&&v.work===v.visits+opt.frontierFee*v.traffic+opt.cacheFee*v.cacheTraffic,"charged work");quoteChecks++;
  assert(v.interval[0]-1e-10<=f.truth[id]&&f.truth[id]<=v.interval[1]+1e-10,"prefix enclosure");enclosureChecks++;
  return {...v,visits:v.work}
 };
 const r=allocate(f.roster,f.c.gates,buy,f.measurement(),quote,opt);
 let covered=0,checks=0,issuedMask=0,finalMask=0,sum=0;
 for(const x of r.rows){
  const t=truthQuery(f.roster.queries[x.qi],f.truth);covered+=(x.box[0]-1e-10<=t&&t<=x.box[1]+1e-10)?1:0;
  if(x.certified)issuedMask|=1<<x.qi;if(x.final&&width(x.final)/2<=EPS)finalMask|=1<<x.qi;
  assert(!x.certified||width(x.box)/2<=EPS,"precision");
  assert(!x.final||x.final[0]>=x.box[0]-1e-10&&x.final[1]<=x.box[1]+1e-10,"nested query");
  sum+=x.paid;assert(sum===x.totalPaid&&sum<=opt.budget*SHOT_UNIT,"prefix charge");checks+=3
 }
 assert(r.visits===count.rawVisits+opt.frontierFee*count.traffic+opt.cacheFee*count.cacheTraffic,"terminal work");
 assert(r.paid===r.shots*SHOT_UNIT+opt.w*r.visits&&r.paid===sum,"terminal cost");
 assert(count.prefix_requests===count.prefixVisits+count.prefix_hits&&count.cacheTraffic===count.prefix_lookups+count.prefix_writes+count.prefix_evictions,"cache ledger");checks+=3;
 if(prefix){const s=prefix.snapshot();assert(s.visits===count.prefixVisits&&s.hits===count.prefix_hits&&s.crossHits===count.prefix_crossHits&&s.entries===s.writes-s.evictions,"cache reconciliation");checks++}
 if(opt.cacheMode==="shared"){assert(peakCache<=opt.cacheCapacity,"shared capacity");checks++}
 if(opt.cacheMode==="private"){assert(count.prefix_crossHits===0,"private owner isolation");checks++}
 if(opt.cacheMode==="none"||opt.cacheMode==="plain"){assert(count.cacheTraffic===0&&count.prefix_hits===0,"uncached traffic");checks++}
 const {rows,...summary}=r;
 const {trace:traceRequested,...params}=opt;
 return {...summary,...count,...params,cut,covered,checks,quoteChecks,enclosureChecks,peakFrontier,peakCache,peakPerTerm,issuedMask,finalMask,query:rows.map(x=>[x.qi,x.paid,x.shots,x.visits,x.calls,+x.certified,x.box[0],x.box[1],x.final?.[0]??null,x.final?.[1]??null])}
}

function runAudit(P,E){
 let checks=0,traceChecks=0,traceRuns=0,oracleChecks=0;
 for(const root of [0,1,2,18,19,20]){
  const f=fixture(P,root,SCENARIOS58[root%3]);
  for(const base of ARMS.filter(x=>x.w===16&&(x.name==="isolated"||x.name==="plain-4"||x.name==="shared-4"||x.name==="shared-4-512"))){
   const opt={...base,trace:true},r=run59(E,f,opt);
   checks+=r.checks+r.quoteChecks+r.enclosureChecks;
   assert(!r.conflicts&&r.covered===r.issued,"sample audit");checks++;
   let paid=0,remain=6*4096*16;
   for(const t of r.trace){
    assert(t.costBefore===paid&&t.reserveBefore===remain&&t.actual<=t.upper,"trace precharge");
    paid+=t.actual;if(t.kind==="Q")remain-=t.actual;
    assert(t.paid===paid&&paid<=opt.budget*16,"trace charge");traceChecks+=2;
    if(opt.mode==="reserved"){assert(paid+remain<=opt.budget*16,"trace reserve");traceChecks++}
   }
   assert(paid===r.paid,"trace sum");traceChecks++;traceRuns++;
  }
  oracleChecks+=f.checks
 }
 return {schema:"ix59-online-audit-v1",checks,traceChecks,traceRuns,oracleChecks}
}

function replay(P,E,start,count){
 const rows=[];let checks=0,quoteChecks=0,enclosureChecks=0,oracleChecks=0;
 for(let root=start;root<start+count;root++)for(const s of SCENARIOS58){
  const f=fixture(P,root,s),results=ARMS.map(opt=>{const a=run59(E,f,opt);checks+=a.checks;quoteChecks+=a.quoteChecks;enclosureChecks+=a.enclosureChecks;return a});
  oracleChecks+=f.checks;rows.push({root,kind:f.c.kind,scenario:s.name,results})
 }
 const keys=["paid","shots","visits","calls","looks","conflicts","issued","certified","finalCertified","retro","zeroGain","covered","quoteChecks","enclosureChecks",...METRICS],aggregates=[];
 for(const s of SCENARIOS58)for(const [i,opt] of ARMS.entries()){
  const rr=rows.filter(x=>x.scenario===s.name).map(x=>x.results[i]);
  aggregates.push({scenario:s.name,...opt,...Object.fromEntries(keys.map(k=>[k,rr.reduce((s,x)=>s+x[k],0)])),allCertifiedRoots:rr.filter(x=>x.certified===x.issued).length,allCoveredRoots:rr.filter(x=>x.covered===x.issued).length,peakFrontier:Math.max(...rr.map(x=>x.peakFrontier)),peakCache:Math.max(...rr.map(x=>x.peakCache)),peakPerTerm:Math.max(...rr.map(x=>x.peakPerTerm))})
 }
 return {schema:"ix59-online-v1",start,count,arms:ARMS.length,checks,quoteChecks,enclosureChecks,oracleChecks,aggregates,rows}
}

function compact(v){const {rows,...summary}=v;return {...summary,rows:rows.map(x=>({...x,results:x.results.map(({query,trace,...r})=>r)}))}}

function match58(v,old){
 let checks=0;
 for(const a of v.aggregates.filter(x=>x.name==="isolated")){
  const b=old.aggregates.find(x=>x.scenario===a.scenario&&x.budget===a.budget&&x.w===a.w&&x.mode===a.mode&&x.method==="resume"&&x.capacity===1000000&&x.fee===1);
  assert(b,"missing IX58 control");
  for(const k of ["paid","shots","visits","rawVisits","traffic","calls","looks","certified","finalCertified","retro","zeroGain","conflicts","covered","allCertifiedRoots","allCoveredRoots"]){assert(a[k]===b[k],"IX58 aggregate drift "+k);checks++}
  assert(a.peakFrontier===b.peakRecordCount,"IX58 peak frontier");checks++
 }
 return checks
}
module.exports={run59,runAudit,replay,compact,match58};
if(require.main===module){const P=require("../ix56_quantum_observable_notebook/quantum"),E=require("./engine");const cmd=process.argv[2];if(cmd==="historical"||cmd==="fresh"){const v=replay(P,E,cmd==="historical"?0:18,18),old=require("../ix58_resumable_heisenberg/"+cmd+".json");v.parentMatches=match58(v,old);console.log(JSON.stringify(process.argv[3]==="full"?v:compact(v)))}else console.log(JSON.stringify(runAudit(P,E)))}
