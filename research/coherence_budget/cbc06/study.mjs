// CBC06 exact serial routing; no external dependencies.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function study(A,B,C,D){
 const ck=(v,m)=>{if(!v)throw Error(m)},round=x=>Number(x.toPrecision(12)),SCALE=1e12,delay=1.684;
 const ids=Object.keys(C.qubit_properties).map(Number).sort((a,b)=>a-b),N=ids.length,prop=C.instruction_properties;
 const t2=ids.map(q=>1/(1e6*C.qubit_properties[q].t2));
 const gate=(p,z=0,h=0)=>({d:p.duration_seconds*1e6,c:-Math.log1p(-p.error),z,h});
 const plus=(...a)=>({d:a.reduce((s,x)=>s+x.d,0),c:a.reduce((s,x)=>s+x.c,0),z:a.reduce((s,x)=>s+x.z,0),h:a.reduce((s,x)=>s+x.h,0)});
 const one=ids.map(q=>gate(prop[`sx:${q}`],0,1)),virtual={d:0,c:0,z:0,h:0};
 const cz=ids.map(a=>ids.map(b=>{const p=prop[`cz:${a},${b}`]??prop[`cz:${b},${a}`];return p?gate(p,1):null;}));
 const cx=cz.map((r,a)=>r.map((g,b)=>g?plus(one[b],g,one[b]):null));
 const sw=cx.map((r,a)=>r.map((g,b)=>g?plus(g,cx[b][a],g):null));
 ck(N===7&&D.schema==="cbc05-v1"&&C.backend==="ibm_fez","pinned scope");
 function cheaper(a,b,rate){const x=sw[a][b],y=sw[b][a];return Math.round(SCALE*(x.c+x.d*rate))<=Math.round(SCALE*(y.c+y.d*rate))?[a,b,x]:[b,a,y];}
 function armFrom(row,b,id,mode){
   const c=row.certificates.find(c=>c.id===(id==="direct"?"lc00000":id));
   let actions=[],order,width,entangling;
   if(c){const x=c[mode];order=x.outputOrder;width=x.width;entangling=x.entangling;for(const g of x.events){if(g[0]==="H")actions.push(["init",g[1]]);actions.push(g[0]==="emit"?["emit",g[1],g[1]]:g);}}
   else{const x=id==="suffix_rank"?b.rank:b.matched;ck(id==="suffix_rank"||id==="suffix_matched","suffix id");order=x.order;width=x.peakWorkingQubits;entangling=x.entanglingGates;for(const s of x.stages){for(let i=s.before;i<s.working;i++)actions.push(["init",i]);actions.push(...s.gates,["emit",s.after,s.vertex]);}}
   return {id,n:row.n,width,entangling,actions,order,orig:row.certificates.find(c=>c.id==="lc00000").graphEdges};
 }
 const grids=new Map();
 let stateCount=0,edgeCount=0,maxLayer=0,maxStates=0,layers=0,closures=0,inequalities=0,actionChecks=0,stale=0,pops=0,certs=0,stab=0;
 function grid(sitesPhysical){
   const key=sitesPhysical.join(",");if(grids.has(key))return grids.get(key);
   const sites=sitesPhysical.map(x=>ids.indexOf(x)),m=sites.length,edges=[];
   for(let a=0;a<m;a++)for(let b=a+1;b<m;b++)if(cz[sites[a]][sites[b]])edges.push([a,b]);
   const rate=Float64Array.from({length:1<<m},(_,mask)=>sites.reduce((s,q,i)=>s+((mask>>i&1)?t2[q]:0),0));
   const G={sites,edges,m,rate,sets:[]};grids.set(key,G);return G;
 }
 function space(G,k){
   if(G.sets[k])return G.sets[k];const {m,edges,sites,rate}=G,code=[],mask=[],positions=[];
   function gen(j,c,used,ps){if(j===k){code.push(c);mask.push(used);positions.push(...ps);return;}for(let s=0;s<m;s++)if(!(used>>s&1))gen(j+1,c|((j+1)<<(3*s)),used|(1<<s),[...ps,s]);}
   gen(0,0,0,[]);const index=new Map(code.map((x,i)=>[x,i])),n=code.length,E=edges.length;
   const neighbor=new Int32Array(n*E).fill(-1),weight=new Float64Array(n*E),orient=new Uint8Array(n*E);
   for(let i=0;i<n;i++)for(let e=0;e<E;e++){const [a,b]=edges[e],x=code[i]>>(3*a)&7,y=code[i]>>(3*b)&7;if(x===y)continue;const delta=x^y,j=index.get(code[i]^(delta<<(3*a))^(delta<<(3*b)));ck(j!==undefined,"swap neighbor");const [u,v,g]=cheaper(sites[a],sites[b],rate[mask[i]]);const t=i*E+e;neighbor[t]=j;weight[t]=Math.round(SCALE*(g.c+g.d*rate[mask[i]]));orient[t]=u===sites[a]?0:1;edgeCount++;}
   const X={k,n,code,mask,positions:Int8Array.from(positions),index,neighbor,weight,orient,trans:new Map()};G.sets[k]=X;stateCount+=n;maxStates=Math.max(maxStates,n);return X;
 }
 function transition(G,X,kind,r){
   const key=kind+"|"+r;if(X.trans.has(key))return X.trans.get(key);
   const {m}=G,{k,n,code,positions}=X,Y=space(G,k+(kind==="init"?1:-1));
   if(kind==="init"){const a=new Int32Array(n*m).fill(-1);for(let i=0;i<n;i++){let c=0;for(let s=0;s<m;s++){let x=code[i]>>(3*s)&7;if(x>r)x++;c|=x<<(3*s);}for(let s=0;s<m;s++)if(!(X.mask[i]>>s&1)){const j=Y.index.get(c|((r+1)<<(3*s)));ck(j!==undefined,"insert state");a[i*m+s]=j;}}X.trans.set(key,a);return a;}
   const a=new Int32Array(n);for(let i=0;i<n;i++){let c=0;for(let s=0;s<m;s++){let x=code[i]>>(3*s)&7;if(x===r+1)x=0;else if(x>r+1)x--;c|=x<<(3*s);}const j=Y.index.get(c);ck(j!==undefined,"delete state");a[i]=j;}X.trans.set(key,a);return a;
 }
 class Heap{
   constructor(p,q){this.a=[];this.p=p;this.q=q;}
   less(x,y){return x[1]<y[1]||(x[1]===y[1]&&(x[2]<y[2]||(x[2]===y[2]&&x[0]<y[0])));}
   push(x){let a=this.a,i=a.length;a.push(x);while(i){let j=(i-1)>>1;if(!this.less(x,a[j]))break;a[i]=a[j];i=j;}a[i]=x;}
   pop(){const a=this.a,x=a[0],v=a.pop();if(a.length){let i=0;for(;;){let j=2*i+1;if(j>=a.length)break;if(j+1<a.length&&this.less(a[j+1],a[j]))j++;if(!this.less(a[j],v))break;a[i]=a[j];i=j;}a[i]=v;}return x;}
 }
 const better=(p,q,a,b)=>p<a||(p===a&&q<b);
 function close(G,X,inputP,inputQ,objective){
   const P=inputP.slice(),Q=inputQ.slice(),parent=new Int32Array(X.n).fill(-1),ped=new Int8Array(X.n).fill(-1),heap=new Heap(P,Q),E=G.edges.length,swaps=objective==="swaps";
   for(let i=0;i<X.n;i++)if(Number.isFinite(P[i]))heap.push([i,P[i],Q[i]]);
   while(heap.a.length){const [i,a,b]=heap.pop();if(a!==P[i]||b!==Q[i]){stale++;continue;}pops++;for(let e=0;e<E;e++){const t=i*E+e,j=X.neighbor[t];if(j<0)continue;const w=X.weight[t],p=a+(swaps?1:w),q=b+(swaps?w:1);if(better(p,q,P[j],Q[j])){P[j]=p;Q[j]=q;parent[j]=i;ped[j]=e;heap.push([j,p,q]);}}}
   // A feasible predecessor path, plus all Bellman inequalities and source constraints, certifies the closure.
   for(let i=0;i<X.n;i++){
     ck(Number.isFinite(P[i])&&Number.isSafeInteger(P[i])&&Number.isSafeInteger(Q[i]),"safe reachable closure");
     ck(!better(inputP[i],inputQ[i],P[i],Q[i]),"source inequality");
     if(parent[i]<0)ck(P[i]===inputP[i]&&Q[i]===inputQ[i],"root witness");
     else{const j=parent[i],t=j*E+ped[i],w=X.weight[t];ck(X.neighbor[t]===i&&P[i]===P[j]+(swaps?1:w)&&Q[i]===Q[j]+(swaps?w:1),"parent witness");ck(better(P[j],Q[j],P[i],Q[i]),"strict parent");}
     for(let e=0;e<E;e++){const t=i*E+e,j=X.neighbor[t];if(j<0)continue;const w=X.weight[t];ck(!better(P[i]+(swaps?1:w),Q[i]+(swaps?w:1),P[j],Q[j]),"Bellman inequality");inequalities++;}
   }
   closures++;return {P,Q,parent,ped};
 }
 function solve(arm,G,objective){
   let live=[],P=Float64Array.of(0),Q=Float64Array.of(0),history=[],emit=0;
   const swaps=objective==="swaps";
   for(const action of arm.actions){
     const [g,v,w]=action,X=space(G,live.length),k=live.length,closeResult=close(G,X,P,Q,objective),before=live.slice();
     const r=g==="init"?live.filter(x=>x<v).length:live.indexOf(v),r2=live.indexOf(w);
     ck(r>=0&&((g==="init"&&!live.includes(v))||g!=="init"),"live identity");
     if(g==="init")live.splice(r,0,v);if(g==="emit"){ck(w===arm.order[emit++],"logical output order");live.splice(r,1);}
     const Y=space(G,live.length),newP=new Float64Array(Y.n).fill(Infinity),newQ=new Float64Array(Y.n).fill(Infinity),pred=new Int32Array(Y.n).fill(-1),siteChoice=new Int8Array(Y.n).fill(-1);
     const trans=g==="init"||g==="emit"?transition(G,X,g,r):null;
     function update(i,j,weight,site){
       const a=closeResult.P[i]+(swaps?0:weight),b=closeResult.Q[i]+(swaps?weight:0);
       if(better(a,b,newP[j],newQ[j])){newP[j]=a;newQ[j]=b;pred[j]=i;siteChoice[j]=site;}actionChecks++;
     }
     for(let i=0;i<X.n;i++){
       if(g==="init"){for(let s=0;s<G.m;s++){const j=trans[i*G.m+s];if(j>=0)update(i,j,0,s);}continue;}
       const s=X.positions[i*k+r],a=G.sites[s],rate=G.rate[X.mask[i]];
       if(g==="emit"){update(i,trans[i],Math.round(SCALE*delay*rate),s);continue;}
       let x;
       if(g==="CZ"||g==="CX"){ck(r2>=0,"second operand");const b=G.sites[X.positions[i*k+r2]];x=g==="CZ"?cz[a][b]:cx[a][b];if(!x)continue;}
       else{ck(["H","RX+","RX-","RZ+","RZ-"].includes(g),"single operation");x=g.startsWith("RZ")?virtual:one[a];}
       update(i,i,Math.round(SCALE*(x.c+x.d*rate)),s);
     }
     ck(newP.some(Number.isFinite),"action feasible");history.push({action,X,closeResult,pred,siteChoice,r,r2,before});P=newP;Q=newQ;layers++;maxLayer=Math.max(maxLayer,X.n);
   }
   ck(live.length===0&&emit===arm.n&&P.length===1,"terminal state");
   const optimalUnits=swaps?Q[0]:P[0],optimalSwaps=swaps?P[0]:Q[0];let idx=0,back=[];
   for(let l=history.length-1;l>=0;l--){const h=history[l],{action,X,closeResult,pred,siteChoice,r,r2}=h,[g,v,w]=action,k=X.k,i=pred[idx];ck(i>=0,"terminal witness");
     const a=G.sites[siteChoice[idx]];
     if(g==="init")back.push(["init",a,v]);else if(g==="emit")back.push(["emit",a,w,v]);else if(g==="CZ"||g==="CX")back.push([g,a,G.sites[X.positions[i*k+r2]],v,w]);else back.push([g,a,v]);
     idx=i;while(closeResult.parent[idx]>=0){const j=closeResult.parent[idx],e=closeResult.ped[idx],[s,t]=G.edges[e],o=X.orient[j*G.edges.length+e];back.push(["SWAP",G.sites[o?t:s],G.sites[o?s:t]]);idx=j;}
   }
   ck(idx===0,"initial witness");
   return {objective,optimalUnits,optimalSwaps,trace:back.reverse()};
 }
 // Independently replay physical trace, including logical identities, native adjacency, release and serial/parallel ledgers.
 function replay(arm,G,sol){
   const occ=Array(N).fill(-1),map=new Map(),ready=Array(N).fill(0);let cursor=0,nativeCZ=0,sx=0,swaps=0,maxLive=0,cost=0,serialUs=0,serialT2=0,releaseT2=0,units=0,output=0,parallelUs=0,parallelT2=0,segP=0,rate=0,initial=0,delta=0,deltaT=0;
   const liveRate=()=>occ.reduce((s,v,i)=>s+(v>=0?t2[i]:0),0);
   function flush(){parallelUs+=segP;const x=(initial+delta)*segP-deltaT;ck(x>=-1e-9,"parallel exposure");parallelT2+=Math.max(0,x);ready.fill(0);segP=0;initial=rate;delta=0;deltaT=0;}
   function macro(x,a,b){ck(x&&G.sites.includes(a)&&(b===undefined||G.sites.includes(b)),"trace topology");const rate0=liveRate();ck(Math.abs(rate-rate0)<1e-10,"live rate");nativeCZ+=x.z;sx+=x.h;cost+=x.c;serialUs+=x.d;serialT2+=x.d*rate0;units+=Math.round(SCALE*(x.c+x.d*rate0));const end=Math.max(ready[a],b===undefined?0:ready[b])+x.d;ready[a]=end;if(b!==undefined)ready[b]=end;segP=Math.max(segP,end);return end;}
   for(const ev of sol.trace){const [g,a,b,v,w]=ev;ck(G.sites.includes(a),"allowed site");
     if(g==="SWAP"){const end=macro(sw[a][b],a,b);swaps++;const x=occ[a],y=occ[b];occ[a]=y;occ[b]=x;if(x>=0)map.set(x,b);if(y>=0)map.set(y,a);const d=liveRate()-rate;rate+=d;delta+=d;deltaT+=d*end;continue;}
     const logical=arm.actions[cursor++];ck(logical&&logical[0]===g,"action order");
     if(g==="init"){flush();ck(logical[1]===b&&occ[a]<0&&!map.has(b),"trace allocation");occ[a]=b;map.set(b,a);maxLive=Math.max(maxLive,map.size);rate=liveRate();initial=rate;continue;}
     if(g==="emit"){flush();ck(logical[1]===v&&logical[2]===b&&occ[a]===v&&b===arm.order[output++],"trace output");releaseT2+=rate;units+=Math.round(SCALE*delay*liveRate());occ[a]=-1;map.delete(v);rate=liveRate();initial=rate;continue;}
     if(g==="CZ"||g==="CX"){ck(logical[1]===v&&logical[2]===w&&occ[a]===v&&occ[b]===w,"trace entangler");macro(g==="CZ"?cz[a][b]:cx[a][b],a,b);}
     else{ck(logical[1]===b&&occ[a]===b,"trace single");macro(g.startsWith("RZ")?virtual:one[a],a);}
   }
   flush();ck(output===arm.n&&cursor===arm.actions.length&&map.size===0&&maxLive===arm.width&&swaps===sol.optimalSwaps&&units===sol.optimalUnits,"trace exact objective");
   ck(nativeCZ===arm.entangling+3*swaps&&parallelUs<=serialUs+1e-8,"trace count and makespan");
   const serialScore=cost+serialT2+delay*releaseT2,parallelScore=cost+parallelT2+delay*releaseT2;
   ck(Math.abs(serialScore-units/SCALE)<(sol.trace.length+1)*0.51/SCALE+1e-12,"quantization error bound");
   return {swaps,nativeCZ,sx,gateCost:round(cost),serialGateUs:round(serialUs),parallelGateUs:round(parallelUs),serialT2:round(serialT2),parallelT2:round(parallelT2),releaseT2:round(releaseT2),serialScore:round(serialScore),parallelScore:round(parallelScore),totalSerialUs:round(serialUs+arm.n*delay),totalParallelUs:round(parallelUs+arm.n*delay)};
 }
 // Independent signed Pauli certificate over all seven physical wires and the n fresh receiver wires.
 function certify(arm,trace){
   const native=[];function H(a){native.push(["RZ+",a],["SX",a],["RZ+",a]);}function CX(a,b){H(b);native.push(["CZ",a,b]);H(b);}function SW(a,b){CX(a,b);CX(b,a);CX(a,b);}
   for(const [g,a,b] of trace){if(g==="init")continue;if(g==="emit")SW(a,N+b);else if(g==="SWAP")SW(a,b);else if(g==="CX")CX(a,b);else if(g==="H")H(a);else if(g==="RX+")native.push(["SX",a]);else if(g==="RX-")native.push(["RZ+",a],["RZ+",a],["SX",a],["RZ-",a],["RZ-",a]);else native.push([g,a,b]);}
   const tests=[];for(let v=0;v<arm.n;v++){let zz=0;for(const [a,b] of arm.orig){if(a===v)zz^=1<<(N+b);if(b===v)zz^=1<<(N+a);}tests.push([1<<(N+v),zz]);}for(let v=0;v<N;v++)tests.push([0,1<<v]);
   for(let [x,z] of tests){let phase=0;for(let i=native.length-1;i>=0;i--){const [g,a,b]=native[i],u=1<<a,v=1<<b;if(g==="SX"){if(z&u){x^=u;phase++;}}else if(g==="RZ+"||g==="RZ-"){if(x&u){z^=u;phase+=g==="RZ+"?3:1;}}else if(g==="CZ"){const xa=!!(x&u),xb=!!(x&v);if(xa&&xb)phase+=2;if(xa)z^=v;if(xb)z^=u;}else throw Error("native certificate");}if(x!==0||(phase&3)!==0)return -1;}
   return tests.length;
 }
 function verify(arm,G,sol){const r=replay(arm,G,sol),n=certify(arm,sol.trace);ck(n===N+arm.n,"signed certificate "+arm.id);certs++;stab+=n;return {...sol,metrics:r};}
 // Exhaustive independent layered relaxation for tiny instances: Bellman-Ford, no heap, no DP predecessor reuse.
 function slow(arm,G,objective){
   const swaps=objective==="swaps";let live=[],P=[0],Q=[0];
   for(const [g,v,w] of arm.actions){
     const X=space(G,live.length),k=X.k,E=G.edges.length;for(let iter=0;iter<X.n;iter++){let p=P.slice(),q=Q.slice(),changed=false;for(let i=0;i<X.n;i++)if(Number.isFinite(P[i]))for(let e=0;e<E;e++){const t=i*E+e,j=X.neighbor[t];if(j<0)continue;const z=X.weight[t],a=P[i]+(swaps?1:z),b=Q[i]+(swaps?z:1);if(better(a,b,p[j],q[j])){p[j]=a;q[j]=b;changed=true;}}P=p;Q=q;if(!changed)break;ck(iter<X.n-1,"slow convergence");}
     const r=g==="init"?live.filter(x=>x<v).length:live.indexOf(v),r2=live.indexOf(w);
     if(g==="init")live.splice(r,0,v);if(g==="emit")live.splice(r,1);const Y=space(G,live.length),p=Array(Y.n).fill(Infinity),q=p.slice();
     function u(i,j,z){const a=P[i]+(swaps?0:z),b=Q[i]+(swaps?z:0);if(better(a,b,p[j],q[j])){p[j]=a;q[j]=b;}}
     for(let i=0;i<X.n;i++){const rate=G.rate[X.mask[i]];if(g==="init"){const a=transition(G,X,g,r);for(let j=0;j<G.m;j++)if(a[i*G.m+j]>=0)u(i,a[i*G.m+j],0);continue;}if(g==="emit"){u(i,transition(G,X,g,r)[i],Math.round(SCALE*delay*rate));continue;}const a=G.sites[X.positions[i*k+r]];let op=one[a];if(g==="CZ"||g==="CX"){const b=G.sites[X.positions[i*k+r2]];op=g==="CZ"?cz[a][b]:cx[a][b];}else if(g.startsWith("RZ"))op=virtual;if(op)u(i,i,Math.round(SCALE*(op.c+op.d*rate)));}P=p;Q=q;
   }
   return {optimalUnits:swaps?Q[0]:P[0],optimalSwaps:swaps?P[0]:Q[0]};
 }
 const fixture={id:"triangle",n:3,width:3,entangling:3,actions:[["init",0],["H",0],["init",1],["H",1],["init",2],["H",2],["CZ",0,1],["CZ",0,2],["CZ",1,2],["emit",0,0],["emit",1,1],["emit",2,2]],order:[0,1,2],orig:[[0,1],[0,2],[1,2]]};
 const fg=grid([123,136,143]),f1=verify(fixture,fg,solve(fixture,fg,"swaps")),f2=verify(fixture,fg,solve(fixture,fg,"cost"));
 ck(f1.optimalSwaps===1,"triangle minimum SWAP");
 for(const f of [f1,f2]){const s=slow(fixture,fg,f.objective);ck(s.optimalUnits===f.optimalUnits&&s.optimalSwaps===f.optimalSwaps,"independent fixture optimum");}
 ck(certify(fixture,f1.trace.filter(x=>x[0]!=="CZ"))<0,"missing CZ mutation");
 let bad=f1.trace.slice(),at=bad.findIndex(x=>x[0]==="emit");bad.splice(at,0,["RZ+",bad[at][1]]);ck(certify(fixture,bad)<0,"phase mutation");
 const cases=[],caseMap=new Map(),budgetRows=[];
 for(const row of D.rows)for(const mode of ["free","fixed"]){
   const b=B.rows.find(x=>x.name===row.name),a=A.rows.find(x=>x.name===row.name);
   for(const bud of row[mode].budgets){const v=bud.results.release_1p684,refs={};
     for(const [kind,pick] of [["serial",v.persistent],["joint",v.joint]]){
       const rec=row[mode].records[pick.record],sites=rec.sites.slice().sort((a,b)=>a-b),key=[row.name,mode,rec.id,sites.join(",")].join("|");
       const serial=rec.gateCost+rec.serialT2+delay*rec.releaseT2;
       let idx=caseMap.get(key);
       if(idx===undefined){idx=cases.length;caseMap.set(key,idx);cases.push({name:row.name,mode,id:rec.id,sites,width:rec.width,arm:armFrom(a,b,rec.id,mode),heuristics:[]});}
       cases[idx].heuristics.push({budget:bud.physicalBudget,kind,policy:rec.policy,swaps:rec.swaps,nativeCZ:rec.nativeCZ,serialScore:round(serial),jointScore:pick.score,parallel:pick.parallel});
       refs[kind]=idx;
     }
     budgetRows.push({name:row.name,mode,budget:bud.physicalBudget,serialCase:refs.serial,jointCase:refs.joint,cbc05Serial:v.persistent.score,cbc05Joint:v.joint.score});
   }
 }
 const results=[];let smallChecks=0,matchedChecks=0;
 for(const c of cases){
   const G=grid(c.sites),minSwaps=verify(c.arm,G,solve(c.arm,G,"swaps")),minCost=verify(c.arm,G,solve(c.arm,G,"cost"));
   if(G.m<=3){for(const f of [minSwaps,minCost]){const s=slow(c.arm,G,f.objective);ck(s.optimalUnits===f.optimalUnits&&s.optimalSwaps===f.optimalSwaps,"independent small optimum");smallChecks++;}}
   for(const h of c.heuristics){ck(minSwaps.optimalSwaps<=h.swaps&&minCost.metrics.serialScore<=h.serialScore+1e-8,"matched heuristic bound "+c.name);matchedChecks++;}
   ck(minSwaps.optimalSwaps<=minCost.optimalSwaps&&minCost.optimalUnits<=minSwaps.optimalUnits,"cross objective");
   const h=c.heuristics.slice().sort((a,b)=>a.serialScore-b.serialScore||a.swaps-b.swaps)[0];
   // Use physical IDs in saved witnesses; logical IDs remain untouched.
   const encode=s=>({...s,trace:s.trace.map(e=>{const x=e.slice();x[1]=ids[x[1]];if(["SWAP","CZ","CX"].includes(x[0]))x[2]=ids[x[2]];return x;})});
   results.push({name:c.name,mode:c.mode,id:c.id,sites:c.sites,width:c.width,baseline:h,heuristics:c.heuristics,minSwaps:encode(minSwaps),minCost:encode(minCost)});
 }
 const summaries={};
 for(const mode of ["free","fixed"]){
   const r=results.filter(x=>x.mode===mode),bs=budgetRows.filter(x=>x.mode===mode);
   const g={cases:r.length,graphs:new Set(r.map(x=>x.name)).size,casesFewerSwaps:0,casesLowerSerial:0,casesCostUsesExtraSwaps:0,matchedSwapReduction:0,matchedBaselineSwaps:0,maxCaseSerialReduction:0,budgets:bs.length,budgetsLowerSerial:0,budgetsExactSerialBeatsJoint:0,budgetsParallelReplayBeatsJoint:0,budgetsAnyBeatsJoint:0,meanSerialReduction:0,meanJointReduction:0,maxJointReduction:0};
   for(const x of r){const m=Math.min(...x.heuristics.map(h=>h.swaps));g.matchedBaselineSwaps+=m;g.matchedSwapReduction+=m-x.minSwaps.optimalSwaps;if(x.minSwaps.optimalSwaps<m)g.casesFewerSwaps++;if(x.minCost.metrics.serialScore<x.baseline.serialScore-1e-10)g.casesLowerSerial++;if(x.minCost.optimalSwaps>x.minSwaps.optimalSwaps)g.casesCostUsesExtraSwaps++;g.maxCaseSerialReduction=Math.max(g.maxCaseSerialReduction,100*(x.baseline.serialScore-x.minCost.metrics.serialScore)/x.baseline.serialScore);}
   for(const b of bs){const indices=[...new Set([b.serialCase,b.jointCase])],candidates=indices.map(i=>results[i]),serial=Math.min(...candidates.map(x=>x.minCost.metrics.serialScore)),par=Math.min(...candidates.flatMap(x=>[x.minCost.metrics.parallelScore,x.minSwaps.metrics.parallelScore])),portfolio=Math.min(b.cbc05Joint,serial,par);ck(serial<=b.cbc05Serial+1e-8,"budget serial bound");
     b.exactSerial=serial;b.parallelReplay=par;b.portfolio=portfolio;
     if(serial<b.cbc05Serial-1e-10)g.budgetsLowerSerial++;if(serial<b.cbc05Joint-1e-10)g.budgetsExactSerialBeatsJoint++;if(par<b.cbc05Joint-1e-10)g.budgetsParallelReplayBeatsJoint++;if(portfolio<b.cbc05Joint-1e-10)g.budgetsAnyBeatsJoint++;
     g.meanSerialReduction+=100*(b.cbc05Serial-serial)/b.cbc05Serial/bs.length;const red=100*(b.cbc05Joint-portfolio)/b.cbc05Joint;g.meanJointReduction+=red/bs.length;g.maxJointReduction=Math.max(g.maxJointReduction,red);
   }
   for(const x of ["meanSerialReduction","meanJointReduction","maxJointReduction","maxCaseSerialReduction"])g[x]=round(g[x]);summaries[mode]=g;
 }
 return {schema:"cbc06-v1",scope:"Exact lexicographic serial routing on matched CBC05 public graph-state logical action orders and site subsets; quantized archived Fez cost; parallel replay heuristic; ideal external quantum receiver.",calibration:D.calibration,delayUs:delay,scale:SCALE,caseCount:results.length,metrics:{stateCount,edgeCount,maxStates,maxLayer,layers,closures,inequalities,actionChecks,pops,stale,certs,stab,smallChecks,matchedChecks},controls:{triangleMinimumSwaps:f1.optimalSwaps,triangleCostUnits:f2.optimalUnits,independentFixtureObjectives:2,missingCZRejected:true,phaseMutationRejected:true},summaries,cases:results,budgets:budgetRows,qpuSeconds:0};
}
const sources=[
  [
    "../cbc03/receipt.json",
    "cc6fceec93c606f4f98c22107c3da74b45d213e1"
  ],
  [
    "../cbc02/receipt.json",
    "752b9dc9d7acda1d5014f2a88335d7a95036cf60"
  ],
  [
    "../../../paper/strategy9/ix43q_phase_depth/results/calibration.json",
    "711fabd5e5c9d1fd9376e643bfce9217b9f4f29b"
  ],
  [
    "../cbc05/receipt.json",
    "c24e193cf7c9b951fd4d5089a0b7f4847f6f8d38"
  ]
];
const inputs=sources.map(([path,sha])=>{const b=readFileSync(new URL(path,import.meta.url));if(createHash("sha1").update("blob "+b.length).update(Buffer.from([0])).update(b).digest("hex")!==sha)throw Error("source blob mismatch "+path);return JSON.parse(b);});
console.log(JSON.stringify(study(...inputs)));
