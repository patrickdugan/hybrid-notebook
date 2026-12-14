"use strict";
// CBS-13: rounded transition signatures with exact classwise downward Bellman repair.
function main(core,risk,th){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse,sum,gcd}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0,max=(a,b)=>cmp(a,b)>=0?a:b,min=(a,b)=>cmp(a,b)<=0?a:b;
 const exp=(a,L)=>sum(a.out.map(([i,p])=>mul(p,L[i])));
 function distribution(a,P){
   const m=new Map();for(const [v,w] of a.out){const j=P[v];m.set(j,(m.get(j)||0n)+BigInt(w));}
   ok([...m.values()].reduce((s,x)=>s+x,0n)===BigInt(a.d),"mass");
   return [...m].sort((a,b)=>a[0]-b[0]).map(([i,p])=>[i,R(p,a.d)]);
 }
 function signature(out){return out.map(([i,p])=>i+":"+fmt(p)).join(",");}
 function quantize(out,k){
   const K=BigInt(k),a=out.map(([i,p])=>({i,n:p[0]*K/p[1],r:R(p[0]*K%p[1],p[1])}));
   let left=K-a.reduce((s,x)=>s+x.n,0n);
   a.sort((x,y)=>cmp(y.r,x.r)||x.i-y.i);
   for(let i=0;left>0n;i++,left--)a[i].n++;
   return a.filter(x=>x.n>0n).sort((a,b)=>a.i-b.i).map(x=>[x.i,R(x.n,K)]);
 }
 function tv(a,b){
   const m=new Map(a);for(const [i,p] of b)m.set(i,sub(m.get(i)||Z,p));
   return div(sum([...m.values()].map(x=>x[0]<0n?R(-x[0],x[1]):x)),R(2));
 }
 function compile(g,V,H,{grid=4,bin=4}={}){
   ok(Number.isInteger(grid)&&grid>=1&&grid<=64&&Number.isInteger(bin)&&bin>=1,"quantization");
   const levels=[],ids=[],lifts=[],stats={concrete:0,classes:0,rawActions:0,surrogateActions:0,repairActions:0,terms:0,maxTV:"0"};
   let maxTV=Z;
   for(let h=0;h<=H;h++){
     const level=[],P=[],lift=[],keys=new Map();
     for(let u=0;u<g.n;u++){
       const terminal=u===g.n-1;
       let k,s,actions=null,exact=null,stateTV=Z;
       if(terminal||h===0){
         const p=terminal?O:Z,c=terminal?Z:R((V[u][0]/(V[u][1]*BigInt(bin)))*BigInt(bin));
         ok(cmp(V[u],Z)>=0&&cmp(c,V[u])<=0,"boundary rounding");
         k="B|"+fmt(p)+"|"+fmt(c);s={boundary:true,p,c,actions:[],exact:[]};
       }else{
         const sm=new Map(),em=new Map();
         for(let j=0;j<g.actions[u].length;j++){
           const a=g.actions[u][j],out=distribution(a,ids[h-1]),q=quantize(out,grid),sig=signature(q),es=signature(out);
           stateTV=max(stateTV,tv(out,q));maxTV=max(maxTV,stateTV);stats.rawActions++;stats.terms+=a.out.length;
           const x={c:a.c,out:q,j,sig},y={c:a.c,out};
           if(!sm.has(sig)||a.c<sm.get(sig).c)sm.set(sig,x);
           if(!em.has(es)||a.c<em.get(es).c)em.set(es,y);
         }
         actions=[...sm.values()].sort((a,b)=>a.sig<b.sig?-1:a.sig>b.sig?1:a.c-b.c);exact=em;
         k="I|"+actions.map(x=>x.c+"@"+x.sig).join(";");
         s={boundary:false,actions:actions.map(({c,out})=>({c,out})),exact:new Map(),tv:Z};
       }
       if(!keys.has(k)){keys.set(k,level.length);level.push(s);}
       const c=keys.get(k);P.push(c);lift.push(actions?actions.map(x=>x.j):null);
       if(exact)level[c].tv=max(level[c].tv,stateTV);
       if(exact)for(const [sig,a] of exact){
         const m=level[c].exact;if(!m.has(sig)||a.c<m.get(sig).c)m.set(sig,a);
       }
     }
     for(const s of level)if(!s.boundary){s.exact=[...s.exact.values()];stats.surrogateActions+=s.actions.length;stats.repairActions+=s.exact.length;}
     stats.concrete+=g.n;stats.classes+=level.length;
     levels.push(level);ids.push(P);lifts.push(lift);
   }
   stats.maxTV=fmt(maxTV);
   return {g,V,H,levels,ids,lifts,stats,grid,bin};
 }
 function support(Q,lambda){
   const {g,V,H,levels,ids,lifts}=Q,D=[],L=[],E=[],Eglobal=[],pmin=[],pmax=[],lo=[],hi=[];
   const work={surrogate:0,repair:0,verification:0};let peakResidual=Z;
   for(let h=0;h<=H;h++){
     const d=[],l=[],e=[],eG=[],p=[],q=[],a=[],b=[];
     for(const s of levels[h]){
       if(s.boundary){const x=sub(s.c,mul(lambda,s.p));d.push(x);l.push(x);e.push(Z);eG.push(Z);p.push(s.p);q.push(s.p);a.push(-1);b.push(-1);continue;}
       let best=null,p0=null,p1=null,i0=-1,i1=-1;
       for(let i=0;i<s.actions.length;i++){
         const x=s.actions[i],v=add(R(x.c),exp(x,D[h-1]));work.surrogate++;
         const rel=best===null?-1:cmp(v,best);
         if(rel<=0){const x0=exp(x,pmin[h-1]),x1=exp(x,pmax[h-1]);
           if(rel<0){best=v;p0=x0;p1=x1;i0=i1=i;}
           else {if(cmp(x0,p0)<0){p0=x0;i0=i;}if(cmp(x1,p1)>0){p1=x1;i1=i;}}
         }
       }
       // Exact classwise residual correction using every original distribution
       // (only identical distributions with higher fees were removed).
       let cap=best,res=Z;
       for(const x of s.exact){
         const raw=add(R(x.c),exp(x,D[h-1])),safe=add(R(x.c),exp(x,L[h-1]));work.repair++;
         res=max(res,sub(best,raw));cap=min(cap,safe);
       }
       const span=sub(D[h-1].reduce(max),D[h-1].reduce(min));
       ok(cmp(res,mul(s.tv,span))<=0,"TV oscillation bound");
       peakResidual=max(peakResidual,res);
       const maxE=Eglobal[h-1].reduce(max,Z),global=add(res,maxE),err=sub(best,cap);
       ok(cmp(err,Z)>=0&&cmp(err,global)<=0,"localized propagation dominates uniform");
       d.push(best);l.push(cap);e.push(err);eG.push(global);p.push(p0);q.push(p1);a.push(i0);b.push(i1);
     }
     D.push(d);L.push(l);E.push(e);Eglobal.push(eG);pmin.push(p);pmax.push(q);lo.push(a);hi.push(b);
   }
   // Exact boundary values are a strengthening of rounded-down boundary labels.
   const labels=L.map((xs,h)=>ids[h].map((c,u)=>fmt(h===0?u===g.n-1?sub(Z,lambda):V[u]:xs[c])));
   const v=th.verifyLabels(g,V,H,labels,"lower",lambda);work.verification=v.checks;
   function tree(pi){
     const nodes=[],seen=new Map();
     function visit(h,u){
       const k=h+"|"+u;if(seen.has(k))return seen.get(k);
       const j=nodes.length;seen.set(k,j);nodes.push(null);
       const i=pi[h][ids[h][u]],a=i<0?-1:lifts[h][u][i];
       nodes[j]={h,u,a,kids:a<0?[]:g.actions[u][a].out.map(([v])=>visit(h-1,v))};return j;
     }
     return {root:visit(H,g.start),nodes};
   }
   const a=tree(lo),b=tree(hi),x=risk.evalPolicy(g,V,H,a),y=risk.evalPolicy(g,V,H,b),k=ids[H][g.start];
   const lower=L[H][k],surrogate=D[H][k],upper=min(sub(x.c,mul(lambda,x.p)),sub(y.c,mul(lambda,y.p)));
   ok(eq(lower,v.value)&&cmp(lower,upper)<=0,"certified support interval");
   return {lambda,lower,upper,surrogate,uniformLower:sub(surrogate,Eglobal[H][k]),correction:E[H][k],peakResidual,policies:[a,b],points:[x,y],labels,work};
 }
 function verifyBound(g,V,H,alpha,c){
   try{
     const lambda=parse(c.lambda),beta=parse(c.beta);
     ok(cmp(lambda,Z)>=0&&cmp(alpha,Z)>=0&&cmp(alpha,O)<=0&&cmp(beta,Z)>=0&&cmp(beta,O)<=0,"domain");
     const L=th.verifyLabels(g,V,H,c.labels,"lower",lambda).value;
     const a=risk.evalPolicy(g,V,H,c.a),b=risk.evalPolicy(g,V,H,c.b);
     const p=add(mul(sub(O,beta),a.p),mul(beta,b.p)),cost=add(mul(sub(O,beta),a.c),mul(beta,b.c)),lower=add(L,mul(lambda,alpha));
     ok(cmp(p,alpha)>=0&&eq(p,parse(c.p))&&eq(cost,parse(c.upper))&&eq(lower,parse(c.lower))&&cmp(cost,lower)>=0,"interval witness");
     return true;
   }catch{return false;}
 }
 function query(Q,alphas,prices){
   const {g,V,H}=Q,faces=prices.map(l=>support(Q,l)),points=[];
   for(const f of faces)for(let i=0;i<2;i++)points.push({...f.points[i],policy:f.policies[i]});
   // Cheap concrete policy and exact maximum-reach endpoint as additional
   // feasible candidates. Exact max DP is separately metered, not attributed
   // to approximation. No exact support oracle is used in this search.
   const m=th.maxReach(g,V,H);points.push({...m.point,policy:m.policy});
   // The all-state optimal continuation supplies an exact lambda=0 lower
   // bound and a concrete cheap policy, even if the rounded oracle is loose.
   const pi=g.actions.map((as,u)=>u===g.n-1?-1:as.findIndex(a=>eq(add(R(a.c),sum(a.out.map(([v,w])=>mul(R(w,a.d),V[v])))),V[u])));
   ok(pi.slice(0,-1).every(i=>i>=0),"optimal continuation action");
   const nodes=[],ids=new Map();
   function visit(h,u){
     const k=h+"|"+u;if(ids.has(k))return ids.get(k);
     const i=nodes.length;ids.set(k,i);nodes.push(null);
     const a=h===0||u===g.n-1?-1:pi[u];
     nodes[i]={h,u,a,kids:a<0?[]:g.actions[u][a].out.map(([v])=>visit(h-1,v))};return i;
   }
   const cheap={root:visit(H,g.start),nodes},cp=risk.evalPolicy(g,V,H,cheap);
   ok(eq(cp.c,V[g.start]),"cheap continuation");
   points.push({...cp,policy:cheap});
   const base={lambda:Z,lower:V[g.start],labels:Array.from({length:H+1},()=>V.map(fmt))};
   const duals=[base,...faces];
   const results=[];
   for(const alpha of alphas){
     if(cmp(m.point.p,alpha)<0){
       const cert={status:"INFEASIBLE",max_probability:fmt(m.point.p),labels:m.labels,policy:m.policy};
       ok(th.verify(g,V,H,alpha,cert).pass,"infeasible certificate");
       results.push({target:fmt(alpha),status:"INFEASIBLE",max_probability:cert.max_probability});continue;
     }
     let dual=null,bestL=null,upper=null,witness=null;
     for(const f of duals){const l=add(f.lower,mul(f.lambda,alpha));if(bestL===null||cmp(l,bestL)>0){bestL=l;dual=f;}}
     for(const a of points)for(const b of points){
       if(cmp(a.p,b.p)>0||cmp(b.p,alpha)<0)continue;
       const beta=cmp(a.p,alpha)>=0?Z:eq(a.p,b.p)?O:div(sub(alpha,a.p),sub(b.p,a.p));
       const c=add(mul(sub(O,beta),a.c),mul(beta,b.c));
       if(upper===null||cmp(c,upper)<0){upper=c;witness={a,b,beta};}
     }
     ok(witness,"feasible mixture");
     const {a,b,beta}=witness,p=add(mul(sub(O,beta),a.p),mul(beta,b.p));
     const cert={status:eq(upper,bestL)?"CERTIFIED":"BOUNDED",lambda:fmt(dual.lambda),beta:fmt(beta),p:fmt(p),lower:fmt(bestL),upper:fmt(upper),a:a.policy,b:b.policy,labels:dual.labels};
     ok(verifyBound(g,V,H,alpha,cert),"independent interval");
     results.push({target:fmt(alpha),status:cert.status,p:cert.p,lower:cert.lower,upper:cert.upper,gap:fmt(sub(upper,bestL)),lambda:cert.lambda,beta:cert.beta,certificate:cert});
   }
   return {results,faces,maxChecks:m.checks};
 }
 function controls(){
   const g={n:3,start:0,V:[{},{},{}],actions:[
     [{c:1,d:8,out:[[1,1],[2,7]]},{c:3,d:1,out:[[2,1]]}],
     [{c:8,d:1,out:[[2,1]]}],[]]};
   const V=risk.ssp(g,{arms:false}).cert.lower.map(parse),Q=compile(g,V,1,{grid:2,bin:1}),f=support(Q,Z),r=th.support(g,V,1,Z);
   ok(cmp(f.surrogate,r.lower)<0||cmp(f.surrogate,r.lower)>0,"quantized raw not exact");
   const g2={n:3,start:0,V:[{},{},{}],actions:[
     [{c:1,d:8,out:[[1,7],[2,1]]},{c:10,d:1,out:[[2,1]]}],
     [{c:8,d:1,out:[[2,1]]}],[]]};
   const V2=risk.ssp(g2,{arms:false}).cert.lower.map(parse),f2=support(compile(g2,V2,1,{grid:2,bin:1}),Z);
   ok(cmp(f2.surrogate,V2[0])>0&&eq(f2.lower,V2[0]),"unsafe overestimate corrected");
   const x=query(Q,[R(15,16)],[Z,R(16)]).results[0];
   ok(x.status!=="INFEASIBLE"&&verifyBound(g,V,1,R(15,16),x.certificate),"interval control");
   const bad=JSON.parse(JSON.stringify(x.certificate));bad.labels[1][0]=fmt(add(parse(bad.labels[1][0]),R(100)));
   ok(!verifyBound(g,V,1,R(15,16),bad),"forged correction");
   return {under:{raw:fmt(f.surrogate),lower:fmt(f.lower),exact:fmt(r.lower)},over:{raw:fmt(f2.surrogate),lower:fmt(f2.lower),exact:fmt(V2[0])},forgedRejected:true};
 }
 return {compile,support,query,verifyBound,controls,quantize,tv};
}
if(typeof module!=="undefined")module.exports={main};
