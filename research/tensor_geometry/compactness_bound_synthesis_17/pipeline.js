"use strict";
// CBS-17: verified stationary/coupling reduction before matched concrete prefix reuse.
function main(core,model,risk,th,sparse,stat,coupling,reuse,prefix){
 const {ok,R,add,cmp,fmt,parse}=core,Z=R(0),O=R(1),eq=(a,b)=>cmp(a,b)===0;
 function count(g){return g.actions.reduce((s,x)=>s+x.length,0);}
 function prepare(g,mode,{candidateLimit=12}={}){
   if(mode==="direct"){
     const s=sparse.solve(g),V=s.cert.lower.map(parse);
     return {g,V,certificate:s.cert,mode,solver:{concrete:s.trace},stats:{states:g.n,actions:count(g)}};
   }
   const Q=stat.compile(g),s=stat.solve(g,Q),V=s.cert.lower.map(parse),qV=s.quotient.cert.lower.map(parse);
   const shared={g,V,mode,Q,solver:{stationary:s.quotient.trace},stats:{states:Q.h.n,actions:count(Q.h),stationary:Q.stats},certificate:s.cert};
   if(mode==="stationary")return {...shared,h:Q.h,kept:Q.h.actions.map(as=>as.map((_,i)=>i))};
   ok(mode==="coupled","mode");
   const d=coupling.discover(Q.h,qV,{candidateLimit}),p=coupling.prune(Q.h,qV,d),x=coupling.liftedSSP(Q.h,qV,p);
   const {P,lifts}=Q.proof,cert={
     lower:P.map(i=>x.cert.lower[i]),upper:P.map(i=>x.cert.upper[i]),steps:P.map(i=>x.cert.steps[i]),
     policy:P.map((i,u)=>x.cert.policy[i]<0?-1:lifts[u][x.cert.policy[i]])
   };
   ok(cert.lower.every((v,i)=>v===s.cert.lower[i])&&risk.verifySSP(g,cert),"two-stage original SSP certificate");
   return {...shared,h:p.g,kept:p.cert.kept,certificate:cert,solver:{...shared.solver,pruned:x.s.trace},
     stats:{...shared.stats,actions:count(p.g),pruned:p.checked},simulation:{status:d.status,initial:d.initial,final:d.final,trace:d.trace,checked:d.checked,work:d.work,pruningWork:p.work},
     proof:p.cert};
 }
 function liftTable(a,H){
   const {g,V}=a;
   if(a.mode==="direct")return prefix.identity(g,V,H);
   const {h,Q,kept}=a,{P,lifts}=Q.proof,n=h.n,t=n-1,v=Array(n);
   for(let u=0;u<g.n;u++){const i=P[u];if(v[i]===undefined)v[i]=V[u];else ok(eq(v[i],V[u]),"class continuation");}
   const small=prefix.identity(h,v,H),lift=P.map((i,u)=>kept[i].map(k=>lifts[u][k]));
   // One stationary class law, many concrete state-specific action lifts.
   return {...small,g,V,ids:Array(H+1).fill(P),lifts:[Array(g.n).fill(null),...Array(H).fill(lift)],
     stats:{...small.stats,states:(H+1)*g.n,classes:(H+1)*h.n}};
 }
 function run(a,deadlines,expected=null,{fullFaces=true}={}){
   const {g,V}=a,H=Math.max(...deadlines.map(d=>d.H)),Q=liftTable(a,H),F=reuse.family(Q),M=prefix.maximumFamily(Q),rows=[];
   let faceVerification=0,maxVerification=0;
   for(let i=0;i<deadlines.length;i++){
     const d=deadlines[i],faces=[];
     const wrapped={support:(h,l)=>{
       const f=F.support(h,l);
       if(fullFaces){const v=th.verifyLabels(g,V,h,f.labels,"lower",l);ok(eq(v.value,f.lower),"original face lower");faceVerification+=v.checks;}
       faces.push({lambda:fmt(l),lower:fmt(f.lower),pmin:fmt(f.lo.p),pmax:fmt(f.hi.p)});return f;
     }};
     const m=M.query(d.H),b=th.verifyLabels(g,V,d.H,m.labels,"max");
     ok(eq(b.value,m.point.p),"original maximum bound");maxVerification+=b.checks;
     const s=prefix.search(g,V,d.H,wrapped,M),r=d.targets.map(x=>s.query(parse(x)));
     const out={H:d.H,max:{p:fmt(m.point.p),cost:fmt(m.point.c)},faces,targets:r.map(x=>({status:x.status,cost:x.cost??null,p:x.p??null,max_probability:x.max_probability??null,lambda:x.lambda??null,trail:x.trail})),work:s.work};
     if(expected){
       const z=expected[i];ok(out.H===z.H&&JSON.stringify(out.max)===JSON.stringify(z.max)&&JSON.stringify(out.faces)===JSON.stringify(z.faces)&&JSON.stringify(out.targets)===JSON.stringify(z.targets),"full matched prefix parity");
     }
     rows.push(out);
   }
   return {mode:a.mode,table:Q.stats,stats:a.stats,solver:a.solver,simulation:a.simulation??null,support:{...F.work},maximum:{...M.work},visits:F.work.checks+M.work.checks,
     verification:{threshold:rows.reduce((s,x)=>s+x.work.verification,0),face:faceVerification,max:maxVerification},rows};
 }
 function compare(g,deadlines,frozen=null){
   const direct=prepare(g,"direct"),base=run(direct,deadlines);
   if(frozen){
     ok(direct.certificate.lower.length===frozen.certificate.lower.length&&direct.certificate.lower.every((x,i)=>x===frozen.certificate.lower[i]),"frozen continuation");
     for(const d of base.rows){const z=frozen.deadlines.find(x=>x.H===d.H);if(z)ok(d.max.p===z.p&&d.max.cost===(z.c??z.cost),"frozen deadline");}
   }
   const a=prepare(g,"stationary"),b=prepare(g,"coupled");
   ok(a.certificate.lower.every((x,i)=>x===direct.certificate.lower[i])&&b.certificate.lower.every((x,i)=>x===direct.certificate.lower[i]),"all-state parity");
   const sta=run(a,deadlines,base.rows),co=run(b,deadlines,base.rows);
   return {direct:base,stationary:sta,coupled:co,proofSummary:b.stats.pruned,certificate:b.certificate,stationaryCompiler:{work:b.Q.work,checks:b.Q.checks,trace:b.Q.trace}};
 }
 function randomAudit(){
   let seed=0x43425317;function rnd(m){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)%m;}
   const rows=[];let faceChecks=0,maxChecks=0,concreteChecks=0,pruned=0,nonterminal=0;
   for(let k=0;k<24;k++){
     const n=3+rnd(5),g={n,start:rnd(n-1),actions:Array.from({length:n},(_,u)=>u===n-1?[]:[
       {c:1+rnd(9),d:1,out:[[n-1,1]]},
       ...Array.from({length:3},()=>({c:1+rnd(6),d:5,out:[[rnd(n),1],[rnd(n),2],[rnd(n),2]]}))
     ])};
     const s=sparse.solve(g),V=s.cert.lower.map(parse),d=coupling.discover(g,V,{candidateLimit:n}),p=coupling.prune(g,V,d),x=coupling.liftedSSP(g,V,p);
     pruned+=p.checked.removed;nonterminal+=p.checked.nonterminalTransfers;
     const lift=tree=>({...tree,nodes:tree.nodes.map(a=>({...a,a:a.a<0?-1:p.cert.kept[a.u][a.a]}))});
     for(let u=0;u<n-1;u++){
       const a={...g,start:u},b={...p.g,start:u};
       for(const H of [0,1,3]){
         const m=th.maxReach(a,V,H),r=th.maxReach(b,V,H);
         ok(eq(m.point.p,r.point.p)&&eq(m.point.c,r.point.c),"random max parity");maxChecks++;
         const w=risk.evalPolicy(a,V,H,lift(r.policy));ok(eq(w.p,m.point.p)&&eq(w.c,m.point.c),"random max lift");
         for(const lambda of [Z,R(1),R(3),R(8)]){
           const m=th.support(a,V,H,lambda),r=th.support(b,V,H,lambda);
           ok(eq(m.lower,r.lower)&&eq(m.lo.p,r.lo.p)&&eq(m.hi.p,r.hi.p),"random face parity");faceChecks++;
           const l=th.verifyLabels(a,V,H,r.labels,"lower",lambda),lo=risk.evalPolicy(a,V,H,lift(r.loPolicy)),hi=risk.evalPolicy(a,V,H,lift(r.hiPolicy));
           ok(eq(l.value,m.lower)&&eq(lo.p,m.lo.p)&&eq(lo.c,m.lo.c)&&eq(hi.p,m.hi.p)&&eq(hi.c,m.hi.c),"random original witness");concreteChecks+=l.checks;
         }
       }
     }
     rows.push({id:k,n,root:x.cert.lower[g.start],relation:d.final,removed:p.checked.removed,nonterminalTransfers:p.checked.nonterminalTransfers});
   }
   const g={n:2,start:0,actions:[[{c:1,d:2,out:[[0,1],[1,1]]},{c:3,d:1,out:[[1,1]]}],[]]},s=sparse.solve(g),V=s.cert.lower.map(parse),d=coupling.discover(g,V),p=coupling.prune(g,V,d),f=th.support(p.g,V,1,R(2));
   ok(p.checked.removed===0&&fmt(f.lo.p)==="1/2"&&fmt(f.hi.p)==="1"&&fmt(f.lower)==="1","exposed face tie kept");
   const z={n:2,start:0,actions:[[{c:0,d:1,out:[[1,1]]}],[]]};ok(!coupling.verifyRelation(z,[Z,Z],{pairs:[]}).pass,"positive cost contract");
   return {graphs:rows.length,faceChecks,maxChecks,concreteChecks,pruned,nonterminalTransfers:nonterminal,tie:{lo:fmt(f.lo.p),hi:fmt(f.hi.p),lower:fmt(f.lower),retained:p.g.actions[0].length},zeroCostRejected:true,rows};
 }
 return {prepare,liftTable,run,compare,randomAudit};
}
if(typeof module!=="undefined")module.exports={main};
