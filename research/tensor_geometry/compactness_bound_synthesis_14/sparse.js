"use strict";
// CBS-14: sparse exact rational elimination of proper policy equations.
function main(core,model,risk){
 const {ok,R,add,sub,mul,div,cmp,fmt,sum,avalue}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0;
 function evalPolicy(g,pi){
   const n=g.n-1,rows=Array.from({length:n},()=>new Map()),cols=Array.from({length:n},()=>new Set()),active=Array(n).fill(true),rhs=[],order=[],work={pivots:0,eliminations:0,coefficientUpdates:0,fill:0,peakNonzeros:0,maxBits:0};
   let nonzero=0;
   function set(i,j,x){
     const r=rows[i],had=r.has(j),has=x[0]!==0n;
     if(has){r.set(j,x);if(!had){cols[j].add(i);nonzero++;}work.maxBits=Math.max(work.maxBits,(x[0]<0n?-x[0]:x[0]).toString(2).length,x[1].toString(2).length);}
     else if(had){r.delete(j);cols[j].delete(i);nonzero--;}
     work.peakNonzeros=Math.max(work.peakNonzeros,nonzero);
   }
   for(let i=0;i<n;i++){
     set(i,i,O);const a=g.actions[i][pi[i]];ok(a,"policy index");
     for(const [v,w] of a.out)if(v<n)set(i,v,sub(rows[i].get(v)||Z,R(w,a.d)));
     rhs.push([R(a.c),O]);
   }
   for(let k=0;k<n;k++){
     let j=-1,score=Infinity;
     for(let i=0;i<n;i++)if(active[i]){
       const s=(rows[i].size-1)*(cols[i].size-1);
       if(s<score){score=s;j=i;}
     }
     const pivot=rows[j].get(j);ok(pivot&&cmp(pivot,Z)>0,"positive proper pivot");
     const tail=[...rows[j]].filter(([i])=>i!==j);
     const saved={j,pivot,tail,rhs:rhs[j].slice()};order.push(saved);work.pivots++;
     for(const i of [...cols[j]])if(i!==j){
       const factor=div(rows[i].get(j),pivot);set(i,j,Z);work.eliminations++;
       for(const [v,x] of tail){
         const had=rows[i].has(v),z=sub(rows[i].get(v)||Z,mul(factor,x));
         if(!had&&z[0]!==0n)work.fill++;
         set(i,v,z);work.coefficientUpdates++;
       }
       rhs[i]=rhs[i].map((x,l)=>sub(x,mul(factor,rhs[j][l])));
     }
     for(const [i] of [...rows[j]])set(j,i,Z);active[j]=false;
   }
   const U=Array(g.n).fill(Z),W=U.slice();
   for(const {j,pivot,tail,rhs} of order.reverse()){
     U[j]=div(sub(rhs[0],sum(tail.map(([i,x])=>mul(x,U[i])))),pivot);
     W[j]=div(sub(rhs[1],sum(tail.map(([i,x])=>mul(x,W[i])))),pivot);
   }
   for(let i=0;i<n;i++){
     const a=g.actions[i][pi[i]];
     ok(cmp(U[i],Z)>=0&&cmp(W[i],O)>=0&&eq(U[i],avalue(g,a,U))&&eq(W[i],add(O,sum(a.out.map(([v,w])=>mul(R(w,a.d),W[v]))))),"exact evaluation equations");
   }
   return {U,W,work};
 }
 function solve(g){
   const seed=model.support(g);ok(seed.proper,"proper seed");let pi=seed.pi.slice(),seen=new Set(),trace=[],previous=null,strict=[];
   for(let k=0;k<1000;k++){
     const key=pi.join(",");ok(!seen.has(key),"repeat");seen.add(key);
     const {U,W,work}=evalPolicy(g,pi);
     if(previous)ok(U.every((u,i)=>cmp(u,previous[i])<=0)&&strict.some(i=>cmp(U[i],previous[i])<0),"strict improvement");
     const next=pi.slice();strict=[];let checks=0;
     for(let u=0;u<g.n-1;u++){
       let b=U[u];for(let i=0;i<g.actions[u].length;i++){
         const q=avalue(g,g.actions[u][i],U);checks++;if(cmp(q,b)<0){b=q;next[u]=i;}
       }
       if(next[u]!==pi[u])strict.push(u);
     }
     trace.push({root:fmt(U[g.start]),changed:strict.length,checks,work});
     if(!strict.length){
       const cert={policy:pi,lower:U.map(fmt),upper:U.map(fmt),steps:W.map(fmt)};
       ok(risk.verifySSP(g,cert),"independent all-state certificate");
       return {root:cert.lower[g.start],cert,trace};
     }
     // Old U is a drift certificate for the improved policy (all fees >=1).
     for(let u=0;u<g.n-1;u++){
       const a=g.actions[u][next[u]];
       ok(cmp(U[u],add(O,sum(a.out.map(([v,w])=>mul(R(w,a.d),U[v])))))>=0,"positive improved drift");
     }
     previous=U;pi=next;
   }
   throw Error("iteration budget");
 }
 return {evalPolicy,solve};
}
if(typeof module!=="undefined")module.exports={main};
