"use strict";
// CBS-10: exact chance-constrained expected-cost frontiers, proper continuation and matched policy inverse admission.
function main(core,model){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse,sum,dot,eqvec,eqmat,meter,ops,inverse,updateRow,rowProper,values,actionRow,avalue}=core;
 const Z=R(0),O=R(1);
 function seedCache(g,pi,m){
   const rows=pi.slice(0,-1).map((a,i)=>actionRow(g,g.actions[i][a])),c=pi.slice(0,-1).map((a,i)=>g.actions[i][a].c);
   ok(rowProper(rows),"proper seed");
   return {rows,c,F:inverse(rows,m)};
 }
 function verifySSP(g,cert){
   try{
     if(!cert||cert.policy.length!==g.n||cert.policy[g.n-1]!==-1)return false;
     const [L,U,W]=["lower","upper","steps"].map(k=>{if(cert[k].length!==g.n)throw Error("shape");return cert[k].map(parse);});
     if([L,U,W].some(v=>v.some(x=>cmp(x,Z)<0)||cmp(v[g.n-1],Z)!==0))return false;
     for(let u=0;u<g.n-1;u++){
       const a=g.actions[u][cert.policy[u]];
       if(!a||!Number.isInteger(cert.policy[u]))return false;
       for(const b of g.actions[u])if(cmp(L[u],avalue(g,b,L))>0)return false;
       if(cmp(U[u],avalue(g,a,U))!==0)return false;
       if(cmp(W[u],add(O,sum(a.out.map(([v,w])=>mul(R(w,a.d),W[v])))))<0)return false;
     }
     return eqvec(L,U);
   }catch{return false;}
 }
 function boundRow(cache,i,row){
   const F=cache.F,n=F.length,ds=cache.rows[i].flatMap((x,j)=>cmp(x,row[j])!==0?[j]:[]),right=new Set();let I=0,reads=n;
   for(const j of ds)for(let k=0;k<n;k++){reads++;if(F[j][k][0]!==0n){I++;right.add(k);}}
   let b=0;for(let j=0;j<n;j++){reads++;if(F[j][i][0]!==0n)b++;}
   return {upper:n+2*I+1+b+2*b*right.size,reads};
 }
 function bitSize(F){let maxNumerator=0,maxDenominator=0;
   for(const r of F)for(const [a,b] of r){
     maxNumerator=Math.max(maxNumerator,(a<0n?-a:a).toString(2).length);
     maxDenominator=Math.max(maxDenominator,b.toString(2).length);
   }return {maxNumerator,maxDenominator};
 }
 function ssp(g,{arms=true}={}){
   const seed=model.support(g);ok(seed.proper,"proper SSP seed");
   let pi=seed.pi.slice(),trace=[],seen=new Set(),actionChecks=0;
   const cold=meter(true),warm=meter(true),adaptive=meter(true);
   let C=seedCache(g,pi,cold),W=arms?seedCache(g,pi,warm):null,A=arms?seedCache(g,pi,adaptive):null,lastCold=ops(cold),reads=0;
   let bitMax={maxNumerator:0,maxDenominator:0};
   for(let it=0;it<1000;it++){
     const key=pi.join(",");ok(!seen.has(key),"policy repeat");seen.add(key);
     const v=values(C,g.start),bs=bitSize(C.F);
     bitMax.maxNumerator=Math.max(bitMax.maxNumerator,bs.maxNumerator);bitMax.maxDenominator=Math.max(bitMax.maxDenominator,bs.maxDenominator);
     if(arms)ok(eqmat(C.F,W.F)&&eqmat(C.F,A.F)&&eqvec(values(W,g.start).U,v.U)&&eqvec(values(A,g.start).d,v.d),"matched evaluated matrices");
     const next=pi.slice(),changed=[];
     for(let u=0;u<g.n-1;u++){
       let b=v.U[u];for(let i=0;i<g.actions[u].length;i++){
         const x=avalue(g,g.actions[u][i],v.U);actionChecks++;
         if(cmp(x,b)<0){b=x;next[u]=i;}
       }
       if(next[u]!==pi[u])changed.push(u);
     }
     const row={value:fmt(v.U[g.start]),policy:pi.slice(),changed_actions:changed.length,bits:bs};trace.push(row);
     if(!changed.length){
       const cert={policy:pi,lower:v.U.map(fmt),upper:v.U.map(fmt),steps:v.W.map(fmt)};
       ok(verifySSP(g,cert),"independent Bellman and drift certificate");
       return {cert,root:cert.lower[g.start],trace,actionChecks,work:{cold:ops(cold),warm:arms?ops(warm):null,adaptive:arms?ops(adaptive):null,reads,bitMax}};
     }
     const rows=next.slice(0,-1).map((a,i)=>actionRow(g,g.actions[i][a])),cost=next.slice(0,-1).map((a,i)=>g.actions[i][a].c),delta=changed.filter(i=>!eqvec(C.rows[i],rows[i]));
     // Each subset of strict improvements is proper by old cost drift.
     for(let i=0;i<g.n-1;i++)ok(cmp(v.U[i],add(O,dot(rows[i],v.U.slice(0,-1))))>=0,"old drift");
     const c0=ops(cold),w0=ops(warm),a0=ops(adaptive);let admission=delta.length?"cold":"rhs";
     if(delta.length){C=seedCache(g,next,cold);}else C.c=cost.slice();
     if(arms){
       for(const i of delta)ok(!updateRow(W,i,rows[i],cost[i],warm).singular,"warm update");W.c=cost.slice();
       if(delta.length){
         const e=boundRow(A,delta[0],rows[delta[0]]);reads+=e.reads;
         const n=g.n-1;
         let bound=e.upper;
         for(const i of delta.slice(1)){
           const k=A.rows[i].filter((x,j)=>cmp(x,rows[i][j])!==0).length;reads+=n;
           bound+=n+2*n*k+1+n+2*n*n;
         }
         // Frozen conservative multirow rule. lastCold is the measured work
         // of the most recent cold inversion, never the counterfactual current cost.
         if(bound<=lastCold){
           admission="warm";
           for(const i of delta)ok(!updateRow(A,i,rows[i],cost[i],adaptive).singular,"admitted update");
           ok(ops(adaptive)-a0<=bound,"warm bound");
         }else {A=seedCache(g,next,adaptive);lastCold=ops(adaptive)-a0;}
         row.admission_bound=bound;
       }
       A.c=cost.slice();
       ok(eqmat(C.F,W.F)&&eqmat(C.F,A.F),"post-update inverse equality");
       row.work={cold:ops(cold)-c0,warm:ops(warm)-w0,adaptive:ops(adaptive)-a0};
     }
     row.changed_rows=delta.length;row.admission=admission;
     const v2=values(C,g.start);
     ok(v2.U.every((x,i)=>cmp(x,v.U[i])<=0)&&changed.some(i=>cmp(v2.U[i],v.U[i])<0),"strict improvement");
     pi=next;
   }
   throw Error("SSP iteration budget");
 }
 function slope(a,b){ok(cmp(b.p,a.p)>0,"positive probability increment");return div(sub(b.c,a.c),sub(b.p,a.p));}
 function hull(points){
   // Retain the least cost for each probability, then discard dominated points.
   points.sort((a,b)=>cmp(a.p,b.p)||cmp(a.c,b.c));
   const unique=[];for(const p of points)if(!unique.length||cmp(p.p,unique[unique.length-1].p)!==0)unique.push(p);
   const efficient=[];let best=null;
   for(let j=unique.length-1;j>=0;j--){const a=unique[j];if(best===null||cmp(a.c,best)<0){efficient.push(a);best=a.c;}}
   efficient.reverse();
   const h=[];
   for(const a of efficient){
     while(h.length>=2&&cmp(slope(h[h.length-2],h[h.length-1]),slope(h[h.length-1],a))>=0)h.pop();
     h.push(a);
   }
   ok(h.length>0,"nonempty frontier");return h;
 }
 function frontier(g,V,H){
   const terminal=g.n-1,layers=[Array.from({length:g.n},(_,i)=>[{p:i===terminal?O:Z,c:V[i],a:-1,kids:[]}])];
   const stats={generated:0,stored:0,max_vertices:1,action_frontiers:0,minkowski_segments:0};
   for(let h=1;h<=H;h++){
     const old=layers[h-1],row=[];
     for(let u=0;u<g.n;u++){
       if(u===terminal){row.push([{p:O,c:Z,a:-1,kids:[]}]);continue;}
       const candidates=[];
       for(let j=0;j<g.actions[u].length;j++){
         const a=g.actions[u][j],vs=a.out.map(([v])=>old[v]),w=a.out.map(([,m])=>R(m,a.d));
         let p=sum(vs.map((x,i)=>mul(w[i],x[0].p))),c=add(R(a.c),sum(vs.map((x,i)=>mul(w[i],x[0].c))));
         const k=vs.map(()=>0),segments=[];
         candidates.push({p,c,a:j,kids:k.slice()});
         for(let i=0;i<vs.length;i++)for(let z=1;z<vs[i].length;z++){
           const f=vs[i][z-1],v=vs[i][z];
           segments.push({i,z,s:slope(f,v),dp:mul(w[i],sub(v.p,f.p)),dc:mul(w[i],sub(v.c,f.c))});
         }
         // Positive scaling does not change edge slope. Merge the convex
         // successor chains in increasing slope order (Minkowski sum).
         segments.sort((a,b)=>cmp(a.s,b.s)||a.i-b.i||a.z-b.z);
         for(const s of segments){
           ok(k[s.i]+1===s.z,"successor chain order");k[s.i]=s.z;p=add(p,s.dp);c=add(c,s.dc);
           candidates.push({p,c,a:j,kids:k.slice()});
         }
         stats.action_frontiers++;stats.minkowski_segments+=segments.length;
       }
       stats.generated+=candidates.length;const f=hull(candidates);stats.stored+=f.length;stats.max_vertices=Math.max(stats.max_vertices,f.length);
       row.push(f);ok(f.length<=10000,"frontier budget");
     }
     layers.push(row);
   }
   return {layers,stats};
 }
 function scalar(g,V,H,lambda){
   const terminal=g.n-1;let L=V.map((v,i)=>i===terminal?sub(Z,lambda):v),checks=0;
   for(let h=1;h<=H;h++){
     const old=L;
     L=g.actions.map((as,u)=>{
       if(u===terminal)return sub(Z,lambda);
       let best=null;
       for(const a of as){const q=add(R(a.c),sum(a.out.map(([v,w])=>mul(R(w,a.d),old[v]))));checks++;if(best===null||cmp(q,best)<0)best=q;}
       return best;
     });
   }
   return {root:L[g.start],checks};
 }
 function maxProb(g,V,H){
   const t=g.n-1;let L=V.map((v,i)=>({p:i===t?O:Z,c:v})),checks=0;
   for(let h=1;h<=H;h++){
     const old=L;L=g.actions.map((as,u)=>{
       if(u===t)return {p:O,c:Z};
       let best=null;
       for(const a of as){
         const p=sum(a.out.map(([v,w])=>mul(R(w,a.d),old[v].p))),c=add(R(a.c),sum(a.out.map(([v,w])=>mul(R(w,a.d),old[v].c))));checks++;
         if(best===null||cmp(p,best.p)>0||(cmp(p,best.p)===0&&cmp(c,best.c)<0))best={p,c};
       }return best;
     });
   }return {...L[g.start],checks};
 }
 function policy(g,F,H,k){
   const t=g.n-1,nodes=[],ids=new Map();
   function visit(h,u,k){
     const key=[h,u,k].join("|");if(ids.has(key))return ids.get(key);
     const p=F.layers[h][u][k],i=nodes.length;ids.set(key,i);
     nodes.push(null);
     const kids=p.a<0?[]:g.actions[u][p.a].out.map(([v],j)=>visit(h-1,v,p.kids[j]));
     nodes[i]={h,u,a:p.a,kids};return i;
   }
   const root=visit(H,g.start,k);
   return {root,nodes};
 }
 function evalPolicy(g,V,H,cert){
   const nodes=cert.nodes,memo=new Map(),active=new Set(),t=g.n-1;
   function rec(i,h,u){
     ok(Number.isInteger(i)&&i>=0&&i<nodes.length,"node");
     const x=nodes[i];ok(x.h===h&&x.u===u,"policy state/time");
     if(memo.has(i))return memo.get(i);
     ok(!active.has(i),"acyclic policy");active.add(i);
     let z;
     if(h===0||u===t){
       ok(x.a===-1&&x.kids.length===0,"leaf");
       z={p:u===t?O:Z,c:V[u]};
     }else{
       const a=g.actions[u][x.a];ok(a&&Number.isInteger(x.a)&&x.kids.length===a.out.length,"policy action");
       const children=a.out.map(([v],j)=>rec(x.kids[j],h-1,v));
       z={p:sum(children.map((v,j)=>mul(R(a.out[j][1],a.d),v.p))),c:add(R(a.c),sum(children.map((v,j)=>mul(R(a.out[j][1],a.d),v.c))))};
     }
     memo.set(i,z);active.delete(i);return z;
   }
   const v=rec(cert.root,H,g.start);ok(memo.size===nodes.length,"no hidden nodes");return v;
 }
 function certify(g,V,F,H,targets){
   const points=F.layers[H][g.start],lambdas=[Z],policies=[],rows=[];let checks=0;
   for(let i=0;i<points.length;i++){
     const p=points[i],pi=policy(g,F,H,i),a=evalPolicy(g,V,H,pi);
     ok(cmp(a.p,p.p)===0&&cmp(a.c,p.c)===0,"concrete policy witness");
     policies.push(pi);rows.push({p:fmt(p.p),c:fmt(p.c),nodes:pi.nodes.length,first:pi.nodes[0].a<0?"STOP":g.actions[g.start][pi.nodes[0].a].label});
     if(i>0)lambdas.push(slope(points[i-1],p));
   }
   const supports=[];
   for(const lambda of lambdas){
     const val=scalar(g,V,H,lambda);checks+=val.checks;
     const expected=points.map(x=>sub(x.c,mul(lambda,x.p))).reduce((a,b)=>cmp(a,b)<0?a:b);
     ok(cmp(val.root,expected)===0,"scalar lower certificate");
     supports.push({lambda:fmt(lambda),lower:fmt(val.root)});
   }
   const best=maxProb(g,V,H),last=points[points.length-1];checks+=best.checks;
   ok(cmp(last.p,best.p)===0&&cmp(last.c,best.c)===0,"max-probability endpoint");
   const constrained=[];
   for(const alpha of targets){
     if(cmp(alpha,last.p)>0){constrained.push({target:fmt(alpha),status:"INFEASIBLE",max_probability:fmt(last.p)});continue;}
     let j=points.findIndex(p=>cmp(p.p,alpha)>=0),i=Math.max(0,j-1),beta=j===0||cmp(points[j].p,alpha)===0?O:div(sub(alpha,points[i].p),sub(points[j].p,points[i].p));
     if(cmp(beta,O)===0)i=j;
     const p=add(mul(sub(O,beta),points[i].p),mul(beta,points[j].p)),c=add(mul(sub(O,beta),points[i].c),mul(beta,points[j].c));
     const lambda=j===0?Z:slope(points[j-1],points[j]),dual=add(parse(supports[j].lower),mul(lambda,alpha));
     // When alpha is below the cheapest policy's probability, use lambda zero.
     ok(cmp(p,alpha)>=0&&cmp(c,dual)===0,"primal/dual constrained certificate");
     constrained.push({target:fmt(alpha),status:"CERTIFIED",p:fmt(p),cost:fmt(c),lower:fmt(dual),lambda:fmt(lambda),mix:{indices:[i,j],weight_second:fmt(beta)},policy_nodes:[policies[i].nodes.length,policies[j].nodes.length]});
   }
   return {H,vertices:rows,supports,constrained,checks,policies};
 }
 function brute(g,V,H){
   const t=g.n-1,L=V.map((v,u)=>[{p:u===t?O:Z,c:v}]);
   let old=L,treeCount=0;
   for(let h=1;h<=H;h++){
     const next=[];
     for(let u=0;u<g.n;u++){
       if(u===t){next.push([{p:O,c:Z}]);continue;}
       const points=[];
       for(const a of g.actions[u]){
         function rec(i,p,c){
           if(i===a.out.length){points.push({p,c});treeCount++;return;}
           const [v,w]=a.out[i],weight=R(w,a.d);
           for(const f of old[v])rec(i+1,add(p,mul(weight,f.p)),add(c,mul(weight,f.c)));
         }
         rec(0,Z,R(a.c));
       }next.push(points);
     }old=next;
   }
   return {points:hull(old[g.start]),treeCount};
 }
 function fixture(){
   const g={n:2,start:0,V:[{},{}],actions:[[{label:"retry",c:1,d:2,out:[[0,1],[1,1]]},{label:"fast",c:3,d:1,out:[[1,1]]}],[]]};
   const s=ssp(g),V=s.cert.lower.map(parse),F=frontier(g,V,2),one=certify(g,V,F,1,[R(3,4)]),two=certify(g,V,F,2,[R(7,8)]);
   ok(s.root==="2"&&one.constrained[0].cost==="5/2"&&one.constrained[0].mix.weight_second==="1/2","strict randomization value");
   const b=brute(g,V,2);ok(b.points.length===two.vertices.length&&b.points.every((x,i)=>fmt(x.p)===two.vertices[i].p&&fmt(x.c)===two.vertices[i].c),"brute policy tree parity");
   const fake=JSON.parse(JSON.stringify(one.policies[0]));fake.nodes[0].a=-1;let rejected=false;try{evalPolicy(g,V,1,fake);}catch{rejected=true;}ok(rejected,"forged policy rejected");
   const h={n:3,start:0,V:[{},{},{}],actions:[[{label:"exit",c:1,d:1,out:[[2,1]]}],[{label:"exit",c:2,d:1,out:[[2,1]]}],[]]};
   const hc=ssp(h).cert,forged={...hc,lower:["1","0","0"]};
   ok(verifySSP(h,hc)&&!verifySSP(h,forged),"offroot continuation certificate");
   return {eventual:s.root,one,two,enumerated_policy_tree_prefixes:b.treeCount,forged_policy_rejected:rejected,forged_offroot_continuation_rejected:true};
 }
 function audit({maxH=8}={}){
   const controls=fixture(),rows=[],targets=[R(1,2),R(3,4),R(9,10),R(19,20)],tariff=[1,2,3,2,1];
   for(const S of model.specs()){
     const orig=model.build(S,tariff),w=model.winning(orig);ok(model.verifyWinning(orig,w),"winning set certificate");
     if(!w.W.includes(orig.start)){rows.push({name:S.name,spec:S,stats:orig.stats,status:"NO_ALMOST_SURE_POLICY",winning:w});continue;}
     const g=model.restrict(orig,w),s=ssp(g),V=s.cert.lower.map(parse),F=frontier(g,V,maxH),deadlines=[];
     for(const H of [3,5,maxH]){if(H>maxH)continue;deadlines.push(certify(g,V,F,H,targets));}
     rows.push({name:S.name,spec:S,stats:orig.stats,status:"CERTIFIED",winning:w.W.length,ssp:s,frontier:F.stats,deadlines});
   }
   return {status:"CBS10_REFERENCE_PASS",tariff,resource_order:["slots","memory_qubit_slots","channel_attempts","swap","discarded_ready_pairs"],scope:"exact expected total cost with almost-sure optimal continuation after deadline; independent ideal herald channels",controls,rows};
 }
 return {ssp,verifySSP,hull,frontier,scalar,maxProb,policy,evalPolicy,certify,brute,fixture,audit,boundRow,seedCache,bitSize};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js"),model=require("./model.js").main(core);
 console.log(JSON.stringify(main(core,model).audit()));
}
if(typeof module!=="undefined")module.exports={main};
