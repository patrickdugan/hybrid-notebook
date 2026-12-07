"use strict";
// IX61: matched IX60 controller, persistent DAG ablations and new-root replay.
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
 let paid=0,shots=0,visits=0,planning=0,looks=0,calls=0,drops=0,peak=0,conflicts=0,retro=0,issued=0,certified=0,zeroGain=0,rejected=0,steps=0;
 const capCounts=Object.fromEntries(STAGES.map(c=>[c,0])),rows=[],trace=[];
 const reserve=()=>n.reduce((s,x)=>s+Math.max(0,target-x)*SHOT_UNIT,0),initialFeasible=limit>=reserve();
 const affordable=(price,kind,delta=0)=>paid+price<=limit&&(!reserved||kind==="Q"&&(!initialFeasible||paid+price+reserve()-delta*SHOT_UNIT<=limit)||kind==="C"&&initialFeasible&&paid+price+reserve()<=limit);
 const install=(id,b)=>{assert(Array.isArray(b)&&b.length===2&&b.every(Number.isFinite)&&b[0]<=b[1],"bad interval");const v=intersect(boxes[id],b);if(!v){conflicts++;return false}boxes[id]=v;return true};
 function getQuote(id,cap,qi){
  const slack=reserved&&!initialFeasible?0:Math.max(0,limit-paid-(reserved?reserve():0));
  const ticket=quoteClassical(id,cap,Math.floor(slack/w));
  assert(Number.isSafeInteger(ticket.planning)&&ticket.planning>=0&&ticket.planning*w<=slack,"planning cap");
  const actual=ticket.planning*w;
  if(actual){if(opt.trace)trace.push({qi,kind:"P",id,cap,upper:actual,actual,costBefore:paid,reserveBefore:reserve(),paid:paid+actual});paid+=actual;visits+=ticket.planning;planning+=ticket.planning;}
  return ticket
 }
 function classical(id,cap,qi,ticket){
  const upper=ticket.work*w;assert(affordable(upper,"C"),"unaffordable classical");
  const before=width(boxes[id]),costBefore=paid,reserveBefore=reserve(),out=readClassical(id,cap,ticket);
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
  if(fixed&&!conflicts)for(const {id} of q)if(!seen[id]){const ticket=getQuote(id,fixed,qi);if(affordable(ticket.work*w,"C"))classical(id,fixed,qi,ticket);else rejected++;if(conflicts)break}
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
    if(done[id]||width(boxes[id])<=2e-12)continue;const cap=STAGES[stage[id]+1];if(!cap)continue;const ticket=getQuote(id,cap,qi),cost=ticket.work*w;if(!affordable(cost,"C")){rejected++;continue}
    const fraction=stage[id]<0?.5:Math.max(.0625,Math.min(.75,1.5*last[id]));candidates.push({kind:"C",id,cap,ticket,score:cost?Math.abs(coef)*width(boxes[id])*fraction/cost:Infinity,cost})
   }
   for(let j=candidates.length-1;j>=0;j--){const a=candidates[j];if(!affordable(a.cost,a.kind,a.kind==="Q"?a.cost/SHOT_UNIT:0))candidates.splice(j,1)}
   if(!candidates.length)break;
   candidates.sort((a,b)=>b.score-a.score||a.cost-b.cost||((a.kind==="Q"?0:1)-(b.kind==="Q"?0:1))||(a.id??a.g)-(b.id??b.g));
   const choice=candidates[0];if(choice.kind==="C")classical(choice.id,choice.cap,qi,choice.ticket);else quantum(choice.g,qi);box=queryBox(q,boxes)
  }
  const ok=!conflicts&&width(box)/2<=EPS;issued++;certified+=+ok;
  rows.push({qi,box,certified:ok,paid:paid-startPaid,shots:shots-startShots,visits:visits-startVisits,calls:calls-startCalls,looks:looks-startLooks,totalPaid:paid});
 }
 let finalCertified=0;if(!conflicts)for(const row of rows){row.final=queryBox(roster.queries[row.qi],boxes);assert(width(row.final)<=width(row.box)+1e-10,"retro widening");retro+=+(width(row.final)<width(row.box)-1e-10);finalCertified+=+(width(row.final)/2<=EPS)}
 assert(paid===shots*SHOT_UNIT+w*visits,"cost reconciliation");assert(!reserved||!initialFeasible||conflicts||certified===issued,"reserved completion");
 return {mode,w,budget,initialFeasible,paid,shots,visits,planning,looks,calls,drops,peak,conflicts,issued,certified,finalCertified,retro,zeroGain,rejected,steps,capCounts,n,rows,...(opt.trace?{trace}:{})};
}

function fixture(P,root,s){
 const roster=P.workload(),c=P.circuit(root),st=P.statevector(c.gates),n=roster.bases[0].length,truth=roster.terms.map(t=>(1-s.noise/100)*expectation(st,t.p,n)),pp=roster.bases.map(b=>probs(st,b,s.noise/100,n)),cache=new Map();let checks=0;
 const classical=(id,cap)=>{const key=id+":"+cap;if(!cache.has(key)){const out=P.certificate(c.gates,roster.terms[id].p,cap,s.lo,s.hi,n);assert(out.interval[0]-1e-10<=truth[id]&&truth[id]<=out.interval[1]+1e-10&&out.visits<=visitBound(c.gates,cap),"parent truth/quote");checks+=2;cache.set(key,out)}return cache.get(key)};
 const measurement=()=>{const streams=pp.map((p,g)=>stream(p,seedFor(561337,root,s.id,g,0),g,roster));return (g,next)=>streams[g](next)};
 return {roster,c,n,truth,classical,measurement,s,get checks(){return checks}}
}

const ARMS=[{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"private-4","cacheMode":"private","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-expensive","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":4,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-2","cacheMode":"shared","branches":2,"cacheCapacity":1000000,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-512","cacheMode":"shared","branches":4,"cacheCapacity":512,"cacheFee":1,"w":1,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"private-4","cacheMode":"private","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-expensive","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":4,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-2","cacheMode":"shared","branches":2,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-512","cacheMode":"shared","branches":4,"cacheCapacity":512,"cacheFee":1,"w":16,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"private-4","cacheMode":"private","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-expensive","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":4,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-2","cacheMode":"shared","branches":2,"cacheCapacity":1000000,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"shared-4-512","cacheMode":"shared","branches":4,"cacheCapacity":512,"cacheFee":1,"w":64,"budget":32768,"mode":"reserved","frontierFee":1,"capacity":1000000},{"name":"isolated","cacheMode":"none","branches":0,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000},{"name":"plain-4","cacheMode":"plain","branches":4,"cacheCapacity":0,"cacheFee":0,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000},{"name":"shared-4","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":1,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000},{"name":"shared-4-free","cacheMode":"shared","branches":4,"cacheCapacity":1000000,"cacheFee":0,"w":16,"budget":16384,"mode":"adaptive","frontierFee":1,"capacity":1000000}],METRICS=["rawVisits","outerVisits","prefixVisits","traffic","cacheTraffic","prefix_requests","prefix_hits","prefix_crossHits","prefix_lookups","prefix_writes","prefix_evictions","terminals","lostTerms","leaf","prefix_blocked","deferred","prefix_resumes","prefix_graphOps","prefix_crossResumes","prefix_jobResumes","prefix_crossJobResumes","prefix_childHits","prefix_capacityStops","prefix_priorityChoices","prefix_packedCalls","prefix_packedDeferred","prefix_packedScans","prefix_packedPairs","prefix_packedSingles","prefix_packedDense","prefix_packedSparse","prefix_packedSetup","prefix_packedLayers","prefix_demandCalls","prefix_demandDeferred","prefix_demandPlan","prefix_demandEval","prefix_demandEdges","prefix_demandGather","prefix_demandSetup","prefix_stateCalls","prefix_stateDeferred","prefix_stateLanes","prefix_stateReadLanes","prefix_stateSetup"];
function run63(E,f,opt){
 const cut=opt.cacheMode==="none"?-1:(opt.full||opt.demand||opt.state)?f.c.gates.length-1:E.cutFor(f.c.gates,opt.branches);
 const labels=f.roster.terms.map(x=>x.p);
 const prefix=opt.cacheMode==="none"?null:opt.demand?E.createDemand(f.c.gates,f.n,labels,{batch:opt.batch,format:opt.format}):opt.state?E.createState(f.c.gates,f.n,labels):opt.packed?E.createPacked(f.c.gates,f.n,cut,{format:opt.format,threshold:opt.threshold,setupFee:opt.setupFee}):(opt.dag?E.createDAG(f.c.gates,f.n,opt.cacheMode,opt.cacheCapacity,opt.fanout):E.createPrefix(f.c.gates,f.n,opt.cacheMode,opt.cacheCapacity)),engines=new Map();
 const count=Object.fromEntries(METRICS.map(k=>[k,0]));
 let retained=0,peakFrontier=0,peakCache=0,peakPerTerm=0,quoteChecks=0,enclosureChecks=0,probes=0,knownHits=0,planningCharged=0;
 const create=id=>E.engine(f.c.gates,f.roster.terms[id].p,f.n,f.s.lo,f.s.hi,{prefix,cut,owner:id,capacity:opt.capacity,policy:opt.policy,multiplier:opt.multiplier});
 const quote=(id,cap,limit)=>{const t=(engines.get(id)||create(id)).quote(cap,opt.frontierFee,opt.cacheFee,limit);planningCharged+=t.planning;knownHits+=t.knownHits;probes+=+(t.planning>0);return t};
 const buy=(id,cap,ticket)=>{
  const bound=ticket.work;
  if(!engines.has(id))engines.set(id,create(id));
  const e=engines.get(id),old=e.records,v=e.sweep(cap,opt.frontierFee,opt.cacheFee,ticket);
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
 assert(r.planning===planningCharged&&r.visits===planningCharged+count.rawVisits+opt.frontierFee*count.traffic+opt.cacheFee*count.cacheTraffic,"terminal work");
 assert(r.paid===r.shots*SHOT_UNIT+opt.w*r.visits&&r.paid===sum,"terminal cost");
 assert(count.prefix_requests===count.prefixVisits+count.prefix_hits+count.prefix_blocked+count.prefix_resumes&&count.cacheTraffic===count.prefix_lookups+count.prefix_writes+count.prefix_evictions+count.prefix_graphOps,"cache ledger");checks+=3;
 if(prefix){const s=prefix.snapshot();assert(s.visits===count.prefixVisits&&s.hits===count.prefix_hits&&s.crossHits===count.prefix_crossHits&&s.entries===s.writes-s.evictions,"cache reconciliation");checks++;if(opt.demand){assert(s.visits===s.demandPlan+s.demandEval&&s.demandCalls===s.hits+s.demandDeferred&&s.demandReadyTerms<=labels.length&&s.demandPeakBytes>=s.demandBytes&&s.demandPeakMeta>=s.demandMeta,"demand reconciliation");checks++}if(opt.state){assert(s.visits===s.stateLanes+s.stateReadLanes&&s.stateCalls===s.hits+s.stateDeferred&&s.stateReadyTerms<=labels.length,"state reconciliation");checks++}if(opt.packed){assert(s.visits===2*s.packedPairs+s.packedSingles&&s.packedCalls===s.hits+s.packedDeferred&&s.packedLayers===s.packedDepth&&s.packedBytes<=20*4**f.n,"packed reconciliation");checks++}if(opt.dag){assert(s.visits===s.entries&&s.finished<=s.entries&&s.peakEdges<=2*s.peak&&s.peakDemand<=2*s.peak&&s.peakFrames<=s.peakJobs*f.c.gates.length&&s.graphOps===count.prefix_graphOps,"DAG reconciliation");checks++}}
 if(opt.cacheMode==="shared"){assert(peakCache<=opt.cacheCapacity,"shared capacity");checks++}
 if(opt.cacheMode==="private"){assert(count.prefix_crossHits===0,"private owner isolation");checks++}
 if(opt.cacheMode==="none"||opt.cacheMode==="plain"){assert(count.cacheTraffic===0&&count.prefix_hits===0,"uncached traffic");checks++}
 const {rows,...summary}=r;
 const {trace:traceRequested,...params}=opt;
 const ds=prefix?.snapshot();return {...summary,...count,...params,cut,covered,checks,quoteChecks,enclosureChecks,probes,knownHits,peakFrontier,peakCache,peakPerTerm,peakEdges:ds?.peakEdges??0,peakFrames:ds?.peakFrames??0,peakJobs:ds?.peakJobs??0,peakDemand:ds?.peakDemand??0,finishedNodes:ds?.finished??0,packedBytes:ds?.packedBytes??0,packedPeakSupport:ds?.packedPeakSupport??0,packedReady:ds?.packedReady??0,demandPeakBytes:ds?.demandPeakBytes??0,demandPeakMeta:ds?.demandPeakMeta??0,demandPeakWidth:ds?.demandPeakWidth??0,demandReadyTerms:ds?.demandReadyTerms??0,demandReadyJobs:ds?.demandReadyJobs??0,stateBytes:ds?.stateBytes??0,statePeakMeta:ds?.statePeakMeta??0,stateReady:ds?.stateReady??0,stateReadyTerms:ds?.stateReadyTerms??0,issuedMask,finalMask,query:rows.map(x=>[x.qi,x.paid,x.shots,x.visits,x.calls,+x.certified,x.box[0],x.box[1],x.final?.[0]??null,x.final?.[1]??null])}
}





const variants=[
 {name:"isolated",cacheMode:"none",branches:0,cacheCapacity:0,cacheFee:0,policy:"legacy"},
 {name:"packed-1024",packed:true,policy:"bounded",multiplier:1024},
 {name:"packed-64-free",packed:true,cacheFee:0,policy:"bounded",multiplier:64},
 {name:"demand-1-256",demand:true,batch:1,policy:"bounded",multiplier:256},
 {name:"demand-5-256",demand:true,batch:5,policy:"bounded",multiplier:256},
 {name:"demand-30-256",demand:true,batch:30,policy:"bounded",multiplier:256},
 {name:"demand-5-1024",demand:true,batch:5,policy:"bounded",multiplier:1024},
 {name:"demand-30-1024",demand:true,batch:30,policy:"bounded",multiplier:1024},
 {name:"demand-5-free",demand:true,batch:5,cacheFee:0,policy:"bounded",multiplier:256},
 {name:"demand-30-free",demand:true,batch:30,cacheFee:0,policy:"bounded",multiplier:256},
 {name:"state-64",state:true,policy:"bounded",multiplier:64},
 {name:"state-256",state:true,policy:"bounded",multiplier:256},
 {name:"state-1024",state:true,policy:"bounded",multiplier:1024},
 {name:"state-free",state:true,cacheFee:0,policy:"bounded",multiplier:256}
];
function arms(w){return variants.map(v=>({cacheMode:"shared",branches:4,cacheCapacity:1000000,cacheFee:1,multiplier:16,w,budget:32768,mode:"reserved",frontierFee:1,capacity:1000000,format:"f64",threshold:.5,setupFee:true,...v}))}
const metrics=["paid","shots","visits","rawVisits","traffic","cacheTraffic","planning","deferred","prefix_graphOps","prefix_hits","prefix_crossHits","prefix_demandCalls","prefix_demandDeferred","prefix_demandPlan","prefix_demandEval","prefix_demandEdges","prefix_demandGather","prefix_demandSetup","prefix_stateCalls","prefix_stateDeferred","prefix_stateLanes","prefix_stateReadLanes","prefix_stateSetup","packedReady","demandReadyTerms","demandReadyJobs","stateReady","stateReadyTerms","calls","certified","covered","issued","quoteChecks","enclosureChecks","checks"];
const maxima=["peakCache","packedBytes","packedPeakSupport","demandPeakBytes","demandPeakMeta","demandPeakWidth","stateBytes","statePeakMeta"];
function experiment(P,E,start,count,scenarioIds=[1],weights=[1,16,64]){
 const rows=[];let traceChecks=0;
 for(let root=start;root<start+count;root++)for(const sid of scenarioIds){
  const f=fixture(P,root,SCENARIOS58[sid]);
  for(const w of weights){
   const results=arms(w).map(opt=>{
    const x=run63(E,f,{...opt,trace:true});
    assert(!x.conflicts&&x.covered===x.issued&&x.certified===x.issued,"coverage or completion");
    let paid=0,reserve=6*4096*16;
    for(const t of x.trace){assert(t.costBefore===paid&&t.reserveBefore===reserve&&t.actual<=t.upper,"trace quote");paid+=t.actual;if(t.kind==="Q")reserve-=t.actual;assert(paid===t.paid&&paid+reserve<=opt.budget*16,"trace reserve");traceChecks+=2}
    assert(paid===x.paid,"trace total");traceChecks++;
    return {name:x.name,...Object.fromEntries([...metrics,...maxima].map(k=>[k,x[k]]))}
   });rows.push({root,sid,w,results});
  }
 }
 const aggregates=[];
 for(const sid of scenarioIds)for(const w of weights)for(const v of variants){const rr=rows.filter(r=>r.sid===sid&&r.w===w).map(r=>r.results.find(x=>x.name===v.name));aggregates.push({sid,w,name:v.name,...Object.fromEntries(metrics.map(k=>[k,rr.reduce((s,x)=>s+x[k],0)])),...Object.fromEntries(maxima.map(k=>[k,Math.max(...rr.map(x=>x[k]))]))})}
 return {schema:"ix63-online-v1",start,count,scenarioIds,weights,traceChecks,aggregates,rows}
}
function audit(P,E,oldE,oldO){
 let matched=0,checks=0,exact=0,steps=0;const witnesses=[];
 for(const root of [0,1]){const f=fixture(P,root,SCENARIOS58[1]);for(const w of [1,16,64])for(const opt of arms(w).slice(0,3)){const x=run63(E,f,opt),y=oldO.run62(oldE,f,opt);for(const k of ["paid","shots","visits","rawVisits","traffic","cacheTraffic","planning","calls","certified","covered"]){assert(x[k]===y[k],"parent mismatch "+k);matched++}}}
 for(const root of [0,1,2]){
  const f=fixture(P,root,SCENARIOS58[1]),g=f.c.gates,cut=g.length-1,labels=f.roster.terms.map(t=>t.p),truth=E.createPacked(g,f.n,cut,{threshold:.75,format:"i64"});
  assert(truth.advance(1000000000,1).ready,"reference table");checks++;
  const configs=[{batch:1},{batch:5},{batch:30},{batch:5,format:"i64"},{state:true}];
  for(const cfg of configs){
   const v=cfg.state?E.createState(g,f.n,labels):E.createDemand(g,f.n,labels,cfg);
   let spent=0,calls=0;
   for(let id=0;id<labels.length;id++){
    let r;
    for(let j=0;j<100000;j++){r=v.advance(id,257,1);spent+=r.spent;calls++;assert(r.spent<=257,"micro budget");steps++;if(r.done)break}
    assert(r.done&&BigInt(r.value)===truth.value(labels[id]),"exact reference equality "+root+"/"+id);exact++;
   }
   const s=v.snapshot();assert(spent===s.visits+s.graphOps+s.lookups&&s.requests===s.visits+s.hits,"forced ledger");checks++;
   assert((cfg.state?s.stateReadyTerms:s.demandReadyTerms)===labels.length,"all terms ready");checks++;
   witnesses.push({root,...cfg,spent,calls,visits:s.visits,ops:s.graphOps,plan:s.demandPlan,eval:s.demandEval,gathers:s.demandGather,peakBytes:s.demandPeakBytes??s.stateBytes,peakMeta:s.demandPeakMeta??s.statePeakMeta})
  }
 }
 // Fail closed on exact integer limits and owner/label mismatch.
 const bad=Array.from({length:23},()=>({p:1,c:3,s:4,d:5}));let rejected=false;try{E.createDemand(bad,1,[1])}catch(err){rejected=String(err).includes("integer range")}assert(rejected,"unsafe demand");checks++;
 const g=P.circuit(0).gates,d=E.createDemand(g,6,[1,2]);rejected=false;try{d.evaluate(g.length-1,2,0)}catch{rejected=true}assert(rejected,"owner mismatch");checks++;
 return {schema:"ix63-audit-v1",matched,checks,exact,steps,witnesses}
}
module.exports={run63,experiment,fixture,arms,audit};
if(require.main===module){const P=require("../ix56_quantum_observable_notebook/quantum"),E=require("./engine"),cmd=process.argv[2];console.log(JSON.stringify(cmd==="audit"?audit(P,E,require("../ix62_packed_tensor/engine"),require("../ix62_packed_tensor/online")):cmd==="matched"?experiment(P,E,48,12):cmd==="fresh"?experiment(P,E,60,12):experiment(P,E,0,6,[0,1,2])))}
