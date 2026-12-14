"use strict";
// CBS-12: exact incremental lexicographic face CEGAR on time-augmented weighted graphs.
function main(core,risk,threshold){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse,sum}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0, key=x=>[fmt(x.d),fmt(x.lo),fmt(x.hi)].join("|");
 const triple=(d,lo,hi)=>({d,lo,hi});
 const equal=(a,b)=>eq(a.d,b.d)&&eq(a.lo,b.lo)&&eq(a.hi,b.hi);
 function combine(xs,w,c=Z){
   let d=c,lo=Z,hi=Z;
   for(let j=0;j<xs.length;j++){d=add(d,mul(w[j],xs[j].d));lo=add(lo,mul(w[j],xs[j].lo));hi=add(hi,mul(w[j],xs[j].hi));}
   return triple(d,lo,hi);
 }
 function merge(a,b){
   if(!a||cmp(b.d,a.d)<0)return b;
   if(cmp(b.d,a.d)>0)return a;
   return triple(a.d,cmp(a.lo,b.lo)<=0?a.lo:b.lo,cmp(a.hi,b.hi)>=0?a.hi:b.hi);
 }
 function feature(v){
   if(v.report!==undefined)return "report:"+v.report;
   if(v.cells)return JSON.stringify([v.phase,v.cells.map(c=>[c[0],c[2],c[3]])]);
   if(v.links)return JSON.stringify([v.phase,v.links.map(a=>a.length)]);
   return "abstract";
 }
 function structure(g,H){
   const n=g.n,t=n-1,N=(H+1)*n,edges=Array.from({length:N},()=>[]),rev=Array.from({length:N},()=>new Set());
   for(let h=1;h<=H;h++)for(let u=0;u<t;u++){
     const i=h*n+u;
     edges[i]=g.actions[u].map(a=>{
       // Canonical distribution on concrete successors, retaining full mass.
       const m=new Map();for(const [v,p] of a.out)m.set(v,(m.get(v)||0)+p);
       ok([...m.values()].reduce((s,x)=>s+x,0)===a.d,"probability mass");
       const vs=[...m.keys()].map(v=>(h-1)*n+v);
       const w=[...m.values()].map(x=>R(x,a.d));
       for(const j of vs)rev[j].add(i);
       return {vs,w,c:R(a.c)};
     });
   }
   return {n,t,N,edges,rev:rev.map(x=>[...x]),root:H*n+g.start};
 }
 function runSupport(g,V,H,lambda,{mode="feature",budget=100000,reference=null}={}){
   const st=structure(g,H),{n,t,N,edges,rev,root}=st;
   const P=Array(N),L=Array(N),Q=Array(N),piLo=Array(N).fill(-1),piHi=piLo.slice(),classes=[],byKey=new Map(),layers=Array.from({length:H+1},()=>[]);
   const work={scores:0,stateUpdates:0,memberReads:0,reverseVisits:0,occupancyStates:0,splitScans:0,fullChecks:0};
   function boundary(i){
     const h=Math.floor(i/n),u=i%n;
     return u===t?triple(sub(Z,lambda),O,O):h===0?triple(V[u],Z,Z):null;
   }
   for(let i=0;i<N;i++){
     const h=Math.floor(i/n),u=i%n,b=boundary(i);
     const k=h+"|"+(b?"B:"+key(b):"I:"+(mode==="feature"?feature(g.V?.[u]||{}):"*"));
     if(!byKey.has(k)){byKey.set(k,classes.length);classes.push({members:[],h,value:null});layers[h].push(classes.length-1);}
     P[i]=byKey.get(k);classes[P[i]].members.push(i);
   }
   const startClasses=classes.length;
   function recalc(i){
     const b=boundary(i);if(b){Q[i]=b;return;}
     let best=null,lo=-1,hi=-1;work.stateUpdates++;
     for(let j=0;j<edges[i].length;j++){
       const a=edges[i][j],v=combine(a.vs.map(k=>L[k]),a.w,a.c);work.scores++;
       const rel=best===null?-1:cmp(v.d,best.d);
       if(rel<0){best=v;lo=j;hi=j;}
       else if(rel===0){
         if(cmp(v.lo,best.lo)<0)lo=j;
         if(cmp(v.hi,best.hi)>0)hi=j;
         best=merge(best,v);
       }
     }
     ok(best&&lo>=0&&hi>=0&&cmp(best.lo,best.hi)<=0,"concrete face");
     Q[i]=best;piLo[i]=lo;piHi[i]=hi;
   }
   function minClass(c){let v=null;for(const i of classes[c].members){v=merge(v,Q[i]);work.memberReads++;}return v;}
   for(const cs of layers)for(const c of cs){const z=classes[c];for(const i of z.members)recalc(i);z.value=minClass(c);for(const i of z.members)L[i]=z.value;}
   function residual(i,arm){
     const d=sub(Q[i].d,L[i].d),p=arm==="lo"?sub(Q[i].lo,L[i].lo):sub(L[i].hi,Q[i].hi);
     ok(cmp(d,Z)>0||eq(d,Z)&&cmp(p,Z)>=0,"lex lower residual");
     return [d,p];
   }
   const lex=(a,b)=>cmp(a[0],b[0])||cmp(a[1],b[1]);
   function occupancy(arm){
     const weights=Array.from({length:classes.length},()=>[Z,Z]),occ=Array(N).fill(Z);occ[root]=O;
     let d=Z,p=Z,rd=Z,rp=Z,mass=Z;
     for(let i=root+ n-1-g.start;i>=0;i--){
       const w=occ[i];if(eq(w,Z))continue;work.occupancyStates++;
       const b=boundary(i);
       if(b){d=add(d,mul(w,b.d));p=add(p,mul(w,b.lo));mass=add(mass,w);continue;}
       const a=edges[i][(arm==="lo"?piLo:piHi)[i]],delta=residual(i,arm),z=weights[P[i]];
       d=add(d,mul(w,a.c));rd=add(rd,mul(w,delta[0]));rp=add(rp,mul(w,delta[1]));
       weights[P[i]]=[add(z[0],mul(w,delta[0])),add(z[1],mul(w,delta[1]))];
       for(let j=0;j<a.vs.length;j++){const k=a.vs[j];occ[k]=add(occ[k],mul(w,a.w[j]));}
     }
     ok(eq(mass,O)&&eq(rd,sub(d,L[root].d))&&eq(rp,arm==="lo"?sub(p,L[root].lo):sub(L[root].hi,p)),"lex telescoping");
     return {d,p,gap:[rd,rp],weights};
   }
   function tree(pi){
     const nodes=[],ids=new Map();
     function rec(i){
       if(ids.has(i))return ids.get(i);
       const k=nodes.length;ids.set(i,k);nodes.push(null);
       const h=Math.floor(i/n),u=i%n,a=boundary(i)?-1:pi[i];
       const kids=a<0?[]:g.actions[u][a].out.map(([v])=>rec((h-1)*n+v));
       nodes[k]={h,u,a,kids};return k;
     }
     return {root:rec(root),nodes};
   }
   const trace=[];
   for(let round=0;round<budget;round++){
     const a=occupancy("lo"),b=occupancy("hi");
     trace.push({classes:classes.length,lower:fmt(L[root].d),lo_gap:a.gap.map(fmt),hi_gap:b.gap.map(fmt)});
     if(lex(a.gap,[Z,Z])===0&&lex(b.gap,[Z,Z])===0){
       // Check all lifted lex inequalities, not just the reached policy.
       for(let i=0;i<N;i++){
         const bd=boundary(i);if(bd){ok(equal(bd,L[i]),"boundary parity");continue;}
         for(const e of edges[i]){
           const v=combine(e.vs.map(k=>L[k]),e.w,e.c);work.fullChecks++;
           ok(cmp(L[i].d,v.d)<0||eq(L[i].d,v.d)&&cmp(L[i].lo,v.lo)<=0&&cmp(L[i].hi,v.hi)>=0,"lifted lex lower");
         }
       }
       const loPolicy=tree(piLo),hiPolicy=tree(piHi),l=risk.evalPolicy(g,V,H,loPolicy),r=risk.evalPolicy(g,V,H,hiPolicy);
       const d=L[root].d;
       ok(eq(l.p,L[root].lo)&&eq(r.p,L[root].hi)&&eq(sub(l.c,mul(lambda,l.p)),d)&&eq(sub(r.c,mul(lambda,r.p)),d),"independent support faces");
       const labels=Array.from({length:H+1},(_,h)=>L.slice(h*n,(h+1)*n).map(x=>fmt(x.d)));
       if(reference)ok(eq(d,reference.lower)&&eq(l.p,reference.lo.p)&&eq(r.p,reference.hi.p),"reference face parity");
       return {lambda,lower:d,lo:l,hi:r,loPolicy,hiPolicy,labels,checks:work.scores,work,rounds:trace.length,classes:classes.length,startClasses,concrete:N,trace};
     }
     let chosen=-1,best=[Z,Z];
     for(let c=0;c<classes.length;c++){
       const z=[add(a.weights[c][0],b.weights[c][0]),add(a.weights[c][1],b.weights[c][1])];work.splitScans++;
       if(lex(z,best)>0){best=z;chosen=c;}
     }
     ok(chosen>=0,"positive lex residual");
     const z=classes[chosen],bins=new Map();
     for(const i of z.members){const k=key(Q[i]);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);}
     ok(bins.size>=2,"strict face split");
     trace[trace.length-1].split={members:z.members.length,children:bins.size,weighted:best.map(fmt)};
     const dirty=Array.from({length:H+1},()=>new Set());
     function assign(i,v){
       const old=L[i];ok(cmp(v.d,old.d)>0||eq(v.d,old.d)&&cmp(v.lo,old.lo)>=0&&cmp(v.hi,old.hi)<=0,"lex monotonicity");
       if(equal(old,v))return;
       L[i]=v;for(const j of rev[i]){dirty[Math.floor(j/n)].add(j);work.reverseVisits++;}
     }
     let first=true;
     for(const members of bins.values()){
       const c=first?chosen:classes.length,v=Q[members[0]];
       if(first){z.members=members;z.value=v;first=false;}
       else classes.push({members,h:z.h,value:v});
       for(const i of members){P[i]=c;assign(i,v);}
     }
     for(let h=z.h+1;h<=H;h++){
       const affected=new Set();
       for(const i of dirty[h]){recalc(i);affected.add(P[i]);}
       for(const c of affected){
         const a=classes[c],v=minClass(c);
         if(!equal(v,a.value)){a.value=v;for(const i of a.members)assign(i,v);}
       }
     }
   }
   return {status:"UNKNOWN",work,trace};
 }
 function search(g,V,H,{mode="feature",budget=10000,provider=null}={}){
   const memo=new Map(),work={calls:0,cacheHits:0,scores:0,fullChecks:0,rounds:0,reverseVisits:0,memberReads:0,occupancyStates:0,splitScans:0,maxCalls:0,maxChecks:0},records=[];
   let maximum=null;
   function get(lambda){
     const k=fmt(lambda);
     if(memo.has(k)){work.cacheHits++;return memo.get(k);}
     const a=provider?provider(lambda):runSupport(g,V,H,lambda,{mode});
     ok(a.lower!==undefined,"support budget");memo.set(k,a);work.calls++;work.rounds+=a.rounds||1;
     for(const z of ["scores","fullChecks","reverseVisits","memberReads","occupancyStates","splitScans"])work[z]+=a.work?.[z]??(z==="scores"?a.checks:0);
     records.push({lambda:k,classes:a.classes,initial:a.startClasses,concrete:a.concrete,rounds:a.rounds,lower:fmt(a.lower),lo:fmt(a.lo.p),hi:fmt(a.hi.p),work:a.work||{scores:a.checks}});
     return a;
   }
   function query(alpha){
     const trail=[];
     function finish(x){const v=threshold.verify(g,V,H,alpha,x);ok(v.pass,"threshold verifier");return {...x,trace:trail,verification:v.checks};}
     function sharp(x,beta,a=x.loPolicy,b=x.hiPolicy){
       const l=risk.evalPolicy(g,V,H,a),r=risk.evalPolicy(g,V,H,b);
       const p=add(mul(sub(O,beta),l.p),mul(beta,r.p)),c=add(mul(sub(O,beta),l.c),mul(beta,r.c));
       return finish({status:"CERTIFIED",lambda:fmt(x.lambda),dual:fmt(x.lower),beta:fmt(beta),p:fmt(p),cost:fmt(c),a,b,labels:x.labels});
     }
     const cheap=get(Z);
     if(cmp(cheap.hi.p,alpha)>=0)return sharp(cheap,O,cheap.hiPolicy,cheap.hiPolicy);
     if(!maximum){maximum=threshold.maxReach(g,V,H);work.maxCalls++;work.maxChecks+=maximum.checks;}else work.cacheHits++;
     if(cmp(maximum.point.p,alpha)<0)return finish({status:"INFEASIBLE",max_probability:fmt(maximum.point.p),labels:maximum.labels,policy:maximum.policy});
     let a=cheap.hi,b=maximum.point;
     for(let i=0;i<budget;i++){
       const lambda=div(sub(b.c,a.c),sub(b.p,a.p)),x=get(lambda);
       trail.push(fmt(lambda));
       if(cmp(x.lo.p,alpha)<=0&&cmp(alpha,x.hi.p)<=0)return sharp(x,eq(x.lo.p,x.hi.p)?O:div(sub(alpha,x.lo.p),sub(x.hi.p,x.lo.p)));
       if(cmp(x.hi.p,alpha)<0){ok(cmp(x.hi.p,a.p)>0,"left progress");a=x.hi;}
       else {ok(cmp(x.lo.p,b.p)<0,"right progress");b=x.lo;}
     }
     return {status:"UNKNOWN",trace:trail};
   }
   return {query,work,records};
 }
 function controls(){
   // Same scalar score at both states; only the exposed reliability intervals
   // differ. An abstraction that tracks cost alone has no refinement witness.
   const g={n:4,start:0,V:[{},{},{},{}],actions:[
     [{c:1,d:2,out:[[1,1],[2,1]]}],
     [{c:1,d:1,out:[[3,1]]}],
     [{c:1,d:1,out:[[1,1]]},{c:2,d:1,out:[[3,1]]}],[]]};
   const s=risk.ssp(g,{arms:false}),V=s.cert.lower.map(parse);
   const x=runSupport(g,V,2,Z,{mode:"coarse",reference:threshold.support(g,V,2,Z)});
   ok(fmt(x.lo.p)==="1/2"&&fmt(x.hi.p)==="1","tie extremes");
   // Pure tie-gap fixture: coarse physical features deliberately merge
   // equal-cost continuations having different deadline probabilities.
   const gt={n:5,start:0,V:[{links:[[],[]]},{links:[[0],[]]},{links:[[1],[]]},{links:[[],[0]]},{}],actions:[
     [{c:1,d:2,out:[[1,1],[2,1]]}],
     [{c:2,d:1,out:[[4,1]]}],
     [{c:1,d:1,out:[[3,1]]}],
     [{c:1,d:1,out:[[4,1]]}],[]]};
   const vt=risk.ssp(gt,{arms:false}).cert.lower.map(parse),xt=runSupport(gt,vt,2,Z,{reference:threshold.support(gt,vt,2,Z)});
   ok(xt.trace[0].lo_gap[0]==="0"&&xt.trace[0].hi_gap[0]==="0"&&xt.trace[0].split.weighted[0]==="0"&&fmt(xt.lo.p)==="1/2"&&fmt(xt.hi.p)==="1/2","pure secondary split");
   // Explicit nonuniform outcome duplication must not become equal class mass.
   const m={n:3,start:0,V:[{},{},{}],actions:[
     [{c:1,d:8,out:[[1,2],[1,4],[2,2]]}],
     [{c:8,d:1,out:[[2,1]]}],[]]};
   const sm=risk.ssp(m,{arms:false}),v=sm.cert.lower.map(parse);
   const y=runSupport(m,v,1,R(2),{mode:"coarse",reference:threshold.support(m,v,1,R(2))});
   ok(fmt(y.lower)==="13/2"&&fmt(y.lo.p)==="1/4","weighted labels");
   return {pure_tie:{trace:xt.trace,lo:fmt(xt.lo.p),hi:fmt(xt.hi.p)},tie:{lo:fmt(x.lo.p),hi:fmt(x.hi.p),rounds:x.rounds,trace:x.trace},weighted:{lower:fmt(y.lower),p:fmt(y.lo.p)},budget:runSupport(g,V,2,Z,{budget:0}).status};
 }
 return {runSupport,search,controls};
}
if(typeof module!=="undefined")module.exports={main};
