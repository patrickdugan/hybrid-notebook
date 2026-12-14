"use strict";
// CBS-09: root-specific almost-sure reachability and ideal heralded repeater resource/tail certificates.
function main(core,prev){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse,sum,dot,eqvec,validate,meter,buildCache,values,optimize,avalue}=core;
 function winning(g){
   validate(g);const t=g.n-1;let C=new Set(Array.from({length:g.n},(_,i)=>i)),layers=[];
   for(;;){
     const safe=g.actions.map((as,u)=>as.flatMap((a,i)=>C.has(u)&&a.out.every(([v])=>C.has(v))?[i]:[]));
     const reach=new Set([t]);let change=true;
     while(change){change=false;for(const u of C)if(!reach.has(u)&&safe[u].some(i=>g.actions[u][i].out.some(([v])=>reach.has(v)))){reach.add(u);change=true;}}
     const removed=[...C].filter(u=>!reach.has(u));
     if(!removed.length)return {W:[...C].sort((a,b)=>a-b),layers,safe};
     layers.push(removed);C=reach;
   }
 }
 function verifyWinning(g,w){
   const t=g.n-1;let C=new Set(Array.from({length:g.n},(_,i)=>i));
   for(const B of w.layers){
     const b=new Set(B);
     if(!B.length||B.length!==b.size||b.has(t)||B.some(u=>!C.has(u)))return false;
     const N=new Set([...C].filter(u=>!b.has(u)));
     for(const u of b)for(const a of g.actions[u])if(a.out.every(([v])=>C.has(v))&&a.out.some(([v])=>N.has(v)))return false;
     C=N;
   }
   if(JSON.stringify([...C].sort((a,b)=>a-b))!==JSON.stringify(w.W))return false;
   const safe=g.actions.map((as,u)=>as.flatMap((a,i)=>C.has(u)&&a.out.every(([v])=>C.has(v))?[i]:[]));
   if(JSON.stringify(safe)!==JSON.stringify(w.safe))return false;
   const reach=new Set([t]);let change=true;
   while(change){change=false;for(const u of C)if(!reach.has(u)&&safe[u].some(i=>g.actions[u][i].out.some(([v])=>reach.has(v)))){reach.add(u);change=true;}}
   return reach.size===C.size;
 }
 function restrict(g,w){
   ok(w.W.includes(g.start),"root winning");
   const map=new Map(w.W.map((u,i)=>[u,i])),actions=w.W.map(u=>w.safe[u].map(i=>{
     const a=g.actions[u][i];return {...a,out:a.out.map(([v,p])=>[map.get(v),p])};
   }));
   return {n:w.W.length,start:map.get(g.start),actions,ids:w.W,actionIds:w.W.map(u=>w.safe[u])};
 }
 function verify(g,cert){
   try{
     validate(g);const n=g.n,t=n-1;
     if(!cert||!Array.isArray(cert.policy)||cert.policy.length!==n||cert.policy[t]!==-1)return false;
     const vs=["lower","upper","steps"].map(k=>{
       if(!Array.isArray(cert[k])||cert[k].length!==n||!cert[k].every(s=>typeof s==="string"&&/^-?\d+(\/[1-9]\d*)?$/.test(s)))throw Error("shape");
       return cert[k].map(parse);
     });
     const [L,U,W]=vs;
     if(vs.some(x=>x.some(v=>cmp(v,R(0))<0)||cmp(x[t],R(0))!==0))return false;
     for(let u=0;u<t;u++){
       const a=g.actions[u][cert.policy[u]];if(!Number.isInteger(cert.policy[u])||!a)return false;
       for(const b of g.actions[u])if(cmp(L[u],avalue(g,b,L))>0)return false;
       const e=x=>sum(a.out.map(([v,p])=>mul(R(p,a.d),x[v])));
       if(cmp(U[u],add(R(a.c),e(U)))!==0||cmp(W[u],add(R(1),e(W)))<0)return false;
     }
     return cmp(L[g.start],U[g.start])===0;
   }catch{return false;}
 }
 function solve(g,useCegar=false){
   const w=winning(g);ok(verifyWinning(g,w),"winning certificate");
   if(!w.W.includes(g.start))return {status:"NO_ALMOST_SURE_POLICY",winning:w};
   const h=restrict(g,w);let cert,trace=null;
   if(useCegar){
     const a=prev.main(core,{verify}).cegar(h,{sparse:true});ok(a.status==="CERTIFIED","root-safe CEGAR");cert=a.cert;
     trace={rounds:a.trace.length,classes:a.classes,trap_rounds:a.trace.filter(x=>x.kind==="TRAP").length,trace:a.trace};
   }else{
     const a=optimize(h,null,meter(true),meter(true));
     cert={policy:a.pi,lower:a.U.map(fmt),upper:a.U.map(fmt),steps:a.W.map(fmt)};
   }
   ok(verify(h,cert),"root restricted certificate");
   return {status:"CERTIFIED",winning:w,h,cert,root:cert.lower[h.start],cegar:trace};
 }
 function oracle(g){
   const t=g.n-1,pi=Array(g.n).fill(-1);let count=0,properCount=0,best=null;
   function visit(u){
     if(u===t){
       count++;const reachable=new Set([g.start]),queue=[g.start];
       for(let i=0;i<queue.length;i++){const s=queue[i];if(s===t)continue;for(const [v] of g.actions[s][pi[s]].out)if(!reachable.has(v)){reachable.add(v);queue.push(v);}}
       if(!reachable.has(t))return;
       const reach=new Set([t]);let change=true;
       while(change){change=false;for(const s of reachable)if(s!==t&&!reach.has(s)&&g.actions[s][pi[s]].out.some(([v])=>reach.has(v))){reach.add(s);change=true;}}
       if(reach.size!==reachable.size)return;
       properCount++;
       const ids=[...reachable].sort((a,b)=>a-b),map=new Map(ids.map((v,i)=>[v,i]));
       const h={n:ids.length,start:map.get(g.start),actions:ids.map(s=>s===t?[]:[{...g.actions[s][pi[s]],out:g.actions[s][pi[s]].out.map(([v,p])=>[map.get(v),p])}])};
       const cache=buildCache(h,ids.map(s=>s===t?-1:0),meter(true)),v=values(cache,h.start).U[h.start];
       if(best===null||cmp(v,best)<0)best=v;
       return;
     }
     for(let i=0;i<g.actions[u].length;i++){pi[u]=i;visit(u+1);}
   }
   visit(0);return {policies:count,root_proper:properCount,best:best===null?null:fmt(best)};
 }
 function fixtures(){
   const exit={n:3,start:0,actions:[[{c:3,d:1,out:[[2,1]]},{c:1,d:2,out:[[2,1],[1,1]]}],[{c:1,d:1,out:[[1,1]]}],[]]};
   const cascade={n:4,start:0,actions:[[{c:1,d:1,out:[[1,1]]}],[{c:1,d:2,out:[[3,1],[2,1]]}],[{c:1,d:1,out:[[2,1]]}],[]]};
   const a=solve(exit,true),b=solve(cascade);
   ok(a.root==="3"&&a.winning.layers.length===1&&a.winning.safe[0].length===1,"safe root");
   ok(b.status==="NO_ALMOST_SURE_POLICY"&&b.winning.layers.length===2,"iterated elimination");
   const fake={...b.winning,layers:[...b.winning.layers.slice(1)]};ok(!verifyWinning(cascade,fake),"forged removal order");
   return {safe_root:{graph:exit,winning:a.winning,root:a.root,cert:a.cert,cegar:a.cegar},cascade:{graph:cascade,winning:b.winning,status:b.status},forged_removal_rejected:true};
 }
 function randomAudit(){
   let s=0x43534239;function rnd(m){s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)%m;}
   const rows=[];let policies=0,properPolicies=0,win=0,partial=0,loss=0;
   for(let i=0;i<96;i++){
     const n=3+rnd(4),actions=[];
     for(let u=0;u<n-1;u++){
       const row=[],k=1+rnd(3);
       for(let j=0;j<k;j++){
         const d=[1,2,3,5,8][rnd(5)],out=[];let rem=d;
         while(rem){const w=1+rnd(rem);out.push([rnd(n),w]);rem-=w;}
         row.push({c:1+rnd(7),d,out});
       }
       actions.push(row);
     }
     actions.push([]);const g={n,start:rnd(n-1),actions},a=solve(g),b=oracle(g);
     ok((a.status==="CERTIFIED") === (b.best!==null),"root winning oracle");
     if(a.status==="CERTIFIED"){ok(a.root===b.best,"root cost oracle");win++;if(a.winning.W.length<n)partial++;}else loss++;
     policies+=b.policies;properPolicies+=b.root_proper;
     rows.push({id:i,n,start:g.start,root:a.root??null,winning:a.winning.W,layers:a.winning.layers,oracle:b});
   }
   return {graphs:rows.length,winning:win,winning_with_losing_states:partial,losing:loss,policies,root_proper_policies:properPolicies,rows};
 }
 function had(v,q){const m=1<<q,w=v.slice();for(let i=0;i<v.length;i++)if(!(i&m)){w[i]=v[i]+v[i|m];w[i|m]=v[i]-v[i|m];}return w;}
 function xgate(v,q){return v.map((_,i)=>v[i^(1<<q)]);}
 function zgate(v,q){return v.map((x,i)=>i&(1<<q)?-x:x);}
 function cx(v,q,t){const w=Array(v.length).fill(0);for(let i=0;i<v.length;i++)w[i^((i&(1<<q))?1<<t:0)]=v[i];return w;}
 function project(v,q,b){return v.map((x,i)=>((i>>q)&1)===b?x:0);}
 function norm(v){return v.reduce((s,x)=>s+x*x,0);}
 function ray(v){const x=v.find(a=>a!==0);ok(x!==undefined&&v.every(y=>y%x===0),"ray");return v.map(a=>a/x);}
 function herald(a,d){
   ok(Number.isInteger(a)&&Number.isInteger(d)&&a>0&&a<d&&Number.isInteger(Math.log2(d)),"dyadic herald");
   const k=Math.log2(d),n=2+k,initial=Array(2**n).fill(0);initial[0]=1;
   let v=initial;for(let i=0;i<k;i++)v=had(v,2+i);
   let total=0,success=0,fail=0;
   for(let code=0;code<d;code++){
     let w=v;for(let i=0;i<k;i++)w=project(w,2+i,(code>>i)&1);
     ok(norm(w)*d===norm(v),"fair ancilla word");total+=norm(w);
     if(code<a){w=cx(had(w,0),0,1);success++;}else fail++;
     for(let i=0;i<k;i++)if(code&(1<<i))w=xgate(w,2+i);
     const expected=w.map((_,i)=>Number(i===0||code<a&&i===3));
     ok(JSON.stringify(ray(w))===JSON.stringify(expected),"herald conditional ray and ancilla reset");
   }
   ok(total===norm(v)&&success===a&&fail===d-a,"instrument total mass");
   return {p:fmt(R(a,d)),coin_qubits:k,branches:d,success,fail};
 }
 function swapAudit(){
   let v=Array.from({length:16},(_,i)=>Number([0,3,12,15].includes(i)));
   v=had(cx(v,1,2),1);const branches=[];
   for(let b=0;b<2;b++)for(let c=0;c<2;c++){
     let w=project(project(v,1,b),2,c);ok(4*norm(w)===norm(v),"swap probability");
     if(b){w=zgate(w,0);w=xgate(w,1);}
     if(c){w=xgate(w,3);w=xgate(w,2);}
     ok(JSON.stringify(ray(w))===JSON.stringify(w.map((_,i)=>Number(i===0||i===9))),"corrected Bell endpoint");
     branches.push({bits:[b,c],probability:"1/4"});
   }
   return branches;
 }
 function pop(m){return (m&1)+((m>>1)&1);}
 function productOut(S,m,attempt,t,idx){
   let words=[{m,w:1}],d=1;
   for(let j=0;j<2;j++)if(attempt&(1<<j)){
     const [a,b]=S.phases[t][j];d*=b;
     words=words.flatMap(x=>[{m:x.m|(1<<j),w:x.w*a},{m:x.m,w:x.w*(b-a)}]).filter(x=>x.w>0);
   }
   const map=new Map();
   for(const x of words){const v=idx(x.m,(t+1)%S.phases.length);map.set(v,(map.get(v)||0)+x.w);}
   const out=[...map];
   const actual=new Map(),p0=attempt&1?S.phases[t][0]:[0,1],p1=attempt&2?S.phases[t][1]:[0,1];
   for(let x=0;x<p0[1];x++)for(let y=0;y<p1[1];y++){
     const v=idx(m|Number(x<p0[0])|2*Number(y<p1[0]),(t+1)%S.phases.length);
     actual.set(v,(actual.get(v)||0)+1);
   }
   ok(d===p0[1]*p1[1]&&out.every(([v,w])=>actual.get(v)===w)&&actual.size===out.length,"coin product");
   return {d,out};
 }
 function repeater(S,tariff){
   const P=S.phases.length,n=4*P+1,idx=(m,t)=>m*P+t,actions=Array.from({length:n},()=>[]);let coinChecks=0;
   for(let m=0;m<4;m++)for(let t=0;t<P;t++){
     const row=actions[idx(m,t)],nt=(t+1)%P;
     function a(label,resources,d,out){row.push({label,resources,c:resources.reduce((s,x,i)=>s+x*tariff[i],0),d,out});}
     a("WAIT",[1,2*pop(m),0,0],1,[[idx(m,nt),1]]);
     if(m===3){a("SWAP",[1,4,0,1],1,[[n-1,1]]);continue;}
     for(let mask=1;mask<4;mask++)if(!(mask&m)&&S.phases[t].every((p,j)=>!(mask&(1<<j))||p[0]>0)){
       const x=productOut(S,m,mask,t,idx);coinChecks++;
       a("ATTEMPT"+mask,[1,2*pop(m|mask),pop(mask),0],x.d,x.out);
     }
   }
   return {n,start:idx(0,0),actions,coinChecks};
 }
 function worst(g){
   const t=g.n-1,seen=new Set([t]);let rounds=0;
   for(;;){
     const next=[];for(let u=0;u<t;u++)if(!seen.has(u)&&g.actions[u].some(a=>a.out.every(([v])=>seen.has(v))))next.push(u);
     if(!next.length)break;rounds++;next.forEach(u=>seen.add(u));if(seen.has(g.start))return {finite:true,slots:rounds};
   }
   const bad=Array.from({length:t},(_,i)=>i).filter(u=>!seen.has(u));
   ok(bad.every(u=>g.actions[u].every(a=>a.out.some(([v])=>bad.includes(v)))),"adversarial closed witness");
   return {finite:false,bad};
 }
 function tail(g,cert,H=128){
   const t=g.n-1,pi=cert.policy,cache=buildCache(g,pi,meter(true)),val=values(cache,g.start);
   const reward=g.actions.slice(0,-1).map((as,u)=>as[pi[u]].resources);
   const labels=Array.from({length:4},(_,j)=>cache.F.map(r=>dot(r,reward.map(a=>R(a[j])))));
   ok(eqvec(labels[0],val.W.slice(0,-1)),"slot reward");
   let p=Array.from({length:t},(_,i)=>R(Number(i===g.start))),tr=Array.from({length:4},()=>R(0)),surv=Array.from({length:t},()=>R(1)),best=Array.from({length:g.n},(_,i)=>R(Number(i===t))),K=null,alpha=null;
   const qThreshold=[R(1,2),R(1,20),R(1,100),R(1,1000)],quant=qThreshold.map(()=>null),bestQuant=qThreshold.map(()=>null);
   const samples=[];let bestChecks=0;
   for(let h=0;h<=H;h++){
     const S=sum(p),bestS=sub(R(1),best[g.start]),a=surv.reduce((x,y)=>cmp(x,y)>0?x:y);
     if(h>0&&K===null&&cmp(a,R(1,2))<=0){K=h;alpha=a;}
     qThreshold.forEach((q,i)=>{if(quant[i]===null&&cmp(S,q)<=0)quant[i]=h;if(bestQuant[i]===null&&cmp(bestS,q)<=0)bestQuant[i]=h;});
     ok(cmp(bestS,S)<=0&&cmp(S,a)<=0,"tail bound and deadline comparison");
     for(let j=0;j<4;j++)ok(cmp(add(tr[j],dot(p,labels[j])),labels[j][g.start])===0,"exact truncated reward plus residual");
     if(K!==null){let bound=R(1);for(let j=0;j<Math.floor(h/K);j++)bound=mul(bound,alpha);ok(cmp(S,bound)<=0,"block bound");}
     if([0,4,8,16,32,64,128].includes(h))samples.push({h,survival:fmt(S),best_failure:fmt(bestS),truncated_slots:fmt(tr[0]),remaining_slots:fmt(dot(p,labels[0])),truncated_area:fmt(tr[1]),remaining_area:fmt(dot(p,labels[1]))});
     if(h===H)break;
     tr=tr.map((v,j)=>add(v,dot(p,reward.map(a=>R(a[j])))));
     const next=Array.from({length:t},()=>R(0));
     for(let u=0;u<t;u++)for(const [v,w] of g.actions[u][pi[u]].out)if(v<t)next[v]=add(next[v],mul(p[u],R(w,g.actions[u][pi[u]].d)));
     p=next;surv=cache.rows.map(row=>dot(row,surv));
     best=g.actions.map((as,u)=>u===t?R(1):as.map(a=>{bestChecks++;return sum(a.out.map(([v,w])=>mul(R(w,a.d),best[v])));}).reduce((x,y)=>cmp(x,y)>=0?x:y));
   }
   ok(K!==null&&quant.every(x=>x!==null)&&bestQuant.every(x=>x!==null),"tail horizon enough");
   return {expected:labels.map(v=>fmt(v[g.start])),steps:fmt(val.W[g.start]),quantile_failure_thresholds:qThreshold.map(fmt),policy_quantile_slots:quant,optimal_deadline_slots:bestQuant,block:{slots:K,alpha:fmt(alpha)},horizon:H,deadline_action_checks:bestChecks,samples};
 }
 function staticFrontier(){
   const rows=[];let checks=0,policyChecks=0,positiveCrossovers=0;
   for(let a=1;a<8;a++)for(let b=a;b<8;b++){
     const p=R(a,8),q=R(b,8),s=sub(add(p,q),mul(p,q)),ip=div(R(1),p),iq=div(R(1),q);
     const serial=add(R(1),add(ip,iq)),parallel=sub(serial,div(R(1),s));
     const A=add(R(4),add(mul(R(2),ip),mul(R(4),iq))),B=add(R(4),add(mul(R(4),ip),mul(R(2),iq))),C=mul(R(4),parallel);
     ok(cmp(A,B)<=0,"slow-first area");
     const theta=cmp(C,A)>0?div(p,mul(R(2),sub(s,mul(R(2),p)))):null;
     if(theta)positiveCrossovers++;
     const S={name:"static",phases:[[[a,8],[b,8]]]},g=repeater(S,[1,0,0,0]);
     for(const [mask,time,area] of [[1,serial,A],[2,serial,B],[3,parallel,C]]){
       const pi=g.actions.map((as,i)=>i===g.n-1?-1:as.findIndex(x=>x.label===(i===0?"ATTEMPT"+mask:i===1?"ATTEMPT2":i===2?"ATTEMPT1":"SWAP")));
       ok(pi.slice(0,-1).every(i=>i>=0),"static policy");
       const cache=buildCache(g,pi,meter(true)),val=values(cache,0);
       const ar=dot(cache.F[0],pi.slice(0,-1).map((j,i)=>R(g.actions[i][j].resources[1])));
       ok(cmp(val.W[0],time)===0&&cmp(ar,area)===0,"analytic policy parity");policyChecks++;
     }
     const prices=[R(0),R(1,16),R(1),R(2),...(theta?[div(theta,R(2)),theta,mul(R(2),theta)]:[])];
     const checked=[];
     for(const eta of new Map(prices.map(x=>[fmt(x),x])).values()){
       const T=[Number(eta[1]),Number(eta[0]),0,0],h=repeater(S,T),x=solve(h);
       const lines=[add(parallel,mul(eta,C)),add(serial,mul(eta,A)),add(serial,mul(eta,B))],best=lines.reduce((a,b)=>cmp(a,b)<=0?a:b);
       ok(cmp(parse(x.root),mul(R(eta[1]),best))===0,"all-price analytic parity");checks++;
       checked.push({eta:fmt(eta),optimal:fmt(best),first:x.h.actions[x.h.start][x.cert.policy[x.h.start]].label});
     }
     rows.push({p:fmt(p),q:fmt(q),parallel:{slots:fmt(parallel),area:fmt(C)},slow_first:{slots:fmt(serial),area:fmt(A)},fast_first:{slots:fmt(serial),area:fmt(B)},storage_crossover:theta===null?null:fmt(theta),checked});
   }
   const asym=rows.find(x=>x.p==="1/8"&&x.q==="7/8");
   ok(asym.storage_crossover==="4/41","asymmetric threshold");
   return {probability_pairs:rows.length,forced_policy_checks:policyChecks,tariff_checks:checks,positive_crossovers:positiveCrossovers,rows};
 }
 function audit(){
   const cal=[
     {name:"balanced",phases:[[[1,2],[1,2]]]},
     {name:"alternating",phases:[[[3,4],[0,1]],[[0,1],[1,2]]]},
     {name:"asymmetric",phases:[[[1,8],[7,8]]]},
     {name:"three-phase",phases:[[[1,8],[3,4]],[[1,2],[1,8]],[[0,1],[7,8]]]}
   ],tariffs=[{name:"time",t:[1,0,0,0]},{name:"storage",t:[1,2,0,0]},{name:"mixed",t:[1,1,3,2]}],heralds=new Map();
   for(const S of cal)for(const phase of S.phases)for(const [a,d] of phase)if(a>0&&!heralds.has(a+"/"+d))heralds.set(a+"/"+d,herald(a,d));
   const rows=[];let coinChecks=0;
   for(const S of cal)for(const tariff of tariffs){
     const g=repeater(S,tariff.t),a=solve(g,tariff.name==="storage");ok(a.status==="CERTIFIED"&&a.winning.W.length===g.n,"heralded winning");
     const w=worst(g),p=tail(a.h,a.cert);ok(!w.finite,"no finite worst-case");
     ok(cmp(sum(p.expected.map((v,i)=>mul(parse(v),R(tariff.t[i])))),parse(a.root))===0,"weighted resource value");
     coinChecks+=g.coinChecks;
     const first=a.h.actions[a.h.start][a.cert.policy[a.h.start]].label;
     rows.push({calendar:S.name,tariff:tariff.name,prices:tariff.t,states:g.n,actions:g.actions.reduce((s,x)=>s+x.length,0),root:a.root,first,policy:a.cert.policy.map((x,i)=>x<0?"STOP":a.h.actions[i][x].label),cert:a.cert,cegar:a.cegar,worst:w,tail:p});
   }
   ok(rows[0].tail.steps==="11/3","balanced geometric maximum");
   return {status:"CBS09_HERALDED_ROOT_PASS",scope:"ideal dyadic heralded Bell generation/swap macro slots; memory area excludes ancillas and controller",instruments:[...heralds.values()],swap:swapAudit(),coinChecks,root_controls:fixtures(),random:randomAudit(),static_frontier:staticFrontier(),calendars:cal,rows};
 }
 return {winning,verifyWinning,restrict,verify,solve,oracle,fixtures,randomAudit,herald,swapAudit,repeater,worst,tail,audit};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js"),prev=require("../compactness_bound_synthesis_08/cegar.js");
 console.log(JSON.stringify(main(core,prev).audit()));
}
if(typeof module!=="undefined")module.exports={main};
