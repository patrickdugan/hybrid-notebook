"use strict";
// CBS-06: probability-aware CEGAR without a concrete value oracle, exact relay structure search.
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function pop(x){let n=0;while(x){x&=x-1;n++;}return n;}

function cost(a,t){return 4*a.c.reduce((s,x,i)=>s+x*t[i],0);}

function mean(v,vs){
  const n=vs.reduce((s,x)=>s+v[x],0);
  ok(n%vs.length===0,"exact dyadic quotient");return n/vs.length;
}

function structure(g){
  const n=g.V.length,rank=Array(n).fill(0);
  const seen=new Set();
  for(const u of g.order){
    ok(!seen.has(u),"unique order");
    for(const a of g.actions[u])for(const v of a.vs)ok(seen.has(v),"DAG");
    if(!g.V[u].terminal)rank[u]=1+Math.max(...g.actions[u].flatMap(a=>a.vs.map(v=>rank[v])));
    seen.add(u);
  }
  ok(seen.size===n,"all states ordered");
  const r=g.V.map(s=>s.k?s.k.filter(x=>x<0).length:s.r);
  ok(r.every(x=>Number.isInteger(x)&&x>=0&&x<=2),"remaining bits");
  for(let u=0;u<n;u++)for(const a of g.actions[u]){
    const m=Math.log2(a.vs.length);ok(Number.isInteger(m)&&a.vs.every(v=>r[v]===r[u]-m),"report budget");
  }
  return {rank,r};
}

function partition(keys){
  const m=new Map(),P=keys.map(k=>{if(!m.has(k))m.set(k,m.size);return m.get(k);});
  return P;
}

function initialPartition(g,st){
  return partition(g.V.map((v,i)=>[+v.terminal,st.rank[i],st.r[i]].join("|")));
}

function quotient(g,t,P,st){
  const n=Math.max(...P)+1,classes=Array.from({length:n},()=>[]),actions=Array.from({length:n},()=>new Map());
  for(let u=0;u<P.length;u++)classes[P[u]].push(u);
  for(const c of classes)ok(c.every(u=>st.rank[u]===st.rank[c[0]]&&st.r[u]===st.r[c[0]]&&g.V[u].terminal===g.V[c[0]].terminal),"homogeneous rank/remaining/terminal");
  let raw=0;
  for(let u=0;u<P.length;u++)for(const a of g.actions[u]){
    const vs=a.vs.map(v=>P[v]).sort((a,b)=>a-b),k=vs.join(","),c=cost(a,t),m=actions[P[u]];
    if(!m.has(k)||c<m.get(k).c)m.set(k,{vs,c});
    raw++;
  }
  const L=Array(n).fill(0),order=Array.from({length:n},(_,i)=>i).sort((a,b)=>st.rank[classes[a][0]]-st.rank[classes[b][0]]||a-b);
  let actionCount=0;
  for(const i of order){
    if(g.V[classes[i][0]].terminal){ok(actions[i].size===0,"terminal class");continue;}
    let x=Infinity;
    for(const a of actions[i].values()){x=Math.min(x,a.c+mean(L,a.vs));actionCount++;}
    ok(Number.isSafeInteger(x)&&x>=0&&x%2**(2-st.r[classes[i][0]])===0,"dyadic lower");
    L[i]=x;
  }
  return {L: P.map(i=>L[i]),classes,actionCount,raw};
}

function local(g,t,L){
  const n=g.V.length,Q=Array(n).fill(0),policy=Array(n).fill(-1);let checks=0;
  for(let u=0;u<n;u++){
    if(g.V[u].terminal){ok(L[u]===0,"terminal lower");continue;}
    let best=Infinity;
    for(let i=0;i<g.actions[u].length;i++){
      const a=g.actions[u][i],q=cost(a,t)+mean(L,a.vs);
      ok(a.vs.length*(L[u]-cost(a,t))<=a.vs.reduce((s,v)=>s+L[v],0),"lifted lower");
      if(q<best){best=q;policy[u]=i;}checks++;
    }
    Q[u]=best;
  }
  return {Q,policy,checks};
}

function policyGap(g,t,L,Q,policy){
  const n=g.V.length,U=Array(n).fill(0),occ=Array(n).fill(0);occ[g.start]=1;
  for(const u of g.order){
    if(g.V[u].terminal)continue;
    const a=g.actions[u][policy[u]];
    U[u]=cost(a,t)+mean(U,a.vs);
  }
  let residual=0,mass=0;
  for(let j=g.order.length-1;j>=0;j--){
    const u=g.order[j],p=occ[u];if(g.V[u].terminal){mass+=p;continue;}
    const a=g.actions[u][policy[u]];
    for(const v of a.vs)occ[v]+=p/a.vs.length;
    residual+=p*(Q[u]-L[u]);
  }
  ok(mass===1&&residual===U[g.start]-L[g.start],"exact occupancy residual identity");
  return {U,occ,residual};
}

function cegar(g,t,{strategy="occupancy",maxRounds=10000}={}){
  const st=structure(g);let P=initialPartition(g,st),trace=[],prev=0,checks=0;
  for(let round=0;round<maxRounds;round++){
    const q=quotient(g,t,P,st),l=local(g,t,q.L),p=policyGap(g,t,q.L,l.Q,l.policy),root=q.L[g.start],upper=p.U[g.start];
    ok(root>=prev&&upper>=root,"monotone lower");prev=root;checks+=l.checks;
    const record={classes:q.classes.length,abstract_actions:q.actionCount,lower:root/4,upper:upper/4,gap:(upper-root)/4};
    trace.push(record);
    if(root===upper){
      return {lower:q.L,policy:l.policy,root:root/4,classes:q.classes.length,checks,trace,partition:P};
    }
    let c=-1,best=-1;
    for(let i=0;i<q.classes.length;i++){
      const a=q.classes[i];let weight=0;
      for(const u of a)weight+=p.occ[u]*(l.Q[u]-q.L[u]);
      if(strategy==="first"&&weight>0){c=i;break;}
      if(weight>best&&weight>0){c=i;best=weight;}
    }
    ok(c>=0,"positive reachable residual");
    const a=q.classes[c],vals=[...new Set(a.map(u=>l.Q[u]))];
    ok(vals.length>=2,"strict refinement");
    record.split={class:c,members:a.length,children:vals.length,weighted_residual:a.reduce((s,u)=>s+p.occ[u]*(l.Q[u]-q.L[u]),0)/4};
    const old=q.classes.length;P=partition(P.map((k,u)=>k===c?k+"|"+l.Q[u]:String(k)));
    ok(Math.max(...P)+1>old,"split increased classes");
  }
  return {status:"UNKNOWN",trace,checks};
}

function repair(g,t,C){
  // Greatest integer Bellman subsolution dominated componentwise by C.
  const L=Array(g.V.length).fill(0);let reductions=0;
  for(const u of g.order){
    if(g.V[u].terminal){ok(C[u]>=0,"nonnegative caps");continue;}
    let b=C[u];for(const a of g.actions[u]){
      const rhs=cost(a,t)+Math.floor(a.vs.reduce((s,v)=>s+L[v],0)/a.vs.length);
      b=Math.min(b,rhs);
    }
    L[u]=b;if(b<C[u])reductions++;
  }
  let checks=0;
  for(let u=0;u<L.length;u++){
    ok(L[u]<=C[u]&&L[u]>=0,"cap");
    for(const a of g.actions[u]){
      ok(a.vs.length*(L[u]-cost(a,t))<=a.vs.reduce((s,v)=>s+L[v],0),"repair certificate");checks++;
    }
  }
  return {L,reductions,checks};
}

function control(){
  const g={V:[{r:1,terminal:false},{r:0,terminal:false},{r:0,terminal:true}],actions:[
    [{vs:[1,2],c:[1,0,0,0,0]}],[{vs:[2],c:[8,0,0,0,0]}],[]
  ],order:[2,1,0],start:0},t=[1,0,0,0,0],C=[20,20,0];
  const p=repair(g,t,C);
  ok(p.L.join(",")==="14,20,0","greatest clip repair");
  let feasible=0;
  for(let a=0;a<=20;a++)for(let b=0;b<=20;b++)if(2*(a-4)<=b&&b<=32){ok(a<=14&&b<=20,"exhaustive repair maximality");feasible++;}
  const x=cegar(g,t);ok(x.root===5,"control exact");
  // A probability-weighted refinement fixture: at least one reachable class
  // has distinct local values, even though rank and report budget agree.
  const q={V:[{r:1,terminal:false},{r:0,terminal:false},{r:0,terminal:false},{r:0,terminal:true}],actions:[
    [{vs:[1,2],c:[1,0,0,0,0]}],[{vs:[3],c:[8,0,0,0,0]}],[{vs:[3],c:[2,0,0,0,0]}],[]
  ],order:[3,1,2,0],start:0};
  const y=cegar(q,t);ok(y.root===6&&y.trace.length===2&&y.trace[0].lower===3,"probability refinement");
  return {clip:{proposed:C,repaired:p.L,feasible_integer_vectors:feasible,root_exact:x.root},refinement:y.trace};
}

function compile(name,ops){
  const tasks=[],last=Array(4).fill(-1),meas=[];
  for(const [type,q,t=-1,cond=-1] of ops){
    const mask=(1<<q)|(t<0?0:1<<t);let deps=0;
    for(let j=0;j<4;j++)if((mask&(1<<j))&&last[j]>=0)deps|=1<<last[j];
    if(cond>=0){ok(meas[cond]!==undefined,"prior report");deps|=1<<meas[cond];}
    const i=tasks.length,label=type+q+(t<0?"":">"+t)+(cond<0?"":"?"+cond),a={type,q,t,cond,mask,deps,label,bit:1<<i,outcome:-1};
    if(type==="M"){a.outcome=meas.length;meas.push(i);}
    tasks.push(a);for(let j=0;j<4;j++)if(mask&(1<<j))last[j]=i;
  }
  ok(tasks.length<30&&meas.length<=2,"parent bounds");
  return {name,tasks,meas,full:(1<<tasks.length)-1,cx:tasks.filter(a=>a.type==="CX").length};
}

function generate(){
  const raw=[],alloc=Array.from({length:4},(_,q)=>["A",q]),release=[["R",1],["R",2]];
  let expansions=0;
  function finish(root,ops,remaining,relays,measurements){
    if(!relays.length){raw.push([...alloc,...ops,...release]);return;}
    for(const q of relays){
      const rs=relays.filter(x=>x!==q),rem=remaining&~(1<<q);
      for(const j of [q-1,q+1])if(j>=0&&j<4&&(remaining&(1<<j))){
        finish(root,[...ops,["CX",j,q]],rem,rs,measurements);
      }
      for(const endpoint of [0,3]){
        finish(root,[...ops,["H",q],["M",q],["Z",endpoint,-1,measurements],["X",q,-1,measurements]],rem,rs,measurements+1);
      }
    }
  }
  function expand(root,mask,ops){
    if(mask===15){expansions++;finish(root,ops,15,[1,2],0);return;}
    for(let q=0;q<4;q++)if(mask&(1<<q))for(const t of [q-1,q+1])if(t>=0&&t<4&&!(mask&(1<<t)))expand(root,mask|(1<<t),[...ops,["CX",q,t]]);
  }
  for(let q=0;q<4;q++)expand(q,1<<q,[["H",q]]);
  const uniq=new Map();
  for(const ops of raw){const k=JSON.stringify(ops);if(!uniq.has(k))uniq.set(k,ops);}
  const templates=[...uniq.values()].map((ops,i)=>compile("ghz-"+String(i).padStart(3,"0"),ops));
  return {templates,expansions,raw:raw.length};
}

function candidateSearch(parent,templates){
  const specs=[
    {name:"static-d0",S:{name:"static",links:[["01","12","23"]],measureAt:[0]},D:0,parallel:true},
    {name:"outer-first-d2",S:{name:"outer-first",links:[["01","23"],["12"]],measureAt:[1]},D:2,parallel:true},
    {name:"staggered-d3",S:{name:"staggered",links:[["12"],["01"],["23"]],measureAt:[0,2]},D:3,parallel:true},
    {name:"static-serial",S:{name:"serial",links:[["01","12","23"]],measureAt:[0]},D:0,parallel:false}
  ],t=[1,1,0,1,0],rows=[];
  for(const spec of specs){
    const all=[];
    for(const T of templates){
      const g=parent.build(T,spec.S,spec.D,spec.parallel),e=parent.solve(g,t,"expected"),r=parent.solve(g,t,"robust");
      all.push({name:T.name,cx:T.cx,expected:e.root,robust:r.root,states:g.V.length,actions:g.stats.actions});
    }
    const priceFrontier={};
    for(const mode of ["expected","robust"]){
      const best=[];
      for(const cx of [3,4,5]){
        const group=all.filter(x=>x.cx===cx).sort((a,b)=>a[mode]-b[mode]||a.name.localeCompare(b.name));
        const base=group[0][mode],legacy=group.filter(x=>x.name.startsWith("legacy-")).sort((a,b)=>a[mode]-b[mode])[0];
        best.push({cx,base,template:group[0].name,ties:group.filter(x=>x[mode]===base).length,legacy:legacy[mode],saving:legacy[mode]-base});
      }
      priceFrontier[mode]=best;
    }
    rows.push({name:spec.name,states:all.reduce((s,x)=>s+x.states,0),actions:all.reduce((s,x)=>s+x.actions,0),frontier:priceFrontier,envelope:Object.fromEntries(Object.entries(priceFrontier).map(([k,v])=>[k,frontierLines(v)])),all});
  }
  return rows;
}


function frontierLines(best){
  // Inputs are the best intercepts at the three slopes 3,4,5.
  const a=best.find(x=>x.cx===3),b=best.find(x=>x.cx===4),c=best.find(x=>x.cx===5);
  ok(a.base>=b.base&&b.base>=c.base,"observed intercept order");
  const l=b.base-c.base,r=a.base-b.base;
  if(l<r)return [{cx:5,base:c.base,from:0,to:l},{cx:4,base:b.base,from:l,to:r},{cx:3,base:a.base,from:r,to:null}];
  const k=(a.base-c.base)/2;
  return [{cx:5,base:c.base,from:0,to:k},{cx:3,base:a.base,from:k,to:null}];
}
function freshTasks(gen){
  const out=[],links=["01","12","23"];let s=0x43534236;
  function rnd(m){s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)%m;}
  for(const k of [3,4,5]){
    const pool=gen.templates.filter(t=>t.cx===k);
    const chosen=new Set();
    for(let i=0;i<4;i++){
      let ix;do{ix=rnd(pool.length);}while(chosen.has(ix));chosen.add(ix);
      const P=3+rnd(3),phases=Array.from({length:P},()=>[]);
      for(const l of links){const j=rnd(P);phases[j].push(l);for(let t=0;t<P;t++)if(t!==j&&rnd(4)===0)phases[t].push(l);}
      const measureAt=[rnd(P)];for(let j=0;j<P;j++)if(!measureAt.includes(j)&&rnd(4)===0)measureAt.push(j);
      const D=3+rnd(6),tariff=[1+rnd(3),rnd(4),rnd(32),rnd(4),rnd(3)];
      out.push({id:"fresh-"+k+"-"+i,T:pool[ix],S:{name:"fresh",links:phases,measureAt},D,parallel:!!rnd(2),tariff});
    }
  }
  return out;
}
function testFresh(parent,gen){
  const rows=[];
  for(const item of freshTasks(gen)){
    const g=parent.build(item.T,item.S,item.D,item.parallel),c=cegar(g,item.tariff);
    ok(c.lower&&parent.verifyProposal(g,item.tariff,"expected",{lower:c.lower,policy:c.policy}),"fresh verified");
    const exact=parent.solve(g,item.tariff,"expected");ok(c.root===exact.root,"fresh oracle");
    rows.push({id:item.id,template:item.T.name,cx:item.T.cx,schedule:item.S,delay:item.D,parallel:item.parallel,tariff:item.tariff,states:g.V.length,actions:g.stats.actions,root:c.root,rounds:c.trace.length,classes:c.classes,checks:c.checks,initial:c.trace[0],final:c.trace[c.trace.length-1]});
  }
  return rows;
}

function audit(parent){
  const ctl=control(),cegarRows=[];
  for(const item of parent.curriculum()){
    const g=parent.build(parent.makeTemplate(item.name),item.S,item.D,item.parallel),t=item.tariff;
    const c=cegar(g,t),f=cegar(g,t,{strategy:"first"});
    ok(c.lower&&f.lower&&parent.verifyProposal(g,t,"expected",{lower:c.lower,policy:c.policy}),"verified CEGAR");
    ok(parent.verifyProposal(g,t,"expected",{lower:f.lower,policy:f.policy})&&f.root===c.root,"first strategy");
    // Oracle is consulted after both constructive certificates are complete.
    const exact=parent.solve(g,t,"expected");
    ok(c.root===exact.root,"oracle root");
    const cap=exact.values.map(v=>Math.min(v,exact.values[g.start])),p=repair(g,t,cap);
    cegarRows.push({id:item.id,split:item.split,name:item.name,states:g.V.length,actions:g.stats.actions,root:c.root,classes:c.classes,rounds:c.trace.length,checks:c.checks,trace:c.trace,first:{classes:f.classes,rounds:f.trace.length,checks:f.checks},clipping_repair:{reductions:p.reductions,root:p.L[g.start]/4}});
  }
  const gen=generate(),legacy=["unitary","hybrid_left","hybrid_right","swap"].map(n=>({...parent.makeTemplate(n),name:"legacy-"+n}));
  const ts=[...legacy,...gen.templates];
  const quantum=ts.map(parent.verifyTemplate);
  const search=candidateSearch(parent,ts);
  const winners=new Set(search.flatMap(x=>Object.values(x.frontier).flatMap(y=>y.map(z=>z.template))));
  const winnerOps=ts.filter(x=>winners.has(x.name)).map(x=>({name:x.name,CNOT:x.cx,ops:x.tasks.map(a=>a.label)}));
  return {status:"CBS06_REFERENCE_PASS",controls:ctl,cegar:cegarRows,fresh:testFresh(parent,gen),generator:{expansions:gen.expansions,raw:gen.raw,generated:gen.templates.length,legacy:legacy.length,quantum,winnerOps},search};
}

if(typeof module!=="undefined"&&require.main===module){
 const parent=require("../compactness_bound_synthesis_05/gym.js");
 console.log(JSON.stringify(audit(parent)));
}
if(typeof module!=="undefined")module.exports={cegar,repair,compile,generate,candidateSearch,audit};
