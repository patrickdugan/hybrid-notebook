"use strict";
// CBS-18: checked stationary/transport context and independently verified append-only exact support prefixes.
function main(core,risk,stat,cp,expectationFactory=null,contextFactory=null){
 // contextFactory is an optional trusted caller API, never certificate data.
 // CBS-20 supplies its independently checked composition factory here.
 const {ok,R,add,sub,mul,div,cmp,fmt,parse}=core,Z=R(0),O=R(1),eq=(a,b)=>cmp(a,b)===0;
 function rational(s){
   ok(typeof s==="string"&&s.length<=8192&&/^-?(0|[1-9]\d*)(\/[1-9]\d*)?$/.test(s),"rational syntax");
   const r=parse(s);ok(fmt(r)===s,"normalized rational");return r;
 }
 function graphCopy(g){
   const n=g.n;
   ok(Number.isInteger(n)&&n>=2&&Number.isInteger(g.start)&&g.start>=0&&g.start<n-1&&g.actions.length===n&&g.actions[n-1].length===0,"graph domain");
   const actions=g.actions.map((as,u)=>{
     ok(Array.isArray(as)&&(u===n-1||as.length>0),"action row");
     return as.map(a=>{
       const d=BigInt(a.d);
       ok(Number.isSafeInteger(a.c)&&a.c>=1&&d>0n&&a.out.length>0,"positive cost and denominator");
       let s=0n;
       const out=a.out.map(([v,w])=>{
         const x=BigInt(w);ok(Number.isInteger(v)&&v>=0&&v<n&&x>0n,"outcome domain");s+=x;return [v,x];
       });
       ok(s===d,"probability mass");return {c:a.c,d,out};
     });
   });
   return {n,start:g.start,actions};
 }
 function open(raw,data){
   // Do not retain references to any mutable caller graph/proof objects.
   const g=graphCopy(raw),cert=JSON.parse(JSON.stringify(data.continuation)),t=g.n-1;
   ok(risk.verifySSP(g,cert),"all-state original continuation");
   const V=cert.lower.map(rational);
   ok(V.slice(0,t).every(v=>cmp(v,O)>=0)&&eq(V[t],Z),"positive continuation domain");
   const count=g.actions.reduce((s,a)=>s+a.length,0);
   if(!data.stationary){
     ok(!data.coupling,"coupling requires class map");
     return {original:g,g,V,originalV:V,certificate:cert,map:Array.from({length:g.n},(_,i)=>i),lift:g.actions.map(as=>as.map((_,i)=>i)),setup:{originalActions:count,continuationVisits:count+2*t,stationary:null,coupling:null,relationCovers:0,relationEdges:0}};
   }
   const q=JSON.parse(JSON.stringify(data.stationary)),{P,rep,lifts}=q,n=rep.length;
   ok(Array.isArray(P)&&Array.isArray(lifts)&&P.length===g.n&&lifts.length===g.n&&n>=2,"stationary shape");
   const h={n,start:P[g.start],actions:rep.map(u=>lifts[u].map(j=>{
     const a=g.actions[u][j],m=new Map();
     for(const [v,w] of a.out)m.set(P[v],(m.get(P[v])||0n)+w);
     return {c:a.c,d:a.d,out:[...m].sort((a,b)=>a[0]-b[0])};
   }))};
   const Q=graphCopy(h),sc=stat.verify(g,Q,q);ok(sc.pass,"stationary proof");
   const v=rep.map(u=>V[u]);ok(P.every((i,u)=>eq(v[i],V[u])),"constant class continuation");
   let keep=Q.actions.map(as=>as.map((_,i)=>i)),cc=null,covers=0,edges=0;
   if(data.coupling){
     const c=JSON.parse(JSON.stringify(data.coupling));cc=cp.verifyPrune(Q,v,c);ok(cc.pass,"transport proof");
     keep=c.kept;
     covers=c.relation.pairs.reduce((s,p)=>s+p.matches.length,0);
     edges=c.relation.pairs.reduce((s,p)=>s+p.matches.reduce((a,m)=>a+m.flow.out.length,0),0);
   }
   const reduced={...Q,actions:Q.actions.map((as,u)=>keep[u].map(i=>as[i]))},lift=P.map((p,u)=>keep[p].map(i=>lifts[u][i]));
   // The concrete optimal policy is a retained witness, so its all-state
   // properness and value also apply after both reductions.
   for(let u=0;u<t;u++)ok(lift[u].includes(cert.policy[u]),"retained optimal continuation");
   return {original:g,g:graphCopy(reduced),V:v,originalV:V,certificate:cert,map:P,lift,setup:{originalActions:count,continuationVisits:count+2*t,stationary:sc,coupling:cc,relationCovers:covers,relationEdges:edges}};
 }
 function tableProducer(g,V){
   const tables=new Map(),work={actions:0,terms:0,rows:0};
   const t=g.n-1,as=g.actions.map(r=>r.map(a=>({c:R(a.c),out:a.out.map(([v,w])=>[v,R(w,a.d)])})));
   function extend(kind,price,H){
     const key=kind==="max"?"max":fmt(price);
     ok((kind==="max"||kind==="face")&&Number.isInteger(H)&&H>=0&&H<=64,"producer request");
     let old=tables.get(key);if(!old){old=[];tables.set(key,old);}
     const start=old.length,rows=[];
     for(let h=start;h<=H;h++){
       const prev=old[h-1],row=[];
       for(let u=0;u<g.n;u++){
         if(h===0||u===t){
           const p=u===t?O:Z;
           row.push(kind==="max"?[p,V[u],-1]:[sub(V[u],mul(price,p)),p,p,-1,-1]);continue;
         }
         let best=null;
         for(let j=0;j<as[u].length;j++){
           const a=as[u][j];work.actions++;work.terms+=a.out.length;
           function ex(k){let r=Z;for(const [v,w] of a.out)r=add(r,mul(w,prev[v][k]));return r;}
           if(kind==="max"){
             const p=ex(0),c=add(a.c,ex(1));
             if(!best||cmp(p,best[0])>0||eq(p,best[0])&&cmp(c,best[1])<0)best=[p,c,j];
           }else{
             const d=add(a.c,ex(0));
             if(!best||cmp(d,best[0])<0)best=[d,ex(1),ex(2),j,j];
             else if(eq(d,best[0])){
               const p=ex(1),q=ex(2);
               if(cmp(p,best[1])<0){best[1]=p;best[3]=j;}
               if(cmp(q,best[2])>0){best[2]=q;best[4]=j;}
             }
           }
         }
         ok(best,"producer action");row.push(best);
       }
       old.push(row);work.rows+=g.n;
       rows.push(row.map(x=>x.map(v=>typeof v==="number"?v:fmt(v))));
     }
     return rows.length?{kind,price:kind==="max"?null:key,start,rows}:null;
   }
   return {extend,work};
 }
 function verifier(raw,data){
   const ctx=contextFactory?contextFactory(raw,data):open(raw,data),{g,V}=ctx,n=g.n,t=n-1,tables=new Map(),work={actions:0,terms:0,rows:0,extensions:0,cacheReads:0,queries:0,materializedNodes:0};
   const expectation=expectationFactory?expectationFactory(core,g):null;
   const isProb=x=>cmp(x,Z)>=0&&cmp(x,O)<=0;
   function id(kind,price){ok(kind==="max"&&price===null||kind==="face"&&typeof price==="string","table kind");return kind==="max"?"max":price;}
   function append(msg){
     // Stage the entire suffix, then commit atomically. A failed proof
     // cannot poison any previously checked prefix.
     const key=id(msg.kind,msg.price),face=msg.kind==="face",lambda=face?rational(msg.price):Z;
     ok(cmp(lambda,Z)>=0,"price domain");
     const old=tables.get(key)||[];
     ok(Number.isInteger(msg.start)&&msg.start===old.length&&Array.isArray(msg.rows)&&msg.rows.length>0&&old.length+msg.rows.length<=65,"exact extension");
     const next=old.slice();let actions=0,terms=0,rows=0;
     for(const rawRow of msg.rows){
       const h=next.length,prev=next[h-1];
       ok(Array.isArray(rawRow)&&rawRow.length===n,"row shape");
       const row=[];
       for(let u=0;u<n;u++){
         const wire=rawRow[u],m=face?3:2;
         ok(Array.isArray(wire)&&wire.length===(face?5:3),"entry shape");
         const x=wire.slice(0,m).map(rational),pi=wire.slice(m);
         ok(pi.every(Number.isInteger),"witness action indices");
         const p=u===t?O:Z;
         if(h===0||u===t){
           const expected=face?[sub(V[u],mul(lambda,p)),p,p]:[p,V[u]];
           ok(x.every((a,j)=>eq(a,expected[j]))&&pi.every(a=>a===-1),"exact boundary");
         }else{
           ok(face?isProb(x[1])&&isProb(x[2])&&cmp(x[1],x[2])<=0:isProb(x[0])&&cmp(x[1],O)>=0,"entry domain");
           ok(pi.every(j=>j>=0&&j<g.actions[u].length),"witness index");
           let hitA=false,hitB=false;
           for(let j=0;j<g.actions[u].length;j++){
             const a=g.actions[u][j];actions++;terms+=a.out.length;
             // Independent from the producer's precompiled probability arrays.
             function ex(k){if(expectation)return expectation.get(u,j,prev,k);let y=Z;for(const [v,w] of a.out)y=add(y,mul(R(w,a.d),prev[v][k]));return y;}
             if(face){
               const d=add(R(a.c),ex(0));
               ok(cmp(x[0],d)<=0,"scalar lower inequality");
               if(eq(x[0],d)){
                 const p0=ex(1),p1=ex(2);
                 ok(cmp(x[1],p0)<=0&&cmp(p1,x[2])<=0,"tie extrema inequalities");
                 if(j===pi[0]&&eq(x[1],p0))hitA=true;
                 if(j===pi[1]&&eq(x[2],p1))hitB=true;
               }
             }else{
               const p0=ex(0);
               ok(cmp(x[0],p0)>=0,"maximum upper inequality");
               if(eq(x[0],p0)){
                 const c=add(R(a.c),ex(1));
                 ok(cmp(x[1],c)<=0,"maximum tie cost");
                 if(j===pi[0]&&eq(x[1],c))hitA=true;
               }
             }
           }
           ok(hitA&&(!face||hitB),"attaining policy indices");
         }
         row.push([...x,...pi]);rows++;
       }
       next.push(row);
     }
     tables.set(key,next);work.actions+=actions;work.terms+=terms;work.rows+=rows;work.extensions++;
   }
   function get(kind,price,H){
     const key=id(kind,price),T=tables.get(key);
     ok(Number.isInteger(H)&&H>=0&&T&&H<T.length,"verified prefix required");work.cacheReads++;
     return T;
   }
   function root(kind,price,H){
     const x=get(kind,price,H)[H][g.start];
     if(kind==="max")return {p:fmt(x[0]),cost:fmt(x[1])};
     const l=rational(price);return {lambda:price,lower:fmt(x[0]),pmin:fmt(x[1]),pmax:fmt(x[2]),cmin:fmt(add(x[0],mul(l,x[1]))),cmax:fmt(add(x[0],mul(l,x[2])))};
   }
   function query(q){
     const H=q.H,alpha=rational(q.target);ok(isProb(alpha),"threshold domain");work.queries++;
     if(q.status==="INFEASIBLE"){
       const r=root("max",null,H);ok(cmp(rational(r.p),alpha)<0&&r.p===q.max_probability,"infeasible witness");
       return {status:q.status,max_probability:r.p};
     }
     ok(q.status==="CERTIFIED","query status");
     const beta=rational(q.beta),l=rational(q.lambda);ok(isProb(beta),"mix domain");
     const r=root("face",q.lambda,H),p=add(mul(sub(O,beta),rational(r.pmin)),mul(beta,rational(r.pmax))),c=add(mul(sub(O,beta),rational(r.cmin)),mul(beta,rational(r.cmax)));
     ok(cmp(p,alpha)>=0&&eq(c,add(rational(r.lower),mul(l,alpha)))&&fmt(p)===q.p&&fmt(c)===q.cost,"primal dual equality");
     return {status:q.status,p:fmt(p),cost:fmt(c),lambda:q.lambda,beta:q.beta};
   }
   function materialize(H,kind,price,arm){
     ok(kind==="max"?arm==="max":arm==="lo"||arm==="hi","policy arm");
     const T=get(kind,price,H),nodes=[],seen=new Map(),og=ctx.original,slot=kind==="max"?2:arm==="lo"?3:4;
     function visit(h,u){
       const k=h+"|"+u;if(seen.has(k))return seen.get(k);
       const i=nodes.length;seen.set(k,i);nodes.push(null);
       const j=T[h][ctx.map[u]][slot],a=j<0?-1:ctx.lift[u][j];
       nodes[i]={h,u,a,kids:a<0?[]:og.actions[u][a].out.map(([v])=>visit(h-1,v))};return i;
     }
     const tree={root:visit(H,og.start),nodes};work.materializedNodes+=nodes.length;return tree;
   }
   function checkMaterialized(H,kind,price,arm){
     const tree=materialize(H,kind,price,arm),v=risk.evalPolicy(ctx.original,ctx.originalV,H,tree),r=root(kind,price,H);
     const p=kind==="max"?r.p:arm==="lo"?r.pmin:r.pmax,c=kind==="max"?r.cost:arm==="lo"?r.cmin:r.cmax;
     ok(fmt(v.p)===p&&fmt(v.c)===c,"concrete materialized policy");
     return {p,c,nodes:tree.nodes.length};
   }
   // The graph and prefix tables stay private; only immutable serializable
   // summaries leave the verifier.
   return {append,root,query,checkMaterialized,materialize,stats:()=>({...work}),setup:()=>JSON.parse(JSON.stringify(ctx.setup)),...(expectation?{expectationStats:()=>expectation.stats()}:{})};
 }
 function produce(raw,data,deadlines){
   const ctx=contextFactory?contextFactory(raw,data):open(raw,data),P=tableProducer(ctx.g,ctx.V),C=verifier(raw,data),stream=[],rows=[];
   function get(kind,H,lambda=null){
     const key=kind==="max"?null:fmt(lambda),msg=P.extend(kind,lambda,H);
     if(msg){C.append(msg);stream.push(msg);}
     return C.root(kind,key,H);
   }
   for(const d of deadlines){
     const H=d.H,faces=[],memo=new Map(),maximum=get("max",H);
     function support(l){
       const k=fmt(l);if(!memo.has(k)){const x=get("face",H,l);memo.set(k,x);faces.push({lambda:x.lambda,lower:x.lower,pmin:x.pmin,pmax:x.pmax});}return memo.get(k);
     }
     const targets=[];
     for(const target of d.targets){
       const alpha=rational(target),cheap=support(Z),trail=[];
       let cert=null;
       function sharp(f,beta){
         const p=add(mul(sub(O,beta),rational(f.pmin)),mul(beta,rational(f.pmax))),c=add(rational(f.lower),mul(rational(f.lambda),p));
         return {H,target,status:"CERTIFIED",lambda:f.lambda,beta:fmt(beta),p:fmt(p),cost:fmt(c)};
       }
       if(cmp(rational(cheap.pmax),alpha)>=0)cert=sharp(cheap,O);
       else if(cmp(rational(maximum.p),alpha)<0)cert={H,target,status:"INFEASIBLE",max_probability:maximum.p};
       else{
         let a={p:rational(cheap.pmax),c:rational(cheap.cmax)},b={p:rational(maximum.p),c:rational(maximum.cost)};
         const seen=new Set();
         for(let i=0;i<10000;i++){
           const lambda=div(sub(b.c,a.c),sub(b.p,a.p)),k=fmt(lambda);
           ok(cmp(lambda,Z)>0&&!seen.has(k),"strict support search");seen.add(k);
           const x=support(lambda),l=rational(x.pmin),r=rational(x.pmax);trail.push(k);
           if(cmp(l,alpha)<=0&&cmp(alpha,r)<=0){cert=sharp(x,eq(l,r)?O:div(sub(alpha,l),sub(r,l)));break;}
           if(cmp(r,alpha)<0){ok(cmp(r,a.p)>0,"left progress");a={p:r,c:rational(x.cmax)};}
           else{ok(cmp(l,b.p)<0,"right progress");b={p:l,c:rational(x.cmin)};}
         }
       }
       ok(cert,"budget");C.query(cert);targets.push({...cert,trail});
     }
     rows.push({H,max:maximum,faces,targets});
   }
   return {stream,rows,producer:{...P.work},verification:C.stats(),setup:C.setup()};
 }
 function replay(raw,data,bundle,deadlines,{materialize=false}={}){
   const C=verifier(raw,data),rows=[];
   ok(Array.isArray(deadlines)&&bundle.rows.length===deadlines.length,"query schedule");
   for(const msg of bundle.stream)C.append(msg);
   for(let i=0;i<deadlines.length;i++){
     const row=bundle.rows[i],d=deadlines[i];
     ok(row.H===d.H&&row.targets.length===d.targets.length&&row.targets.every((t,j)=>t.H===d.H&&t.target===d.targets[j]),"externally bound horizon and target");
     const max=C.root("max",null,row.H);
     ok(max.p===row.max.p&&max.cost===row.max.cost,"maximum claim");
     const faces=row.faces.map(f=>{
       const x=C.root("face",f.lambda,row.H);
       ok(x.lower===f.lower&&x.pmin===f.pmin&&x.pmax===f.pmax,"face claim");return f;
     });
     for(const target of row.targets)C.query(target);
     const witnesses=[];
     if(materialize){
       witnesses.push(C.checkMaterialized(row.H,"max",null,"max"));
       // Materialize the final sharp mixture's component policies, not
       // every intermediate support price.
       for(const t of row.targets)if(t.status==="CERTIFIED"){
         witnesses.push(C.checkMaterialized(row.H,"face",t.lambda,"lo"),C.checkMaterialized(row.H,"face",t.lambda,"hi"));
       }
     }
     rows.push({H:row.H,max,faces,targets:row.targets,witnesses});
   }
   return {rows,verification:C.stats(),setup:C.setup(),...(C.expectationStats?{expectations:C.expectationStats()}:{})};
 }
 return {open,tableProducer,verifier,produce,replay};
}
if(typeof module!=="undefined")module.exports={main};
