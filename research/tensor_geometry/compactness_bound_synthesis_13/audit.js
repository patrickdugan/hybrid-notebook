"use strict";
// CBS-13: cross-horizon reuse, repaired approximation bounds and recursive purification audit.
function main(core,model,risk,th,quality,face,priorQ,purify,parentApp,old10,old11,old12,reuse,approx,rec){
 const {ok,R,add,sub,cmp,fmt,parse}=core,eq=(a,b)=>cmp(a,b)===0;
 const targets=["1/2","3/4","9/10","19/20"];
 function setup(raw,s=null){
   const w=model.winning(raw);ok(model.verifyWinning(raw,w),"winning set certificate");
   if(!w.W.includes(raw.start))return {winning:w};
   const g=model.restrict(raw,w);s=s||risk.ssp(g,{arms:false});
   ok(risk.verifySSP(g,s.cert),"all-state continuation");
   return {g,V:s.cert.lower.map(parse),ssp:s,winning:w};
 }
 function cases(){
   const oldRows=[...old12.rows,...old12.purity.rows.flatMap(x=>x.deadlines||[])];
   const cs=parentApp.cases();
   for(const x of old12.purity.rows.filter(x=>x.status==="CERTIFIED")){
     const s=setup(purify.build(x.spec),x.ssp);
     for(const d of x.deadlines)cs.push({...s,name:x.name,cohort:"purification",H:d.H,targets:d.rows.map(t=>t.target),expected:d.rows});
   }
   return cs.map(c=>{
     const old=oldRows.find(x=>x.name===c.name&&x.H===c.H);
     ok(old,"frozen case");
     const group=c.cohort==="stress"?c.name.split("-").slice(0,2).join("-"):c.name;
     return {...c,old12:old,group};
   });
 }
 function groupCases(cs){
   const groups=new Map();
   for(const c of cs){if(!groups.has(c.group))groups.set(c.group,[]);groups.get(c.group).push(c);}
   return [...groups.entries()].map(([name,a])=>({name,cases:a.sort((x,y)=>x.H-y.H)}));
 }
 function sameGraph(a,b){
   return a.g.n===b.g.n&&a.g.start===b.g.start&&a.V.every((v,i)=>eq(v,b.V[i]))&&JSON.stringify(a.g.actions)===JSON.stringify(b.g.actions);
 }
 function compare(a,b){return a.status===b.status&&(a.status==="CERTIFIED"?a.cost===b.cost:a.max_probability===b.max_probability);}
 function batch(group,{audit=true,mode="reuse"}={}){
   const cs=group.cases,{g,V}=cs[0],H=cs.at(-1).H;
   if(audit)ok(cs.every(c=>sameGraph(cs[0],c)),"shared graph and continuation");
   // Compile once through the largest horizon for the reuse arm.
   let Q=null,F=null;
   if(mode==="reuse"){Q=reuse.compile(g,V,H);F=reuse.family(Q);}
   let visits=0,verify=0,compileActions=0,compileTerms=0,baseline=0,baseCompile=0,baseTerms=0,baseVisits=0;
   const out=[];
   for(const c of cs){
     const recorded=c.old12,local=mode==="separate"?reuse.compile(g,V,c.H):null;
     if(local){compileActions+=local.stats.rawActions;compileTerms+=local.stats.distributionTerms;}
     const f=local?reuse.family(local):F;
     const queried=[];
     const search=mode==="dense"?th.makeSearch(g,V,c.H):face.search(g,V,c.H,{provider:l=>{
       const a=f.support(c.H,l);
       if(audit){
         const r=recorded.supports.find(z=>z.lambda===fmt(l));
         ok(r&&r.lower===fmt(a.lower)&&r.pmin===fmt(a.lo.p)&&r.pmax===fmt(a.hi.p),"frozen support face parity");
       }
       queried.push({lambda:fmt(l),newScores:a.checks});
       return a;
     }});
     const rows=[];
     for(let i=0;i<c.targets.length;i++){
       const target=c.targets[i],x=search.query(parse(target));
       ok(compare(x,c.expected[i]),"frozen threshold parity");
       verify+=mode==="dense"?x.verifierChecks:x.verification;
       rows.push({target,status:x.status,...(x.status==="CERTIFIED"?{cost:x.cost,p:x.p,lambda:x.lambda,beta:x.beta}:{max_probability:x.max_probability})});
     }
     const w=mode==="dense"?search.counts:search.work;
     const used=mode==="dense"?w.actionChecks:w.scores+w.maxChecks;
     if(audit&&mode==="reuse")ok(used<=recorded.visits,"reused evaluation count");
     visits+=used;baseline+=recorded.baseline;baseVisits+=recorded.visits;baseCompile+=recorded.stats.rawActions;baseTerms+=recorded.stats.distributionTerms;
     out.push({H:c.H,targets:rows,queries:queried,visits:used,baseline:recorded.baseline,separateVisits:recorded.visits});
   }
   if(Q){compileActions=Q.stats.rawActions;compileTerms=Q.stats.distributionTerms;}
   return {name:group.name,cohort:cs[0].cohort,horizons:cs.map(x=>x.H),queries:out,compileActions,compileTerms,visits,verify,baseline,baseVisits,baseCompile,baseTerms,reuseWork:F?.work||null,classes:Q?.stats.classes||null};
 }
 function approximate(cs){
   const ids=[["immediate-multiplex",5],["phase-skew",8],["keep-two-quality",4],["stress-24-8",8],["keep-two-strict",12],["strict-purify",8]];
   const prices=[R(0),R(4),R(16),R(64),R(256)],rows=[];
   for(const [name,H] of ids){
     const c=cs.find(x=>x.name===name&&x.H===H),{g,V}=c;
     const proposals=[{grid:4,bin:4},{grid:16,bin:1}].map(config=>{
       const Q=approx.compile(g,V,H,config),r=approx.query(Q,c.targets.map(parse),prices);
       return {config,Q,r};
     });
     // Only after both approximate certificates are frozen, consult the
     // independent exact threshold and support reference.
     const exact=th.makeSearch(g,V,H),oracle=c.targets.map(t=>exact.query(parse(t)));
     for(const {config,Q,r} of proposals){
       const supports=[],items=[],witness=[];
       for(const f of r.faces){
         const b=th.support(g,V,H,f.lambda);
         ok(cmp(f.lower,b.lower)<=0&&cmp(b.lower,f.upper)<=0&&cmp(f.uniformLower,f.lower)<=0,"exact support interval");
         supports.push({lambda:fmt(f.lambda),raw:fmt(f.surrogate),uniformLower:fmt(f.uniformLower),lower:fmt(f.lower),exact:fmt(b.lower),upper:fmt(f.upper),width:fmt(sub(f.upper,f.lower)),correction:fmt(f.correction),peakResidual:fmt(f.peakResidual),rawUnsafe:cmp(f.surrogate,b.lower)>0,work:f.work});
       }
       for(let i=0;i<r.results.length;i++){
         const x=r.results[i],b=oracle[i];
         if(x.status==="INFEASIBLE"){ok(b.status==="INFEASIBLE"&&b.max_probability===x.max_probability,"infeasible parity");items.push(x);continue;}
         ok(b.status==="CERTIFIED"&&cmp(parse(x.lower),parse(b.cost))<=0&&cmp(parse(b.cost),parse(x.upper))<=0,"true threshold within interval");
         const {certificate,...rest}=x;items.push({...rest,exact:b.cost,lowerError:fmt(sub(parse(b.cost),parse(x.lower))),upperError:fmt(sub(parse(x.upper),parse(b.cost)))});
         if(!witness.length&&x.status==="BOUNDED")witness.push({target:x.target,certificate});
       }
       rows.push({name,H,config,stats:Q.stats,exactClasses:c.old12.stats.classes,supports,targets:items,witness,maxChecks:r.maxChecks});
     }
   }
   const f=rows.flatMap(x=>x.supports),ts=rows.flatMap(x=>x.targets);
   return {rows,summary:{configurations:rows.length,supports:f.length,unsafeRaw:f.filter(x=>x.rawUnsafe).length,localImprovesUniform:f.filter(x=>cmp(parse(x.lower),parse(x.uniformLower))>0).length,targets:ts.length,certified:ts.filter(x=>x.status==="CERTIFIED").length,bounded:ts.filter(x=>x.status==="BOUNDED").length,infeasible:ts.filter(x=>x.status==="INFEASIBLE").length,classes:rows.reduce((s,x)=>s+x.stats.classes,0),exactClasses:rows.reduce((s,x)=>s+x.exactClasses,0),surrogateVisits:f.reduce((s,x)=>s+x.work.surrogate,0),repairVisits:f.reduce((s,x)=>s+x.work.repair,0),verificationVisits:f.reduce((s,x)=>s+x.work.verification,0)}};
 }
 function recursiveAudit(){
   const rows=[];
   for(const S of rec.specs()){
     const raw=rec.build(S),w=model.winning(raw);ok(model.verifyWinning(raw,w),"recursive winning certificate");
     if(!w.W.includes(raw.start)){rows.push({name:S.name,spec:S,stats:raw.stats,status:"NO_ALMOST_SURE_POLICY",winning:w});continue;}
     if(S.structureOnly){
       const g=model.restrict(raw,w),s=model.support(g);ok(s.proper,"structural proper policy");
       rows.push({name:S.name,spec:S,stats:raw.stats,status:"PROPER_SEED_ONLY",winning:w.W.length,seed:s.pi});continue;
     }
     const {g,V,ssp}=setup(raw);
     const deadlines=[],Q=reuse.compile(g,V,12),F=reuse.family(Q);
     for(const H of [8,12]){
       const s=face.search(g,V,H,{provider:l=>F.support(H,l)}),direct=th.makeSearch(g,V,H),items=[];
       for(const alpha of [R(1,2),R(3,4),R(9,10)]){
         const a=s.query(alpha),b=direct.query(alpha);ok(compare(a,b),"recursive concrete threshold parity");
         items.push({target:fmt(alpha),status:a.status,...(a.status==="CERTIFIED"?{p:a.p,cost:a.cost,lambda:a.lambda,beta:a.beta}:{max_probability:a.max_probability})});
       }
       const max=th.maxReach(g,V,H);
       deadlines.push({H,maxProbability:fmt(max.point.p),maxProbabilityCost:fmt(max.point.c),targets:items,work:s.work});
     }
     rows.push({name:S.name,spec:S,stats:raw.stats,status:"CERTIFIED",winning:w.W.length,root:ssp.root,continuation:ssp.cert,solverWork:ssp.work,deadlines,quotient:Q.stats,reuse:F.work});
   }
   const by=n=>rows.find(x=>x.name===n);
   ok(by("parent-parity").root==="2038/15"&&by("parent-parity").stats.states===36,"parent exact parity");
   ok(by("equal-age-once").status==="NO_ALMOST_SURE_POLICY"&&by("unequal-age-once").status==="NO_ALMOST_SURE_POLICY"&&by("recursive").status==="CERTIFIED"&&by("recursive-delay").status==="NO_ALMOST_SURE_POLICY"&&by("long-delay").status==="CERTIFIED","recursive separation");
   const longer={...rec.specs().find(x=>x.name==="long-delay"),name:"long-no-delay",delay:0};
   let budget=null;
   try{const g=rec.build(longer);budget={status:"ENUMERATED",stats:g.stats};}catch(e){ok(String(e).includes("graph budget"),"unexpected long graph failure");budget={status:"GRAPH_BUDGET",limit:600};}
   return {posterior:rec.posteriorAudit(),rows,longNoDelay:budget};
 }
 function summarize(xs){
   const s=k=>xs.reduce((a,x)=>a+x[k],0);
   return {groups:xs.length,horizons:xs.reduce((s,x)=>s+x.horizons.length,0),targets:xs.flatMap(x=>x.queries).reduce((s,x)=>s+x.targets.length,0),
     directVisits:s("baseline"),separateQuotientVisits:s("baseVisits"),reusedQuotientVisits:s("visits"),separateCompileActions:s("baseCompile"),reusedCompileActions:s("compileActions"),separateCompileTerms:s("baseTerms"),reusedCompileTerms:s("compileTerms"),verification:s("verify"),
     prices:xs.reduce((s,x)=>s+x.reuseWork.prices,0),reusedLayers:xs.reduce((s,x)=>s+x.reuseWork.reusedLayers,0)};
 }
 function audit(){
   const cs=cases(),groups=groupCases(cs),rows=groups.map(g=>batch(g));
   return {status:"CBS13_REFERENCE_PASS",controls:{reuse:reuse.controls(),approx:approx.controls()},summary:summarize(rows),reuse:rows,approx:approximate(cs),recursive:recursiveAudit()};
 }
 function benchmark(){
   const groups=groupCases(cases()).filter(x=>["immediate-multiplex","phase-skew","keep-two-quality"].includes(x.name)),modes=["dense","separate","reuse"],rows=[];
   for(const g of groups){
     const samples=Object.fromEntries(modes.map(k=>[k,[]]));
     for(const k of modes)batch(g,{audit:false,mode:k});
     for(let i=0;i<3;i++)for(let j=0;j<modes.length;j++){
       const k=modes[(i+j)%modes.length],cpu=process.cpuUsage(),wall=process.hrtime.bigint();
       batch(g,{audit:false,mode:k});
       const d=process.cpuUsage(cpu);samples[k].push({cpu_ms:(d.user+d.system)/1000,wall_ms:Number(process.hrtime.bigint()-wall)/1e6});
     }
     const med=a=>a.slice().sort((a,b)=>a-b)[1];
     rows.push({name:g.name,horizons:g.cases.map(x=>x.H),arms:Object.fromEntries(modes.map(k=>[k,{cpu_ms:med(samples[k].map(x=>x.cpu_ms)),wall_ms:med(samples[k].map(x=>x.wall_ms)),samples:samples[k]}]))});
   }
   return {scope:"prebuilt graph and continuation; compilation, search, concrete witnesses and local verification included; diagnostic only",node:process.version,rows};
 }
 return {audit,cases,benchmark,batch};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js");
 // BigInt transition counts for recursively conditioned Bell distributions.
 core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
 const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),old10=require("../compactness_bound_synthesis_10/receipt.json"),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),quality=require("../compactness_bound_synthesis_11/quality.js").main(core),old11=require("../compactness_bound_synthesis_11/receipt.json"),face=require("../compactness_bound_synthesis_12/face.js").main(core,risk,th),priorQ=require("../compactness_bound_synthesis_12/quotient.js").main(core,risk,th),purify=require("../compactness_bound_synthesis_12/purify.js").main(core),old12=require("../compactness_bound_synthesis_12/receipt.json");
 const parentApp=require("../compactness_bound_synthesis_12/audit.js").main(core,model,risk,th,quality,face,priorQ,purify,old10,old11),reuse=require("./reuse.js").main(core,risk,th),approx=require("./approx.js").main(core,risk,th),rec=require("./recursive.js").main(core,purify);
 const app=main(core,model,risk,th,quality,face,priorQ,purify,parentApp,old10,old11,old12,reuse,approx,rec);
 if(process.argv[2]==="bench")console.log("CBS13_TIMING "+JSON.stringify(app.benchmark()));
 else console.log(JSON.stringify(app.audit()));
}
if(typeof module!=="undefined")module.exports={main};
