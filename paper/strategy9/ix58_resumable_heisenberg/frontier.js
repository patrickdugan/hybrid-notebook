"use strict";
// IX58: resumable certified Pauli frontier; IX57 allocator copied with dynamic quote hook.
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

function abs(x){return x<0n?-x:x}

function product(p,q,n){let r=0,ph=0;for(let j=0;j<n;j++){const a=(p>>>(2*j))&3,b=(q>>>(2*j))&3;let c;if(!a)c=b;else if(!b)c=a;else if(a===b)c=0;else{c=6-a-b;ph+=(a===1&&b===2||a===2&&b===3||a===3&&b===1)?1:3}r|=c<<(2*j)}return [r,ph&3]}

function zOnly(p,n){for(let j=0;j<n;j++){const a=(p>>>(2*j))&3;if(a===1||a===2)return false}return true}

function floorDiv(a,b){const q=a/b;return a<0n&&a%b!==0n?q-1n:q}

function noisyBox(center,err,den,lo,hi){const l=center-err< -den?-den:center-err,h=center+err>den?den:center+err;assert(l<=h,"empty ideal enclosure");const a=BigInt(100-hi),b=BigInt(100-lo),v=[l*a,l*b,h*a,h*b],min=v.reduce((x,y)=>x<y?x:y),max=v.reduce((x,y)=>x>y?x:y),unit=1n<<40n,D=den*100n;return [Number(floorDiv(min*unit,D))/Number(unit),Number(-floorDiv(-max*unit,D))/Number(unit)]}

function add(map,p,v){if(!v)return;const x=(map.get(p)||0n)+v;if(x)map.set(p,x);else map.delete(p)}

function newEngine(gates,p,n,noiseLo,noiseHi,capacity=1000000){
 assert(gates.length>0&&n>=1&&n<=15&&Number.isSafeInteger(capacity)&&capacity>=0&&p>0&&p<4**n&&Number.isInteger(noiseLo)&&Number.isInteger(noiseHi)&&0<=noiseLo&&noiseLo<=noiseHi&&noiseHi<=100,"bad engine contract");
 for(const g of gates)assert(Number.isInteger(g.c)&&Number.isInteger(g.s)&&Number.isInteger(g.d)&&g.d>0&&g.c*g.c+g.s*g.s===g.d*g.d,"nonunitary rotation");
 const D=gates.reduce((s,g)=>s*BigInt(g.d),1n),pending=gates.map(()=>new Map());
 let started=false,center=0n,lost=0n,count=0,previousCap=0,last=[-1,1];
 function quote(cap,fee){
  assert(Number.isSafeInteger(cap)&&cap>previousCap&&Number.isSafeInteger(fee)&&fee>=0,"bad quote");
  let carry=started?0:1,visits=0,traffic=0;
  for(let i=gates.length-1;i>=0;i--){const old=pending[i].size,k=Math.min(cap,carry+old);visits+=k;traffic+=2*old+2*Math.max(0,carry+old-k);carry=Math.min(4**n,k*(gates[i].c&&gates[i].s?2:1))}
  const work=visits+fee*traffic;assert(Number.isSafeInteger(work),"quote overflow");return {visits,traffic,work}
 }
 function sweep(cap,fee){
  const q=quote(cap,fee);let carry=new Map(started?[]:[[p,D]]);started=true;previousCap=cap;
  let visits=0,reads=0,clears=0,writes=0,lostTerms=0,leaf=0,peak=0,peakRecords=count,peakActive=carry.size;
  for(let i=gates.length-1;i>=0;i--){
   const old=pending[i];reads+=old.size;clears+=old.size;count-=old.size;for(const [k,v] of old)add(carry,k,v);old.clear();peakActive=Math.max(peakActive,carry.size);
   const sorted=[...carry].sort((a,b)=>abs(a[1])>abs(b[1])?-1:abs(a[1])<abs(b[1])?1:a[0]-b[0]),selected=sorted.slice(0,cap);peak=Math.max(peak,selected.length);
   for(const [k,v] of sorted.slice(cap)){if(count<capacity){old.set(k,v);count++;writes++;peakRecords=Math.max(peakRecords,count)}else{lost+=abs(v);lostTerms++}}
   const g=gates[i],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s),next=new Map();
   for(const [k,v] of selected){visits++;const [pq,ph]=product(g.p,k,n);if(ph%2===0)add(next,k,v);else{assert(v%d===0n,"scale divisibility");const a=v/d;add(next,k,a*c);add(next,pq,a*s*(ph===1?-1n:1n))}}
   carry=next;peakActive=Math.max(peakActive,carry.size)
  }
  for(const [k,v] of carry){leaf++;if(zOnly(k,n))center+=v}
  let mass=lost,actualCount=0;for(const m of pending){actualCount+=m.size;for(const v of m.values())mass+=abs(v)}
  const normReads=actualCount,traffic=reads+clears+writes+normReads,raw=noisyBox(center,mass,D,noiseLo,noiseHi),interval=[Math.max(last[0],raw[0]),Math.min(last[1],raw[1])],work=visits+fee*traffic;
  assert(interval[0]<=interval[1]&&actualCount===count&&count<=capacity&&normReads===writes&&visits<=q.visits&&traffic<=q.traffic&&work<=q.work,"frontier invariant");last=interval;
  return {interval,raw,visits,traffic,work,reads:reads+normReads,clears,writes,lostTerms,leaf,peak,peakActive,peakRecords,records:count,exactIdeal:mass===0n,exhausted:count===0,dropped:writes+lostTerms,center:String(center),residual:String(mass),lost:String(lost),den:String(D)}
 }
 return {quote:(cap,fee)=>quote(cap,fee).work,sweep,get records(){return count}}
}

function fixture(P,root,s){
 const roster=P.workload(),c=P.circuit(root),st=P.statevector(c.gates),n=roster.bases[0].length,truth=roster.terms.map(t=>(1-s.noise/100)*expectation(st,t.p,n)),pp=roster.bases.map(b=>probs(st,b,s.noise/100,n)),cache=new Map();let checks=0;
 const classical=(id,cap)=>{const key=id+":"+cap;if(!cache.has(key)){const out=P.certificate(c.gates,roster.terms[id].p,cap,s.lo,s.hi,n);assert(out.interval[0]-1e-10<=truth[id]&&truth[id]<=out.interval[1]+1e-10&&out.visits<=visitBound(c.gates,cap),"parent truth/quote");checks+=2;cache.set(key,out)}return cache.get(key)};
 const measurement=()=>{const streams=pp.map((p,g)=>stream(p,seedFor(561337,root,s.id,g,0),g,roster));return (g,next)=>streams[g](next)};
 return {roster,c,n,truth,classical,measurement,s,get checks(){return checks}}
}

function runArm(f,opt,parentRun){
 const {method,fee=0,capacity=1000000}=opt,engines=new Map(),counts={rawVisits:0,traffic:0,reads:0,clears:0,writes:0,lostTerms:0,leaf:0,peakRecordCount:0,peakActive:0,peakPerTerm:0,quoteChecks:0,enclosureChecks:0};const parent=method==="recompute";let retained=0;
 const create=id=>newEngine(f.c.gates,f.roster.terms[id].p,f.n,f.s.lo,f.s.hi,capacity);
 const quote=(id,cap)=>parent?visitBound(f.c.gates,cap):(engines.get(id)||create(id)).quote(cap,fee);
 const buy=(id,cap)=>{
  const bound=quote(id,cap);if(parent){const v=f.classical(id,cap);counts.rawVisits+=v.visits;return v}
  if(!engines.has(id))engines.set(id,create(id));const e=engines.get(id),old=e.records,v=e.sweep(cap,fee);counts.rawVisits+=v.visits;for(const k of ["traffic","reads","clears","writes","lostTerms","leaf"])counts[k]+=v[k];
  counts.peakRecordCount=Math.max(counts.peakRecordCount,retained-old+v.peakRecords);retained+=v.records-old;counts.peakPerTerm=Math.max(counts.peakPerTerm,v.peakRecords);counts.peakActive=Math.max(counts.peakActive,v.peakActive);
  assert(v.work<=bound&&v.work===v.visits+fee*v.traffic,"charged work");counts.quoteChecks++;assert(v.interval[0]-1e-10<=f.truth[id]&&f.truth[id]<=v.interval[1]+1e-10,"resumed enclosure");counts.enclosureChecks++;
  return {...v,visits:v.work}
 };
 const r=allocate(f.roster,f.c.gates,buy,f.measurement(),quote,opt);let covered=0,checks=0,issuedMask=0,finalMask=0,sum=0;
 for(const x of r.rows){const t=truthQuery(f.roster.queries[x.qi],f.truth);covered+=+(x.box[0]-1e-10<=t&&t<=x.box[1]+1e-10);if(x.certified)issuedMask|=1<<x.qi;if(x.final&&width(x.final)/2<=EPS)finalMask|=1<<x.qi;assert(!x.certified||width(x.box)/2<=EPS,"precision");assert(!x.final||x.final[0]>=x.box[0]-1e-10&&x.final[1]<=x.box[1]+1e-10,"nested query");sum+=x.paid;assert(sum===x.totalPaid&&sum<=opt.budget*SHOT_UNIT,"prefix charge");checks+=3}
 assert(r.visits===counts.rawVisits+fee*counts.traffic&&r.paid===r.shots*SHOT_UNIT+opt.w*r.visits&&r.paid===sum,"terminal charge");checks+=3;
 let parentChecks=0;if(parent&&parentRun){const old=parentRun(f.roster,f.c.gates,f.classical,f.measurement(),opt);for(const k of ["paid","shots","visits","looks","calls","drops","peak","conflicts","certified","finalCertified","zeroGain","rejected","steps"]){assert(r[k]===old[k],"parent "+k);parentChecks++}assert(JSON.stringify(r.rows)===JSON.stringify(old.rows),"parent query rows");parentChecks++}
 const {rows,...summary}=r;return {...summary,...counts,method,fee,capacity,covered,checks,parentChecks,issuedMask,finalMask,query:rows.map(x=>[x.qi,x.paid,x.shots,x.visits,x.calls,+x.certified,x.box[0],x.box[1],x.final?.[0]??null,x.final?.[1]??null])}
}

function ladder(P,start,count){
 const rows=[];let checks=0;const roster=P.workload();
 for(let root=start;root<start+count;root++){
  const c=P.circuit(root),st=P.statevector(c.gates),truth=roster.terms.map(t=>.92*expectation(st,t.p,6));
  for(let id=0;id<roster.terms.length;id++){
   const p=roster.terms[id].p,base=[],variants=[];let prior=[-1,1],vsum=0;
   for(const cap of CAPS){const a=P.certificate(c.gates,p,cap,8,8,6);prior=[Math.max(prior[0],a.interval[0]),Math.min(prior[1],a.interval[1])];vsum+=a.visits;assert(prior[0]-1e-10<=truth[id]&&truth[id]<=prior[1]+1e-10,"parent ladder truth");checks++;base.push({cap,interval:prior.slice(),visits:a.visits,cumulative:vsum,exact:a.exactIdeal})}
   for(const capacity of [0,16,64,1000000]){
    const e=newEngine(c.gates,p,6,8,8,capacity),r=[];let last=[-1,1],vsum=0,traffic=0;
    for(const cap of CAPS){const bound=e.quote(cap,1),a=e.sweep(cap,1);vsum+=a.visits;traffic+=a.traffic;
     assert(a.work<=bound,"quote");assert(a.interval[0]>=last[0]&&a.interval[1]<=last[1]&&a.interval[0]-1e-10<=truth[id]&&truth[id]<=a.interval[1]+1e-10,"nested truth");assert(a.records<=capacity&&a.traffic===a.reads+a.clears+a.writes,"traffic");checks+=3;last=a.interval;
     r.push({cap,interval:a.interval,visits:a.visits,cumulative:vsum,traffic,cumulativeTraffic:traffic,records:a.records,peak:a.peakRecords,lostTerms:a.lostTerms,exact:a.exactIdeal,residual:a.residual,lost:a.lost})
    }
    if(capacity===1000000){assert(r.at(-1).exact&&JSON.stringify(r.at(-1).interval)===JSON.stringify(base.at(-1).interval),"full exact equality");checks++}variants.push({capacity,steps:r})
   }rows.push({root,id,base,variants})
  }
 }
 const aggregates=CAPS.map((cap,i)=>({cap,baseline:{visits:rows.reduce((s,x)=>s+x.base[i].cumulative,0),exact:rows.filter(x=>x.base[i].exact).length,width:rows.reduce((s,x)=>s+width(x.base[i].interval),0)},variants:[0,16,64,1000000].map((capacity,j)=>{const r=rows.map(x=>x.variants[j].steps[i]);return {capacity,visits:r.reduce((s,x)=>s+x.cumulative,0),traffic:r.reduce((s,x)=>s+x.cumulativeTraffic,0),exact:r.filter(x=>x.exact).length,width:r.reduce((s,x)=>s+width(x.interval),0),peakRecords:Math.max(...rows.flatMap(x=>x.variants[j].steps.slice(0,i+1).map(a=>a.peak))),lostTerms:rows.reduce((s,x)=>s+x.variants[j].steps.slice(0,i+1).reduce((a,b)=>a+b.lostTerms,0),0)}})}));
 return {schema:"ix58-ladder-v1",start,count,terms:rows.length,checks,aggregates,rows}
}

function audit58(P,A){
 let checks=0,parents=0,traceRuns=0;const l=ladder(P,0,6);checks+=l.checks;
 const g=[{p:2,c:3,s:4,d:5},{p:1,c:3,s:4,d:5}],e=newEngine(g,3,1,0,0,10),x=e.sweep(1,1),y=e.sweep(4,1),z=P.certificate(g,3,4,0,0,1);
 assert(y.exactIdeal&&JSON.stringify(y.interval)===JSON.stringify(z.interval)&&y.interval[0]>=x.interval[0]&&y.interval[1]<=x.interval[1],"one-qubit exact resume");checks++;let rejected=false;try{e.sweep(4,1)}catch{rejected=true}assert(rejected,"duplicate stage");checks++;
 for(const root of [0,1,2,18,19,20]){const f=fixture(P,root,SCENARIOS58[root%3]);for(const budget of [16384,32768])for(const w of [1,64])for(const method of ["recompute","resume"])for(const mode of ["adaptive","reserved"]){
  const opt={method,mode,w,budget,fee:method==="resume"?1:0,trace:true},r=runArm(f,opt,A.run);checks+=r.checks+r.quoteChecks+r.enclosureChecks;parents+=r.parentChecks;assert(r.covered===r.issued&&!r.conflicts,"audit coverage");checks++;
  if(mode==="reserved"&&budget===32768){assert(r.certified===r.issued,"reserve completion");checks++}
  let paid=0,remain=6*4096*16;for(const t of r.trace){assert(t.costBefore===paid&&t.reserveBefore===remain&&t.actual<=t.upper,"trace precharge");paid+=t.actual;if(t.kind==="Q")remain-=t.actual;assert(t.paid===paid&&paid<=budget*16,"trace charge");checks+=2;if(mode==="reserved"&&budget>=24576){assert(paid+remain<=budget*16,"trace reserve");checks++}}traceRuns++
 }}
 return {schema:"ix58-audit-v1",checks,parentChecks:parents,traceRuns,ladderTerms:l.terms,ladderChecks:l.checks,oneQubit:{initial:x.interval,final:y.interval,visits:x.visits+y.visits,traffic:x.traffic+y.traffic}}
}

function experiment58(P,start,count){
 const arms=[];
 for(const budget of [16384,32768])for(const w of [1,16,64])for(const mode of ["adaptive","reserved"]){
  if(budget===16384&&mode==="reserved")continue;
  arms.push({budget,w,mode,method:"recompute",fee:0,capacity:1000000});for(const fee of [0,1])arms.push({budget,w,mode,method:"resume",fee,capacity:1000000});
  if(budget===32768&&mode==="reserved")arms.push({budget,w,mode,method:"resume",fee:4,capacity:1000000})
 }
 for(const w of [1,16,64]){arms.push({budget:32768,w,mode:"fixed-full",method:"recompute",fee:0,capacity:1000000});for(const capacity of [16,64])arms.push({budget:32768,w,mode:"reserved",method:"resume",fee:1,capacity})}
 const rows=[];let checks=0,providerChecks=0;
 for(let root=start;root<start+count;root++)for(const s of SCENARIOS58){const f=fixture(P,root,s),results=arms.map(opt=>{const a=runArm(f,opt);checks+=a.checks+a.quoteChecks+a.enclosureChecks;return a});providerChecks+=f.checks;rows.push({root,kind:f.c.kind,scenario:s.name,results})}
 const keys=["paid","shots","visits","rawVisits","traffic","reads","clears","writes","lostTerms","leaf","calls","looks","conflicts","issued","certified","finalCertified","retro","zeroGain","covered","quoteChecks","enclosureChecks"],aggregates=[];
 for(const s of SCENARIOS58)for(const [i,opt] of arms.entries()){const rr=rows.filter(x=>x.scenario===s.name).map(x=>x.results[i]);aggregates.push({scenario:s.name,...opt,...Object.fromEntries(keys.map(k=>[k,rr.reduce((s,x)=>s+x[k],0)])),allCertifiedRoots:rr.filter(x=>x.certified===x.issued).length,allCoveredRoots:rr.filter(x=>x.covered===x.issued).length,peakRecordCount:Math.max(...rr.map(x=>x.peakRecordCount)),peakPerTerm:Math.max(...rr.map(x=>x.peakPerTerm)),peakActive:Math.max(...rr.map(x=>x.peakActive))})}
 return {schema:"ix58-hybrid-replay-v1",start,count,arms:arms.length,checks,providerChecks,aggregates,rows}
}

function compact58(v){const {rows,...summary}=v;return {...summary,rows:rows.map(x=>({...x,results:x.results.map(({query,trace,...r})=>r)}))}}

function match57(v,old){let checks=0;for(const a of v.aggregates.filter(x=>x.method==="recompute")){const b=old.aggregates.find(x=>x.scenario===a.scenario&&x.budget===a.budget&&x.w===a.w&&x.mode===a.mode);assert(b,"missing parent control");for(const k of ["paid","shots","visits","calls","looks","certified","finalCertified","retro","zeroGain","conflicts","covered","allCertifiedRoots","allCoveredRoots"]){assert(a[k]===b[k],"parent aggregate "+k);checks++}}return checks}
module.exports={newEngine,ladder,audit58,experiment58,compact58,match57};
if(require.main===module){const P=require("../ix56_quantum_observable_notebook/quantum"),A=require("../ix57_adaptive_quantum_budget/adaptive");const cmd=process.argv[2];if(cmd==="ladder"){const v=ladder(P,0,36);if(process.argv[3]!=="full")delete v.rows;console.log(JSON.stringify(v))}else if(cmd==="historical"||cmd==="fresh"){const v=experiment58(P,cmd==="historical"?0:18,18),old=require("../ix57_adaptive_quantum_budget/"+cmd+"-summary.json");v.parentMatches=match57(v,old);console.log(JSON.stringify(process.argv[3]==="full"?v:compact58(v)))}else console.log(JSON.stringify(audit58(P,A)))}
