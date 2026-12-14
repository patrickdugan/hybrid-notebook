"use strict";
// CBS-17: finite exact stochastic simulation via rational transition couplings.
function main(core,risk,sparse,th){
 const {ok,R,add,mul,sub,cmp,fmt,parse,gcd,sum}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0;
 function normalized(a,t){
   const d=BigInt(a.d),m=new Map();ok(d>0n&&Number.isSafeInteger(a.c)&&a.c>=1,"action domain");
   for(const [v,w] of a.out){const x=BigInt(w);ok(x>0n,"positive mass");m.set(v,(m.get(v)||0n)+x);}
   ok([...m.values()].reduce((s,w)=>s+w,0n)===d,"normalized action");
   return {c:a.c,d,out:[...m].sort((a,b)=>a[0]-b[0]),terminal:m.get(t)||0n};
 }
 function actions(g){return g.actions.map(as=>as.map(a=>normalized(a,g.n-1)));}
 function matrix(n){return Array.from({length:n},()=>new Uint8Array(n));}
 function mandatory(n){const r=matrix(n);for(let i=0;i<n;i++){r[i][i]=1;r[n-1][i]=1;}return r;}
 function meter(){return {tests:0,costReject:0,terminalReject:0,supportReject:0,edgeChecks:0,flowBuilds:0,augmentations:0,success:0,verifiedEdges:0};}
 // Integer transport on the common denominator. Better process is left.
 // Edmonds-Karp is used only on the sparse supports of two actions.
 function couple(a,b,rel,work=meter()){
   work.tests++;
   if(a.c>b.c){work.costReject++;return null;}
   if(a.terminal*b.d<b.terminal*a.d){work.terminalReject++;return null;}
   const D=a.d/gcd(a.d,b.d)*b.d,L=a.out.length,K=b.out.length,S=L+K,T=S+1,N=T+1;
   const left=a.out.map(([v,w])=>[v,w*(D/a.d)]),right=b.out.map(([v,w])=>[v,w*(D/b.d)]),allowed=left.map(([u])=>right.map(([v])=>{work.edgeChecks++;return !!rel[u][v];}));
   if(allowed.some(row=>!row.some(Boolean))||right.some((_,j)=>!allowed.some(row=>row[j]))){work.supportReject++;return null;}
   const M=Array.from({length:N},()=>Array(N).fill(0n)),adj=Array.from({length:N},()=>[]);
   function edge(i,j,c){if(!adj[i].includes(j)){adj[i].push(j);adj[j].push(i);}M[i][j]=c;}
   left.forEach(([,w],i)=>edge(S,i,w));right.forEach(([,w],j)=>edge(L+j,T,w));
   for(let i=0;i<L;i++)for(let j=0;j<K;j++)if(allowed[i][j])edge(i,L+j,D);
   work.flowBuilds++;
   let flow=0n;
   while(flow<D){
     const prev=Array(N).fill(-1),q=[S];prev[S]=S;
     for(let k=0;k<q.length&&prev[T]<0;k++)for(const j of adj[q[k]])if(prev[j]<0&&M[q[k]][j]>0n){prev[j]=q[k];q.push(j);}
     if(prev[T]<0)return null;
     let w=D-flow;
     for(let j=T;j!==S;j=prev[j])if(M[prev[j]][j]<w)w=M[prev[j]][j];
     for(let j=T;j!==S;j=prev[j]){const i=prev[j];M[i][j]-=w;M[j][i]+=w;}
     flow+=w;work.augmentations++;
   }
   const out=[];
   for(let i=0;i<L;i++)for(let j=0;j<K;j++)if(M[L+j][i]>0n)out.push([left[i][0],right[j][0],M[L+j][i].toString()]);
   work.success++;return {den:D.toString(),out};
 }
 function checkCoupling(a,b,rel,w,work=meter()){
   try{
     if(a.c>b.c||!w||!Array.isArray(w.out)||typeof w.den!=="string")return false;
     const D=BigInt(w.den);if(D<=0n||D%a.d||D%b.d)return false;
     const x=new Map(a.out.map(([v,w])=>[v,w*(D/a.d)])),y=new Map(b.out.map(([v,w])=>[v,w*(D/b.d)])),seen=new Set();
     for(const [i,j,z] of w.out){
       const k=i+"|"+j,p=BigInt(z);
       if(p<=0n||seen.has(k)||!x.has(i)||!y.has(j)||!rel[i]?.[j])return false;
       seen.add(k);x.set(i,x.get(i)-p);y.set(j,y.get(j)-p);work.verifiedEdges++;
     }
     return [...x.values(),...y.values()].every(z=>z===0n);
   }catch{return false;}
 }
 function discover(g,V,{candidateLimit=12,maxRounds=1000}={}){
   const n=g.n,t=n-1,A=actions(g),rel=mandatory(n),work=meter(),trace=[];
   ok(Number.isInteger(candidateLimit)&&candidateLimit>=0&&Number.isInteger(maxRounds)&&maxRounds>=1,"discovery budget");
   const minFee=A.map(a=>a.length?Math.min(...a.map(x=>x.c)):0);
   const sorted=A.map(as=>as.map((_,i)=>i).sort((i,j)=>as[i].c-as[j].c||i-j));
   const pairs=[];
   for(let v=0;v<t;v++){
     const candidates=[];
     for(let u=0;u<t;u++)if(u!==v&&cmp(V[u],V[v])<=0&&minFee[u]<=minFee[v])candidates.push(u);
     // A conservative, bounded candidate relation. Near-value candidates
     // are a discovery heuristic, never a hypothesis trusted by the checker.
     candidates.sort((a,b)=>cmp(V[b],V[a])||a-b);
     for(const u of candidates.slice(0,candidateLimit)){rel[u][v]=1;pairs.push([u,v]);}
   }
   let active=pairs.slice(),matches=new Map();
   for(let round=0;round<maxRounds;round++){
     const failed=[],next=new Map();
     for(const [u,v] of active){
       const key=u+"|"+v,old=matches.get(key),m=[];
       for(const j of sorted[v]){
         const b=A[v][j],prior=old?.[j];let found=null;
         if(prior&&checkCoupling(A[u][prior.action],b,rel,prior.flow,work))found=prior;
         else for(const i of sorted[u]){
           const a=A[u][i];if(a.c>b.c)break;
           const f=couple(a,b,rel,work);
           if(f){found={action:i,flow:f};break;}
         }
         if(!found){failed.push([u,v]);break;}
         m[j]=found;
       }
       if(m.length===A[v].length&&m.every(Boolean))next.set(key,m);
     }
     // Only the failed pairs are removed. Synchronous passes make witness
     // invalidation and termination independent of iteration order.
     const bad=new Set(failed.map(([u,v])=>u+"|"+v));
     for(const [u,v] of failed)rel[u][v]=0;
     active=active.filter(([u,v])=>!bad.has(u+"|"+v));matches=next;
     trace.push({round:round+1,removed:failed.length,remaining:active.length});
     if(!failed.length){
       const cert={pairs:active.map(([u,v])=>({better:u,worse:v,matches:matches.get(u+"|"+v)}))};
       const checked=verifyRelation(g,V,cert);ok(checked.pass,"independent simulation verifier");
       return {cert,rel,trace,initial:pairs.length,final:active.length,work,checked,status:"FIXED_POINT"};
     }
   }
   // A capped discovery returns the mandatory sound relation, never a
   // partially verified optimistic relation.
   const cert={pairs:[]};return {cert,rel:mandatory(n),trace,initial:pairs.length,final:0,work,checked:verifyRelation(g,V,cert),status:"BUDGET_FALLBACK"};
 }
 function verifyRelation(g,V,cert){
   try{
     const n=g.n,t=n-1,A=actions(g),rel=mandatory(n),work=meter();
     ok(V.length===n&&eq(V[t],Z)&&V.slice(0,-1).every(v=>cmp(v,O)>=0),"continuation domain");
     for(const p of cert.pairs){
       const u=p.better,v=p.worse;
       ok(Number.isInteger(u)&&Number.isInteger(v)&&u>=0&&v>=0&&u<t&&v<t&&u!==v&&!rel[u][v]&&cmp(V[u],V[v])<=0,"relation pair");
       rel[u][v]=1;
     }
     let covers=0;
     for(const p of cert.pairs){
       const u=p.better,v=p.worse;ok(Array.isArray(p.matches)&&p.matches.length===A[v].length,"all worse actions");
       for(let j=0;j<A[v].length;j++){
         const m=p.matches[j];ok(m&&Number.isInteger(m.action)&&A[u][m.action]&&checkCoupling(A[u][m.action],A[v][j],rel,m.flow,work),"matching action certificate");covers++;
       }
     }
     return {pass:true,covers,edges:work.verifiedEdges};
   }catch{return {pass:false};}
 }
 function prune(g,V,d){
   const rel=d.rel,A=actions(g),work=meter(),kept=[],deletions=[];
   ok(verifyRelation(g,V,d.cert).pass,"checked relation");
   for(let u=0;u<g.n;u++){
     const as=A[u],exp=as.map(a=>sum(a.out.map(([v,w])=>mul(R(w,a.d),V[v])))),ids=as.map((_,i)=>i).sort((a,b)=>as[a].c-as[b].c||cmp(exp[a],exp[b])||a-b),keep=[],drop=[];
     for(const j of ids){
       let m=null;
       for(const i of keep){
         if(as[i].c>as[j].c)continue;
         const f=couple(as[i],as[j],rel,work);if(f){m={deleted:j,retained:i,flow:f};break;}
       }
       if(m)drop.push(m);else keep.push(j);
     }
     // Preserve original action order in the reduced graph.
     keep.sort((a,b)=>a-b);kept.push(keep);deletions.push(drop);
   }
   const cert={relation:d.cert,kept,deletions},checked=verifyPrune(g,V,cert);
   ok(checked.pass,"independent action reduction");
   return {g:{...g,actions:g.actions.map((as,u)=>kept[u].map(i=>as[i]))},cert,work,checked};
 }
 function verifyPrune(g,V,cert){
   try{
     ok(verifyRelation(g,V,cert.relation).pass,"valid simulation relation");
     const n=g.n,A=actions(g),rel=mandatory(n),work=meter();
     for(const p of cert.relation.pairs)rel[p.better][p.worse]=1;
     ok(cert.kept.length===n&&cert.deletions.length===n,"rows");
     let removed=0,nonterminalTransfers=0;
     for(let u=0;u<n;u++){
       const k=new Set(cert.kept[u]),d=new Set();ok(k.size===cert.kept[u].length&&[...k].every(i=>Number.isInteger(i)&&A[u][i])&&(u===n-1?k.size===0:k.size>0),"retained set");
       for(const m of cert.deletions[u]){
         ok(!k.has(m.deleted)&&!d.has(m.deleted)&&A[u][m.deleted]&&k.has(m.retained),"direct retained cover");
         ok(checkCoupling(A[u][m.retained],A[u][m.deleted],rel,m.flow,work),"pruning coupling");d.add(m.deleted);removed++;
         if(m.flow.out.some(([a,b])=>a!==b&&a!==n-1))nonterminalTransfers++;
       }
       ok(k.size+d.size===A[u].length,"complete action cover");
     }
     return {pass:true,removed,nonterminalTransfers,edges:work.verifiedEdges};
   }catch{return {pass:false};}
 }
 function liftedSSP(g,V,p){
   const h=p.g,s=sparse.solve(h);
   ok(s.cert.lower.every((x,u)=>eq(parse(x),V[u])),"preserved continuation");
   const policy=s.cert.policy.map((a,u)=>a<0?-1:p.cert.kept[u][a]),cert={...s.cert,policy};
   ok(risk.verifySSP(g,cert),"original all-state proper certificate");
   return {s,cert};
 }
 function controls(){
   const g={n:5,start:0,actions:[
     [{c:1,d:4,out:[[1,2],[2,2]]},{c:1,d:4,out:[[1,1],[3,3]]}],
     [{c:1,d:1,out:[[4,1]]}],
     [{c:2,d:1,out:[[4,1]]}],
     [{c:3,d:1,out:[[4,1]]}],[]]};
   const s=sparse.solve(g),V=s.cert.lower.map(parse),d=discover(g,V,{candidateLimit:20}),p=prune(g,V,d),x=liftedSSP(g,V,p);
   ok(d.rel[1][2]&&d.rel[2][3]&&p.checked.nonterminalTransfers>0&&x.cert.lower[0]==="5/2","nonterminal coupling control");
   const f=JSON.parse(JSON.stringify(p.cert)),m=f.deletions[0][0];m.flow.out[0][2]=(BigInt(m.flow.out[0][2])+1n).toString();
   ok(!verifyPrune(g,V,f).pass,"forged marginal");
   const bad=JSON.parse(JSON.stringify(d.cert));bad.pairs.push({better:3,worse:1,matches:[{action:0,flow:{den:"1",out:[[4,4,"1"]]}}]});ok(!verifyRelation(g,V,bad).pass,"forged value order");
   // A genuine transport requiring splitting mass between distinct labels.
   const a=normalized({c:1,d:3,out:[[1,2],[2,1]]},4),b=normalized({c:1,d:5,out:[[2,2],[3,3]]},4),r=mandatory(5);r[1][2]=r[1][3]=r[2][3]=1;
   const w=couple(a,b,r);ok(w&&checkCoupling(a,b,r,w),"different-denominator transport");
   // Incomparable transition supports cannot be matched.
   const z=mandatory(5);ok(!couple(a,b,z),"incomparable transport");
   return {relation:{initial:d.initial,final:d.final,trace:d.trace,checked:d.checked},prune:p.checked,root:x.cert.lower[0],transport:w,forgedRejections:2};
 }
 return {discover,verifyRelation,prune,verifyPrune,liftedSSP,couple,checkCoupling,controls};
}
if(typeof module!=="undefined")module.exports={main};
