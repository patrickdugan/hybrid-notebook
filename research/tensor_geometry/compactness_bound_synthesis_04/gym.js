"use strict";
// CBS-04: finite scheduled robust control; costs are exact nonnegative integers.
const INF=1000000000;
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function pop(x){let n=0;while(x){x&=x-1;n++;}return n;}

function makeStates(model) {
  const d=model.enumerate(3), S=[1,3],index=new Map(d.G.map((g,i)=>[model.key(g),i]));
  const id=(g)=>index.get(model.key(g));
  let bell=model.initial(3);
  for(const g of [{type:"H",q:0},{type:"CX",q:0,t:1},{type:"CX",q:1,t:2},{type:"CX",q:0,t:1}])bell=model.gate(bell,g);
  const target=id(bell);
  ok(target!==undefined&&model.rankHeight(bell,1,3)===1&&model.rankHeight(bell,3,3)===1,"Bell target");
  const amp=model.projector(bell,3);
  ok(JSON.stringify(amp)===JSON.stringify(Array.from({length:8},(_,i)=>i===0||i===5?[1,0]:[0,0])),"explicit Bell amplitudes");
  const zero=d.G.map(G=>[0,1,2].reduce((m,q)=>m|(G.some(g=>g[0]===0&&g[1]===(1<<q)&&g[2]===0)?1<<q:0),0));
  const targetTerms=new Set(bell.map(a=>a.join(",")));
  const overlap=d.G.map(g=>Math.log2(g.filter(a=>targetTerms.has(a.join(","))).length));
  const h=d.G.map(g=>S.map(s=>model.rankHeight(g,s,3)));
  // Z = S^2. Its action is explicit, verified against the two primitive S transitions.
  const z=d.G.map(g=>[0,1,2].map(q=>id(model.gate(model.gate(g,{type:"S",q}),{type:"S",q}))));
  return {d,S,zero,overlap,h,z,target};
}

function build(base,schedule){
  const {d,S,zero,overlap,h,z,target}=base,P=schedule.period,V=[],ids=new Map();
  function key(i,m,j,t){return (((i*8+m)*2+j)*P+t);}
  for(let i=0;i<d.G.length;i++)for(let m=0;m<8;m++){
    if(((7^m)&zero[i])!==(7^m))continue;
    for(let j=0;j<2;j++)for(let t=0;t<P;t++){
      const v={i,m,j,t,h:h[i][j],profile:h[i].join(""),overlap:overlap[i],terminal:i===target&&m===5&&j===schedule.endCut};
      ids.set(key(i,m,j,t),V.length);V.push(v);
    }
  }
  const start=ids.get(key(0,0,0,0)),actions=V.map(()=>[]);let edges=0,actionCount=0;
  for(let u=0;u<V.length;u++){
    const {i,m,j,t}=V[u],nt=(t+1)%P,row=actions[u];
    function add(label,ms,js,out,charge){
      const vs=out.map(o=>{const v=ids.get(key(o.i,ms,js,nt));ok(v!==undefined,"valid live state");return {v,den:o.den};});
      ok(vs.length===1?vs[0].den===1:vs.length===2&&vs.every(x=>x.den===2),"outcome completeness");
      const cost=[1,pop(m|ms),...charge]; // [slots, live-slot area, crossing CX, same-side CX, switches, local, measurement]
      row.push({label,vs,cost});edges+=vs.length;actionCount++;
    }
    const plain=[0,0,0,0,0], stay=[{i,den:1}];
    add("WAIT",m,j,stay,plain);
    for(let q=0;q<3;q++){
      const b=1<<q;
      if(!(m&b))add("A"+q,m|b,j,stay,plain);
      else if(zero[i]&b)add("R"+q,m^b,j,stay,plain);
    }
    if(schedule.switchAt.includes(t))add("CUT"+(1-j),m,1-j,stay,[0,0,1,0,0]);
    const measure=new Map();
    for(const e of d.edges[i]){
      const g=e.g,b=1<<g.q;
      if(!(m&b))continue;
      if(g.type==="CX"){
        if(!(m&(1<<g.t)))continue;
        const lo=Math.min(g.q,g.t),hi=Math.max(g.q,g.t),link=""+lo+hi;
        if(!schedule.links[t].includes(link))continue;
        const cross=!!(S[j]&b)!==!!(S[j]&(1<<g.t));
        add(g.label,m,j,[{i:e.to,den:1}],[Number(cross),Number(!cross),0,0,0]);
      }else if(g.type==="M"){
        if(!schedule.measureAt.includes(t))continue;
        if(!measure.has(g.q))measure.set(g.q,[]);
        measure.get(g.q).push({i:e.to,den:e.den});
      }else add(g.label,m,j,[{i:e.to,den:1}],[0,0,0,1,0]);
    }
    for(let q=0;q<3;q++)if(m&(1<<q))add("Z"+q,m,j,[{i:z[i][q],den:1}],[0,0,0,1,0]);
    for(const [q,out] of measure)add("M"+q,m,j,out,[0,0,0,0,1]);
  }
  // Reachability in the existential sense; all concrete successors retained.
  const seen=new Set([start]),q=[start];
  for(let i=0;i<q.length;i++)for(const a of actions[q[i]])for(const b of a.vs)if(!seen.has(b.v)){seen.add(b.v);q.push(b.v);}
  ok(seen.size===V.length,"all states reachable");
  return {V,actions,start,schedule,edges,actionCount};
}

function cost(a,t){return a.cost.reduce((s,x,i)=>s+x*t[i],0);}

function score(a,values,t,robust) {
  let v=robust?0:INF;
  for(const b of a.vs)v=robust?Math.max(v,values[b.v]):Math.min(v,values[b.v]);
  return Math.min(INF,cost(a,t)+v);
}

function solve(g,t,robust=true){
  ok(t.length===7&&t.every(x=>Number.isInteger(x)&&x>=0)&&t[0]>=1,"positive tariff");
  let values=g.V.map(v=>v.terminal?0:INF),iters=0,first=null;
  for(;iters<100;iters++){
    let changed=false;const next=values.slice();
    for(let u=0;u<g.V.length;u++){
      if(g.V[u].terminal)continue;
      let b=INF;
      for(const a of g.actions[u])b=Math.min(b,score(a,values,t,robust));
      ok(b<=values[u],"monotone Bellman");
      next[u]=b;if(b!==values[u])changed=true;
    }
    values=next;
    if(first===null&&values[g.start]<INF)first=iters+1;
    if(!changed){iters++;break;}
  }
  ok(iters<100,"fixed point budget");
  return {values,iters,first,root:values[g.start]};
}

function auditValue(g,t,res,robust){
  const v=res.values,policy=Array(v.length).fill(-1);let checked=0;
  for(let u=0;u<v.length;u++){
    ok(Number.isInteger(v[u])&&v[u]>=0,"value range");
    if(g.V[u].terminal){ok(v[u]===0,"terminal");continue;}
    let equal=false;
    for(let i=0;i<g.actions[u].length;i++){
      const a=g.actions[u][i],b=score(a,v,t,robust);
      ok(v[u]<=b,"Bellman lower certificate");checked++;
      if(b===v[u]){equal=true;if(policy[u]<0)policy[u]=i;}
    }
    ok(equal,"Bellman attaining action");
    if(v[u]<INF){const a=g.actions[u][policy[u]];
      ok((robust?a.vs.every(b=>v[b.v]<v[u]):a.vs.some(b=>v[b.v]<v[u])),"proper value descent");}
  }
  return {policy,checked};
}

function witness(g,t,res,policy,robust){
  if(res.root===INF)return null;
  const v=res.values,seen=new Set(),usedActions=new Set(),path=[];
  function inspect(u){
    if(seen.has(u))return;seen.add(u);if(g.V[u].terminal)return;
    const a=g.actions[u][policy[u]],branches=robust?a.vs:a.vs.filter(b=>cost(a,t)+v[b.v]===v[u]).slice(0,1);
    usedActions.add(a.label);
    for(const b of branches){ok(cost(a,t)+v[b.v]<=v[u]&&v[b.v]<v[u],"policy child budget");inspect(b.v);}
  }
  inspect(g.start);
  let u=g.start,tot=0,resources=Array(7).fill(0),probDen=1;
  while(!g.V[u].terminal){
    const a=g.actions[u][policy[u]];
    const b=a.vs.reduce((x,y)=>robust?(v[y.v]>v[x.v]?y:x):(v[y.v]<v[x.v]?y:x));
    const c=cost(a,t);tot+=c;probDen*=b.den;resources=resources.map((r,i)=>r+a.cost[i]);
    path.push({action:a.label,phase:g.V[u].t,cut:g.V[u].j,live:g.V[u].m,to_live:g.V[b.v].m,to_cut:g.V[b.v].j,den:b.den,cost:c});u=b.v;
  }
  ok(tot===res.root,"worst/best path sharp");
  return {cost:tot,resources,path,policy_states:seen.size,policy_uses_measurement:[...usedActions].some(x=>/^M/.test(x)),branch_probability_denominator:probDen};
}

function abstract(g,feature,t){
  const ids=new Map(),P=g.V.map((v,i)=>{const k=feature(v,i);if(!ids.has(k))ids.set(k,ids.size);return ids.get(k);});
  const V=Array.from({length:ids.size},()=>({terminal:false})), maps=V.map(()=>new Map());
  for(let u=0;u<g.V.length;u++){
    const a=P[u];if(g.V[u].terminal)V[a].terminal=true;
    for(const x of g.actions[u]){
      const vs=[...new Set(x.vs.map(y=>P[y.v]))].sort((a,b)=>a-b),k=vs.join(",");
      const c=cost(x,t),m=maps[a],old=m.get(k);
      if(!old||c<old.cost[0])m.set(k,{vs:vs.map(v=>({v,den:1})),cost:[c,0,0,0,0,0,0]});
    }
  }
  const a={V,actions:maps.map(m=>[...m.values()]),start:P[g.start]};
  return {a,P};
}

function lowerAudit(g,t,root,values,robust){
  ok(values[g.start]===root,"lower root");let checks=0;
  for(let u=0;u<g.V.length;u++){
    if(g.V[u].terminal)ok(values[u]===0,"lower terminal");
    for(const a of g.actions[u]){ok(values[u]<=score(a,values,t,robust),"lower action");checks++;}
  }
  return checks;
}

function ladder(g,t,res,robust){
  const features=[
    ["terminal",v=>+v.terminal],
    ["schedule",v=>[+v.terminal,v.m,v.j,v.t].join("|")],
    ["rank_profile",v=>[+v.terminal,v.m,v.j,v.t,v.profile].join("|")],
    ["signed_overlap",v=>[+v.terminal,v.m,v.j,v.t,v.profile,v.overlap].join("|")],
    ["clipped_value",(_,i)=>Math.min(res.root,res.values[i])]
  ];
  const records=[];let last=0;
  for(const [name,f] of features){
    const {a,P}=abstract(g,f,t),x=solve(a,[1,0,0,0,0,0,0],robust);
    const v=P.map(i=>x.values[i]);
    const checks=lowerAudit(g,t,x.root,v,robust);
    ok(x.root<=res.root&&x.root>=last,"quotient lower ladder");
    records.push({feature:name,classes:a.V.length,root:x.root,checks});last=x.root;
  }
  ok(last===res.root,"value quotient sharp");
  return records;
}


function budgetGraph(g,k,measure=true){
  ok(Number.isInteger(k)&&k>=0&&k<=8,"budget range");
  const n=g.V.length,V=[],actions=[];
  for(let b=0;b<=k;b++)for(let u=0;u<n;u++){
    V.push(g.V[u]);const row=[];
    for(const a of g.actions[u]){
      const c=a.cost[2]+a.cost[3];
      if(c>b||(!measure&&a.cost[6]>0))continue;
      row.push({...a,vs:a.vs.map(x=>({...x,v:x.v+(b-c)*n}))});
    }
    actions.push(row);
  }
  return {V,actions,start:g.start+k*n,n};
}
function frontier(g){
  const t=[1,1,0,0,1,1,0],k=3,records=[];
  const plain=solve(g,t,false);
  const plainAudit=auditValue(g,t,plain,false);
  let checks=plainAudit.checked;
  for(const measurement of [true,false]){
    const bg=budgetGraph(g,k,measurement),R=solve(bg,t,true),O=solve(bg,t,false);
    const r=auditValue(bg,t,R,true),o=auditValue(bg,t,O,false);checks+=r.checked+o.checked;
    for(let b=0;b<=k;b++){
      const start=g.start+b*bg.n,rv=R.values[start],ov=O.values[start],gg={...bg,start};
      function brief(x,policy,robust,root){
        if(root===INF)return null;
        const w=witness(gg,t,{...x,root},policy,robust);
        return {base:root,resources:w.resources,uses_measurement:w.policy_uses_measurement};
      }
      records.push({measurement,b,robust:brief(R,r.policy,true,rv),optimistic:brief(O,o.policy,false,ov)});
    }
  }
  const get=(m,b)=>records.find(x=>x.measurement===m&&x.b===b);
  const r2=get(true,2).robust,o2=get(true,2).optimistic,r3=get(false,3).robust;
  ok(!get(true,0).optimistic&&!get(true,1).optimistic&&r2&&o2&&!get(false,2).optimistic&&r3,"CX feasibility frontier");
  const exact=plain.root===r3.base;
  let formula=null;
  if(exact){
    // A path with >=3 CNOTs has base cost >= plain.root. A robust policy
    // using at most 2 CNOTs pays at least r2.base on some branch, all
    // successful branches using exactly 2. Unit-only 3-CX witness attains
    // the universal base minimum; hence both affine branches are sharp.
    const rThreshold=r2.base-r3.base,oThreshold=o2.base-r3.base;
    ok(r3.resources[2]+r3.resources[3]===3,"three CX witness");
    const trials=[0,1,Math.max(0,oThreshold-1),Math.max(0,oThreshold),oThreshold+1,Math.max(0,rThreshold-1),Math.max(0,rThreshold),rThreshold+1,40,100];
    const sweeps=[];
    for(const lam of [...new Set(trials)].sort((a,b)=>a-b)){
      const t2=[1,1,lam,lam,1,1,0],R=solve(g,t2,true),O=solve(g,t2,false);
      ok(R.root===Math.min(r2.base+2*lam,r3.base+3*lam)&&O.root===Math.min(o2.base+2*lam,r3.base+3*lam),"all-lambda formula regression");
      checks+=auditValue(g,t2,R,true).checked+auditValue(g,t2,O,false).checked;
      sweeps.push({lambda:lam,robust:R.root,optimistic:O.root});
    }
    formula={three_CX_base:r3.base,two_CX_robust_base:r2.base,two_CX_optimistic_base:o2.base,robust_break_even:rThreshold,optimistic_break_even:oThreshold,sweeps};
  }
  return {universal_optimistic_base:plain.root,records,exact_all_lambda_formula:formula,certificate_checks:checks};
}

function audit(model){
  const b=makeStates(model),schedules=[
    {name:"static_same",period:1,links:[["01","12"]],switchAt:[0],measureAt:[0],endCut:0},
    {name:"static_other",period:1,links:[["01","12"]],switchAt:[0],measureAt:[0],endCut:1},
    {name:"windowed",period:3,links:[["01"],["12"],[]],switchAt:[2],measureAt:[2],endCut:1}
  ];
  const tariffs=[
    {name:"storage",t:[1,2,1,1,1,1,1]},
    {name:"crossing",t:[1,1,30,1,1,1,1]},
    {name:"expensive_CX",t:[1,1,40,40,1,1,0]},
    {name:"expensive_switch",t:[1,1,30,1,30,1,1]}
  ];
  const results=[];
  for(const s of schedules){
    const g=build(b,s),row={schedule:s.name,states:g.V.length,actions:g.actionCount,outcomes:g.edges,tariffs:[]};
    for(const {name,t} of tariffs){
      const R=solve(g,t,true),O=solve(g,t,false);
      ok(R.root<INF&&O.root<=R.root,"root finite");
      const r=auditValue(g,t,R,true),o=auditValue(g,t,O,false);
      const rw=witness(g,t,R,r.policy,true),ow=witness(g,t,O,o.policy,false);
      const clipping=R.values.map(x=>Math.min(R.root,x)),checks=lowerAudit(g,t,R.root,clipping,true);
      const a=ladder(g,t,R,true);
      row.tariffs.push({name,t,robust:R.root,optimistic:O.root,gap:R.root-O.root,iterations:[R.iters,O.iters],first:[R.first,O.first],certificate_checks:r.checked+o.checked+checks,abstraction:a,robust_witness:rw,optimistic_witness:ow});
    }
    row.frontier=frontier(g);results.push(row);
  }
  return {status:"CBS04_REFERENCE_PASS",model:"3-qubit chain with explicit allocation, cut and phase",tariff_order:["slots","live_slots","crossing_CX","same_side_CX","switch","local","measurement"],results};
}

if(typeof module!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path");
 const source=fs.readFileSync(path.join(__dirname,"../compactness_bound_synthesis_03/gym.js"),"utf8");
 const parent=new Function(source+"\nreturn {enumerate,gate,initial,key,rankHeight,cuts,pop,measure,projector};")();
 console.log(JSON.stringify(audit(parent),null,2));
}
if(typeof module!=="undefined")module.exports={audit,makeStates,build,solve,auditValue,witness,abstract,lowerAudit,ladder};
