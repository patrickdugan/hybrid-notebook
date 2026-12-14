"use strict";
// CBS-15: matched concrete/structural prefix reuse, including max-reach tables.
function main(core,risk,th,reuse){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse,sum}=core,Z=R(0),O=R(1),eq=(a,b)=>cmp(a,b)===0,wire=x=>({p:fmt(x.p),c:fmt(x.c)});
 // Concrete baseline: one stationary action table shared by every interior
 // time layer. No structural grouping or action dominance elimination.
 function identity(g,V,H){
   const n=g.n,t=n-1,I=Array.from({length:n},(_,u)=>u);
   const boundary=V.map((c,u)=>({boundary:true,p:u===t?O:Z,c:u===t?Z:c,actions:[]}));
   let terms=0,scans=0;
   const layer=g.actions.map((as,u)=>u===t?boundary[t]:({boundary:false,actions:as.map(a=>{
     scans++;terms+=a.out.length;
     return {c:a.c,out:a.out.map(([v,w])=>[v,R(w,a.d)])};
   })}));
   const lift=g.actions.map(as=>as.map((_,j)=>j));
   return {g,V,H,levels:[boundary,...Array(H).fill(layer)],ids:Array(H+1).fill(I),lifts:[Array(n).fill(null),...Array(H).fill(lift)],stats:{states:(H+1)*n,classes:(H+1)*n,rawActions:scans,distributionTerms:terms,quotientActions:H*scans}};
 }
 function maximumFamily(Q){
   const {g,V,levels,ids,lifts}=Q,P=[],C=[],pi=[],work={checks:0,layerBuilds:0,reusedLayers:0,queries:0};
   function query(H){
     ok(H>=0&&H<=Q.H,"horizon");work.queries++;work.reusedLayers+=Math.min(H+1,P.length);let checks=0;
     for(let h=P.length;h<=H;h++){
       const p=[],c=[],pol=[];
       for(const s of levels[h]){
         if(s.boundary){p.push(s.p);c.push(s.c);pol.push(-1);continue;}
         let bp=null,bc=null,bi=-1;
         for(let i=0;i<s.actions.length;i++){
           const a=s.actions[i],ex=x=>sum(a.out.map(([v,w])=>mul(w,x[v])));
           const x=ex(P[h-1]),y=add(R(a.c),ex(C[h-1]));checks++;
           if(bp===null||cmp(x,bp)>0||eq(x,bp)&&cmp(y,bc)<0){bp=x;bc=y;bi=i;}
         }
         ok(bi>=0,"max action");p.push(bp);c.push(bc);pol.push(bi);
       }
       P.push(p);C.push(c);pi.push(pol);work.layerBuilds++;
     }
     work.checks+=checks;
     const nodes=[],seen=new Map();
     function visit(h,u){
       const k=h+"|"+u;if(seen.has(k))return seen.get(k);
       const j=nodes.length;seen.set(k,j);nodes.push(null);
       const i=pi[h][ids[h][u]],a=i<0?-1:lifts[h][u][i];
       nodes[j]={h,u,a,kids:a<0?[]:g.actions[u][a].out.map(([v])=>visit(h-1,v))};return j;
     }
     const policy={root:visit(H,g.start),nodes},point=risk.evalPolicy(g,V,H,policy),k=ids[H][g.start];
     ok(eq(point.p,P[H][k])&&eq(point.c,C[H][k]),"max lift");
     const labels=P.slice(0,H+1).map((a,h)=>ids[h].map(i=>fmt(a[i])));
     return {point,policy,labels,checks};
   }
   return {query,work};
 }
 function search(g,V,H,F,M){
   const memo=new Map();let mx=null;const work={supportCalls:0,maxCalls:0,checks:0,verification:0};
   function support(l){const k=fmt(l);if(!memo.has(k)){const a=F.support(H,l);memo.set(k,a);work.supportCalls++;work.checks+=a.checks;}return memo.get(k);}
   function maximum(){if(!mx){mx=M.query(H);work.maxCalls++;work.checks+=mx.checks;}return mx;}
   function query(alpha){
     const cheap=support(Z),trail=[];
     function finish(c){const x=th.verify(g,V,H,alpha,c);ok(x.pass,"independent query");work.verification+=x.checks;return {...c,trail};}
     function sharp(x,beta,a=x.loPolicy,b=x.hiPolicy){
       const l=risk.evalPolicy(g,V,H,a),r=risk.evalPolicy(g,V,H,b);
       const p=add(mul(sub(O,beta),l.p),mul(beta,r.p)),c=add(mul(sub(O,beta),l.c),mul(beta,r.c));
       return finish({status:"CERTIFIED",lambda:fmt(x.lambda),dual:fmt(x.lower),beta:fmt(beta),p:fmt(p),cost:fmt(c),a,b,labels:x.labels});
     }
     if(cmp(cheap.hi.p,alpha)>=0)return sharp(cheap,O,cheap.hiPolicy,cheap.hiPolicy);
     const m=maximum();
     if(cmp(m.point.p,alpha)<0)return finish({status:"INFEASIBLE",max_probability:fmt(m.point.p),labels:m.labels,policy:m.policy});
     let a=cheap.hi,b=m.point;
     for(let i=0;i<10000;i++){
       const l=div(sub(b.c,a.c),sub(b.p,a.p)),x=support(l);
       ok(cmp(l,Z)>0,"secant price");
       trail.push(fmt(l));
       if(cmp(x.lo.p,alpha)<=0&&cmp(alpha,x.hi.p)<=0)return sharp(x,eq(x.lo.p,x.hi.p)?O:div(sub(alpha,x.lo.p),sub(x.hi.p,x.lo.p)));
       if(cmp(x.hi.p,alpha)<0){ok(cmp(x.hi.p,a.p)>0,"left progress");a=x.hi;}
       else{ok(cmp(x.lo.p,b.p)<0,"right progress");b=x.lo;}
     }
     throw Error("query budget");
   }
   return {query,work};
 }
 function run(g,V,deadlines,mode,expected=null){
   const H=Math.max(...deadlines.map(x=>x.H)),Q=mode==="identity"?identity(g,V,H):reuse.compile(g,V,H),F=reuse.family(Q),M=maximumFamily(Q);
   const rows=[];
   for(let i=0;i<deadlines.length;i++){
     const d=deadlines[i],faces=[],oracle={support:(h,l)=>{
       const a=F.support(h,l);
       if(expected){
         const z=expected[i].supports.find(x=>x.lambda===fmt(l));
         ok(z&&z.lower===fmt(a.lower)&&z.pmin===fmt(a.lo.p)&&z.pmax===fmt(a.hi.p),"frozen face parity");
       }
       faces.push({lambda:fmt(l),lower:fmt(a.lower),pmin:fmt(a.lo.p),pmax:fmt(a.hi.p)});return a;
     }},s=search(g,V,d.H,oracle,M),res=d.targets.map(a=>s.query(typeof a==="string"?parse(a):a));
     if(expected)ok(res.every((x,j)=>{const y=expected[i].targets[j];return x.status===y.status&&(x.status==="CERTIFIED"?x.cost===y.cost:x.max_probability===y.max_probability);}),"reference query parity");
     rows.push({H:d.H,faces,targets:res.map(x=>({status:x.status,cost:x.cost??null,max_probability:x.max_probability??null,p:x.p??null,lambda:x.lambda??null,trail:x.trail})),work:s.work});
   }
   return {mode,stats:Q.stats,support:{...F.work},maximum:{...M.work},visits:F.work.checks+M.work.checks,verification:rows.reduce((s,x)=>s+x.work.verification,0),rows};
 }
 return {identity,maximumFamily,search,run};
}
if(typeof module!=="undefined")module.exports={main};
