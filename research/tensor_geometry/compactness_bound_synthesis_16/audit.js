"use strict";
// CBS-16: verified Bell comparison, stationary reduction and multi-slot independent reports.
function main(core,model,risk,th,bell,sparse,asyncModel,timers,order,stat,old){
 const {ok,R,add,cmp,fmt,parse}=core,Z=R(0),eq=(a,b)=>cmp(a,b)===0;
 const selected=["cap3-serial","cap3-full","cap4-full","cap4-strict-full","cap4-skew-full"];
 function wire(a){return {p:fmt(a.p),c:fmt(a.c)};}
 function embedding(a,b){
   const convert=s=>s.cells?{cells:s.cells.map(c=>({ready:c.ready,pending:c.pending?{...c.pending,remaining:1}:null})),phase:0}:s;
   const ids=new Map(b.V.map((s,i)=>[JSON.stringify(s),i])),P=a.V.map(s=>ids.get(JSON.stringify(convert(s))));
   ok(a.n===b.n&&P.every(x=>x!==undefined)&&new Set(P).size===a.n&&P[a.start]===b.start&&P[a.n-1]===b.n-1,"timer parent mapping");
   function key(a,f){
     const m=new Map();for(const [v,w] of a.out){const u=f(v);m.set(u,add(m.get(u)||Z,R(w,a.d)));}
     return [a.c,a.resources.join(","),[...m].sort((a,b)=>a[0]-b[0]).map(([v,w])=>v+":"+fmt(w)).join(",")].join("|");
   }
   let actions=0;
   for(let u=0;u<a.n;u++){
     const x=new Set(a.actions[u].map(a=>key(a,v=>P[v]))),y=new Set(b.actions[P[u]].map(a=>key(a,v=>v)));
     ok(x.size===y.size&&[...x].every(k=>y.has(k)),"timer parent action law");actions+=a.actions[u].length;
   }
   return {states:a.n,actions,bidirectional:true};
 }
 function solve(raw,{frozen=null,reference=false,thresholds=false,exactCompare=false,directThresholds=false}={}){
   const w=model.winning(raw);ok(model.verifyWinning(raw,w),"winning certificate");
   if(!w.W.includes(raw.start))return {status:"NO_ALMOST_SURE_POLICY",winning:w};
   const g=model.restrict(raw,w),Q=stat.compile(g),s=stat.solve(g,Q),V=s.cert.lower.map(parse);
   let exact=null;
   if(exactCompare){
     const q=stat.compile(g,{prune:false}),r=stat.solve(g,q);
     ok(r.cert.lower.every((x,i)=>x===s.cert.lower[i]),"equal exact and dominance stationary values");
     exact={stats:q.stats,checks:q.checks,work:q.work,iterations:r.quotient.trace.length};
   }
   if(frozen){
     ok(s.root===frozen.root&&frozen.certificate.lower.length===g.n&&s.cert.lower.every((v,i)=>v===frozen.certificate.lower[i]),"all-state frozen parity");
   }
   if(reference){
     const r=sparse.solve(g);
     ok(r.cert.lower.every((v,i)=>v===s.cert.lower[i]),"independent concrete SSP");
   }
   const supports=[];
   for(const lambda of [R(0),R(64)]){
     const a=stat.support(g,Q,s,4,lambda),b=th.support(g,V,4,lambda);
     ok(eq(a.lower,b.lower)&&eq(a.lo.p,b.lo.p)&&eq(a.hi.p,b.hi.p),"independent face extrema");
     supports.push({H:4,lambda:fmt(lambda),lower:fmt(a.lower),pmin:fmt(a.lo.p),pmax:fmt(a.hi.p),concreteVisits:b.checks,quotientVisits:a.checks,verification:a.verification});
   }
   const deadlines=[];
   for(const H of [8,12,16]){
     const x=stat.deadline(g,Q,s,H),oldH=frozen?.deadlines.find(d=>d.H===H);
     if(oldH)ok(fmt(x.point.p)===oldH.p&&fmt(x.point.c)===oldH.cost,"frozen maximum and tie cost");
     if(reference&&H===8){const m=th.maxReach(g,V,H);ok(eq(x.point.p,m.point.p)&&eq(x.point.c,m.point.c),"direct max parity");}
     const targets=[];
     if(thresholds&&H!==12)for(const alpha of [R(1,2),R(3,4)]){
       const x=stat.query(g,Q,s,H,alpha),a=x.cert;
       if(directThresholds){
         const b=th.makeSearch(g,V,H).query(alpha);
         ok(a.status===b.status&&(a.status==="CERTIFIED"?a.cost===b.cost:a.max_probability===b.max_probability),"direct threshold parity");
       }
       targets.push({target:fmt(alpha),status:a.status,cost:a.cost??null,p:a.p??null,max_probability:a.max_probability??null,lambda:a.lambda??null,beta:a.beta??null,comparison:directThresholds?"DIRECT_PARITY":"CONCRETE_CERTIFICATE",work:x.work});
     }
     deadlines.push({H,...wire(x.point),quotientVisits:x.checks,targets});
   }
   return {status:"CERTIFIED",winning:w.W.length,root:s.root,steps:s.cert.steps[g.start],certificate:s.cert,partition:Q.proof,quotient:{stats:Q.stats,checks:Q.checks,work:Q.work,trace:Q.trace,solver:s.quotient.trace},exact,reference:reference?"CONCRETE_ALL_STATE":frozen?"FROZEN_ALL_STATE":"LIFTED_ALL_STATE",supports,deadlines};
 }
 function parentAudit(names=selected){
   const rows=[];
   for(const S of asyncModel.specs().filter(x=>names.includes(x.name))){
     const g=asyncModel.build(S),frozen=old.asynchronous.rows.find(x=>x.name===S.name);
     rows.push({name:S.name,spec:S,stats:g.stats,...solve(g,{frozen,exactCompare:true,thresholds:S.name==="cap4-strict-full",directThresholds:S.name==="cap4-strict-full"})});
   }
   return rows;
 }
 function timerCases(names=null){
   const rows=[],specs=timers.specs();
   const a=asyncModel.build(asyncModel.specs().find(x=>x.name==="cap3-full")),b=timers.build(specs[0]),parent=embedding(a,b);
   for(const S of specs.filter(x=>!names||names.includes(x.name))){
     const g=S===specs[0]?b:timers.build(S),audit=timers.timerAudit(g),frozen=S.name==="parent-timer"?old.asynchronous.rows.find(x=>x.name==="cap3-full"):null;
     rows.push({name:S.name,spec:S,stats:g.stats,timerAudit:audit,...solve(g,{frozen,reference:["life3-two-slot","phase-two-slot"].includes(S.name),exactCompare:S.name==="life4-two-slot",thresholds:S.name==="cap4-two-slot"})});
   }
   const get=n=>rows.find(x=>x.name===n);
   if(get("parent-timer"))ok(get("parent-timer").root===old.asynchronous.rows.find(x=>x.name==="cap3-full").root,"parent timer parity");
   if(get("life3-two-slot"))ok(get("life3-two-slot").stats.maxRemaining===1,"delay expires before possible launch");
   if(get("life4-two-slot"))ok(get("life4-two-slot").stats.maxRemaining===2&&get("life4-two-slot").timerAudit.deferred>0,"actual second pending slot");
   if(get("cap4-two-slot"))ok(get("cap4-two-slot").stats.maxRemaining===2&&get("cap4-two-slot").timerAudit.jointChecks>0&&get("cap4-two-slot").status==="CERTIFIED","independent multistage reports");
   return {parent,rows};
 }
 function summarize(rows){
   const xs=rows.filter(x=>x.status==="CERTIFIED"),s=f=>xs.reduce((a,x)=>a+f(x),0);
   return {models:rows.length,certified:xs.length,states:s(x=>x.quotient.stats.states),classes:s(x=>x.quotient.stats.classes),actions:s(x=>x.quotient.stats.originalActions),retainedActions:s(x=>x.quotient.stats.quotientActions),dominated:s(x=>x.quotient.checks.dominated),terminalShift:s(x=>x.quotient.checks.terminalShift),compilerScans:s(x=>x.quotient.work.scans),comparisons:s(x=>x.quotient.work.comparisons),liftChecks:s(x=>x.quotient.checks.liftChecks),supportComparisons:s(x=>x.supports.length),directSupportVisits:s(x=>x.supports.reduce((a,b)=>a+b.concreteVisits,0)),quotientSupportVisits:s(x=>x.supports.reduce((a,b)=>a+b.quotientVisits,0)),thresholdComparisons:s(x=>x.deadlines.reduce((a,b)=>a+b.targets.length,0))};
 }
 function audit(){
   const bellOrder=order.audit(),controls=stat.controls(),parents=parentAudit(),timer=timerCases();
   return {status:"CBS16_REFERENCE_PASS",bellOrder,controls,summary:{parent:summarize(parents),timers:summarize(timer.rows),all:summarize([...parents,...timer.rows])},parents,timer};
 }
 function benchmark(){
   const out=[];
   for(const S of asyncModel.specs().filter(x=>["cap3-full","cap4-full","cap4-strict-full"].includes(x.name))){
     const raw=asyncModel.build(S),g=model.restrict(raw,model.winning(raw)),V=old.asynchronous.rows.find(x=>x.name===S.name).certificate.lower.map(parse);
     // The workload includes one stationary compression, verified SSP lift,
     // and six support calls; concrete uses direct SSP + same calls.
     const prices=[R(0),R(16),R(64)],Hs=[4,8],arms=["direct","stationary"],samples={direct:[],stationary:[]};
     function run(mode){
       if(mode==="direct"){
         const s=sparse.solve(g),v=s.cert.lower.map(parse);
         ok(v.every((x,i)=>eq(x,V[i])),"timed direct parity");
         for(const H of Hs)for(const l of prices){
           const a=th.support(g,v,H,l),r=th.verifyLabels(g,v,H,a.labels,"lower",l);
           ok(eq(r.value,a.lower)&&eq(risk.evalPolicy(g,v,H,a.loPolicy).p,a.lo.p)&&eq(risk.evalPolicy(g,v,H,a.hiPolicy).p,a.hi.p),"timed direct support");
         }
       }else{
         const Q=stat.compile(g),s=stat.solve(g,Q);ok(s.cert.lower.every((x,i)=>eq(parse(x),V[i])),"timed quotient parity");
         for(const H of Hs)for(const l of prices)stat.support(g,Q,s,H,l);
       }
     }
     arms.forEach(run);
     for(let i=0;i<3;i++)for(const m of i%2?arms.slice().reverse():arms){
       const c=process.cpuUsage(),t=process.hrtime.bigint();run(m);const d=process.cpuUsage(c);
       samples[m].push({cpu_ms:(d.user+d.system)/1000,wall_ms:Number(process.hrtime.bigint()-t)/1e6});
     }
     const med=(a,k)=>a.map(x=>x[k]).sort((a,b)=>a-b)[1];
     out.push({name:S.name,arms:Object.fromEntries(arms.map(m=>[m,{cpu_ms:med(samples[m],"cpu_ms"),wall_ms:med(samples[m],"wall_ms"),samples:samples[m]}]))});
   }
   return {scope:"prebuilt graph; stationary compile/verify, SSP, six support queries and concrete certificate checks; no prefix reuse; diagnostic only",node:process.version,rows:out};
 }
 return {audit,benchmark,parentAudit,timerCases,summarize};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js");
 core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
 const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),bell=require("../compactness_bound_synthesis_12/purify.js").main(core),sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk),asyncModel=require("../compactness_bound_synthesis_15/async.js").main(core,bell),timers=require("./timers.js").main(core,bell),order=require("./bell_order.js").main(core,bell),stat=require("./stationary.js").main(core,model,risk,sparse,th);
 const app=main(core,model,risk,th,bell,sparse,asyncModel,timers,order,stat,require("../compactness_bound_synthesis_15/receipt.json"));
 if(process.argv[2]==="bench")console.log("CBS16_TIMING "+JSON.stringify(app.benchmark()));
 else if(process.argv[2]==="algebra")console.log(JSON.stringify({bellOrder:order.audit(),controls:stat.controls()}));
 else if(process.argv[2]==="parent")console.log(JSON.stringify(app.parentAudit(process.argv.slice(3))));
 else if(process.argv[2]==="timer")console.log(JSON.stringify(app.timerCases(process.argv.slice(3))));
 else console.log(JSON.stringify(app.audit()));
}
if(typeof module!=="undefined")module.exports={main};
