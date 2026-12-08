"use strict";
// IX57: CPU simulation, charged work and finite quantum fallback reserve.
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

function run(roster,gates,readClassical,readQuantum,opt){
 const {mode,w,budget}=opt,limit=budget*SHOT_UNIT,reserved=mode==="reserved",adaptive=reserved||mode==="adaptive",fixed=mode.startsWith("fixed-")?(mode==="fixed-full"?4096:Number(mode.slice(6))):0;
 assert(MODES.includes(mode)&&WEIGHTS.includes(w)&&Number.isSafeInteger(limit)&&limit>=0,"invalid arm");
 const boxes=roster.terms.map(()=>[-1,1]),n=roster.groups.map(()=>0),stage=roster.terms.map(()=>-1),done=roster.terms.map(()=>false),last=roster.terms.map(()=>.25),seen=roster.terms.map(()=>false),bounds=new Map(STAGES.map(c=>[c,visitBound(gates,c)]));
 let paid=0,shots=0,visits=0,looks=0,calls=0,drops=0,peak=0,conflicts=0,retro=0,issued=0,certified=0,zeroGain=0,rejected=0,steps=0;
 const capCounts=Object.fromEntries(STAGES.map(c=>[c,0])),rows=[],trace=[];
 const reserve=()=>n.reduce((s,x)=>s+Math.max(0,target-x)*SHOT_UNIT,0),initialFeasible=limit>=reserve();
 const affordable=(price,kind,delta=0)=>paid+price<=limit&&(!reserved||kind==="Q"&&(!initialFeasible||paid+price+reserve()-delta*SHOT_UNIT<=limit)||kind==="C"&&initialFeasible&&paid+price+reserve()<=limit);
 const install=(id,b)=>{assert(Array.isArray(b)&&b.length===2&&b.every(Number.isFinite)&&b[0]<=b[1],"bad interval");const v=intersect(boxes[id],b);if(!v){conflicts++;return false}boxes[id]=v;return true};
 function classical(id,cap,qi){
  const upper=bounds.get(cap)*w;assert(affordable(upper,"C"),"unaffordable classical");
  const before=width(boxes[id]),costBefore=paid,reserveBefore=reserve(),out=readClassical(id,cap);
  assert(Number.isSafeInteger(out.visits)&&out.visits>=0&&out.visits<=bounds.get(cap),"classical quote violated");
  calls++;capCounts[cap]++;visits+=out.visits;paid+=out.visits*w;drops+=out.dropped;peak=Math.max(peak,out.peak);seen[id]=true;stage[id]=STAGES.indexOf(cap);done[id]=out.exactIdeal||stage[id]===STAGES.length-1;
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
  if(fixed&&!conflicts)for(const {id} of q)if(!seen[id]){if(affordable(bounds.get(fixed)*w,"C"))classical(id,fixed,qi);else rejected++;if(conflicts)break}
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
    if(done[id]||width(boxes[id])<=2e-12)continue;const cap=STAGES[stage[id]+1];if(!cap)continue;const cost=bounds.get(cap)*w;if(!affordable(cost,"C")){rejected++;continue}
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

function makeFixture(P,root,scenario){
 const roster=P.workload(),c=P.circuit(root),st=P.statevector(c.gates),n=roster.bases[0].length,truth=roster.terms.map(t=>(1-scenario.noise/100)*expectation(st,t.p,n)),pp=roster.bases.map(b=>probs(st,b,scenario.noise/100,n)),cache=new Map();let enclosureChecks=0;
 const provide=(id,cap)=>{const key=id+":"+cap;if(!cache.has(key)){const v=P.certificate(c.gates,roster.terms[id].p,cap,scenario.lo,scenario.hi,n);assert(v.interval[0]-1e-10<=truth[id]&&truth[id]<=v.interval[1]+1e-10,"deterministic enclosure");assert(v.visits<=visitBound(c.gates,cap),"visit bound");cache.set(key,v);enclosureChecks+=2}return cache.get(key)};
 const measure=()=>{const s=pp.map((p,g)=>stream(p,seedFor(561337,root,scenario.id,g,0),g,roster));return (g,next)=>s[g](next)};return {roster,c,truth,provide,measure,get checks(){return enclosureChecks}};
}

function score(f,opt){
 const r=run(f.roster,f.c.gates,f.provide,f.measure(),opt),truth=f.truth;
 let covered=0,finalCovered=0,accurate=0,checks=0,issuedCertifiedCovered=0,meanWidth=0;
 const ok=(x,m)=>{assert(x,m);checks++};let sum=0,shots=0,visits=0,calls=0,looks=0;
 for(const row of r.rows){const t=truthQuery(f.roster.queries[row.qi],truth),b=row.box,inside=b[0]-1e-10<=t&&t<=b[1]+1e-10;
  covered+=+inside;issuedCertifiedCovered+=+(row.certified&&inside);accurate+=+(Math.abs((b[0]+b[1])/2-t)<=EPS+1e-10);meanWidth+=width(b)/2;
  if(row.final){finalCovered+=+(row.final[0]-1e-10<=t&&t<=row.final[1]+1e-10);ok(row.final[0]>=b[0]-1e-10&&row.final[1]<=b[1]+1e-10,"retrospective containment")}
  sum+=row.paid;shots+=row.shots;visits+=row.visits;calls+=row.calls;looks+=row.looks;ok(sum===row.totalPaid&&sum<=opt.budget*SHOT_UNIT,"prefix combined budget");ok(row.paid===row.shots*SHOT_UNIT+row.visits*opt.w,"query charge");ok(!row.certified||width(b)/2<=EPS,"precision gate")
 }
 ok(sum===r.paid&&shots===r.shots&&visits===r.visits&&calls===r.calls&&looks===r.looks,"sum ledger");ok(r.shots===r.n.reduce((s,x)=>s+x,0)&&r.n.every(n=>n===0||LEVELS.includes(n)),"registered looks");
 if(r.trace){let paid=0,remain=f.roster.groups.length*target*SHOT_UNIT;const ids=new Map(),ns=f.roster.groups.map(()=>0);for(const t of r.trace){ok(t.costBefore===paid&&t.reserveBefore===remain,"trace ledger");if(t.kind==="C"){ok(t.upper===visitBound(f.c.gates,t.cap)*opt.w&&t.actual===t.visits*opt.w&&t.actual<=t.upper,"trace classical charge");ok(!ids.has(t.id)||ids.get(t.id)<t.cap,"no duplicate refinement");ids.set(t.id,t.cap)}else{ok(t.next===LEVELS.find(x=>x>ns[t.g])&&t.actual===(t.next-ns[t.g])*SHOT_UNIT,"trace shot charge");remain-=t.actual;ns[t.g]=t.next}paid+=t.actual;ok(paid===t.paid&&paid<=opt.budget*SHOT_UNIT,"trace prefix cost");if(opt.mode==="reserved"&&r.initialFeasible)ok(paid+remain<=opt.budget*SHOT_UNIT,"trace reservation")}ok(paid===r.paid,"trace terminal cost")}
 return {...r,covered,finalCovered,accurate,issuedCertifiedCovered,meanWidth:meanWidth/r.issued,checks}
}

function audit(P){
 assert(target===4096&&rad(target)+1e-12<=EPS&&rad(2048)>EPS,"fallback target");let checks=3,fixtures=0,certChecks=0,reservedRuns=0,causal=0;
 const roster=P.workload();assert(roster.queries.length*roster.terms.length*8===CONF_EVENTS,"confidence roster");checks++;
 let invoked=0;const r=run(roster,P.circuit(0).gates,()=>{invoked++;throw Error("unexpected classical")},()=>{throw Error("unexpected quantum")},{mode:"fixed-full",w:64,budget:0});assert(invoked===0&&r.paid===0&&r.certified===0,"unaffordable action");checks++;
 for(const root of [0,1,2,18,19,20]){const f=makeFixture(P,root,SCENARIOS[root%3]);fixtures++;for(const mode of MODES)for(const w of [1,64])for(const budget of BUDGETS){const opt={mode,w,budget,trace:true},v=score(f,opt);checks+=v.checks;assert(v.covered===v.issued&&v.conflicts===0,"audit sample containment");checks++;if(mode==="reserved"&&v.initialFeasible){assert(v.certified===v.issued,"reserve success");checks++;reservedRuns++}
  const cut=5,short={...f.roster,queries:f.roster.queries.slice(0,cut)},q=run(short,f.c.gates,f.provide,f.measure(),opt);
  assert(JSON.stringify(q.rows)===JSON.stringify(v.rows.slice(0,cut).map(({final,...x})=>({...x,final:q.rows[x.qi].final}))),"causal issued prefix");assert(JSON.stringify(q.trace)===JSON.stringify(v.trace.filter(t=>t.qi<cut)),"causal action prefix");causal+=2
 }certChecks+=f.checks}
 return {schema:"ix57-adaptive-audit-v1",checks,certChecks,fixtures,reservedRuns,causal,confidenceEvents:CONF_EVENTS,target,globalFallbackShots:roster.groups.length*target};
}

function experiment(P,start,count){
 const rows=[];let enclosureChecks=0,scoreChecks=0;
 for(let root=start;root<start+count;root++)for(const s of SCENARIOS){const f=makeFixture(P,root,s),results=[];for(const budget of BUDGETS)for(const w of WEIGHTS)for(const mode of MODES){const v=score(f,{mode,w,budget});scoreChecks+=v.checks;const {rows:rr,...summary}=v;results.push({...summary,q:rr.map(x=>[x.qi,x.box[0],x.box[1],+x.certified,x.paid,x.shots,x.visits,x.calls,x.looks,x.final?.[0]??null,x.final?.[1]??null])})}enclosureChecks+=f.checks;rows.push({root,kind:f.c.kind,scenario:s.name,gates:f.c.gates.length,truth:f.truth,results})}
 const aggregates=[],keys=["paid","shots","visits","looks","calls","conflicts","issued","certified","finalCertified","retro","zeroGain","rejected","covered","finalCovered","issuedCertifiedCovered","accurate"];
 for(const s of SCENARIOS)for(const budget of BUDGETS)for(const w of WEIGHTS)for(const mode of MODES){const rr=rows.filter(x=>x.scenario===s.name).map(x=>x.results.find(a=>a.mode===mode&&a.budget===budget&&a.w===w)),totals=Object.fromEntries(keys.map(k=>[k,rr.reduce((s,x)=>s+x[k],0)]));aggregates.push({scenario:s.name,budget,w,mode,...totals,allCertifiedRoots:rr.filter(x=>x.certified===x.issued).length,allCoveredRoots:rr.filter(x=>x.covered===x.issued).length,meanWidth:rr.reduce((s,x)=>s+x.meanWidth,0)/count,capCounts:Object.fromEntries(STAGES.map(c=>[c,rr.reduce((s,x)=>s+x.capCounts[c],0)]))})}
 return {schema:"ix57-adaptive-replay-v1",start,count,scenarios:SCENARIOS,weights:WEIGHTS,budgets:BUDGETS,modes:MODES,stages:STAGES,shotUnit:SHOT_UNIT,target,confidenceEvents:CONF_EVENTS,eps:EPS,alpha:ALPHA,enclosureChecks,scoreChecks,aggregates,rows};
}

function split(v){const {rows,...summary}=v;return {summary,shards:Array.from({length:Math.ceil(v.count/3)},(_,i)=>({schema:"ix57-query-shard-v1",start:v.start+i*3,rows:rows.filter(x=>x.root>=v.start+i*3&&x.root<v.start+(i+1)*3)}))}}
module.exports={run,score,audit,experiment,visitBound,split};
if(require.main===module){const P=require("../ix56_quantum_observable_notebook/quantum");const cmd=process.argv[2];if(cmd==="historical"||cmd==="fresh"){const v=split(experiment(P,cmd==="historical"?0:18,18));if(process.argv[3]==="write"){const fs=require("fs"),path=require("path"),out=process.argv[4];assert(out,"output dir required");fs.mkdirSync(out,{recursive:true});const write=(name,obj)=>fs.writeFileSync(path.join(out,name),JSON.stringify(obj)+"\n");write(cmd+"-summary.json",v.summary);v.shards.forEach((x,i)=>write(cmd+"-"+i+".json",x))}else console.log(JSON.stringify(v.summary))}else console.log(JSON.stringify(audit(P)))}
