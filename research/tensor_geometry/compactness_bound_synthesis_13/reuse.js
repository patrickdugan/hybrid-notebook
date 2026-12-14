"use strict";
// CBS-13: exact distribution quotient reusable across horizons and supporting prices.
function main(core,risk,threshold){
 const {ok,R,add,sub,mul,cmp,fmt,sum}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0;
 function compile(g,V,H){
   const n=g.n,t=n-1,levels=[],ids=[],lifts=[],stats={states:0,classes:0,rawActions:0,quotientActions:0,uniqueStateActions:0,distributionTerms:0};
   for(let h=0;h<=H;h++){
     const level=[],P=[],lift=[],keys=new Map();
     for(let u=0;u<n;u++){
       let key,entry,map=null;
       if(h===0||u===t){
         entry={boundary:true,p:u===t?O:Z,c:u===t?Z:V[u],actions:[]};
         key="B|"+fmt(entry.p)+"|"+fmt(entry.c);
       }else{
         const dist=new Map();
         for(let j=0;j<g.actions[u].length;j++){
           const a=g.actions[u][j],m=new Map();
           for(const [v,w] of a.out){const c=ids[h-1][v];m.set(c,(m.get(c)||0n)+BigInt(w));stats.distributionTerms++;}
           ok([...m.values()].reduce((x,y)=>x+y,0n)===BigInt(a.d),"mass");
           const out=[...m].sort((a,b)=>a[0]-b[0]).map(([v,w])=>[v,R(w,a.d)]);
           const k=out.map(([v,w])=>v+":"+fmt(w)).join(",");
           const old=dist.get(k);
           if(!old||a.c<old.c)dist.set(k,{dist:k,c:a.c,out,j});
           stats.rawActions++;
         }
         const actions=[...dist.values()].sort((a,b)=>a.dist<b.dist?-1:a.dist>b.dist?1:a.c-b.c);
         map=actions.map(x=>x.j);entry={boundary:false,actions:actions.map(({c,out})=>({c,out}))};
         key="I|"+actions.map(x=>x.c+"@"+x.dist).join(";");
         stats.uniqueStateActions+=actions.length;
       }
       if(!keys.has(key)){keys.set(key,level.length);level.push(entry);stats.quotientActions+=entry.actions.length;}
       P[u]=keys.get(key);lift[u]=map;
     }
     stats.states+=n;stats.classes+=level.length;levels.push(level);ids.push(P);lifts.push(lift);
   }
   return {g,V,H,levels,ids,lifts,stats};
 }
 function family(Q){
   const {g,V,levels,ids,lifts}=Q,cache=new Map(),work={prices:0,layerBuilds:0,checks:0,reusedLayers:0,queries:0};
   function support(H,lambda){
     ok(Number.isInteger(H)&&H>=0&&H<=Q.H&&cmp(lambda,Z)>=0,"query horizon/price");
     const k=fmt(lambda);
     if(!cache.has(k)){cache.set(k,{D:[],L:[],U:[],lo:[],hi:[]});work.prices++;}
     const a=cache.get(k),{D,L,U,lo,hi}=a;let checks=0;
     work.queries++;work.reusedLayers+=Math.min(H+1,D.length);
     for(let h=D.length;h<=H;h++){
       const d=[],l=[],r=[],pl=[],ph=[];
       for(const s of levels[h]){
         if(s.boundary){d.push(sub(s.c,mul(lambda,s.p)));l.push(s.p);r.push(s.p);pl.push(-1);ph.push(-1);continue;}
         let best=null,pmin=null,pmax=null,i0=-1,i1=-1;
         for(let i=0;i<s.actions.length;i++){
           const x=s.actions[i],exp=xs=>sum(x.out.map(([v,w])=>mul(w,xs[v])));
           const q=add(R(x.c),exp(D[h-1]));checks++;
           const rel=best===null?-1:cmp(q,best);
           if(rel<=0){
             const x0=exp(L[h-1]),x1=exp(U[h-1]);
             if(rel<0){best=q;pmin=x0;pmax=x1;i0=i1=i;}
             else{if(cmp(x0,pmin)<0){pmin=x0;i0=i;}if(cmp(x1,pmax)>0){pmax=x1;i1=i;}}
           }
         }
         ok(best!==null,"nonempty action class");
         d.push(best);l.push(pmin);r.push(pmax);pl.push(i0);ph.push(i1);
       }
       D.push(d);L.push(l);U.push(r);lo.push(pl);hi.push(ph);work.layerBuilds++;
     }
     work.checks+=checks;
     const j=ids[H][g.start],lower=D[H][j],p=L[H][j],q=U[H][j];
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
     const l=tree(lo),r=tree(hi),x=risk.evalPolicy(g,V,H,l),y=risk.evalPolicy(g,V,H,r);
     ok(eq(x.p,p)&&eq(y.p,q)&&eq(sub(x.c,mul(lambda,p)),lower)&&eq(sub(y.c,mul(lambda,q)),lower),"concrete lift");
     const labels=D.slice(0,H+1).map((xs,h)=>ids[h].map(c=>fmt(xs[c])));
     return {lambda,lower,lo:x,hi:y,loPolicy:l,hiPolicy:r,labels,checks};
   }
   return {support,work};
 }
 function support(Q,lambda){return family(Q).support(Q.H,lambda);}
 function controls(){
   const g={n:4,start:0,V:[{},{},{},{}],actions:[
     [{c:1,d:8,out:[[1,1],[2,5],[3,2]]},{c:1,d:8,out:[[1,2],[2,4],[3,2]]}],
     [{c:4,d:1,out:[[3,1]]},{c:9,d:1,out:[[3,1]]}],
     [{c:4,d:1,out:[[3,1]]}],[]]};
   const V=risk.ssp(g,{arms:false}).cert.lower.map(core.parse),Q=compile(g,V,2),a=support(Q,R(3)),b=threshold.support(g,V,2,R(3));
   ok(eq(a.lower,b.lower)&&eq(a.lo.p,b.lo.p)&&eq(a.hi.p,b.hi.p),"equivalent distribution quotient");
   ok(Q.ids[1][1]===Q.ids[1][2]&&Q.levels[2][Q.ids[2][0]].actions.length===1,"aggregate mass and dominated fee");
   return {stats:Q.stats,root:fmt(a.lower),p:fmt(a.lo.p)};
 }
 return {compile,support,family,controls};
}
if(typeof module!=="undefined")module.exports={main};
