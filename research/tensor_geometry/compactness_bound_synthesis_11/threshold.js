"use strict";
// CBS-11: exact threshold-directed supporting-price search with independent local certificates.
function main(core,risk){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse,sum}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0;
 function expectation(a,x){return sum(a.out.map(([v,w])=>mul(R(w,a.d),x[v])));}
 function point(p,c){return {p,c};}
 function wire(x){return {p:fmt(x.p),c:fmt(x.c)};}
 function tree(g,H,choices){
   const nodes=[],ids=new Map(),t=g.n-1;
   function rec(h,u){
     const key=h+"|"+u;if(ids.has(key))return ids.get(key);
     const i=nodes.length;ids.set(key,i);nodes.push(null);
     const a=h===0||u===t?-1:choices[h][u];
     ok(a===-1||g.actions[u][a],"tree action");
     nodes[i]={h,u,a,kids:a<0?[]:g.actions[u][a].out.map(([v])=>rec(h-1,v))};return i;
   }
   return {root:rec(H,g.start),nodes};
 }
 // One scalar pass computes both extreme reliability policies on an exposed face.
 function support(g,V,H,lambda){
   ok(cmp(lambda,Z)>=0,"nonnegative price");
   const t=g.n-1,D=[V.map((v,u)=>u===t?sub(Z,lambda):v)],
     lo=[V.map((_,u)=>u===t?O:Z)],hi=[lo[0].slice()],
     pl=[Array(g.n).fill(-1)],ph=[pl[0].slice()];
   let checks=0;
   for(let h=1;h<=H;h++){
     const d=[],l=[],r=[],il=[],ir=[];
     for(let u=0;u<g.n;u++){
       if(u===t){d.push(sub(Z,lambda));l.push(O);r.push(O);il.push(-1);ir.push(-1);continue;}
       let best=null,pmin=null,pmax=null,amin=-1,amax=-1;
       for(let i=0;i<g.actions[u].length;i++){
         const a=g.actions[u][i],q=add(R(a.c),expectation(a,D[h-1]));checks++;
         const rel=best===null?-1:cmp(q,best);
         if(rel<=0){
           const x=expectation(a,lo[h-1]),y=expectation(a,hi[h-1]);
           if(rel<0){best=q;pmin=x;pmax=y;amin=i;amax=i;}
           else{
             if(cmp(x,pmin)<0){pmin=x;amin=i;}
             if(cmp(y,pmax)>0){pmax=y;amax=i;}
           }
         }
       }
       ok(best!==null&&cmp(pmin,pmax)<=0,"face bounds");
       d.push(best);l.push(pmin);r.push(pmax);il.push(amin);ir.push(amax);
     }
     D.push(d);lo.push(l);hi.push(r);pl.push(il);ph.push(ir);
   }
   const d=D[H][g.start],a=lo[H][g.start],b=hi[H][g.start];
   return {lambda,lower:d,lo:point(a,add(d,mul(lambda,a))),hi:point(b,add(d,mul(lambda,b))),
     loPolicy:tree(g,H,pl),hiPolicy:tree(g,H,ph),labels:D.map(x=>x.map(fmt)),checks};
 }
 // Lexicographic maximum probability, then minimum expected total cost.
 function maxReach(g,V,H){
   const t=g.n-1,P=[V.map((_,u)=>u===t?O:Z)],C=[V.slice()],pol=[Array(g.n).fill(-1)];let checks=0;
   for(let h=1;h<=H;h++){
     const p=[],c=[],pi=[];
     for(let u=0;u<g.n;u++){
       if(u===t){p.push(O);c.push(Z);pi.push(-1);continue;}
       let bp=null,bc=null,bi=-1;
       for(let i=0;i<g.actions[u].length;i++){
         const a=g.actions[u][i],x=expectation(a,P[h-1]),y=add(R(a.c),expectation(a,C[h-1]));checks++;
         if(bp===null||cmp(x,bp)>0||eq(x,bp)&&cmp(y,bc)<0){bp=x;bc=y;bi=i;}
       }
       p.push(bp);c.push(bc);pi.push(bi);
     }
     P.push(p);C.push(c);pol.push(pi);
   }
   return {point:point(P[H][g.start],C[H][g.start]),policy:tree(g,H,pol),labels:P.map(x=>x.map(fmt)),checks};
 }
 function verifyLabels(g,V,H,labels,kind,lambda=Z){
   ok(Array.isArray(labels)&&labels.length===H+1&&labels.every(x=>Array.isArray(x)&&x.length===g.n),"label shape");
   const L=labels.map(x=>x.map(s=>{ok(typeof s==="string"&&/^-?\d+(\/[1-9]\d*)?$/.test(s),"fraction");return parse(s);}));
   const t=g.n-1;let checks=0;
   for(let h=0;h<=H;h++)for(let u=0;u<g.n;u++){
     if(h===0||u===t){
       const x=kind==="max"?u===t?O:Z:u===t?sub(Z,lambda):V[u];
       ok(eq(L[h][u],x),"boundary");
     }else for(const a of g.actions[u]){
       const x=expectation(a,L[h-1]);
       ok(kind==="max"?cmp(L[h][u],x)>=0:cmp(L[h][u],add(R(a.c),x))<=0,"local bound");checks++;
     }
     if(kind==="max")ok(cmp(L[h][u],Z)>=0&&cmp(L[h][u],O)<=0,"probability range");
   }
   return {value:L[H][g.start],checks};
 }
 function verify(g,V,H,alpha,cert){
   try{
     ok(cmp(alpha,Z)>=0&&cmp(alpha,O)<=0,"target");
     if(cert.status==="INFEASIBLE"){
       const L=verifyLabels(g,V,H,cert.labels,"max"),w=risk.evalPolicy(g,V,H,cert.policy);
       ok(eq(L.value,w.p)&&eq(w.p,parse(cert.max_probability))&&cmp(w.p,alpha)<0,"impossible target");
       return {pass:true,checks:L.checks};
     }
     ok(cert.status==="CERTIFIED","status");
     const lambda=parse(cert.lambda),beta=parse(cert.beta);
     ok(cmp(lambda,Z)>=0&&cmp(beta,Z)>=0&&cmp(beta,O)<=0,"mixture");
     const L=verifyLabels(g,V,H,cert.labels,"lower",lambda);
     ok(eq(L.value,parse(cert.dual)),"dual root");
     const a=risk.evalPolicy(g,V,H,cert.a),b=risk.evalPolicy(g,V,H,cert.b);
     const p=add(mul(sub(O,beta),a.p),mul(beta,b.p)),c=add(mul(sub(O,beta),a.c),mul(beta,b.c));
     ok(cmp(p,alpha)>=0&&eq(p,parse(cert.p))&&eq(c,parse(cert.cost)),"primal root");
     ok(eq(c,add(L.value,mul(lambda,alpha))),"sharp dual");
     return {pass:true,checks:L.checks};
   }catch{return {pass:false,checks:0};}
 }
 function makeSearch(g,V,H,{budget=10000}={}){
   ok(Number.isInteger(H)&&H>=0&&H<=64,"horizon");
   const memo=new Map(),counts={supportCalls:0,maxCalls:0,cacheHits:0,actionChecks:0};
   let mx=null;
   function get(lambda){
     const k=fmt(lambda);
     if(memo.has(k)){counts.cacheHits++;return memo.get(k);}
     const x=support(g,V,H,lambda);memo.set(k,x);counts.supportCalls++;counts.actionChecks+=x.checks;return x;
   }
   function maximum(){
     if(mx){counts.cacheHits++;return mx;}
     mx=maxReach(g,V,H);counts.maxCalls++;counts.actionChecks+=mx.checks;return mx;
   }
   function query(alpha){
     const before={...counts},trace=[];
     ok(cmp(alpha,Z)>=0&&cmp(alpha,O)<=0,"target");
     function finish(cert){
       const v=verify(g,V,H,alpha,cert);ok(v.pass,"independent query certificate");
       return {...cert,trace,work:Object.fromEntries(Object.keys(counts).map(k=>[k,counts[k]-before[k]])),verifierChecks:v.checks};
     }
     function sharp(x,a,b,beta){
       const av=risk.evalPolicy(g,V,H,a),bv=risk.evalPolicy(g,V,H,b);
       const p=add(mul(sub(O,beta),av.p),mul(beta,bv.p)),c=add(mul(sub(O,beta),av.c),mul(beta,bv.c));
       return finish({status:"CERTIFIED",lambda:fmt(x.lambda),dual:fmt(x.lower),beta:fmt(beta),p:fmt(p),cost:fmt(c),a,b,labels:x.labels});
     }
     const cheap=get(Z);
     if(cmp(cheap.hi.p,alpha)>=0)return sharp(cheap,cheap.hiPolicy,cheap.hiPolicy,O);
     const m=maximum();
     if(cmp(m.point.p,alpha)<0)return finish({status:"INFEASIBLE",max_probability:fmt(m.point.p),labels:m.labels,policy:m.policy});
     let a=cheap.hi,b=m.point;
     const seen=new Set();
     for(let i=0;i<budget;i++){
       ok(cmp(a.p,alpha)<0&&cmp(alpha,b.p)<=0,"bracket");
       const lambda=div(sub(b.c,a.c),sub(b.p,a.p)),key=fmt(a.p)+"|"+fmt(b.p);
       ok(cmp(lambda,Z)>0&&!seen.has(key),"strict finite search");seen.add(key);
       const x=get(lambda),chord=sub(a.c,mul(lambda,a.p));
       ok(cmp(x.lower,chord)<=0,"support below chord");
       trace.push({a:wire(a),b:wire(b),lambda:fmt(lambda),lo:wire(x.lo),hi:wire(x.hi),dual:fmt(x.lower)});
       if(cmp(x.lo.p,alpha)<=0&&cmp(alpha,x.hi.p)<=0){
         const beta=eq(x.lo.p,x.hi.p)?O:div(sub(alpha,x.lo.p),sub(x.hi.p,x.lo.p));
         return sharp(x,x.loPolicy,x.hiPolicy,beta);
       }
       // If the face misses the target, a new exposed endpoint strictly
       // shrinks the probability bracket. The bracket's endpoints remain
       // efficient supported points, including the lexicographic max endpoint.
       if(cmp(x.hi.p,alpha)<0){ok(cmp(x.hi.p,a.p)>0,"left progress");a=x.hi;}
       else{ok(cmp(x.lo.p,b.p)<0,"right progress");b=x.lo;}
     }
     return {status:"UNKNOWN",trace,work:Object.fromEntries(Object.keys(counts).map(k=>[k,counts[k]-before[k]]))};
   }
   return {query,counts};
 }
 function stress(n){
   return {n:2,start:0,V:[{},{}],actions:[Array.from({length:n},(_,j)=>{const i=j+1;return {label:"quality-"+i,c:1+i*i,d:64,out:[[0,64-i],[1,i]]};}),[]]};
 }
 function auditCase(g,s,H,targets,oracle=null){
   ok(risk.verifySSP(g,s.cert),"all-state continuation");
   const V=s.cert.lower.map(parse),shared=makeSearch(g,V,H),rows=[];
   let uncachedChecks=0,uncachedCalls=0,verification=0;
   for(let i=0;i<targets.length;i++){
     const alpha=targets[i],x=shared.query(alpha),y=makeSearch(g,V,H).query(alpha);
     ok(x.status===y.status&&x.cost===y.cost&&x.max_probability===y.max_probability,"shared cache parity");
     if(oracle){
       const z=oracle[i];ok(x.status===z.status&&x.cost===z.cost&&x.max_probability===z.max_probability,"independent hull parity");
     }
     uncachedChecks+=y.work.actionChecks;uncachedCalls+=y.work.supportCalls+y.work.maxCalls;verification+=x.verifierChecks;
     rows.push({target:fmt(alpha),certificate:x,uncached:y.work});
   }
   return {H,targets:rows,shared:{...shared.counts},uncachedChecks,uncachedCalls,verification};
 }
 function controls(){
   const g={n:2,start:0,V:[{},{}],actions:[[{label:"retry",c:1,d:2,out:[[0,1],[1,1]]},{label:"fast",c:3,d:1,out:[[1,1]]}],[]]},s=risk.ssp(g,{arms:false}),V=s.cert.lower.map(parse);
   const x=makeSearch(g,V,1).query(R(3,4));ok(x.cost==="5/2"&&x.beta==="1/2","tie mixture");
   const fake=JSON.parse(JSON.stringify(x));fake.labels[1][0]=fmt(add(parse(fake.labels[1][0]),O));ok(!verify(g,V,1,R(3,4),fake).pass,"forged lower rejected");
   const bad={...x,beta:"2"};ok(!verify(g,V,1,R(3,4),bad).pass,"forged mixture rejected");
   const off={...s.cert,lower:["0","0"]};ok(!risk.verifySSP(g,off),"invalid continuation");
   const zero=makeSearch(g,V,0).query(R(1,2));ok(zero.status==="INFEASIBLE"&&zero.max_probability==="0","zero deadline");
   const budget=makeSearch(g,V,1,{budget:0}).query(R(3,4));ok(budget.status==="UNKNOWN","budget abstain");
   // A single support face can contain more than two deterministic policies.
   const gt={n:2,start:0,V:[{},{}],actions:[]};
   gt.actions=[[{label:"retry",c:1,d:4,out:[[0,3],[1,1]]},{label:"middle",c:3,d:2,out:[[0,1],[1,1]]},{label:"fast",c:7,d:1,out:[[1,1]]}],[]];
   const st=risk.ssp(gt,{arms:false}),vt=st.cert.lower.map(parse),f=support(gt,vt,1,R(4));
   ok(fmt(f.lo.p)==="1/4"&&fmt(f.hi.p)==="1"&&fmt(f.lower)==="3","three collinear policies");
   const t=makeSearch(gt,vt,1).query(R(5,8));ok(t.cost==="11/2","collinear mix");
   return {strict:x,zero,budget,collinear:t,forged_rejections:3};
 }
 return {support,maxReach,verifyLabels,verify,makeSearch,stress,auditCase,controls};
}
if(typeof module!=="undefined")module.exports={main};
