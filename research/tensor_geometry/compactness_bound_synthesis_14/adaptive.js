"use strict";
// CBS-14: budgeted adaptive supporting prices and probability grids with exact fallback.
function main(core,risk,th,approx){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0;
 function family(g,V,H,{tolerance=R(1,20),approxBudget=3,exactBudget=1000,gated=false,planned=4}={}){
   ok(Number.isInteger(approxBudget)&&approxBudget>=0&&Number.isInteger(exactBudget)&&exactBudget>=0&&cmp(tolerance,Z)>=0,"budgets");
   const direct=g.actions.reduce((s,a)=>s+a.length,0)*H;
   const work={exactCalls:0,maxCalls:0,exactScores:0,maxScores:0,approxCalls:0,approxScores:0,repairScores:0,approxVerification:0,compileScans:0,compileTerms:0,verification:0,cacheHits:0,rejectedGrids:0};
   const exact=new Map(),rounded=new Map(),grids=new Map(),pool=new Map(),duals=[];
   function point(x,policy){
     const k=fmt(x.p)+"|"+fmt(x.c);
     if(!pool.has(k))pool.set(k,{...x,policy});
   }
   function exactAt(l){
     const k=fmt(l);if(exact.has(k)){work.cacheHits++;return exact.get(k);}
     const f=th.support(g,V,H,l);exact.set(k,f);work.exactCalls++;work.exactScores+=f.checks;
     point(f.lo,f.loPolicy);point(f.hi,f.hiPolicy);duals.push({lambda:l,lower:f.lower,labels:f.labels});
     return f;
   }
   const cheap=exactAt(Z);
   let max=null;
   function ensureMax(){
     if(!max){max=th.maxReach(g,V,H);work.maxCalls++;work.maxScores+=max.checks;point(max.point,max.policy);}
     return max;
   }
   function tryGrid(k){
     if(grids.has(k))return grids.get(k);
     const Q=approx.compile(g,V,H,{grid:k,bin:k===4?4:1}),s=Q.stats;
     work.compileScans+=s.rawActions;work.compileTerms+=s.terms;
     // Fixed admission rule, using only static measured counts. Compilation
     // is charged even if rejected. A speculative call should cost no more
     // than one dense pass in surrogate+repair visits, with its amortized
     // compile scans included. Full verifier work is separately counted.
     const estimate=s.surrogateActions+s.repairActions+Math.ceil(s.rawActions/Math.max(1,planned));
     const admitted=!gated||estimate<=direct;
     if(!admitted)work.rejectedGrids++;
     const v={Q,admitted,estimate};grids.set(k,v);return v;
   }
   function approximateAt(k,l){
     const key=k+"|"+fmt(l);if(rounded.has(key)){work.cacheHits++;return rounded.get(key);}
     const q=tryGrid(k);if(!q.admitted)return null;
     const f=approx.support(q.Q,l);rounded.set(key,f);
     work.approxCalls++;work.approxScores+=f.work.surrogate;work.repairScores+=f.work.repair;work.approxVerification+=f.work.verification;
     for(let i=0;i<f.points.length;i++)point(f.points[i],f.policies[i]);
     duals.push({lambda:l,lower:f.lower,labels:f.labels});return f;
   }
   function bounds(alpha){
     const hull=risk.hull([...pool.values()]),j=hull.findIndex(x=>cmp(x.p,alpha)>=0);
     ok(j>=0,"max endpoint available");
     const b=hull[j],a=j===0?b:hull[j-1],beta=j===0||eq(alpha,b.p)?O:div(sub(alpha,a.p),sub(b.p,a.p));
     const p=add(mul(sub(O,beta),a.p),mul(beta,b.p)),upper=add(mul(sub(O,beta),a.c),mul(beta,b.c));
     let best=null,dual=null;for(const d of duals){const l=add(d.lower,mul(d.lambda,alpha));if(best===null||cmp(l,best)>0){best=l;dual=d;}}
     ok(cmp(p,alpha)>=0&&cmp(upper,best)>=0,"valid interval");
     const price=j===0?Z:div(sub(b.c,a.c),sub(b.p,a.p));
     return {a,b,beta,p,upper,lower:best,gap:sub(upper,best),dual,price};
   }
   function query(alpha){
     ok(cmp(alpha,Z)>=0&&cmp(alpha,O)<=0,"target");
     const trace=[],before={...work};
     function finish(x){
       return {...x,trace,delta:Object.fromEntries(Object.keys(work).map(k=>[k,work[k]-before[k]]))};
     }
     if(cmp(cheap.hi.p,alpha)<0){
       const m=ensureMax();
       if(cmp(m.point.p,alpha)<0){
         const c={status:"INFEASIBLE",max_probability:fmt(m.point.p),labels:m.labels,policy:m.policy};
         const check=th.verify(g,V,H,alpha,c);ok(check.pass,"infeasible witness");work.verification+=check.checks;
         return finish({status:c.status,max_probability:c.max_probability,certificate:c});
       }
     }
     let used=0,ex=0,prefer=4;
     for(;;){
       const z=bounds(alpha);
       if(cmp(z.gap,tolerance)<=0){
         const c={status:eq(z.gap,Z)?"CERTIFIED":"BOUNDED",lambda:fmt(z.dual.lambda),beta:fmt(z.beta),p:fmt(z.p),lower:fmt(z.lower),upper:fmt(z.upper),a:z.a.policy,b:z.b.policy,labels:z.dual.labels};
         ok(approx.verifyBound(g,V,H,alpha,c),"independent feasible interval");
         work.verification+=direct;
         return finish({status:c.status,lower:c.lower,upper:c.upper,gap:fmt(z.gap),p:c.p,certificate:c});
       }
       const k=fmt(z.price);
       ok(cmp(z.price,Z)>0,"positive improving secant");
       // Never use approximate faces as true support brackets. The secant
       // is computed solely from attainable concrete policy points.
       let f=null,grid=0;
       if(used<approxBudget&&!exact.has(k)){
         for(const x of prefer===16?[16,4]:[4,16]){
           if(rounded.has(x+"|"+k))continue;
           f=approximateAt(x,z.price);if(f){grid=x;break;}
         }
       }
       if(f){
         used++;
         const w=sub(f.upper,f.lower);
         prefer=cmp(mul(R(2),w),z.gap)>0?16:4;
         trace.push({kind:"approx",grid,price:k,before:[fmt(z.lower),fmt(z.upper)],supportWidth:fmt(w),pool:pool.size});
       }else{
         if(ex>=exactBudget){
           const c={status:"BOUNDED",lambda:fmt(z.dual.lambda),beta:fmt(z.beta),p:fmt(z.p),lower:fmt(z.lower),upper:fmt(z.upper),a:z.a.policy,b:z.b.policy,labels:z.dual.labels};
           ok(approx.verifyBound(g,V,H,alpha,c),"budget interval witness");work.verification+=direct;
           return finish({status:"BUDGET_EXHAUSTED",lower:c.lower,upper:c.upper,gap:fmt(z.gap),p:c.p,certificate:c});
         }
         ok(!exact.has(k),"exact secant cannot repeat with positive gap");
         f=exactAt(z.price);ex++;
         trace.push({kind:"exact",price:k,before:[fmt(z.lower),fmt(z.upper)],pool:pool.size});
       }
       const next=bounds(alpha);
       ok(cmp(next.lower,z.lower)>=0&&cmp(next.upper,z.upper)<=0,"monotone certificate interval");
     }
   }
   return {query,work,grids};
 }
 function controls(){
   const g={n:2,start:0,V:[{},{}],actions:[[{label:"retry",c:1,d:2,out:[[0,1],[1,1]]},{label:"fast",c:3,d:1,out:[[1,1]]}],[]]};
   const V=risk.ssp(g,{arms:false}).cert.lower.map(parse);
   const f=family(g,V,1,{tolerance:Z,approxBudget:0}),a=f.query(R(3,4));
   ok(a.status==="CERTIFIED"&&a.lower==="5/2","exact fallback");
   const b=family(g,V,1,{tolerance:Z,approxBudget:0,exactBudget:0}).query(R(3,4));
   ok(b.status==="BUDGET_EXHAUSTED","budget distinct from infeasibility");
   const z=family(g,V,0,{approxBudget:0}).query(R(1,2));ok(z.status==="INFEASIBLE","deadline witness");
   const c=JSON.parse(JSON.stringify(a.certificate));c.upper="0";ok(!approx.verifyBound(g,V,1,R(3,4),c),"forged upper");
   return {exact:a.lower,budget:b.status,zeroDeadline:z.status,forgedRejected:true};
 }
 return {family,controls};
}
if(typeof module!=="undefined")module.exports={main};
