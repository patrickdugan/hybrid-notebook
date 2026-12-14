"use strict";
// CBS-14: adaptive threshold intervals, exact sparse control and overlapped report experiments.
function main(core,model,risk,th,quality,purify,approx,adaptive,overlap,sparse,old10,old11,old12,old13){
 const {ok,R,add,sub,mul,cmp,fmt,parse}=core,Z=R(0),O=R(1),eq=(a,b)=>cmp(a,b)===0;
 function setup(raw,cert=null){
   const w=model.winning(raw);ok(model.verifyWinning(raw,w),"winning certificate");
   if(!w.W.includes(raw.start))return {winning:w};
   const g=model.restrict(raw,w),s=cert||sparse.solve(g);ok(risk.verifySSP(g,s.cert),"all-state continuation");
   return {g,V:s.cert.lower.map(parse),ssp:s,winning:w};
 }
 function cases(){
   const ids=[["immediate-multiplex",5],["phase-skew",8],["keep-two-quality",4],["stress-24-8",8],["keep-two-strict",12],["strict-purify",8]],out=[];
   for(const [name,H] of ids){
     let raw,s;
     const a=old10.rows.find(x=>x.name===name),b=old11.quality.rows.find(x=>x.name===name),c=old12.purity.rows.find(x=>x.name===name);
     if(a){raw=model.build(a.spec,old10.tariff);s=a.ssp;}
     else if(b){raw=quality.build(b.spec,old10.tariff);s=b.ssp;}
     else if(c){raw=purify.build(c.spec);s=c.ssp;}
     else{raw=th.stress(24);raw.stats={states:raw.n};}
     const x=setup(raw,s),parent=old13.approx.rows.find(r=>r.name===name&&r.H===H&&r.config.grid===16);
     ok(parent,"frozen approximate case");
     out.push({...x,name,H,targets:parent.targets.map(t=>t.target),fixed:parent.targets});
   }
   const raw=th.stress(32);raw.stats={states:raw.n};
   out.push({...setup(raw),name:"fresh-stress-32",H:8,targets:["1/5","1/2","3/4","19/20"]});
   return out;
 }
 function adaptiveAudit(){
   const rows=[],specs=[["exact-tolerance",{tolerance:R(1,20),approxBudget:0}],["adaptive",{tolerance:R(1,20),approxBudget:3}],["gated",{tolerance:R(1,20),approxBudget:3,gated:true}],["exact-fallback",{tolerance:Z,approxBudget:3}]];
   for(const c of cases()){
     const {g,V,H}=c,arms={};
     // All proposals precede the independent reference optimization.
     for(const [name,config] of specs){
       const f=adaptive.family(g,V,H,{...config,planned:c.targets.length}),results=c.targets.map(t=>f.query(parse(t)));
       const witness=results.find(r=>r.status==="BOUNDED")?.certificate||null;
       arms[name]={work:{...f.work},results:results.map(({certificate,...r})=>r),witness};
     }
     const ref=th.makeSearch(g,V,H),truth=c.targets.map(t=>ref.query(parse(t)));
     for(const [name,a] of Object.entries(arms))for(let i=0;i<truth.length;i++){
       const r=a.results[i],b=truth[i];
       if(b.status==="INFEASIBLE")ok(r.status==="INFEASIBLE"&&r.max_probability===b.max_probability,"infeasible parity");
       else{
         ok(b.status==="CERTIFIED"&&["CERTIFIED","BOUNDED"].includes(r.status)&&cmp(parse(r.lower),parse(b.cost))<=0&&cmp(parse(b.cost),parse(r.upper))<=0,"interval parity");
         ok(cmp(parse(r.gap),name==="exact-fallback"?Z:R(1,20))<=0,"tolerance");
       }
     }
     rows.push({name:c.name,H,states:g.n,actions:g.actions.reduce((s,x)=>s+x.length,0),targets:c.targets,reference:{work:ref.counts,results:truth.map(x=>({status:x.status,cost:x.cost??null,max_probability:x.max_probability??null}))},arms,fixed:c.fixed?.map(x=>({status:x.status,gap:x.gap??null}))??null});
   }
   const summarize=name=>{
     const a=rows.map(x=>x.arms[name]),work=Object.fromEntries(Object.keys(a[0].work).map(k=>[k,a.reduce((s,x)=>s+x.work[k],0)])),rs=a.flatMap(x=>x.results);
     return {targets:rs.length,certified:rs.filter(x=>x.status==="CERTIFIED").length,bounded:rs.filter(x=>x.status==="BOUNDED").length,infeasible:rs.filter(x=>x.status==="INFEASIBLE").length,exactFallbackQueries:rs.filter(x=>x.trace.some(t=>t.kind==="exact")).length,
       maxWidth:fmt(rs.filter(x=>x.gap!==undefined).map(x=>parse(x.gap)).reduce((a,b)=>cmp(a,b)>=0?a:b,Z)),work};
   };
   return {rows,summary:{reference:{calls:rows.reduce((s,x)=>s+x.reference.work.supportCalls+x.reference.work.maxCalls,0),scores:rows.reduce((s,x)=>s+x.reference.work.actionChecks,0)},...Object.fromEntries(specs.map(([n])=>[n,summarize(n)]))}};
 }
 function sparseAudit(){
   let seed=0x43425314;function rnd(m){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)%m;}
   const rows=[];
   for(let k=0;k<16;k++){
     const n=3+rnd(6),actions=Array.from({length:n},(_,u)=>u===n-1?[]:[
       {c:4+rnd(9),d:1,out:[[n-1,1]]},
       ...Array.from({length:2},()=>({c:1+rnd(8),d:5,out:[[rnd(n),1],[rnd(n),2],[rnd(n),2]]}))
     ]);
     const g={n,start:rnd(n-1),actions},a=sparse.solve(g),b=risk.ssp(g,{arms:false});
     ok(a.cert.lower.every((x,i)=>x===b.cert.lower[i]),"sparse/dense value parity");
     const p=sparse.evalPolicy(g,b.cert.policy);
     ok(p.U.every((x,i)=>fmt(x)===b.cert.upper[i])&&p.W.every((x,i)=>fmt(x)===b.cert.steps[i]),"same-policy cost and duration parity");
     rows.push({id:k,n,root:a.root,rounds:a.trace.length});
   }
   return {graphs:rows.length,rows};
 }
 function embedding(a,b){
   const ids=new Map(b.V.map((s,i)=>[JSON.stringify(s),i])),P=a.V.map(s=>ids.get(JSON.stringify(s)));
   ok(P.every(x=>x!==undefined)&&P[a.start]===b.start&&P[a.n-1]===b.n-1,"state embedding");
   function sig(x,map){const m=new Map();for(const [u,w] of x.out){const v=map(u);m.set(v,add(m.get(v)||Z,R(w,x.d)));}
     return [x.label,x.c,x.resources.join(","),[...m].sort((a,b)=>a[0]-b[0]).map(([v,p])=>v+":"+fmt(p)).join(",")].join("|");}
   let actions=0;
   for(let u=0;u<a.n;u++){
     const allowed=new Set(b.actions[P[u]].map(x=>sig(x,v=>v)));
     for(const x of a.actions[u]){ok(allowed.has(sig(x,v=>P[v])),"action embedding");actions++;}
   }
   return {states:a.n,actions};
 }
 function witness(g){
   const prev=Array(g.n).fill(null),q=[g.start];prev[g.start]=[-1,-1];
   for(let i=0;i<q.length;i++){
     const u=q[i];if(u===g.n-1)break;
     for(let a=0;a<g.actions[u].length;a++)for(const [v] of g.actions[u][a].out)if(prev[v]===null){prev[v]=[u,a];q.push(v);}
   }
   ok(prev[g.n-1]!==null,"positive support delivery path");
   const out=[];let u=g.n-1,p=O;
   while(u!==g.start){const [s,i]=prev[u],a=g.actions[s][i],r=R(a.out.find(([v])=>v===u)[1],a.d);p=mul(p,r);out.push({from:s,to:u,action:a.label,probability:fmt(r),resources:a.resources});u=s;}
   out.reverse();return {slots:out.length,probability:fmt(p),path:out};
 }
 function overlapAudit(){
   const graphs=overlap.specs().map(S=>({S,g:overlap.build(S)})),rows=[];
   const by=n=>graphs.find(x=>x.S.name===n).g;
   const embeds={blockedToOther:embedding(by("life3-blocked"),by("life3-other-only")),otherToBoth:embedding(by("life3-other-only"),by("life3-overlap")),life4:embedding(by("life4-blocked"),by("life4-overlap"))};
   for(const {S,g:raw} of graphs){
     const x=setup(raw);
     if(!x.g){rows.push({name:S.name,spec:S,stats:raw.stats,status:"NO_ALMOST_SURE_POLICY",winning:x.winning});continue;}
     const {g,V,ssp}=x,deadlines=[];
     for(const H of [8,12,16]){
       const m=th.maxReach(g,V,H);
       const targetResults=[];
       // Solve two deadline thresholds on the matched feasible ideal pairs;
       // noisy and blocked references receive maximum-reach checks only.
       if(["life3-overlap","life4-overlap"].includes(S.name)){
         const s=th.makeSearch(g,V,H);
         for(const alpha of [R(1,2),R(3,4)]){
           const a=s.query(alpha);ok(a.status==="CERTIFIED"||a.status==="INFEASIBLE","threshold");
           targetResults.push({target:fmt(alpha),status:a.status,cost:a.cost??null,p:a.p??null,max_probability:a.max_probability??null});
         }
       }
       const mcert={status:"INFEASIBLE",max_probability:fmt(m.point.p),labels:m.labels,policy:m.policy};
       if(cmp(m.point.p,O)<0)ok(th.verify(g,V,H,O,mcert).pass,"exact max certificate");
       deadlines.push({H,maxProbability:fmt(m.point.p),maxProbabilityCost:fmt(m.point.c),checks:m.checks,targets:targetResults});
     }
     let denseParity=null;
     if(S.name==="life3-overlap"){const d=risk.ssp(g,{arms:false});ok(d.cert.lower.every((v,i)=>v===ssp.cert.lower[i]),"independent dense overlap parity");denseParity=true;}
     rows.push({name:S.name,spec:S,stats:raw.stats,status:"CERTIFIED",winning:x.winning.W.length,root:ssp.root,steps:ssp.cert.steps[g.start],certificate:ssp.cert,trace:ssp.trace,deadlines,denseParity,witness:witness(g)});
   }
   const get=n=>rows.find(x=>x.name===n);
   ok(get("life3-blocked").status==="NO_ALMOST_SURE_POLICY"&&get("life3-other-only").status==="NO_ALMOST_SURE_POLICY"&&get("life3-overlap").status==="CERTIFIED","same-link feasibility separation");
   ok(get("life4-blocked").root==="48265727/257103","frozen parent parity");
   ok(cmp(parse(get("life4-overlap").root),parse(get("life4-blocked").root))<=0,"matched action superset");
   for(let i=0;i<3;i++)ok(cmp(parse(get("life4-overlap").deadlines[i].maxProbability),parse(get("life4-blocked").deadlines[i].maxProbability))>=0,"matched reliability");
   return {embeddings:embeds,rows,posterior:overlap.posteriorAudit()};
 }
 function audit(){return {status:"CBS14_REFERENCE_PASS",controls:adaptive.controls(),sparse:sparseAudit(),adaptive:adaptiveAudit(),overlap:overlapAudit()};}
 return {audit,cases};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js");
 core.actionRow=(g,a)=>{const w=Array(g.n-1).fill(0n);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=BigInt(p);return w.map(x=>core.R(x,a.d));};
 const model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),th=require("../compactness_bound_synthesis_11/threshold.js").main(core,risk),quality=require("../compactness_bound_synthesis_11/quality.js").main(core),purify=require("../compactness_bound_synthesis_12/purify.js").main(core),approx=require("../compactness_bound_synthesis_13/approx.js").main(core,risk,th),adaptive=require("./adaptive.js").main(core,risk,th,approx),overlap=require("./overlap.js").main(core,purify),sparse=require("./sparse.js").main(core,model,risk);
 console.log(JSON.stringify(main(core,model,risk,th,quality,purify,approx,adaptive,overlap,sparse,require("../compactness_bound_synthesis_10/receipt.json"),require("../compactness_bound_synthesis_11/receipt.json"),require("../compactness_bound_synthesis_12/receipt.json"),require("../compactness_bound_synthesis_13/receipt.json")).audit()));
}
if(typeof module!=="undefined")module.exports={main};
