"use strict";
// IX64: shared batch publication in the inherited reserved controller.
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
function allocate(roster,gates,readClassical,readQuantum,quoteClassical,opt,batchAction){
 const {mode,w,budget}=opt,limit=budget*SHOT_UNIT,reserved=mode==="reserved",adaptive=reserved||mode==="adaptive",fixed=mode.startsWith("fixed-")?(mode==="fixed-full"?4096:Number(mode.slice(6))):0;
 assert(MODES.includes(mode)&&WEIGHTS.includes(w)&&Number.isSafeInteger(limit)&&limit>=0,"invalid arm");
 const boxes=roster.terms.map(()=>[-1,1]),n=roster.groups.map(()=>0),stage=roster.terms.map(()=>-1),done=roster.terms.map(()=>false),last=roster.terms.map(()=>.25),seen=roster.terms.map(()=>false),bounds=new Map(STAGES.map(c=>[c,visitBound(gates,c)]));
 let paid=0,shots=0,visits=0,planning=0,looks=0,calls=0,drops=0,peak=0,conflicts=0,retro=0,issued=0,certified=0,zeroGain=0,rejected=0,steps=0;
 const capCounts=Object.fromEntries(STAGES.map(c=>[c,0])),rows=[],trace=[];
 let batchTried=false,batchReport=null;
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
 function batchOffer(){
  if(batchTried||!batchAction)return null;
  const slack=reserved&&!initialFeasible?0:Math.max(0,limit-paid-(reserved?reserve():0));
  const ticket=batchAction.offer(Math.floor(slack/w));
  if(!ticket||!affordable(ticket.upper*w,"C"))return null;
  return ticket;
 }
 function batchBuy(ticket,qi){
  assert(!batchTried&&affordable(ticket.upper*w,"C"),"batch admission");
  batchTried=true;
  const costBefore=paid,reserveBefore=reserve(),out=batchAction.buy(ticket);
  assert(Number.isSafeInteger(out.spent)&&out.spent>=0&&out.spent<=ticket.upper,"batch upper");
  paid+=out.spent*w;visits+=out.spent;calls++;steps++;
  assert(out.intervals.length===0||out.intervals.length===boxes.length,"atomic batch publication");
  for(let id=0;id<out.intervals.length;id++){install(id,out.intervals[id]);done[id]=true;seen[id]=true}
  batchReport={...out,qi,published:out.intervals.length};
  if(opt.trace)trace.push({qi,kind:"B",upper:ticket.upper*w,actual:out.spent*w,costBefore,reserveBefore,paid,published:out.intervals.length,decision:out.decision,probe:out.probeSpent*w});
  assert(paid<=limit&&(!reserved||!initialFeasible||paid+reserve()<=limit),"batch budget invariant")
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
  if(qi===0&&opt.when==="upfront"){const t=batchOffer();if(t)batchBuy(t,qi)}
  let box=queryBox(q,boxes);
  while(!conflicts&&width(box)/2>EPS){
   const groups=[...new Set(q.map(x=>roster.terms[x.id].g))].sort((a,b)=>a-b),candidates=[];
   for(const g of groups){
    const next=LEVELS.find(x=>x>n[g]);if(next===undefined||next>target)continue;const cost=(next-n[g])*SHOT_UNIT;
    if(!affordable(cost,"Q",next-n[g])){rejected++;continue}
    const gain=q.filter(x=>roster.terms[x.id].g===g).reduce((s,x)=>{const b=width(boxes[x.id]),certain=Math.max(0,b-2*rad(next)-2e-12),proxy=.125*Math.min(b,2*rad(n[g]))*(1-rad(next)/Math.max(rad(n[g]),rad(next)));return s+Math.abs(x.w)*Math.max(certain,proxy)},0);
    candidates.push({kind:"Q",g,score:gain/cost,cost})
   }
   if(adaptive&&opt.classical!==false)for(const {id,w:coef} of q){
    if(done[id]||width(boxes[id])<=2e-12)continue;const cap=STAGES[stage[id]+1];if(!cap)continue;const ticket=getQuote(id,cap,qi),cost=ticket.work*w;if(!affordable(cost,"C")){rejected++;continue}
    const fraction=stage[id]<0?.5:Math.max(.0625,Math.min(.75,1.5*last[id]));candidates.push({kind:"C",id,cap,ticket,score:cost?Math.abs(coef)*width(boxes[id])*fraction/cost:Infinity,cost})
   }
   if(opt.when==="dynamic"){
    const ticket=batchOffer();
    if(ticket){
     const current=new Map(q.map(x=>[x.id,Math.abs(x.w)])),future=new Map();
     for(let j=qi+1;j<roster.queries.length;j++)for(const x of roster.queries[j])if(!current.has(x.id))future.set(x.id,Math.max(future.get(x.id)||0,Math.abs(x.w)));
     const gain=ids=>[...ids].reduce((s,[id,coef])=>s+coef*Math.max(0,width(boxes[id])-opt.noiseWidth-2e-12),0);
     const cost=ticket.upper*w,score=(gain(current)+(opt.discount??.25)*gain(future))/Math.max(cost,1);
     candidates.push({kind:"B",id:-1,ticket,cost,score});
    }
   }
   for(let j=candidates.length-1;j>=0;j--){const a=candidates[j];if(!affordable(a.cost,a.kind==="Q"?"Q":"C",a.kind==="Q"?a.cost/SHOT_UNIT:0))candidates.splice(j,1)}
   if(!candidates.length)break;
   candidates.sort((a,b)=>b.score-a.score||a.cost-b.cost||((a.kind==="Q"?0:1)-(b.kind==="Q"?0:1))||(a.id??a.g)-(b.id??b.g));
   const choice=candidates[0];if(choice.kind==="B")batchBuy(choice.ticket,qi);else if(choice.kind==="C")classical(choice.id,choice.cap,qi,choice.ticket);else quantum(choice.g,qi);box=queryBox(q,boxes)
  }
  const ok=!conflicts&&width(box)/2<=EPS;issued++;certified+=+ok;
  rows.push({qi,box,certified:ok,paid:paid-startPaid,shots:shots-startShots,visits:visits-startVisits,calls:calls-startCalls,looks:looks-startLooks,totalPaid:paid});
 }
 let finalCertified=0;if(!conflicts)for(const row of rows){row.final=queryBox(roster.queries[row.qi],boxes);assert(width(row.final)<=width(row.box)+1e-10,"retro widening");retro+=+(width(row.final)<width(row.box)-1e-10);finalCertified+=+(width(row.final)/2<=EPS)}
 assert(paid===shots*SHOT_UNIT+w*visits,"cost reconciliation");assert(!reserved||!initialFeasible||conflicts||certified===issued,"reserved completion");
 return {mode,w,budget,initialFeasible,paid,shots,visits,planning,batchReport,looks,calls,drops,peak,conflicts,issued,certified,finalCertified,retro,zeroGain,rejected,steps,capCounts,n,rows,...(opt.trace?{trace}:{})};
}

function fixture(P,root,s){
 const roster=P.workload(),c=P.circuit(root),st=P.statevector(c.gates),n=roster.bases[0].length,truth=roster.terms.map(t=>(1-s.noise/100)*expectation(st,t.p,n)),pp=roster.bases.map(b=>probs(st,b,s.noise/100,n)),cache=new Map();let checks=0;
 const classical=(id,cap)=>{const key=id+":"+cap;if(!cache.has(key)){const out=P.certificate(c.gates,roster.terms[id].p,cap,s.lo,s.hi,n);assert(out.interval[0]-1e-10<=truth[id]&&truth[id]<=out.interval[1]+1e-10&&out.visits<=visitBound(c.gates,cap),"parent truth/quote");checks+=2;cache.set(key,out)}return cache.get(key)};
 const measurement=()=>{const streams=pp.map((p,g)=>stream(p,seedFor(561337,root,s.id,g,0),g,roster));return (g,next)=>streams[g](next)};
 return {roster,c,n,truth,classical,measurement,s,get checks(){return checks}}
}


const variants=[
 {name:"isolated"},
 {name:"parent-state-1024",parent:"state-1024"},
 {name:"parent-packed-1024",parent:"packed-1024"},
 {name:"shots-only",classical:false},
 {name:"state-upfront",policy:"state",when:"upfront"},
 {name:"state-dynamic-0",policy:"state",when:"dynamic",discount:0},
 {name:"state-dynamic-25",policy:"state",when:"dynamic",discount:.25},
 {name:"state-dynamic-100",policy:"state",when:"dynamic",discount:1},
 {name:"demand-upfront",policy:"demand",when:"upfront"},
 {name:"select-gated-25",policy:"select",when:"dynamic",fraction:.25,minN:8,discount:.25},
 {name:"select-probe-25",policy:"select",when:"dynamic",fraction:.25,minN:1,discount:.25},
 {name:"select-probe-50",policy:"select",when:"dynamic",fraction:.5,minN:1,discount:.25},
];
function arms(w){return variants.map(v=>({w,budget:32768,mode:"reserved",fee:1,classical:true,...v}))}
function run64(E,B,f,opt){
 const g=f.c.gates,labels=f.roster.terms.map(x=>x.p),D=g.reduce((s,x)=>s*BigInt(x.d),1n),engines=new Map();
 let rawVisits=0,frontier=0,quoteChecks=0,enclosureChecks=0;
 const create=id=>E.engine(g,labels[id],f.n,f.s.lo,f.s.hi,{});
 const quote=(id,cap)=>(engines.get(id)||create(id)).quote(cap,1,0,0);
 const buy=(id,cap,ticket)=>{
  if(!engines.has(id))engines.set(id,create(id));
  const v=engines.get(id).sweep(cap,1,0,ticket);
  assert(v.work<=ticket.work&&v.work===v.visits+v.traffic,"isolated ledger");quoteChecks++;
  assert(v.interval[0]-1e-10<=f.truth[id]&&f.truth[id]<=v.interval[1]+1e-10,"isolated enclosure");enclosureChecks++;
  rawVisits+=v.visits;frontier+=v.traffic;return {...v,visits:v.work}
 };
 const action=opt.policy?{offer:slack=>B.offer(g,f.n,labels.length,slack,opt),buy:ticket=>{
  const out=B.buy(E,g,f.n,labels,ticket,opt),intervals=out.values.map(x=>B.interval(BigInt(x),D,f.s.lo,f.s.hi));
  assert(out.spent===out.visits+opt.fee*out.traffic,"batch receipt");
  for(let id=0;id<intervals.length;id++){const a=intervals[id];assert(a[0]-1e-10<=f.truth[id]&&f.truth[id]<=a[1]+1e-10,"batch truth");enclosureChecks++}
  quoteChecks++;return {...out,intervals}
 }}:null;
 const r=allocate(f.roster,g,buy,f.measurement(),quote,{...opt,noiseWidth:(f.s.hi-f.s.lo)/100},action),br=r.batchReport;
 let covered=0,checks=0,sum=0,issuedMask=0,finalMask=0;
 for(const x of r.rows){const t=truthQuery(f.roster.queries[x.qi],f.truth);covered+=+(x.box[0]-1e-10<=t&&t<=x.box[1]+1e-10);
  assert(!x.certified||width(x.box)/2<=EPS,"precision");assert(!x.final||x.final[0]>=x.box[0]-1e-10&&x.final[1]<=x.box[1]+1e-10,"nested query");
  sum+=x.paid;assert(sum===x.totalPaid&&sum<=opt.budget*SHOT_UNIT,"query ledger");checks+=3;if(x.certified)issuedMask|=1<<x.qi;if(x.final&&width(x.final)/2<=EPS)finalMask|=1<<x.qi;
 }
 assert(r.visits===rawVisits+frontier+(br?.spent??0)&&r.paid===r.shots*SHOT_UNIT+opt.w*r.visits&&r.paid===sum,"full ledger");checks++;
 if(br){assert(br.published===0||br.published===labels.length,"whole publication");checks++}
 const {rows,batchReport,...rest}=r;
 const batch=br?{...br,values:undefined,intervals:undefined}:null;
 return {...rest,name:opt.name,rawVisits:rawVisits+(br?.visits??0),traffic:frontier,cacheTraffic:br?.traffic??0,covered,checks,quoteChecks,enclosureChecks,issuedMask,finalMask,batch,query:rows.map(x=>[x.qi,x.paid,x.shots,x.visits,x.calls,+x.certified,x.box[0],x.box[1],x.final?.[0]??null,x.final?.[1]??null])};
}
const metrics=["paid","shots","visits","rawVisits","traffic","cacheTraffic","planning","calls","certified","covered","issued","quoteChecks","enclosureChecks","checks","batchSpent","probeSpent","published","stateBuys","demandBuys","deferredBuys","batchBuys","batchQiSum"];
function experiment(P,E,B,O,start,count,scenarioIds=[1],weights=[1,16,64]){
 const rows=[];let traceChecks=0;
 for(let root=start;root<start+count;root++)for(const sid of scenarioIds){
  const f=fixture(P,root,SCENARIOS58[sid]);
  for(const w of weights){
   const results=arms(w).map(opt=>{
    const x=opt.parent?O.run63(E,f,{...O.arms(w).find(a=>a.name===opt.parent),trace:true}):run64(E,B,f,{...opt,trace:true});
    assert(!x.conflicts&&x.covered===x.issued&&x.certified===x.issued,"coverage or completion");
    let paid=0,reserve=6*4096*16;
    for(const t of x.trace){assert(t.costBefore===paid&&t.reserveBefore===reserve&&t.actual<=t.upper,"trace quote");paid+=t.actual;if(t.kind==="Q")reserve-=t.actual;assert(paid===t.paid&&paid+reserve<=opt.budget*16,"trace reserve");traceChecks+=2}
    assert(paid===x.paid,"trace total");traceChecks++;
    const br=x.batch;
    const z={...x,batchSpent:br?.spent??0,probeSpent:br?.probeSpent??0,published:br?.published??0,stateBuys:+(br?.decision==="state"),demandBuys:+(br?.decision==="demand"),deferredBuys:+(br?.decision==="deferred"),batchBuys:+!!br,batchQiSum:br?.qi??0};
    return {name:opt.name,...Object.fromEntries(metrics.map(k=>[k,z[k]])),batch:br??null}
   });rows.push({root,sid,w,results});
  }
 }
 const aggregates=[];
 for(const sid of scenarioIds)for(const w of weights)for(const v of variants){const rr=rows.filter(r=>r.sid===sid&&r.w===w).map(r=>r.results.find(x=>x.name===v.name));aggregates.push({sid,w,name:v.name,...Object.fromEntries(metrics.map(k=>[k,rr.reduce((s,x)=>s+x[k],0)])),peakBatchBytes:Math.max(...rr.map(x=>x.batch?.peakBytes??0)),peakBatchMeta:Math.max(...rr.map(x=>x.batch?.peakMeta??0))})}
 return {schema:"ix64-online-v1",start,count,scenarioIds,weights,traceChecks,aggregates,rows}
}
function audit(P,E,B,O){
 let matched=0,exact=0,checks=0;const rows=[];
 for(const root of [0,1,2]){
  const f=fixture(P,root,SCENARIOS58[1]),g=f.c.gates,labels=f.roster.terms.map(t=>t.p),D=g.reduce((s,x)=>s*BigInt(x.d),1n);
  for(const w of [1,16,64]){
   const x=run64(E,B,f,arms(w)[0]),y=O.run63(E,f,O.arms(w).find(a=>a.name==="isolated"));
   for(const k of ["paid","shots","visits","rawVisits","traffic","cacheTraffic","planning","calls","certified","covered"]){assert(x[k]===y[k],"parent mismatch "+k);matched++}
  }
  const ref=E.createPacked(g,6,g.length-1,{threshold:.75,format:"i64"});assert(ref.advance(1e9,1).ready,"reference");checks++;
  for(const fee of [0,1,4]){
   for(const opt of [{policy:"state",fee},{policy:"demand",fee},{policy:"select",fee,fraction:.25,minN:1}]){
    const ticket=B.offer(g,6,labels.length,24000000,opt),v=B.buy(E,g,6,labels,ticket,opt);
    assert(v.values.length===labels.length&&v.spent<=ticket.upper,"batch completion");checks++;
    for(let id=0;id<labels.length;id++){assert(BigInt(v.values[id])===ref.value(labels[id]),"exact batch reference");exact++;
     const a=B.interval(BigInt(v.values[id]),D,8,8),b=P.certificate(g,labels[id],4096,8,8,6).interval;assert(a[0]===b[0]&&a[1]===b[1],"outward interval");checks++}
    rows.push({root,fee,policy:opt.policy,decision:v.decision,spent:v.spent,probe:v.probeSpent,upper:v.upper})
   }
   const st=B.stateQuote(g,6,labels.length,fee),opt={policy:"select",fee,fraction:.25,minN:1},t=B.offer(g,6,labels.length,st,opt);
   assert(t.upper===st&&t.probeCap===0&&B.offer(g,6,labels.length,st-1,opt)===null,"exact reserve boundary");checks++;
   const v=B.buy(E,g,6,labels,t,opt);assert(v.spent===st&&v.decision==="state","boundary state");checks++;
  }
 }
 const g=P.circuit(2,6).gates,labels=P.workload().terms.map(t=>t.p);
 const v=B.buy(E,g,6,labels,B.offer(g,6,labels.length,17,{policy:"demand"}),{policy:"demand"});
 assert(v.decision==="deferred"&&v.values.length===0&&v.spent<=17,"partial batch unavailable");checks++;
 return {schema:"ix64-audit-v1",matched,exact,checks,rows}
}
module.exports={run64,experiment,audit,arms,fixture};
if(require.main===module){const P=require("../ix56_quantum_observable_notebook/quantum"),E=require("../ix63_demand_tensor/engine"),B=require("./batch"),O=require("../ix63_demand_tensor/online"),cmd=process.argv[2];console.log(JSON.stringify(cmd==="audit"?audit(P,E,B,O):cmd==="matched"?experiment(P,E,B,O,60,12):cmd==="fresh"?experiment(P,E,B,O,72,12):experiment(P,E,B,O,0,6,[0,1,2])))}
