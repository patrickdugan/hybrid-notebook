"use strict";
// CBS-12 registered quotient, lex refinement and purification audit.
function main(core,model,risk,th,quality,face,quot,purify,old10,old11){
 const {ok,R,fmt,parse,cmp}=core,eq=(a,b)=>cmp(a,b)===0;
 const targets=["1/2","3/4","9/10","19/20"];
 function winning(g){const w=model.winning(g);ok(model.verifyWinning(g,w),"winning certificate");return w;}
 function setup(g,s=null){const w=winning(g);ok(w.W.includes(g.start),"winning root");const h=model.restrict(g,w);
   s=s||risk.ssp(h,{arms:false});ok(risk.verifySSP(h,s.cert),"all-state continuation");
   return {g:h,V:s.cert.lower.map(parse),ssp:s};
 }
 function cases(){
   const out=[];
   for(const x of old11.parent){
     const y=old10.rows.find(z=>z.name===x.name),s=setup(model.build(y.spec,old10.tariff),y.ssp);
     for(const d of x.deadlines)out.push({...s,name:x.name,cohort:"parent",H:d.H,targets:d.targets.map(t=>t.target),expected:d.targets,old:d.shared});
   }
   for(const x of old11.stress){
     const raw=th.stress(x.actions),s=setup({...raw,stats:{states:raw.n}});
     out.push({...s,name:"stress-"+x.actions+"-"+x.H,cohort:"stress",H:x.H,targets:x.targets.map(t=>t.target),expected:x.targets,old:x.shared});
   }
   for(const x of old11.quality.rows.filter(z=>z.status==="CERTIFIED")){
     const s=setup(quality.build(x.spec,old10.tariff),x.ssp);
     for(const d of x.deadlines)out.push({...s,name:x.name,cohort:"quality",H:d.H,targets:d.targets.map(t=>t.target),expected:d.targets,old:d.shared});
   }
   return out;
 }
 function compare(x,y){return x.status===y.status&&(x.status==="CERTIFIED"?x.cost===y.cost:x.max_probability===y.max_probability);}
 function bitSizes(labels){
   let numerator=0,denominator=0;
   for(const row of labels)for(const v of row){
     const [n,d]=parse(v);numerator=Math.max(numerator,(n<0n?-n:n).toString(2).length);denominator=Math.max(denominator,d.toString(2).length);
   }
   return {numerator,denominator};
 }
 function runCase(c,{reference=true,storeWitness=false}={}){
   const {g,V,H}=c,Q=quot.compile(g,V,H),supports=[],direct=th.makeSearch(g,V,H);
   const search=face.search(g,V,H,{provider:lambda=>{
     const a=quot.support(Q,lambda);
     if(reference){const b=th.support(g,V,H,lambda);ok(eq(a.lower,b.lower)&&eq(a.lo.p,b.lo.p)&&eq(a.hi.p,b.hi.p),"all support face parity");}
     supports.push({lambda:fmt(lambda),lower:fmt(a.lower),pmin:fmt(a.lo.p),pmax:fmt(a.hi.p),bits:bitSizes(a.labels)});
     return a;
   }});
   const rows=[],witness=[];let verifyChecks=0;
   for(let i=0;i<c.targets.length;i++){
     const target=c.targets[i],alpha=parse(target),a=search.query(alpha),b=c.expected?c.expected[i]:direct.query(alpha);
     ok(compare(a,b),"target exact parity "+c.name+" "+H+" "+target);
     verifyChecks+=a.verification;
     rows.push({target,status:a.status,...(a.status==="CERTIFIED"?{cost:a.cost,p:a.p,lambda:a.lambda,beta:a.beta}:{max_probability:a.max_probability}),verification:a.verification,secantCalls:a.trace.length});
     if(storeWitness&&a.status==="CERTIFIED"&&witness.length===0)witness.push({target,certificate:a});
   }
   const old=c.old||direct.counts;
   ok(search.work.calls===old.supportCalls&&search.work.maxCalls===old.maxCalls,"identical query schedule");
   const visits=search.work.scores+search.work.maxChecks;
   ok(visits<=old.actionChecks,"quotient visits");
   return {name:c.name,cohort:c.cohort,H,stats:Q.stats,supports,work:search.work,visits,baseline:old.actionChecks,verifyChecks,rows,witness};
 }
 function cegarAudit(cs){
   // Fixed small cohort selected by names and horizons, not by measured speed.
   const choices=[
     ["immediate-single",5,"0"],["immediate-multiplex",8,"0"],
     ["delayed-multiplex",5,"0"],["short-life",5,"0"],
     ["phase-skew",8,"800/13"],["phase-skew-no-discard",5,"0"],
     ["keep-one-ideal",4,"0"],["keep-two-ideal",4,"0"],
     ["keep-one-quality",4,"0"],["keep-two-quality",4,"5657/288"],
     ["keep-two-strict",8,"0"],["stress-24-8",8,"0"]
   ],out=[];
   for(const [name,H,l] of choices){
     const {g,V}=cs.find(c=>c.name===name&&c.H===H),lambda=parse(l),b=th.support(g,V,H,lambda);
     const a=face.runSupport(g,V,H,lambda,{reference:b});
     ok(a.lower!==undefined,"CEGAR certificate");
     const modes={feature:{classes:a.classes,initial:a.startClasses,concrete:a.concrete,rounds:a.rounds,work:a.work,trace:a.trace}};
     if(["immediate-single","phase-skew"].includes(name)){
       const q=face.runSupport(g,V,H,lambda,{mode:"coarse",reference:b});ok(q.lower!==undefined,"coarse certificate");
       modes.coarse={classes:q.classes,initial:q.startClasses,concrete:q.concrete,rounds:q.rounds,work:q.work};
     }
     out.push({name,H,lambda:l,baseline:b.checks,root:fmt(a.lower),pmin:fmt(a.lo.p),pmax:fmt(a.hi.p),modes});
   }
   return out;
 }
 function purityAudit(){
   const rows=[];
   for(const S of purify.specs()){
     const g=purify.build(S),w=winning(g);
     if(!w.W.includes(g.start)){rows.push({name:S.name,spec:S,status:"NO_ALMOST_SURE_POLICY",stats:g.stats,winning:w});continue;}
     const h=model.restrict(g,w),s=risk.ssp(h,{arms:false});
     ok(risk.verifySSP(h,s.cert),"purification continuation");
     const V=s.cert.lower.map(parse),deadlines=[];
     for(const H of [3,5,8,12]){
       const c={name:S.name,cohort:"purification",g:h,V,H,targets};
       const x=runCase(c,{storeWitness:true});
       const max=th.maxReach(h,V,H);
       deadlines.push({...x,max_probability:fmt(max.point.p),max_prob_cost:fmt(max.point.c)});
     }
     rows.push({name:S.name,spec:S,status:"CERTIFIED",stats:g.stats,winning:w.W.length,root:s.root,ssp:s,deadlines});
   }
   const get=n=>rows.find(x=>x.name===n);
   ok(get("moderate-control").root===get("moderate-purify").root,"matched moderate equality");
   ok(get("strict-control").status==="NO_ALMOST_SURE_POLICY"&&get("strict-purify").status==="CERTIFIED"&&get("strict-report").status==="NO_ALMOST_SURE_POLICY","strict quality separation");
   for(let i=0;i<4;i++)ok(cmp(parse(get("moderate-purify").deadlines[i].max_probability),parse(get("moderate-control").deadlines[i].max_probability))>=0,"action superset");
   return {quantum:purify.amplitudeAudit(),rows};
 }
 function summary(xs){
   const s=f=>xs.reduce((a,b)=>a+f(b),0),ts=xs.flatMap(x=>x.rows);
   return {cases:xs.length,targets:ts.length,feasible:ts.filter(x=>x.status==="CERTIFIED").length,infeasible:ts.filter(x=>x.status==="INFEASIBLE").length,nontrivialMixes:ts.filter(x=>x.status==="CERTIFIED"&&x.beta!=="0"&&x.beta!=="1").length,
     concreteStates:s(x=>x.stats.states),classes:s(x=>x.stats.classes),compileActionVisits:s(x=>x.stats.rawActions),compileDistributionTerms:s(x=>x.stats.distributionTerms),quotientActionSignatures:s(x=>x.stats.quotientActions),
     supportCalls:s(x=>x.work.calls),maxCalls:s(x=>x.work.maxCalls),baseline:s(x=>x.baseline),quotientVisits:s(x=>x.visits),independentVerifierVisits:s(x=>x.verifyChecks),
     maxSupportNumeratorBits:Math.max(...xs.flatMap(x=>x.supports.map(a=>a.bits.numerator))),maxSupportDenominatorBits:Math.max(...xs.flatMap(x=>x.supports.map(a=>a.bits.denominator)))};
 }
 function audit(){
   const controls={face:face.controls(),quotient:quot.controls()},cs=cases(),rows=cs.map(c=>runCase(c)),cegar=cegarAudit(cs),purity=purityAudit();
   const groups=Object.fromEntries(["parent","stress","quality"].map(k=>[k,summary(rows.filter(x=>x.cohort===k))]));
   const p=purity.rows.flatMap(x=>x.deadlines||[]);
   const ce=cegar.reduce((s,x)=>({cases:s.cases+1,baseline:s.baseline+x.baseline,featureScores:s.featureScores+x.modes.feature.work.scores,fullChecks:s.fullChecks+x.modes.feature.work.fullChecks,rounds:s.rounds+x.modes.feature.rounds,classes:s.classes+x.modes.feature.classes,concrete:s.concrete+x.modes.feature.concrete}),{cases:0,baseline:0,featureScores:0,fullChecks:0,rounds:0,classes:0,concrete:0});
   return {status:"CBS12_REFERENCE_PASS",controls,summary:{...groups,oldAll:summary(rows),purification:summary(p),all:summary([...rows,...p]),cegar:ce},rows,cegar,purity};
 }
 function query(name,H,alpha){
   ok(Number.isInteger(H)&&H>=0&&H<=64,"horizon");
   const S=purify.specs().find(x=>x.name===name);
   let raw,s;
   if(S)raw=purify.build(S);
   else{
     const a=old10.rows.find(x=>x.name===name),b=old11.quality.rows.find(x=>x.name===name);
     ok(a||b,"unknown model");
     raw=a?model.build(a.spec,old10.tariff):quality.build(b.spec,old10.tariff);s=(a||b).ssp;
   }
   const w=winning(raw);
   if(!w.W.includes(raw.start))return {status:"NO_ALMOST_SURE_POLICY",winning:w};
   const g=model.restrict(raw,w);s=s||risk.ssp(g,{arms:false});
   ok(risk.verifySSP(g,s.cert),"continuation");
   const V=s.cert.lower.map(parse),Q=quot.compile(g,V,H),q=face.search(g,V,H,{provider:l=>quot.support(Q,l)}),cert=q.query(alpha);
   ok(cert.status==="UNKNOWN"||th.verify(g,V,H,alpha,cert).pass,"query witness");
   return {name,H,target:fmt(alpha),winning:w,continuation:s.cert,quotient:Q.stats,certificate:cert};
 }
 function benchmark(){
   const cs=cases(),ids=[["immediate-multiplex",8],["phase-skew",8],["keep-two-quality",4],["keep-two-strict",12],["stress-24-8",8]];
   const selected=ids.map(([n,h])=>cs.find(c=>c.name===n&&c.H===h));
   function one(c,mode){
     const {g,V,H}=c;
     if(mode==="dense"){
       const s=th.makeSearch(g,V,H);
       const out=c.targets.map(t=>s.query(parse(t)));
       ok(out.every((x,i)=>compare(x,c.expected[i])),"timed dense parity");
     }else{
       const Q=quot.compile(g,V,H),s=face.search(g,V,H,{provider:l=>quot.support(Q,l)});
       const out=c.targets.map(t=>s.query(parse(t)));
       ok(out.every((x,i)=>compare(x,c.expected[i])),"timed quotient parity");
     }
   }
   const all=[];
   for(const c of selected){
     const ms={dense:[],quotient:[]},cpu={dense:[],quotient:[]};
     for(const mode of ["dense","quotient"])one(c,mode);
     for(let i=0;i<5;i++)for(const mode of i%2===0?["dense","quotient"]:["quotient","dense"]){
       const s=process.hrtime.bigint(),p=process.cpuUsage();
       one(c,mode);
       const d=process.cpuUsage(p);cpu[mode].push((d.user+d.system)/1000);ms[mode].push(Number(process.hrtime.bigint()-s)/1e6);
     }
     const med=x=>x.slice().sort((a,b)=>a-b)[2];
     all.push({name:c.name,H:c.H,targets:c.targets.length,cpu_ms:Object.fromEntries(Object.entries(cpu).map(([k,x])=>[k,med(x)])),wall_ms:Object.fromEntries(Object.entries(ms).map(([k,x])=>[k,med(x)])),samples:{cpu,wall:ms}});
   }
   return {scope:"prebuilt graph and verified continuation; quotient compilation, search and local certificate verification included; timing diagnostic",node:process.version,platform:process.platform,arch:process.arch,samples:5,rows:all};
 }
 return {audit,cases,runCase,query,benchmark};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js"),model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),old10=require("../compactness_bound_synthesis_10/receipt.json"),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),quality=require("../compactness_bound_synthesis_11/quality.js").main(core),old11=require("../compactness_bound_synthesis_11/receipt.json"),face=require("./face.js").main(core,risk,th),quot=require("./quotient.js").main(core,risk,th),purify=require("./purify.js").main(core);
 const app=main(core,model,risk,th,quality,face,quot,purify,old10,old11);
 if(process.argv[2]==="bench")console.log("CBS12_TIMING "+JSON.stringify(app.benchmark()));
 else if(process.argv[2]==="query")console.log(JSON.stringify(app.query(process.argv[3],Number(process.argv[4]),core.parse(process.argv[5]))));
 else console.log(JSON.stringify(app.audit()));
}
if(typeof module!=="undefined")module.exports={main};
