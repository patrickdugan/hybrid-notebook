"use strict";
// CBS-15: exact asynchronous report scheduling, close prior graph cases, matched direct-prefix baseline.
function main(core,model,risk,th,bell,prior,overlap,asyncModel,sparse,reuse,prefix,quality,old10,old11,old12,old13,old14){
 const {ok,R,add,mul,sub,cmp,fmt,parse}=core,Z=R(0),O=R(1),eq=(a,b)=>cmp(a,b)===0;
 function setup(raw,ssp=null){
   const w=model.winning(raw);ok(model.verifyWinning(raw,w),"winning certificate");
   if(!w.W.includes(raw.start))return {winning:w};
   const g=model.restrict(raw,w),s=ssp||sparse.solve(g);ok(risk.verifySSP(g,s.cert),"all-state continuation");
   return {g,V:s.cert.lower.map(parse),ssp:s,winning:w};
 }
 function asOldState(s){
   if(s.terminal||s.report)return s;
   if(s.pending){const p=s.pending,a={ready:[],pending:{source:p.source,success:p.success}},b={ready:p.other,pending:null};return {cells:p.link===0?[a,b]:[b,a]};}
   return {cells:s.links.map(ready=>({ready,pending:null}))};
 }
 function embed(a,b,transform=x=>x){
   const ids=new Map(b.V.map((x,i)=>[JSON.stringify(x),i])),P=a.V.map(x=>ids.get(JSON.stringify(transform(x))));
   ok(P.every(x=>x!==undefined)&&new Set(P).size===a.n&&P[a.start]===b.start&&P[a.n-1]===b.n-1,"injective state embedding");
   function sig(x,map){
     const m=new Map();for(const [u,w] of x.out){const v=map(u);m.set(v,add(m.get(v)||Z,R(w,x.d)));}
     return [x.c,x.resources.join(","),[...m].sort((a,b)=>a[0]-b[0]).map(([v,p])=>v+":"+fmt(p)).join(",")].join("|");
   }
   let actions=0,reverse=true;
   for(let u=0;u<a.n;u++){
     const source=new Set(a.actions[u].map(x=>sig(x,v=>P[v]))),target=new Set(b.actions[P[u]].map(x=>sig(x,v=>v)));
     ok([...source].every(x=>target.has(x)),"exact action embedding");actions+=a.actions[u].length;
     reverse&&=[...target].every(x=>source.has(x));
   }
   return {states:a.n,actions,bidirectional:reverse&&a.n===b.n};
 }
 function witness(g){
   const prev=Array(g.n).fill(null),q=[g.start];prev[g.start]=[-1,-1];
   for(let i=0;i<q.length;i++){
     const u=q[i];if(u===g.n-1)break;
     for(let j=0;j<g.actions[u].length;j++)for(const [v] of g.actions[u][j].out)if(prev[v]===null){prev[v]=[u,j];q.push(v);}
   }
   ok(prev[g.n-1]!==null,"positive support delivery");
   const path=[];let u=g.n-1,p=O;
   while(u!==g.start){const [v,j]=prev[u],a=g.actions[v][j],prob=R(a.out.find(([z])=>z===u)[1],a.d);p=mul(p,prob);
     path.push({from:v,to:u,action:a.label,resources:a.resources,probability:fmt(prob),observation:g.V[v]});u=v;}
   return {slots:path.length,probability:fmt(p),path:path.reverse()};
 }
 function deadline(g,V,H,M,reference=false){
   const x=M.query(H),cert={status:"INFEASIBLE",max_probability:fmt(x.point.p),labels:x.labels,policy:x.policy};
   if(cmp(x.point.p,O)<0)ok(th.verify(g,V,H,O,cert).pass,"independent upper deadline certificate");
   else ok(eq(th.verifyLabels(g,V,H,x.labels,"max").value,O),"upper probability label");
   if(reference){const b=th.maxReach(g,V,H);ok(eq(b.point.p,x.point.p)&&eq(b.point.c,x.point.c),"direct max parity");}
   return {H,p:fmt(x.point.p),cost:fmt(x.point.c),checks:x.checks,policyNodes:x.policy.nodes.length};
 }
 function optimizeRow(S,raw,{thresholds=false,reference=false}={}){
   const a=setup(raw);
   if(!a.g)return {name:S.name,spec:S,status:"NO_ALMOST_SURE_POLICY",stats:raw.stats,winning:a.winning};
   const {g,V,ssp}=a,Q=reuse.compile(g,V,16),M=prefix.maximumFamily(Q),F=reuse.family(Q),deadlines=[];
   for(const H of [8,12,16]){
     const d=deadline(g,V,H,M,reference&&H===8),targets=[];
     if(thresholds&&[8,16].includes(H)){
       const s=prefix.search(g,V,H,F,M);
       for(const alpha of [R(1,2),R(3,4)]){
         const x=s.query(alpha);
         targets.push({target:fmt(alpha),status:x.status,cost:x.cost??null,p:x.p??null,max_probability:x.max_probability??null,lambda:x.lambda??null,beta:x.beta??null});
       }
     }
     deadlines.push({...d,targets});
   }
   return {name:S.name,spec:S,status:"CERTIFIED",stats:raw.stats,winning:a.winning.W.length,root:ssp.root,steps:ssp.cert.steps[g.start],certificate:ssp.cert,trace:ssp.trace,deadlines,quotient:Q.stats,maximum:M.work,support:F.work,witness:witness(g)};
 }
 function closePrior(){
   const specs=[{...prior.specs().find(x=>x.name==="noisy-recursive-structure"),name:"noisy-no-delay",stateBudget:2500,structureOnly:false},{...prior.specs().find(x=>x.name==="long-delay"),name:"life4-no-delay",delay:0,stateBudget:2500}];
   const rows=specs.map(S=>optimizeRow(S,overlap.build(S),{reference:true}));
   ok(rows[0].stats.states===473&&rows[0].root==="174110321206613/1042153847973","old noisy closure");
   ok(rows[1].stats.states===602&&rows[1].root==="1536066247/11422719","old long closure");
   return rows;
 }
 function asynchronous(){
   const graphs=asyncModel.specs().map(S=>({S,g:asyncModel.build(S)})),by=n=>graphs.find(x=>x.S.name===n).g;
   const prev=overlap.build(overlap.specs().find(x=>x.name==="life3-overlap"));
   const embeds={
     parent:embed(prev,by("cap3-serial"),asOldState),
     cap3SerialLocal:embed(by("cap3-serial"),by("cap3-local")),
     cap3LocalFull:embed(by("cap3-local"),by("cap3-full")),
     cap4SerialLocal:embed(by("cap4-serial"),by("cap4-local")),
     cap4LocalFull:embed(by("cap4-local"),by("cap4-full")),
     strictSerialLocal:embed(by("cap4-strict-serial"),by("cap4-strict-local")),
     strictLocalFull:embed(by("cap4-strict-local"),by("cap4-strict-full")),
     cap3FullCap4:embed(by("cap3-full"),by("cap4-full"))
   };
   ok(embeds.parent.bidirectional&&embeds.cap3LocalFull.bidirectional,"parent and cap3 equality");
   const rows=graphs.map(({S,g})=>({...optimizeRow(S,g,{thresholds:["cap4-full","cap4-strict-full"].includes(S.name),reference:["cap3-serial","cap4-strict-full"].includes(S.name)}),jointAudit:asyncModel.reportAudit(g)}));
   const get=n=>rows.find(x=>x.name===n);
   ok(get("cap3-serial").root===old14.overlap.rows.find(x=>x.name==="life3-overlap").root,"parent optimum");
   for(const [a,b] of [["cap3-serial","cap3-local"],["cap3-local","cap3-full"],["cap4-serial","cap4-local"],["cap4-local","cap4-full"],["cap3-full","cap4-full"]]){
     const x=get(a),y=get(b);
     ok(cmp(parse(y.root),parse(x.root))<=0,"embedded optimal cost");
     for(let j=0;j<x.deadlines.length;j++)ok(cmp(parse(y.deadlines[j].p),parse(x.deadlines[j].p))>=0,"embedded deadlines");
   }
   ok(get("cap4-strict-serial").status==="NO_ALMOST_SURE_POLICY"&&get("cap4-strict-local").status==="NO_ALMOST_SURE_POLICY"&&get("cap4-strict-full").status==="CERTIFIED","strict independent-report separation");
   ok(get("cap4-strict-full").stats.maxFidelity==="13/16"&&get("cap4-strict-full").stats.doublePendingStates>0,"two reports fidelity");
   return {embeddings:embeds,rows};
 }
 function prefixCases(){
   const rows=[...old12.rows,...old12.purity.rows.flatMap(x=>x.deadlines||[])],groups=new Map();
   for(const d of rows){
     const name=d.name,group=name.startsWith("stress-")?name.split("-").slice(0,2).join("-"):name;
     if(!groups.has(group)){
       let raw,s=null;
       const a=old10.rows.find(x=>x.name===name),b=old11.quality.rows.find(x=>x.name===name),c=old12.purity.rows.find(x=>x.name===name);
       if(a){raw=model.build(a.spec,old10.tariff);s=a.ssp;}
       else if(b){raw=quality.build(b.spec,old10.tariff);s=b.ssp;}
       else if(c){raw=bell.build(c.spec);s=c.ssp;}
       else{raw=th.stress(Number(group.split("-")[1]));raw.stats={states:raw.n};}
       const x=setup(raw,s);ok(x.g,"prefix winning");groups.set(group,{name:group,cohort:d.cohort,...x,deadlines:[],expected:[]});
     }
     const g=groups.get(group);g.deadlines.push({H:d.H,targets:d.rows.map(x=>x.target)});g.expected.push({supports:d.supports,targets:d.rows});
   }
   return [...groups.values()];
 }
 function prefixAudit(){
   const rows=[];
   for(const c of prefixCases()){
     // Exercise out-of-order horizons: largest first, then original smaller requests.
     const order=c.deadlines.map((_,i)=>i).sort((i,j)=>c.deadlines[j].H-c.deadlines[i].H);
     const ds=order.map(i=>c.deadlines[i]),es=order.map(i=>c.expected[i]);
     const a=prefix.run(c.g,c.V,ds,"identity",es),b=prefix.run(c.g,c.V,ds,"quotient",es);
     ok(JSON.stringify(a.rows.map(x=>x.targets))===JSON.stringify(b.rows.map(x=>x.targets)),"matched exact query paths");
     const old=old13.reuse.find(x=>x.name===c.name);ok(old,"old prefix family");
     rows.push({name:c.name,cohort:c.cohort,horizons:ds.map(x=>x.H),targets:ds.reduce((s,x)=>s+x.targets.length,0),directPrior:old.baseline,quotientPrior:old.visits,identity:a,quotient:b});
   }
   const s=f=>rows.reduce((a,x)=>a+f(x),0);
   return {summary:{groups:rows.length,horizons:s(x=>x.horizons.length),targets:s(x=>x.targets),priorDirect:s(x=>x.directPrior),priorQuotient:s(x=>x.quotientPrior),
     identity:{compile:s(x=>x.identity.stats.rawActions),terms:s(x=>x.identity.stats.distributionTerms),support:s(x=>x.identity.support.checks),maximum:s(x=>x.identity.maximum.checks),visits:s(x=>x.identity.visits),verification:s(x=>x.identity.verification)},
     quotient:{compile:s(x=>x.quotient.stats.rawActions),terms:s(x=>x.quotient.stats.distributionTerms),support:s(x=>x.quotient.support.checks),maximum:s(x=>x.quotient.maximum.checks),visits:s(x=>x.quotient.visits),verification:s(x=>x.quotient.verification)}},rows};
 }
 function benchmark(){
   const rows=[];
   for(const c of prefixCases().filter(x=>["immediate-multiplex","phase-skew","keep-two-quality"].includes(x.name))){
     const samples={identity:[],quotient:[]},modes=["identity","quotient"];
     function once(m){const r=prefix.run(c.g,c.V,c.deadlines,m,c.expected);return r.visits;}
     modes.forEach(once);
     for(let i=0;i<5;i++)for(const m of i%2?modes.slice().reverse():modes){
       const p=process.cpuUsage(),t=process.hrtime.bigint();once(m);
       const d=process.cpuUsage(p);samples[m].push({cpu_ms:(d.user+d.system)/1000,wall_ms:Number(process.hrtime.bigint()-t)/1e6});
     }
     const med=(a,k)=>a.map(x=>x[k]).sort((a,b)=>a-b)[2];
     rows.push({name:c.name,horizons:c.deadlines.map(x=>x.H),arms:Object.fromEntries(modes.map(m=>[m,{cpu_ms:med(samples[m],"cpu_ms"),wall_ms:med(samples[m],"wall_ms"),samples:samples[m]}]))});
   }
   return {scope:"prebuilt graph and continuation; compile, shared prefix DP, concrete witnesses and verification; frozen face comparisons included in both arms",node:process.version,rows};
 }
 function audit(){return {status:"CBS15_REFERENCE_PASS",prefix:prefixAudit(),closures:closePrior(),asynchronous:asynchronous()};}
 return {audit,benchmark,closePrior,asynchronous,prefixAudit};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js");
 core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
 const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),bell=require("../compactness_bound_synthesis_12/purify.js").main(core),prior=require("../compactness_bound_synthesis_13/recursive.js").main(core,bell),overlap=require("../compactness_bound_synthesis_14/overlap.js").main(core,bell),asyncModel=require("./async.js").main(core,bell),sparse=require("../compactness_bound_synthesis_14/sparse.js").main(core,model,risk),reuse=require("../compactness_bound_synthesis_13/reuse.js").main(core,risk,th),prefix=require("./prefix.js").main(core,risk,th,reuse),quality=require("../compactness_bound_synthesis_11/quality.js").main(core);
 const old10=require("../compactness_bound_synthesis_10/receipt.json"),old11=require("../compactness_bound_synthesis_11/receipt.json"),old12=require("../compactness_bound_synthesis_12/receipt.json"),old13=require("../compactness_bound_synthesis_13/receipt.json"),old14=require("../compactness_bound_synthesis_14/receipt.json");
 const app=main(core,model,risk,th,bell,prior,overlap,asyncModel,sparse,reuse,prefix,quality,old10,old11,old12,old13,old14);
 if(process.argv[2]==="bench")console.log("CBS15_TIMING "+JSON.stringify(app.benchmark()));
 else console.log(JSON.stringify(app.audit()));
}
if(typeof module!=="undefined")module.exports={main};
