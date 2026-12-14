"use strict";
// CBS-11: threshold-only certificates and quality-constrained controller audit.
function run(core,model,risk,p,quality,old){
 const {ok,R,fmt,parse,cmp}=core;
 const targets=[R(1,2),R(3,4),R(9,10),R(19,20)];
 function compact(z){
   return {H:z.H,shared:z.shared,uncachedChecks:z.uncachedChecks,uncachedCalls:z.uncachedCalls,verification:z.verification,targets:z.targets.map(({target,certificate:c,uncached})=>({target,status:c.status,...(c.status==="CERTIFIED"?{p:c.p,cost:c.cost,lambda:c.lambda,beta:c.beta,policy_nodes:[c.a.nodes.length,c.b.nodes.length]}:{max_probability:c.max_probability}),iterations:c.trace.length,trace:c.trace,work:c.work,uncached,verifierChecks:c.verifierChecks}))};
 }
 const controls=p.controls(),parent=[];
 for(const row of old.rows.filter(x=>x.status==="CERTIFIED")){
   const orig=model.build(row.spec,old.tariff),g=model.restrict(orig,model.winning(orig)),s=row.ssp;
   const ds=row.deadlines.map(d=>{
     const a=p.auditCase(g,s,d.H,d.constrained.map(x=>parse(x.target)),d.constrained);
     return {...compact(a),oldHullVertices:d.vertices.length,oldSupportChecks:d.checks};
   });
   parent.push({name:row.name,states:g.n,actions:row.stats.actions,oldHullWork:row.frontier,deadlines:ds});
 }
 const stress=[];
 for(const [n,H] of [[8,1],[24,1],[16,4],[24,8]]){
   const g=p.stress(n),s=risk.ssp(g,{arms:false}),V=s.cert.lower.map(parse),F=risk.frontier(g,V,H);
   const alphas=[R(1,20),R(1,5),R(1,3),R(1,2),R(3,4),R(19,20)];
   const d=risk.certify(g,V,F,H,alphas),a=p.auditCase(g,s,H,alphas,d.constrained);
   stress.push({actions:n,H,hullVertices:d.vertices.length,hullStats:F.stats,oldSupportChecks:d.checks,...compact(a)});
 }
 const quantum=quality.quantumAudit(),qr=[],examples=[];
 for(const S of quality.specs()){
   const orig=quality.build(S,old.tariff),w=model.winning(orig);
   ok(model.verifyWinning(orig,w),"quality winning cert");
   if(!w.W.includes(orig.start)){qr.push({name:S.name,spec:S,stats:orig.stats,status:"NO_ALMOST_SURE_POLICY",winning:w});continue;}
   const g=model.restrict(orig,w),s=risk.ssp(g,{arms:false}),V=s.cert.lower.map(parse),ds=[];
   // Small-horizon full-hull oracle, then threshold-only H=8,12.
   const H0=4,F=risk.frontier(g,V,H0),d=risk.certify(g,V,F,H0,targets),a=p.auditCase(g,s,H0,targets,d.constrained);
   ds.push({...compact(a),oldHullVertices:d.vertices.length,oldSupportChecks:d.checks,hullStats:F.stats});
   if(S.name==="keep-two-quality")examples.push(...a.targets.filter(x=>x.certificate.status==="CERTIFIED"&&x.certificate.lambda!=="0").slice(0,1).map(x=>({name:S.name,H:H0,target:x.target,certificate:x.certificate})));
   for(const H of [8,12]){
     const a=p.auditCase(g,s,H,targets);
     // Independent maximum probability recursion, used only after search.
     const mx=risk.maxProb(g,V,H);
     for(const x of a.targets)if(x.certificate.status==="INFEASIBLE")ok(x.certificate.max_probability===fmt(mx.p),"independent deadline parity");
     ds.push({...compact(a),max_probability:fmt(mx.p),max_prob_cost:fmt(mx.c)});
     if(S.name==="keep-two-quality"&&H===8)examples.push(...a.targets.filter(x=>x.certificate.status==="CERTIFIED"&&x.certificate.lambda!=="0").slice(0,1).map(x=>({name:S.name,H,target:x.target,certificate:x.certificate})));
   }
   qr.push({name:S.name,spec:S,stats:orig.stats,status:"CERTIFIED",winning:w.W.length,root:s.root,ssp:s,deadlines:ds});
 }
 // Retaining extra pairs can reproduce the keep-one policy by discarding
 // additional successes, but extra discards carry a fee, so monotonicity
 // of the total cost is not assumed.
 const ideal=qr.find(x=>x.name==="keep-one-ideal"),noisy=qr.find(x=>x.name==="keep-one-quality");
 ok(cmp(parse(noisy.root),parse(ideal.root))>=0,"quality constraints and report cost");
 const all=[...parent.flatMap(x=>x.deadlines),...stress,...qr.flatMap(x=>x.deadlines||[])];
 const summarize=ds=>({frontiers:ds.length,targets:ds.reduce((s,x)=>s+x.targets.length,0),feasible:ds.flatMap(x=>x.targets).filter(x=>x.status==="CERTIFIED").length,infeasible:ds.flatMap(x=>x.targets).filter(x=>x.status==="INFEASIBLE").length,mixtures:ds.flatMap(x=>x.targets).filter(x=>x.status==="CERTIFIED"&&x.beta!=="0"&&x.beta!=="1").length,sharedChecks:ds.reduce((s,x)=>s+x.shared.actionChecks,0),uncachedChecks:ds.reduce((s,x)=>s+x.uncachedChecks,0),verificationChecks:ds.reduce((s,x)=>s+x.verification,0),sharedCalls:ds.reduce((s,x)=>s+x.shared.supportCalls+x.shared.maxCalls,0),uncachedCalls:ds.reduce((s,x)=>s+x.uncachedCalls,0),cacheHits:ds.reduce((s,x)=>s+x.shared.cacheHits,0),maxIterations:Math.max(...ds.flatMap(x=>x.targets.map(t=>t.iterations)))});
 return {status:"CBS11_REFERENCE_PASS",scope:"exact threshold-directed expected cost with proper continuation; independent age-conditioned Bell phase noise",controls,parent,stress,quality:{quantum,rows:qr},examples,summary:{parent:summarize(parent.flatMap(x=>x.deadlines)),stress:summarize(stress),quality:summarize(qr.flatMap(x=>x.deadlines||[])),all:summarize(all)}};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js"),model=require("../compactness_bound_synthesis_10/model.js").main(core),risk=require("../compactness_bound_synthesis_10/risk.js").main(core,model),p=require("./threshold.js").main(core,risk),quality=require("./quality.js").main(core),old=require("../compactness_bound_synthesis_10/receipt.json");
 const cmd=process.argv[2]||"audit";
 if(cmd==="audit")console.log(JSON.stringify(run(core,model,risk,p,quality,old)));
 else if(cmd==="query"){
   const name=process.argv[3],H=Number(process.argv[4]),alpha=core.parse(process.argv[5]);
   const S=quality.specs().find(x=>x.name===name);
   if(!S)throw Error("unknown quality specification");
   const orig=quality.build(S,old.tariff),w=model.winning(orig);
   core.ok(model.verifyWinning(orig,w),"winning cert");
   if(!w.W.includes(orig.start))console.log(JSON.stringify({status:"NO_ALMOST_SURE_POLICY",winning:w}));
   else{
     const g=model.restrict(orig,w),s=risk.ssp(g,{arms:false}),V=s.cert.lower.map(core.parse);
     const cert=p.makeSearch(g,V,H).query(alpha);
     console.log(JSON.stringify({spec:S,H,alpha:core.fmt(alpha),winning:w,continuation:s.cert,certificate:cert}));
   }
 }else throw Error("unknown command");
}
if(typeof module!=="undefined")module.exports={run};
