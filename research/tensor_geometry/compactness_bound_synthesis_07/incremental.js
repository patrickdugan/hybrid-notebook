"use strict";
// CBS-07: reverse-dependency stochastic CEGAR; exact dyadic schedule contract.
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function mean(v,vs){const s=vs.reduce((a,i)=>a+v[i],0);ok(s%vs.length===0,"dyadic");return s/vs.length;}

function compile(g,t){
  const n=g.V.length,rank=Array(n).fill(0),pred=Array.from({length:n},()=>new Set()),costs=[],seen=new Set();
  for(const u of g.order){
    ok(!seen.has(u),"order");seen.add(u);
    for(const a of g.actions[u])for(const v of a.vs){ok(seen.has(v)&&v!==u,"DAG");pred[v].add(u);rank[u]=Math.max(rank[u],rank[v]+1);}
  }
  ok(seen.size===n,"order covers graph");
  const bits=g.V.map(s=>s.k?s.k.filter(x=>x<0).length:s.r);
  for(let u=0;u<n;u++){
    ok(Number.isInteger(bits[u])&&bits[u]>=0&&bits[u]<=2,"bit budget");
    costs.push(g.actions[u].map(a=>{
      const m=Math.log2(a.vs.length);ok(Number.isInteger(m)&&a.vs.every(v=>bits[v]===bits[u]-m),"outcomes");
      const c=4*a.c.reduce((s,x,i)=>s+x*t[i],0);ok(Number.isSafeInteger(c)&&c>=0,"cost");return c;
    }));
  }
  return {n,rank,pred:pred.map(x=>[...x]),costs,bits};
}

function incremental(g,t,{strategy="occupancy",model=null,maxRounds=10000,onRound=null}={}){
  const st=compile(g,t),{n,rank,pred,costs,bits}=st,levels=Array.from({length:Math.max(...rank)+1},()=>[]);
  const groups=[],P=Array(n),key=new Map(),Q=Array(n).fill(0),L=Array(n).fill(0),policy=Array(n).fill(-1);
  const work={scores:0,states:0,class_member_reads:0,reverse_visits:0,occupancy_states:0};
  for(let u=0;u<n;u++){
    const k=[+g.V[u].terminal,rank[u],bits[u]].join("|");
    if(!key.has(k)){key.set(k,groups.length);groups.push({members:[],rank:rank[u],value:0});levels[rank[u]].push(groups.length-1);}
    P[u]=key.get(k);groups[P[u]].members.push(u);
  }
  const startClasses=groups.length;
  function recalc(u){
    if(g.V[u].terminal)return;
    let best=Infinity,b=-1;work.states++;
    for(let i=0;i<g.actions[u].length;i++){
      const x=costs[u][i]+mean(L,g.actions[u][i].vs);work.scores++;
      if(x<best){best=x;b=i;}
    }
    ok(Number.isSafeInteger(best)&&best%2**(2-bits[u])===0,"exact score");
    Q[u]=best;policy[u]=b;
  }
  function minClass(c){
    const z=groups[c];let x=Infinity;
    for(const u of z.members){x=Math.min(x,Q[u]);work.class_member_reads++;}
    ok(Number.isFinite(x),"nonempty group");return x;
  }
  for(const layer of levels)for(const c of layer){
    const z=groups[c];for(const u of z.members)recalc(u);
    z.value=minClass(c);for(const u of z.members)L[u]=z.value;
  }
  const trace=[];
  function occupancy(){
    // Sparse layer buckets: each reached state processed once in descending rank.
    const occ=Array(n).fill(0),layers=Array.from({length:levels.length},()=>[]);occ[g.start]=1;layers[rank[g.start]].push(g.start);
    const weights=Array(groups.length).fill(0),reach=Array(groups.length).fill(0);
    let residual=0,paid=0,mass=0;
    for(let r=layers.length-1;r>=0;r--)for(const u of layers[r]){
      const p=occ[u];work.occupancy_states++;
      if(g.V[u].terminal){mass+=p;continue;}
      const delta=Q[u]-L[u];ok(delta>=0,"lower local");residual+=p*delta;weights[P[u]]+=p*delta;reach[P[u]]+=p;
      const a=g.actions[u][policy[u]];paid+=p*costs[u][policy[u]];
      for(const v of a.vs){if(!occ[v])layers[rank[v]].push(v);occ[v]+=p/a.vs.length;}
    }
    ok(mass===1&&paid===L[g.start]+residual,"occupancy telescoping");
    return {weights,reach,residual,paid};
  }
  function features(c,occ){
    const a=groups[c].members,vals=new Set(a.map(u=>Q[u]));
    let fan=0,actions=0,maxDelta=0;
    for(const u of a){fan+=pred[u].length;actions+=g.actions[u].length;maxDelta=Math.max(maxDelta,Q[u]-L[u]);}
    return [1,Math.log1p(occ.weights[c]),Math.log1p(occ.reach[c]),Math.log1p(a.length),Math.log1p(vals.size),Math.log1p(fan),Math.log1p(actions),Math.log1p(maxDelta),rank[a[0]]/levels.length];
  }
  for(let round=0;round<maxRounds;round++){
    const o=occupancy(),record={classes:groups.length,lower:L[g.start]/4,upper:o.paid/4,gap:o.residual/4};trace.push(record);
    if(o.residual===0)return {lower:L.slice(),policy:policy.slice(),root:L[g.start]/4,classes:groups.length,startClasses,work,trace};
    const candidates=[];
    for(let c=0;c<groups.length;c++)if(o.weights[c]>0){
      const f=features(c,o);let s=o.weights[c];
      if(strategy==="first")s=-groups[c].members[0];
      if(strategy==="learned"){ok(model&&model.length===f.length,"model");s=f.reduce((a,x,i)=>a+x*model[i],0);}
      if(strategy==="ratio")s=o.weights[c]/(1+groups[c].members.reduce((a,u)=>a+pred[u].length,0));
      candidates.push({c,f,s,w:o.weights[c],min:groups[c].members[0]});
    }
    candidates.sort((a,b)=>b.s-a.s||a.min-b.min);
    ok(candidates.length>0,"positive class");
    if(onRound)onRound(candidates,g,groups,Q,L,P);
    const c=candidates[0].c,z=groups[c],old=z.value,by=new Map();
    for(const u of z.members){if(!by.has(Q[u]))by.set(Q[u],[]);by.get(Q[u]).push(u);}
    ok(by.size>=2&&Math.min(...by.keys())===old,"proper split");
    record.split={members:z.members.length,children:by.size,weighted_residual:o.weights[c]/4,first_member:z.members[0]};
    const dirty=Array.from({length:levels.length},()=>new Set());
    function raise(u,x){
      ok(x>=L[u],"monotone lift");
      if(x===L[u])return;
      L[u]=x;for(const v of pred[u]){dirty[rank[v]].add(v);work.reverse_visits++;}
    }
    let first=true;
    for(const [value,members] of by){
      const id=first?c:groups.length;
      if(first){z.members=members;z.value=value;first=false;}
      else groups.push({members,rank:z.rank,value});
      for(const u of members){P[u]=id;raise(u,value);}
    }
    for(let r=z.rank+1;r<dirty.length;r++){
      const affected=new Set();
      for(const u of dirty[r]){recalc(u);affected.add(P[u]);}
      for(const id of affected){
        const q=groups[id],v=minClass(id);
        ok(v>=q.value,"monotone class");
        if(v!==q.value){q.value=v;for(const u of q.members)raise(u,v);}
      }
    }
  }
  return {status:"UNKNOWN",work,trace,classes:groups.length,startClasses};
}

function controls(){
  const g={V:[{r:1,terminal:false},{r:0,terminal:false},{r:0,terminal:false},{r:0,terminal:true}],actions:[
    [{vs:[1,2],c:[1,0,0,0,0]}],[{vs:[3],c:[8,0,0,0,0]}],[{vs:[3],c:[2,0,0,0,0]}],[]
  ],order:[3,1,2,0],start:0},t=[1,0,0,0,0];
  const r=incremental(g,t);
  ok(r.root===6&&r.trace.length===2&&r.trace[0].lower===3,"control");
  return r;
}

function audit(parent,prev,prevReceipt){
  const rows=[],gen=prev.generate();
  const items=[...parent.curriculum().map(x=>({...x,T:parent.makeTemplate(x.name)})),...prevReceipt.fresh.map(x=>({id:x.id,split:"fresh",T:gen.templates.find(t=>t.name===x.template),S:x.schedule,D:x.delay,parallel:x.parallel,tariff:x.tariff}))];
  for(const x of items){
    const g=parent.build(x.T,x.S,x.D,x.parallel),t=x.tariff,r=incremental(g,t),b=prev.cegar(g,t);
    ok(r.root===b.root&&r.trace.length===b.trace.length&&r.classes===b.classes,"parent equivalent");
    for(let i=0;i<r.trace.length;i++){
      const a=r.trace[i],z=b.trace[i];
      ok(a.classes===z.classes&&a.lower===z.lower&&a.upper===z.upper&&a.gap===z.gap,"round exact");
      if(a.split)ok(a.split.members===z.split.members&&a.split.children===z.split.children&&a.split.weighted_residual===z.split.weighted_residual,"split exact");
    }
    ok(JSON.stringify(r.lower)===JSON.stringify(b.lower)&&JSON.stringify(r.policy)===JSON.stringify(b.policy),"final exact");
    ok(parent.verifyProposal(g,t,"expected",{lower:r.lower,policy:r.policy}),"independent certificate");
    rows.push({id:x.id,split:x.split,states:g.V.length,actions:g.stats.actions,root:r.root,rounds:r.trace.length,classes:r.classes,startClasses:r.startClasses,work:r.work,full_scan_scores:b.checks,trace:r.trace});
  }
  return {status:"CBS07_INCREMENTAL_PASS",control:controls(),rows};
}

if(typeof module!=="undefined"&&require.main===module){
 const parent=require("../compactness_bound_synthesis_05/gym.js"),prev=require("../compactness_bound_synthesis_06/gym.js"),receipt=require("../compactness_bound_synthesis_06/receipt.json");
 console.log(JSON.stringify(audit(parent,prev,receipt)));
}
if(typeof module!=="undefined")module.exports={compile,incremental,audit};
