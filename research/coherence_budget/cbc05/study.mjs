// CBC05 deterministic CPU replay. No external dependencies.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function study(A,B,C,D){
 const ck=(v,m)=>{if(!v)throw Error(m)};
 const ids=Object.keys(C.qubit_properties).map(Number).sort((a,b)=>a-b),N=ids.length;
 const q=C.qubit_properties,p=C.instruction_properties,edge=(a,b)=>p[`cz:${ids[a]},${ids[b]}`]??p[`cz:${ids[b]},${ids[a]}`];
 const adj=ids.map((_,a)=>ids.map((_,b)=>b).filter(b=>a!==b&&edge(a,b)));
 const t1=ids.map(a=>1/(1e6*q[a].t1)),t2=ids.map(a=>1/(1e6*q[a].t2));
 const sx=ids.map(a=>p[`sx:${a}`]),dur=x=>x.duration_seconds*1e6,err=x=>-Math.log1p(-x.error);
 const round=x=>Number(x.toPrecision(12));
 const single=ids.map((_,a)=>({d:dur(sx[a]),c:err(sx[a]),z:0,h:1}));
 const z=ids.map((_,a)=>ids.map((_,b)=>edge(a,b)?{d:dur(edge(a,b)),c:err(edge(a,b)),z:1,h:0}:null));
 const plus=(...x)=>({d:x.reduce((s,v)=>s+v.d,0),c:x.reduce((s,v)=>s+v.c,0),z:x.reduce((s,v)=>s+v.z,0),h:x.reduce((s,v)=>s+v.h,0)});
 const cx=z.map((r,a)=>r.map((x,b)=>x?plus(single[b],x,single[b]):null));
 const sw=cx.map((r,a)=>r.map((x,b)=>x?plus(x,cx[b][a],x):null));
 const virtual={d:0,c:0,z:0,h:0};
 const scenarios=D.scenarios;
 ck(N===7&&C.backend==="ibm_fez"&&D.placements===368,"parent calibration");
 function path(a,b,sites){const queue=[[a]],seen=new Set([a]);for(const r of queue){const v=r.at(-1);if(v===b)return r;for(const w of adj[v])if(sites.includes(w)&&!seen.has(w)){seen.add(w);queue.push([...r,w]);}}return null;}
 const placements=[];
 for(let mask=1;mask<1<<N;mask++){
   const sites=ids.map((_,i)=>i).filter(i=>mask&(1<<i));if(sites.length<2||sites.some(x=>!path(sites[0],x,sites)))continue;
   const orders=new Map();
   function perm(pre,left){if(!left.length){orders.set(pre.join(","),pre);return;}for(const a of left)perm([...pre,a],left.filter(b=>b!==a));}
   if(sites.length<=4)perm([],sites);
   else for(const root of sites)for(const dir of [1,-1]){let o=[root];for(let k=0;k<o.length;k++)for(const v of adj[o[k]].slice().sort((a,b)=>dir*(a-b)))if(sites.includes(v)&&!o.includes(v))o.push(v);orders.set(o.join(","),o);let rev=o.slice().reverse();orders.set(rev.join(","),rev);}
   for(const sites of orders.values()){const routes=ids.map((_,a)=>ids.map((_,b)=>sites.includes(a)&&sites.includes(b)?path(a,b,sites):null));placements.push({sites,routes,key:sites.map(i=>ids[i]).join(",")});}
 }
 ck(placements.length===D.placements,"placement parity");
 function armFrom(id,method,n,x,orig){
   let actions=[],order;
   if(x.events){order=x.outputOrder;for(const g of x.events){if(g[0]==="H")actions.push(["init",g[1]]);actions.push(g[0]==="emit"?["emit",g[1],g[1]]:g);}}
   else {order=x.order;for(const s of x.stages){for(let i=s.before;i<s.working;i++)actions.push(["init",i]);actions.push(...s.gates,["emit",s.after,s.vertex]);}}
   const width=x.width??x.peakWorkingQubits,entangling=x.entangling??x.entanglingGates,ns=x.single??x.gateCounts.H;
   const next=actions.map((_,i)=>{let out=[];for(let j=i+1;j<actions.length&&out.length<4;j++){let a=actions[j];if(a[0]==="init"||a[0]==="emit")break;if(a[0]==="CZ"||a[0]==="CX")out.push(a);}return out;});
   return {id,method,n,width,entangling,single:ns,actions,order,next,orig};
 }
 const policies=["restore","forward","reverse","lookahead"];
 let evaluations=0,routeChecks=0,verified=0,stabilizerChecks=0,parallelChecks=0,baselineChecks=0,compares=0;
 function execute(arm,P,policy,record=false){
   const {sites,routes}=P,L=Array(arm.n).fill(-1),O=Array(N).fill(-1),ready=Array(N).fill(0);
   let maxLive=0,live=0,emitted=0,cost=0,nativeCZ=0,sxCount=0,swaps=0,logicalCZ=0,logicalCX=0,one=0;
   let sTime=0,pTime=0,s1=0,s2=0,p1=0,p2=0,r1=0,r2=0,sReceiver=0,pReceiver=0,receiverSlope=0;
   let l1=0,l2=0,initial1=0,initial2=0,segS=0,segP=0,ds1=0,ds2=0,dt1=0,dt2=0;
   const trace=record?[]:null,out=[];
   function flush(){
     ck(segP<=segS+1e-8,"parallel makespan");
     const a=initial1*segP+ds1*segP-dt1,b=initial2*segP+ds2*segP-dt2;
     ck(a>=-1e-8&&b>=-1e-8,"parallel exposure");
     p1+=Math.max(0,a);p2+=Math.max(0,b);pTime+=segP;pReceiver+=segP*emitted;
     ready.fill(0);segS=0;segP=0;ds1=ds2=dt1=dt2=0;initial1=l1;initial2=l2;
   }
   function macro(g,a,b,x){ck(x&&sites.includes(a)&&(b===undefined||sites.includes(b)),"native topology");
     cost+=x.c;nativeCZ+=x.z;sxCount+=x.h;sTime+=x.d;segS+=x.d;s1+=x.d*l1;s2+=x.d*l2;sReceiver+=x.d*emitted;
     const start=b===undefined?ready[a]:Math.max(ready[a],ready[b]),end=start+x.d;
     ready[a]=end;if(b!==undefined)ready[b]=end;segP=Math.max(segP,end);
     if(trace)trace.push(b===undefined?[g,a]:[g,a,b]);return end;
   }
   function doSwap(a,b){
     const end=macro("SWAP",a,b,sw[a][b]),x=O[a],y=O[b];swaps++;
     let d1=(Number(x>=0)-Number(y>=0))*(t1[b]-t1[a]),d2=(Number(x>=0)-Number(y>=0))*(t2[b]-t2[a]);
     l1+=d1;l2+=d2;ds1+=d1;ds2+=d2;dt1+=d1*end;dt2+=d2*end;
     O[a]=y;O[b]=x;if(x>=0)L[x]=b;if(y>=0)L[y]=a;
   }
   function allocate(v){
     flush();const a=policy==="restore"&&arm.method==="suffix"?sites[v]:sites.find(x=>O[x]<0);
     ck(a!==undefined&&O[a]<0&&L[v]<0,"allocation collision");O[a]=v;L[v]=a;live++;maxLive=Math.max(maxLive,live);l1+=t1[a];l2+=t2[a];initial1=l1;initial2=l2;
   }
   function release(v,label){
     flush();const a=L[v];ck(a>=0&&O[a]===v&&label===arm.order[emitted],"output identity/order");r1+=l1;r2+=l2;receiverSlope+=emitted;
     if(trace)trace.push(["emit",a,label]);out.push(label);emitted++;live--;O[a]=-1;L[v]=-1;l1-=t1[a];l2-=t2[a];initial1=l1;initial2=l2;
   }
   function moves(r,k){let a=[];for(let i=0;i<k;i++)a.push([r[i],r[i+1]]);for(let i=r.length-1;i>k+1;i--)a.push([r[i],r[i-1]]);return a;}
   function look(r,i){
     let best=null,high=Infinity;const future=arm.next[i];
     for(let k=0;k<r.length-1;k++){
       const list=moves(r,k),m=L.slice(),occ=O.slice();let value=0,mem=l2;
       for(const [a,b] of list){let x=occ[a],y=occ[b];value+=sw[a][b].c;mem+=(Number(x>=0)-Number(y>=0))*(t2[b]-t2[a]);occ[a]=y;occ[b]=x;if(x>=0)m[x]=b;if(y>=0)m[y]=a;}
       const a=r[k],b=r[k+1],g=arm.actions[i][0];value+=(g==="CZ"?z[a][b]:cx[a][b]).c+0.5*mem;
       for(let j=0;j<future.length;j++){const [,v,w]=future[j];if(m[v]>=0&&m[w]>=0)value+=0.006*Math.max(0,routes[m[v]][m[w]].length-2)/(j+1);}
       if(value<high-1e-15){high=value;best=list;}
     }return best;
   }
   for(let i=0;i<arm.actions.length;i++){
     const [g,v,w]=arm.actions[i];if(g==="init"){allocate(v);continue;}if(g==="emit"){release(v,w);continue;}
     const a=L[v];ck(a>=0&&O[a]===v,"logical operand");
     if(g==="CZ"||g==="CX"){
       const b=L[w];ck(b>=0&&O[b]===w&&a!==b,"two operands");
       const r=routes[a][b];ck(r&&r.length>=2,"connected route");
       let list;
       if(policy==="lookahead"&&r.length>2)list=look(r,i);
       else list=moves(r,policy==="reverse"?0:r.length-2);
       for(const [a,b] of list)doSwap(a,b);
       const aa=L[v],bb=L[w];ck(edge(aa,bb)&&O[aa]===v&&O[bb]===w,"routed operands");routeChecks++;
       macro(g,aa,bb,g==="CZ"?z[aa][bb]:cx[aa][bb]);if(g==="CZ")logicalCZ++;else logicalCX++;
       if(policy==="restore"){for(const [a,b] of list.slice().reverse())doSwap(a,b);ck(L[v]===a&&L[w]===b,"restored operands");}
     }else{ck(["H","RX+","RX-","RZ+","RZ-"].includes(g),"single gate");one++;macro(g,a,undefined,g.startsWith("RZ")?virtual:single[a]);}
   }
   flush();ck(emitted===arm.n&&live===0&&O.every(x=>x<0)&&maxLive===arm.width,"live ledger");
   ck(logicalCZ+logicalCX===arm.entangling&&one===arm.single&&nativeCZ===logicalCZ+logicalCX+3*swaps,"gate ledger");
   ck(pTime<=sTime+1e-8,"parallel total");parallelChecks++;
   const v={id:arm.id,method:arm.method,policy,sites:sites.map(i=>ids[i]),width:arm.width,nativeCZ,sx:sxCount,swaps,gateCost:round(cost),serialGateUs:round(sTime),parallelGateUs:round(pTime),serialT2:round(s2),parallelT2:round(p2),serialT1:round(s1),parallelT1:round(p1),releaseT2:round(r2),releaseT1:round(r1),serialReceiverQubitUs:round(sReceiver),parallelReceiverQubitUs:round(pReceiver),receiverReleaseSlope:receiverSlope};
   return {key:arm.id+"|"+policy+"|"+P.key,v,arm,P,trace};
 }
 // Independent signed Pauli pullback over processor plus fresh receiver wires.
 // Physical SWAP and CX are expanded into H/CZ, H and RX into RZ/SX.
 function certify(arm,trace){
   const native=[];
   function h(a){native.push(["RZ+",a],["SX",a],["RZ+",a]);}
   function c(a,b){h(b);native.push(["CZ",a,b]);h(b);}
   function swap(a,b){c(a,b);c(b,a);c(a,b);}
   for(const [g,a,b] of trace){
     if(g==="emit")swap(a,N+b);else if(g==="SWAP")swap(a,b);else if(g==="CX")c(a,b);else if(g==="H")h(a);else if(g==="RX+")native.push(["SX",a]);else if(g==="RX-")native.push(["RZ+",a],["RZ+",a],["SX",a],["RZ-",a],["RZ-",a]);else native.push([g,a,b]);
   }
   const tests=[];
   for(let v=0;v<arm.n;v++){let zz=0;for(const [a,b] of arm.orig){if(a===v)zz^=1<<(N+b);if(b===v)zz^=1<<(N+a);}tests.push([1<<(N+v),zz]);}
   for(let v=0;v<N;v++)tests.push([0,1<<v]);
   for(let [x,z] of tests){let phase=0;for(let i=native.length-1;i>=0;i--){
     const [g,a,b]=native[i],u=1<<a,v=1<<b;
     if(g==="SX"){if(z&u){x^=u;phase++;}}
     else if(g==="RZ+"||g==="RZ-"){if(x&u){z^=u;phase+=g==="RZ+"?3:1;}}
     else if(g==="CZ"){const xa=!!(x&u),xb=!!(x&v);if(xa&&xb)phase+=2;if(xa)z^=v;if(xb)z^=u;}
     else throw Error("bad native primitive");
   }if(x!==0||(phase&3)!==0)return -1;}
   return tests.length;
 }
 const testArm=armFrom("fixture","direct",2,{events:[["H",0],["H",1],["CZ",0,1],["emit",0],["emit",1]],outputOrder:[0,1],width:2,entangling:1,single:2},[[0,1]]);
 const qidx=a=>ids.indexOf(a),fixtureSites=[123,143,136].map(qidx),fixtureP={sites:fixtureSites,key:"123,143,136",routes:ids.map((_,a)=>ids.map((_,b)=>fixtureSites.includes(a)&&fixtureSites.includes(b)?path(a,b,fixtureSites):null))};
 const old=execute(testArm,fixtureP,"restore",true),fresh=execute(testArm,fixtureP,"forward",true);
 ck(old.v.nativeCZ===7&&fresh.v.nativeCZ===4,"persistent route control");
 ck(certify(testArm,old.trace)===N+2&&certify(testArm,fresh.trace)===N+2,"fixture signed");
 const damaged=fresh.trace.filter(x=>x[0]!=="CZ");ck(certify(testArm,damaged)<0,"missing gate mutation");
 const wrong=fresh.trace.map(x=>x[0]==="emit"?[x[0],x[1],x[2]===0?1:0]:x); // symmetric fixture: instead corrupt output phase.
 const badPhase=fresh.trace.slice();badPhase.splice(badPhase.findIndex(x=>x[0]==="emit"),0,["RZ+",badPhase.find(x=>x[0]==="emit")[1]]);
 ck(certify(testArm,badPhase)<0,"phase mutation");
 const score=(r,s,parallel)=>s.gateWeight*r.v.gateCost+s.memoryWeight*((parallel?r.v.parallelT2:r.v.serialT2)+s.latencyUs*r.v.releaseT2);
 function choose(pool,s,parallel){let best=null,hi=Infinity;for(const r of pool){const v=score(r,s,parallel);if(v<hi-1e-13||(Math.abs(v-hi)<=1e-13&&(!best||r.key<best.key))){best=r;hi=v;}}return best;}
 function joint(pool,s){const a=choose(pool,s,false),b=choose(pool,s,true);return score(b,s,true)<score(a,s,false)-1e-13?[b,true]:[a,false];}
 const rows=[],summary={};
 for(const m of ["free","fixed"]){summary[m]={};for(const s of scenarios)summary[m][s.id]={cells:0,persistentImproved:0,parallelRestoredImproved:0,jointImproved:0,jointPersistent:0,jointParallel:0,czReduced:0,graphSet:new Set(),reductions:[],maxReduction:0};}
 for(const row of A.rows){
   const b=B.rows.find(x=>x.name===row.name),d=D.rows.find(x=>x.name===row.name),orig=row.certificates.find(x=>x.id==="lc00000").graphEdges;
   ck(b&&d,"graph pairing");const modes={};
   for(const mode of ["free","fixed"]){
     const arms=row.certificates.map(c=>armFrom(c.id==="lc00000"?"direct":c.id,c.id==="lc00000"?"direct":"local_clifford",row.n,c[mode],orig));
     for(const [id,x] of [["suffix_rank",b.rank],["suffix_matched",b.matched]])if(mode==="free"||id==="suffix_matched")arms.push(armFrom(id,"suffix",row.n,x,orig));
     const pool=[];
     for(const arm of arms)for(const P of placements)if(P.sites.length>=arm.width)for(const policy of policies){pool.push(execute(arm,P,policy));evaluations++;}
     const records=[],recordIndex=new Map(),budgets=[];
     function save(r){if(!recordIndex.has(r.key)){const full=execute(r.arm,r.P,r.v.policy,true);ck(JSON.stringify(full.v)===JSON.stringify(r.v),"winner replay");const check=certify(r.arm,full.trace);ck(check===N+row.n,"signed native stabilizer certificate "+row.name+" "+r.key);verified++;stabilizerChecks+=check;recordIndex.set(r.key,records.length);records.push(r.v);}return recordIndex.get(r.key);}
     function pick(r,par,s){return {record:save(r),parallel:par,score:round(score(r,s,par)),totalUs:round((par?r.v.parallelGateUs:r.v.serialGateUs)+row.n*s.latencyUs)};}
     for(const budget of d[mode].budgets){
       const w=budget.physicalBudget,eligible=pool.filter(x=>x.P.sites.length<=w),restored=eligible.filter(x=>x.v.policy==="restore");
       ck(eligible.length&&restored.length,"feasible");const result={};
       for(const s of scenarios){
         const base=choose(restored,s,false),persistent=choose(eligible,s,false),par=choose(restored,s,true),[win,isPar]=joint(eligible,s),before=score(base,s,false),after=score(win,s,isPar);
         ck(Math.abs(before-budget.results[s.id].selected.score)<1e-8,"CBC04 baseline parity "+row.name+" "+mode+" "+w+" "+s.id);baselineChecks++;
         ck(after<=Math.min(score(persistent,s,false),score(par,s,true))+1e-10,"nested portfolio");compares++;
         result[s.id]={base:pick(base,false,s),persistent:pick(persistent,false,s),parallelRestored:pick(par,true,s),joint:pick(win,isPar,s)};
         const g=summary[mode][s.id],reduction=100*(before-after)/before;g.cells++;if(score(persistent,s,false)<before-1e-10)g.persistentImproved++;if(score(par,s,true)<before-1e-10)g.parallelRestoredImproved++;
         if(after<before-1e-10){g.jointImproved++;g.graphSet.add(row.name);}
         if(win.v.policy!=="restore")g.jointPersistent++;if(isPar)g.jointParallel++;if(win.v.nativeCZ<base.v.nativeCZ)g.czReduced++;g.reductions.push(reduction);g.maxReduction=Math.max(g.maxReduction,reduction);
       }
       budgets.push({physicalBudget:w,results:result});
     }
     for(let i=1;i<budgets.length;i++)for(const s of scenarios)ck(budgets[i].results[s.id].joint.score<=budgets[i-1].results[s.id].joint.score+1e-10,"budget monotonicity");
     modes[mode]={records,budgets};
   }
   rows.push({name:row.name,n:row.n,...modes});
 }
 for(const m of ["free","fixed"])for(const s of scenarios){const g=summary[m][s.id];g.reductions.sort((a,b)=>a-b);const k=g.reductions.length;g.medianReduction=round((g.reductions[(k-1)>>1]+g.reductions[k>>1])/2);g.meanReduction=round(g.reductions.reduce((a,b)=>a+b,0)/k);g.maxReduction=round(g.maxReduction);g.graphsImproved=g.graphSet.size;delete g.graphSet;delete g.reductions;}
 return {schema:"cbc05-v1",scope:"Archived Fez public graph-state certificates, persistent routing and dependency-parallel macro schedules; ideal quantum output receiver. Cost proxy only.",parent:D.schema,calibration:D.calibration,scenarios,policies,placements:placements.length,evaluations,baselineChecks,comparisons:compares,routeChecks,parallelChecks,winnerCertificates:verified,signedStabilizerChecks:stabilizerChecks,controls:{restoredNativeCZ:old.v.nativeCZ,persistentNativeCZ:fresh.v.nativeCZ,missingGateRejected:true,phaseMutationRejected:true},summary,rows,qpuSeconds:0};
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
    "../cbc04/receipt.json",
    "e790a659c553c6d522c85416d9a2e38ca6aaf0b3"
  ]
];
const inputs=sources.map(([path,sha])=>{const b=readFileSync(new URL(path,import.meta.url));if(createHash("sha1").update("blob "+b.length).update(Buffer.from([0])).update(b).digest("hex")!==sha)throw Error("source blob mismatch "+path);return JSON.parse(b);});
console.log(JSON.stringify(study(...inputs)));
