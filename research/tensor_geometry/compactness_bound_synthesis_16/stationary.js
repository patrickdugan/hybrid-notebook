"use strict";
// CBS-16: stationary exact quotient with terminal-advantage action dominance and concrete certificate lifts.
function main(core,model,risk,sparse,th){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse,gcd,sum}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0;
 function projected(a,P,t){
   const m=new Map();for(const [v,w] of a.out){const j=P[v];m.set(j,add(m.get(j)||Z,R(w,a.d)));}
   ok(eq(sum([...m.values()]),O),"projected mass");
   const out=[...m].filter(([,w])=>w[0]>0n).sort((a,b)=>a[0]-b[0]);
   return {c:a.c,out,nonterminal:new Map(out.filter(([i])=>i!==t)),sig:out.map(([v,p])=>v+":"+fmt(p)).join(",")};
 }
 function order(a,b){
   // a dominates b: no greater fee, and move only nonterminal mass
   // to the absorbing terminal. Other state labels stay unchanged.
   if(a.c>b.c)return false;
   for(const [v,p] of a.nonterminal)if(cmp(p,b.nonterminal.get(v)||Z)>0)return false;
   return true;
 }
 function actionSet(g,u,P,t,prune,work){
   const M=new Map();
   for(let j=0;j<g.actions[u].length;j++){
     const a=projected(g.actions[u][j],P,t),b=M.get(a.sig);
     work.scans++;
     if(!b||a.c<b.c)M.set(a.sig,{...a,j});
   }
   const all=[...M.values()];
   const good=prune?all.filter((a,i)=>!all.some((b,j)=>{
     if(i===j||b.c>a.c)return false;
     work.comparisons++;
     return order(b,a);
   })):all;
   ok(good.length>0||u===g.n-1,"nonempty retained");
   // Same-distribution expensive actions removed above. For distinct
   // distributions, mutual dominance is impossible.
   good.sort((a,b)=>a.sig<b.sig?-1:a.sig>b.sig?1:a.c-b.c);
   return good;
 }
 function wire(a){
   const d=a.out.reduce((s,[,p])=>s/gcd(s,p[1])*p[1],1n);
   return {c:a.c,d,out:a.out.map(([v,p])=>[v,p[0]*(d/p[1])])};
 }
 function compile(g,{prune=true}={}){
   const t=g.n-1,work={scans:0,comparisons:0},trace=[];
   let P=Array.from({length:g.n},(_,u)=>u===t?1:0),k=2;
   for(let round=0;round<=g.n;round++){
     const old=P,terminal=old[t],keys=new Map(),N=[],sets=[];
     for(let u=0;u<t;u++){
       const a=actionSet(g,u,old,terminal,prune,work),key=old[u]+"|"+a.map(x=>x.c+"@"+x.sig).join(";");
       if(!keys.has(key))keys.set(key,keys.size);
       N[u]=keys.get(key);sets[u]=a;
     }
     N[t]=keys.size;sets[t]=[];
     trace.push({classes:keys.size+1,retainedRepresentativeActions:sets.reduce((s,a)=>s+a.length,0)});
     P=N;
     if(keys.size+1===k){
       ok(P.every((v,u)=>v===old[u]),"stable canonical partition");
       const n=keys.size+1,rep=Array(n).fill(-1),lifts=sets.map(a=>a.map(x=>x.j));
       P.forEach((v,u)=>{if(rep[v]<0)rep[v]=u;});
       const h={n,start:P[g.start],actions:rep.map(u=>sets[u].map(wire)),V:rep.map(u=>g.V?.[u]||{}),stats:{states:n}};
       const proof={P,rep,lifts,prune},checks=verify(g,h,proof);
       ok(checks.pass,"independent stationary quotient");
       return {h,proof,trace,work,checks,stats:{states:g.n,classes:n,originalActions:g.actions.reduce((s,x)=>s+x.length,0),quotientActions:h.actions.reduce((s,x)=>s+x.length,0),retainedConcrete:sets.reduce((s,a)=>s+a.length,0)}};
     }
     k=keys.size+1;
   }
   throw Error("partition budget");
 }
 function verify(g,h,cert){
   try{
     const {P,rep,lifts}=cert,t=h.n-1,id=Array.from({length:h.n},(_,u)=>u);
     ok(P.length===g.n&&rep.length===h.n&&lifts.length===g.n&&P[g.start]===h.start&&P[g.n-1]===t,"maps");
     ok(P.every((c,u)=>Number.isInteger(c)&&c>=0&&c<h.n&&(c!==t||u===g.n-1))&&rep.every((u,c)=>P[u]===c),"partition coverage");
     let actionChecks=0,dominated=0,strict=0,liftChecks=0;
     const abstract=h.actions.map(as=>as.map(a=>projected(a,id,t)));
     for(let u=0;u<g.n;u++){
       const a=abstract[P[u]],indices=lifts[u],raw=g.actions[u].map(x=>projected(x,P,t));
       ok(indices.length===a.length,"lift width");
       for(let i=0;i<a.length;i++){
         const b=raw[indices[i]];ok(b&&a[i].c===b.c&&a[i].sig===b.sig,"concrete attaining action");liftChecks++;
       }
       for(const b of raw){
         actionChecks++;
         const same=a.some(x=>x.c===b.c&&x.sig===b.sig);
         if(same)continue;
         ok(cert.prune&&a.some(x=>order(x,b))||a.some(x=>x.sig===b.sig&&x.c<=b.c),"domination cover");
         dominated++;
         if(a.some(x=>order(x,b)&&x.sig!==b.sig))strict++;
       }
     }
     return {pass:true,actionChecks,liftChecks,dominated,terminalShift:strict};
   }catch{return {pass:false};}
 }
 function solve(g,Q){
   const {h,proof:{P,lifts}}=Q,a=sparse.solve(h),c=a.cert;
   const policy=P.map((p,u)=>u===g.n-1?-1:lifts[u][c.policy[p]]),cert={policy,lower:P.map(i=>c.lower[i]),upper:P.map(i=>c.upper[i]),steps:P.map(i=>c.steps[i])};
   ok(risk.verifySSP(g,cert),"lifted concrete all-state SSP cert");
   return {root:cert.lower[g.start],cert,quotient:a};
 }
 function liftPolicy(g,Q,tree,H){
   const {h,proof:{P,lifts}}=Q,nodes=[],seen=new Map(),act=new Map();
   for(const x of tree.nodes){const k=x.h+"|"+x.u;ok(!act.has(k),"state/time policy");act.set(k,x.a);}
   function visit(horizon,u){
     const k=horizon+"|"+u;if(seen.has(k))return seen.get(k);
     const i=nodes.length;seen.set(k,i);nodes.push(null);
     const a=act.get(horizon+"|"+P[u]);ok(a!==undefined,"reachable quotient policy");
     const j=a<0?-1:lifts[u][a];
     nodes[i]={h:horizon,u,a:j,kids:j<0?[]:g.actions[u][j].out.map(([v])=>visit(horizon-1,v))};return i;
   }
   return {root:visit(H,g.start),nodes};
 }
 function support(g,Q,sol,H,lambda){
   const V=sol.cert.lower.map(parse),v=sol.quotient.cert.lower.map(parse),s=th.support(Q.h,v,H,lambda),loPolicy=liftPolicy(g,Q,s.loPolicy,H),hiPolicy=liftPolicy(g,Q,s.hiPolicy,H),lo=risk.evalPolicy(g,V,H,loPolicy),hi=risk.evalPolicy(g,V,H,hiPolicy);
   ok(eq(lo.p,s.lo.p)&&eq(lo.c,s.lo.c)&&eq(hi.p,s.hi.p)&&eq(hi.c,s.hi.c),"face lift");
   const labels=s.labels.map(row=>Q.proof.P.map(i=>row[i])),l=th.verifyLabels(g,V,H,labels,"lower",lambda);
   ok(eq(l.value,s.lower),"concrete support lower");
   return {...s,lo,hi,loPolicy,hiPolicy,labels,verification:l.checks};
 }
 function deadline(g,Q,sol,H){
   const V=sol.cert.lower.map(parse),v=sol.quotient.cert.lower.map(parse),s=th.maxReach(Q.h,v,H),policy=liftPolicy(g,Q,s.policy,H),x=risk.evalPolicy(g,V,H,policy),labels=s.labels.map(row=>Q.proof.P.map(i=>row[i]));
   ok(eq(x.p,s.point.p)&&eq(x.c,s.point.c)&&eq(th.verifyLabels(g,V,H,labels,"max").value,x.p),"concrete deadline cert");
   return {point:x,policy,labels,checks:s.checks};
 }
 function query(g,Q,sol,H,alpha){
   const V=sol.cert.lower.map(parse),v=sol.quotient.cert.lower.map(parse),s=th.makeSearch(Q.h,v,H),a=s.query(alpha),labels=a.labels.map(row=>Q.proof.P.map(i=>row[i]));
   let cert;
   if(a.status==="INFEASIBLE")cert={...a,labels,policy:liftPolicy(g,Q,a.policy,H)};
   else {ok(a.status==="CERTIFIED","query");cert={...a,labels,a:liftPolicy(g,Q,a.a,H),b:liftPolicy(g,Q,a.b,H)};}
   ok(th.verify(g,V,H,alpha,cert).pass,"independent concrete threshold");
   return {cert,work:s.counts};
 }
 function controls(){
   const g={n:4,start:0,V:[{},{},{},{}],actions:[
     [{c:2,d:4,out:[[1,1],[3,3]]},{c:2,d:4,out:[[1,2],[3,2]]},{c:3,d:4,out:[[2,1],[3,3]]}],
     [{c:1,d:1,out:[[3,1]]}],
     [{c:1,d:1,out:[[3,1]]},{c:9,d:1,out:[[3,1]]}],[]]};
   const Q=compile(g),s=solve(g,Q);
   ok(Q.h.n===3&&Q.h.actions[Q.h.start].length===1&&s.root==="9/4","domination and state merge");
   const ref=risk.ssp(g,{arms:false});ok(s.cert.lower.join(",")===ref.cert.lower.join(","),"control optimum");
   const a=support(g,Q,s,1,R(4)),b=th.support(g,ref.cert.lower.map(parse),1,R(4));
   ok(eq(a.lower,b.lower)&&eq(a.lo.p,b.lo.p)&&eq(a.hi.p,b.hi.p),"control face");
   const forged={...Q.proof,lifts:Q.proof.lifts.map(x=>x.slice())};forged.lifts[0][0]=1;
   ok(!verify(g,Q.h,forged).pass,"forged lift");
   // Terminal dominance is not general probability deduplication.
   const raw=projected(g.actions[0][0],[0,1,2,3],3),bad=projected({c:2,d:4,out:[[2,1],[3,3]]},[0,1,2,3],3);
   ok(!order(raw,bad)&&!order(bad,raw),"nonterminal labels incomparable");
   return {stats:Q.stats,checks:Q.checks,root:s.root,forgedRejected:true};
 }
 return {compile,verify,solve,support,deadline,query,controls};
}
if(typeof module!=="undefined")module.exports={main};
