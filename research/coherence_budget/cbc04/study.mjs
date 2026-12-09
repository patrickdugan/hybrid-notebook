// CBC04 deterministic CPU replay.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function study(A,B,C) {
 const ck=(v,m)=>{if(!v)throw Error(m)};
 const ids=Object.keys(C.qubit_properties).map(Number).sort((a,b)=>a-b);
 const qprop=C.qubit_properties, props=C.instruction_properties;
 const edge=(a,b)=>props[`cz:${a},${b}`]??props[`cz:${b},${a}`];
 const adj=Object.fromEntries(ids.map(a=>[a,ids.filter(b=>a!==b&&edge(a,b))]));
 ck(ids.length===7&&C.backend==="ibm_fez","calibration identity");
 for(const a of ids){ck(qprop[a].t1>0&&qprop[a].t2>0,"lifetimes");ck(props[`sx:${a}`].error>=0,"sx");}
 const scenarios=[{id:"zero",latencyUs:0,gateWeight:1,memoryWeight:1},{id:"release_1p684",latencyUs:1.684,gateWeight:1,memoryWeight:1},{id:"release_5",latencyUs:5,gateWeight:1,memoryWeight:1},{id:"gate_x4",latencyUs:1.684,gateWeight:4,memoryWeight:1},{id:"memory_x4",latencyUs:1.684,gateWeight:1,memoryWeight:4}];
 const score=(x,s)=>s.gateWeight*x.gateCost+s.memoryWeight*(x.t2Exposure+s.latencyUs*x.t2ReleasePerUs);
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 function path(a,b,sites){const queue=[[a]],seen=new Set([a]);for(const p of queue){const v=p.at(-1);if(v===b)return p;for(const w of adj[v])if(sites.includes(w)&&!seen.has(w)){seen.add(w);queue.push([...p,w]);}}return null;}
 let placements=[];
 for(let mask=1;mask<1<<ids.length;mask++){
   const sites=ids.filter((_,i)=>mask&(1<<i));if(sites.length<2||sites.some(x=>!path(sites[0],x,sites)))continue;
   const orders=new Map();
   function perm(prefix,left){if(!left.length){orders.set(prefix.join(","),prefix);return;}for(const a of left)perm([...prefix,a],left.filter(b=>b!==a));}
   if(sites.length<=4)perm([],sites);
   else for(const root of sites)for(const dir of [1,-1]){
      let o=[root];for(let k=0;k<o.length;k++)for(const v of adj[o[k]].slice().sort((a,b)=>dir*(a-b)))if(sites.includes(v)&&!o.includes(v))o.push(v);
      orders.set(o.join(","),o);
      const r=o.slice().reverse();orders.set(r.join(","),r);
   }
   for(const order of orders.values()){const routes={};for(const a of sites)for(const b of sites)if(a!==b)routes[`${a},${b}`]=path(a,b,sites);placements.push({sites:order,routes});}
 }
 // Model a serial execution, with exact CX/SWAP decompositions. A restored route
 // returns both live data and empty zero slots to their original positions.
 function execute(arm,placement){
   const sites=placement.sites,L=new Map(),O=new Map();
   let gateCost=0,t2Exposure=0,t1Exposure=0,t2ReleasePerUs=0,t1ReleasePerUs=0,durationUs=0,receiverQubitUs=0,receiverReleaseSlope=0,emitted=0,nativeCZ=0,sx=0,swaps=0,logicalCZ=0,logicalCX=0,single=0,maxLive=0;
   function liveSum(t){let v=0;for(const p of O.keys())v+=1/(1e6*qprop[p][t]);return v;}
   function tick(p){ck(p&&p.error!==null&&p.error>=0&&p.error<1&&p.duration_seconds>=0,"missing native gate");let d=p.duration_seconds*1e6;gateCost-=Math.log1p(-p.error);durationUs+=d;t2Exposure+=d*liveSum("t2");t1Exposure+=d*liveSum("t1");receiverQubitUs+=d*emitted;}
   function h(p){ck(sites.includes(p),"site");tick(props[`sx:${p}`]);sx++;}
   function cz(a,b){ck(a!==b&&edge(a,b),"nonadjacent CZ");tick(edge(a,b));nativeCZ++;}
   function cx(a,b){h(b);cz(a,b);h(b);}
   function swap(a,b){cx(a,b);cx(b,a);cx(a,b);swaps++;const x=O.get(a),y=O.get(b);O.delete(a);O.delete(b);if(x!==undefined){O.set(b,x);L.set(x,b);}if(y!==undefined){O.set(a,y);L.set(y,a);}}
   function init(v,p){ck(!L.has(v)&&!O.has(p)&&sites.includes(p),"init collision");L.set(v,p);O.set(p,v);maxLive=Math.max(maxLive,L.size);}
   function emit(v){ck(L.has(v),"emit missing");t2ReleasePerUs+=liveSum("t2");t1ReleasePerUs+=liveSum("t1");receiverReleaseSlope+=emitted;O.delete(L.get(v));L.delete(v);emitted++;}
   function gate(g){const [name,v,w]=g,a=L.get(v),b=L.get(w);ck(a!==undefined,"gate on missing wire");
     if(name==="CZ"||name==="CX"){ck(b!==undefined&&a!==b,"missing operand");const p=placement.routes[`${a},${b}`];ck(p,"disconnected");for(let i=0;i<p.length-2;i++)swap(p[i],p[i+1]);ck(L.get(v)===p.at(-2)&&L.get(w)===b,"forward route");if(name==="CZ"){cz(L.get(v),b);logicalCZ++;}else{cx(L.get(v),b);logicalCX++;}for(let i=p.length-3;i>=0;i--)swap(p[i],p[i+1]);ck(L.get(v)===a&&L.get(w)===b,"restore route");
     }else{ck(["H","RX+","RX-","RZ+","RZ-"].includes(name),"unknown single gate");single++;if(!name.startsWith("RZ"))h(a);}
   }
   if(arm.events){for(const g of arm.events){if(g[0]==="H"){const p=sites.find(x=>!O.has(x));ck(p!==undefined,"out of physical sites");init(g[1],p);}if(g[0]==="emit")emit(g[1]);else gate(g);}}
   else {for(const s of arm.stages){ck(L.size===s.before,"suffix before");for(let i=0;i<s.before;i++)ck(L.get(i)===sites[i],"suffix persistence");for(let i=s.before;i<s.working;i++)init(i,sites[i]);for(const g of s.gates)gate(g);emit(s.after);ck(L.size===s.after,"suffix after");}}
   ck(emitted===arm.n&&L.size===0&&O.size===0,"complete output");ck(maxLive===arm.width&&logicalCZ+logicalCX===arm.entangling&&single===arm.single,"logical gate ledger");ck(nativeCZ===logicalCZ+logicalCX+3*swaps,"native CZ ledger");
   const round=x=>Number(x.toPrecision(12));
   return {id:arm.id,method:arm.method,sites,logicalWidth:arm.width,logicalCZ,logicalCX,single,nativeCZ,sx,swaps,durationUs:round(durationUs),gateCost:round(gateCost),t2Exposure:round(t2Exposure),t1Exposure:round(t1Exposure),t2ReleasePerUs:round(t2ReleasePerUs),t1ReleasePerUs:round(t1ReleasePerUs),receiverQubitUs:round(receiverQubitUs),receiverReleaseSlope};
 }
 const fixture={id:"test",method:"test",n:2,width:2,entangling:1,single:2,events:[["H",0],["H",1],["CZ",0,1],["emit",0],["emit",1]]};
 const line=[123,136,143];const mk=sites=>({sites,routes:Object.fromEntries(sites.flatMap(a=>sites.filter(b=>a!==b).map(b=>[`${a},${b}`,path(a,b,sites)])))});
 const near=execute(fixture,mk([123,136])),far=execute(fixture,mk([123,143,136]));
 ck(near.nativeCZ===1&&near.swaps===0&&far.nativeCZ===7&&far.swaps===2,"routing control");
 ck(Math.abs(near.durationUs-0.116)<1e-10&&Math.abs(far.durationUs-0.812)<1e-10,"timing control");
 ck(score(near,scenarios[2])>score(near,scenarios[0]),"release stress control");
 let mutation=false;try{execute({...fixture,events:fixture.events.slice(0,-1)},mk([123,136]));}catch{mutation=true}ck(mutation,"missing emission mutation");
 const rows=[];let evaluations=0,comparisons=0;
 const choose=(arr,s)=>arr.reduce((best,x)=>!best||cmp(score(x,s),score(best,s))<0||(score(x,s)===score(best,s)&&cmp(x.id+"|"+x.sites.join(","),best.id+"|"+best.sites.join(","))<0)?x:best,null);
 const compact=(x,s,n)=>x?{...x,score:Number(score(x,s).toPrecision(12)),serialUs:Number((x.durationUs+n*s.latencyUs).toPrecision(12))}:null;
 ck(Math.abs(compact(near,scenarios[1],fixture.n).serialUs-(near.durationUs+2*1.684))<1e-10,"release duration ledger");
 for(const row of A.rows){
   const b=B.rows.find(x=>x.name===row.name);ck(b&&row.n===b.n,"graph pairing");
   const modes={};
   for(const [mode,port,certkey] of [["free",row.free,"free"],["fixed",row.matched,"fixed"]]){
     const arms=row.certificates.map(c=>{const g=c[certkey];return {id:c.id==="lc00000"?"direct":c.id,method:c.id==="lc00000"?"direct":"local_clifford",n:row.n,width:g.width,entangling:g.entangling,single:g.single,events:g.events};});
     for(const [id,x] of [["suffix_rank",b.rank],["suffix_matched",b.matched]])if(mode==="free"||id==="suffix_matched")arms.push({id,method:"suffix",n:row.n,width:x.peakWorkingQubits,entangling:x.entanglingGates,single:x.gateCounts.H,stages:x.stages});
     const candidates=[];
     for(const a of arms)for(const p of placements)if(p.sites.length>=a.width){candidates.push(execute(a,p));evaluations++;}
     const budgets=[];
     for(let w=2;w<=ids.length;w++){
       const pool=candidates.filter(x=>x.sites.length<=w);if(!pool.length)continue;
       const priorPool=pool.filter(x=>x.method!=="local_clifford");
       const logical=port.budgets.filter(x=>x.widthBudget<=w).at(-1)?.selected;
       ck(logical,"logical budget");const logicalPool=pool.filter(x=>x.id===logical.id);ck(logicalPool.length>0,"missing selected certificate");
       const results={};
       for(const s of scenarios){const prior=choose(priorPool,s),best=choose(pool,s),logicalBest=choose(logicalPool,s);ck(best&&prior&&logicalBest,"feasible baseline");ck(score(best,s)<=score(prior,s)+1e-12&&score(best,s)<=score(logicalBest,s)+1e-12,"dominance");comparisons++;
          results[s.id]={prior:compact(prior,s,row.n),logical:compact(logicalBest,s,row.n),selected:compact(best,s,row.n)};}
       const nominal=choose(pool,scenarios[1]);
       const frozen=scenarios.map(s=>({scenario:s.id,score:Number(score(nominal,s).toPrecision(12)),regret:Number((score(nominal,s)-score(choose(pool,s),s)).toPrecision(12))}));
       budgets.push({physicalBudget:w,logicalId:logical.id,results,frozenNominal:frozen});
     }
     for(let i=1;i<budgets.length;i++)for(const s of scenarios)ck(budgets[i].results[s.id].selected.score<=budgets[i-1].results[s.id].selected.score+1e-12,"budget monotonicity");
     modes[mode]={arms:arms.length,eligibleArms:arms.filter(a=>a.width<=ids.length).length,budgets};
   }
   rows.push({name:row.name,n:row.n,...modes});
 }
 const summary={};
 for(const mode of ["free","fixed"]){summary[mode]={};for(const s of scenarios){let cells=0,priorBetter=0,logicalBetter=0,idChanged=0,graphsPrior=new Set(),graphsLogical=new Set(),maxRegret=0;for(const r of rows)for(const b of r[mode].budgets){cells++;const x=b.results[s.id];if(x.selected.score<x.prior.score-1e-10){priorBetter++;graphsPrior.add(r.name);}if(x.selected.score<x.logical.score-1e-10){logicalBetter++;graphsLogical.add(r.name);}if(x.selected.id!==x.logical.id)idChanged++;maxRegret=Math.max(maxRegret,b.frozenNominal.find(y=>y.scenario===s.id).regret);}summary[mode][s.id]={cells,priorBetter,logicalBetter,idChanged,graphsPrior:graphsPrior.size,graphsLogical:graphsLogical.size,maxFrozenRegret:maxRegret};}}
 return {schema:"cbc04-v1",scope:"Archived Fez seven-site serial routing and cost proxy for CBC02/03 retained public graph-state certificates; hypothetical lossless quantum receiver; no hardware execution.",calibration:{backend:C.backend,read_utc:C.read_utc,qubits:ids,links:ids.flatMap(a=>adj[a].filter(b=>a<b).map(b=>[a,b]))},scenarios,placements:placements.length,evaluations,comparisons,controls:{adjacentCZ:near.nativeCZ,routedCZ:far.nativeCZ,missingEmissionRejected:mutation},summary,rows,qpuSeconds:0};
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
  ]
];
const inputs=sources.map(([path,sha])=>{const b=readFileSync(new URL(path,import.meta.url));if(createHash("sha1").update("blob "+b.length).update(Buffer.from([0])).update(b).digest("hex")!==sha)throw Error("source blob mismatch");return JSON.parse(b);});
console.log(JSON.stringify(study(...inputs)));
