"use strict";
// CBS-05: four-qubit template scheduler with delayed reports and exact branch costs.
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function pop(x){let n=0;while(x){x&=x-1;n++;}return n;}

function makeTemplate(name){
  const tasks=[],last=Array(4).fill(-1),meas=[];
  function add(type,q,t=-1,cond=-1){
    const mask=(1<<q)|(t<0?0:1<<t);let deps=0;
    for(let j=0;j<4;j++)if((mask&(1<<j))&&last[j]>=0)deps|=1<<last[j];
    if(cond>=0)deps|=1<<meas[cond];
    const i=tasks.length,label=type+q+(t<0?"":">"+t)+(cond<0?"":"?"+cond);
    const a={type,q,t,cond,mask,deps,label,bit:1<<i,outcome:-1};
    if(type==="M"){a.outcome=meas.length;meas.push(i);}
    tasks.push(a);for(let j=0;j<4;j++)if(mask&(1<<j))last[j]=i;
  }
  for(let q=0;q<4;q++)add("A",q);
  const cx=(q,t)=>add("CX",q,t),h=q=>add("H",q),m=q=>add("M",q),corr=(type,q,k)=>add(type,q,-1,k);
  if(name==="unitary"){
    h(0);cx(0,1);cx(1,2);cx(2,3);cx(1,2);cx(0,1);
  }else if(name==="hybrid_left"){
    h(0);cx(0,1);cx(1,2);cx(2,3);cx(1,2);h(1);m(1);corr("Z",0,0);corr("X",1,0);
  }else if(name==="hybrid_right"){
    h(0);cx(0,1);cx(1,2);cx(2,3);cx(2,1);h(2);m(2);corr("Z",0,0);corr("X",2,0);
  }else if(name==="swap"){
    h(0);h(2);cx(0,1);cx(2,3);cx(1,2);h(1);m(1);m(2);
    corr("Z",0,0);corr("X",3,1);corr("X",1,0);corr("X",2,1);
  }else throw Error("unknown template");
  add("R",1);add("R",2);
  ok(tasks.length<30,"mask capacity");
  return {name,tasks,meas,full:(1<<tasks.length)-1,cx:tasks.filter(a=>a.type==="CX").length};
}

function applyQuantum(v,a,b){
  const n=16,m=1<<a.q;
  if(a.type==="A"||a.type==="R"){ok(v.every((x,i)=>!(i&m)||x===0),"parked/released |0>");return v.slice();}
  if(a.type==="M"){
    const w=v.map((x,i)=>Number(!!(i&m)===!!b)*x),norm=x=>x.reduce((s,y)=>s+y*y,0);
    ok(2*norm(w)===norm(v)&&norm(w)>0,"independent fair branch");
    return w;
  }
  const w=Array(n).fill(0);
  if(a.type==="H"){for(let i=0;i<n;i++)if(!(i&m)){w[i]=v[i]+v[i|m];w[i|m]=v[i]-v[i|m];}}
  else for(let i=0;i<n;i++){
    if(a.type==="CX")w[i^(i&m?1<<a.t:0)]=v[i];
    else if(a.type==="X")w[i^m]=v[i];
    else if(a.type==="Z")w[i]=i&m?-v[i]:v[i];
    else throw Error("unknown gate");
  }
  return w;
}

function verifyTemplate(T){
  const closure=[];
  for(let i=0;i<T.tasks.length;i++){
    let p=T.tasks[i].deps;for(let j=0;j<i;j++)if(p&(1<<j))p|=closure[j];closure.push(p);
    for(let j=0;j<i;j++)if(T.tasks[i].mask&T.tasks[j].mask)ok(p&(1<<j),"overlapping operations ordered");
  }
  // Exhaust every topological ordering modulo exact prefix-ray merging.
  // Physical outcomes are represented here even before the controller receives them.
  const seen=new Map();let transitions=0,terminal=0;
  function canon(v){
    const a=v.find(x=>x!==0);ok(a!==undefined&&v.every(x=>x%a===0&&Math.abs(x/a)<=1),"exact stabilizer amplitudes");
    return v.map(x=>x/a);
  }
  function visit(done,bits,v,live){
    const k=done+"|"+bits.join(",");const w=canon(v),sig=w.join(",")+"|"+live;
    if(seen.has(k)){ok(seen.get(k)===sig,"order-independent branch ray");return;}
    seen.set(k,sig);
    if(done===T.full){ok(live===9&&w.every((x,i)=>x===Number(i===0||i===9)),"exact delivered endpoint Bell ray");terminal++;return;}
    for(const a of T.tasks)if(!(done&a.bit)&&(done&a.deps)===a.deps){
      if(a.cond>=0&&bits[a.cond]<0)continue;
      if(a.cond>=0&&bits[a.cond]===0){transitions++;visit(done|a.bit,bits,w,live);continue;}
      if(a.type==="A"){ok(!(live&a.mask),"allocate once");transitions++;visit(done|a.bit,bits,applyQuantum(w,a),live|a.mask);}
      else{
        ok((live&a.mask)===a.mask,"live operation");
        if(a.type==="M")for(let b=0;b<2;b++){
          const bs=bits.slice();bs[a.outcome]=b;transitions++;visit(done|a.bit,bs,applyQuantum(w,a,b),live);
        }else{transitions++;visit(done|a.bit,bits,applyQuantum(w,a),a.type==="R"?live^a.mask:live);}
      }
    }
  }
  visit(0,Array(T.meas.length).fill(-1),[1,...Array(15).fill(0)],0);
  ok(terminal===2**T.meas.length,"all branch targets");
  return {template:T.name,tasks:T.tasks.length,measurements:T.meas.length,CNOT:T.cx,prefix_rays:seen.size,checked_transitions:transitions,terminal_branches:terminal};
}

function normalize(T,s){
  let d=s.d;
  for(;;){
    let changed=false;
    for(const a of T.tasks)if(a.cond>=0&&s.k[a.cond]===0&&!(d&a.bit)&&(d&a.deps)===a.deps){d|=a.bit;changed=true;}
    if(!changed)break;
  }
  return {...s,d};
}

function liveMask(T,d){
  let m=0;for(const a of T.tasks)if(d&a.bit){
    if(a.type==="A")m|=a.mask;else if(a.type==="R")m&=~a.mask;
  }return m;
}

function stateKey(s){return [s.d,s.phase,...s.k,...s.p].join(",");}

function allowed(a,phase,S){
  if(a.type==="CX"){const link=""+Math.min(a.q,a.t)+Math.max(a.q,a.t);return S.links[phase].includes(link);}
  if(a.type==="M")return S.measureAt.includes(phase);
  return true;
}

function batches(ready,parallel){
  const out=[];
  if(!parallel)return ready.map(a=>[a]);
  function visit(i,used,b){
    if(i===ready.length){if(b.length)out.push(b);return;}
    visit(i+1,used,b);
    const a=ready[i];if(!(used&a.mask))visit(i+1,used|a.mask,[...b,a]);
  }
  visit(0,0,[]);return out;
}

function progress(s,D){
  // Lexicographic in completed tasks and report progress. Every macro action
  // either completes a task, or advances at least one outstanding report.
  return pop(s.d)*(2*(D+2)+1)+s.k.reduce((v,x,i)=>v+(x>=0?D+2:s.p[i]>=0?D+1-s.p[i]:0),0);
}

function build(T,S,D,parallel){
  ok(Number.isInteger(D)&&D>=0&&D<=8,"delay range");
  const V=[],actions=[],ids=new Map(),P=S.links.length;
  function insert(s){
    s=normalize(T,s);const k=stateKey(s);
    if(!ids.has(k)){ids.set(k,V.length);V.push({...s,live:liveMask(T,s.d),terminal:s.d===T.full});}
    return ids.get(k);
  }
  const start=insert({d:0,phase:0,k:Array(T.meas.length).fill(-1),p:Array(T.meas.length).fill(-1)});
  let actionCount=0,outcomes=0,parallelActions=0,delayedWait=0,maxBatch=0;
  for(let u=0;u<V.length;u++){
    const s=V[u],row=[];actions.push(row);
    if(s.terminal){ok(s.live===9&&s.p.every(x=>x<0)&&s.k.every(x=>x>=0),"terminal control");continue;}
    const pending=s.p.some(x=>x>=0);
    function add(batch,wait,phase){
      let d=s.d,used=0,newM=[],charge=[wait+1,wait*pop(s.live),0,0,0];
      for(const a of batch){
        ok(!(used&a.mask)&&!(d&a.bit)&&(s.d&a.deps)===a.deps&&allowed(a,phase,S),"admissible batch");
        used|=a.mask;d|=a.bit;
        if(a.cond>=0)ok(s.k[a.cond]===1,"report-gated correction");
        if(a.type==="M"){newM.push(a.outcome);charge[4]++;}
        else if(a.type==="CX")charge[2]++;
        else if(["H","X","Z"].includes(a.type))charge[3]++;
        if(a.type!=="A")ok((s.live&a.mask)===a.mask,"pre-live");
      }
      charge[1]+=pop(s.live|liveMask(T,d));
      const p=s.p.map(x=>x<0?-1:x-1),k=s.k.slice();
      for(const i of newM){ok(p[i]===-1&&k[i]===-1,"new measurement");p[i]=D;}
      const due=p.flatMap((x,i)=>x===0?[i]:[]);
      const vs=[];
      for(let b=0;b<2**due.length;b++){
        const np=p.slice(),nk=k.slice();
        due.forEach((i,j)=>{np[i]=-1;nk[i]=(b>>j)&1;});
        const v=insert({d,phase:(phase+1)%P,k:nk,p:np});
        ok(progress(V[v],D)>progress(s,D),"strict DAG progress");
        vs.push(v);
      }
      const a={tasks:batch.map(a=>a.label),wait,vs,c:charge};
      row.push(a);actionCount++;outcomes+=vs.length;
      if(batch.length>1)parallelActions++;
      if(!batch.length)delayedWait++;
      maxBatch=Math.max(maxBatch,batch.length);
    }
    // No report pending: fold at most P-1 idle slots into the next nonempty batch.
    // With a pending report, keep individual slots to preserve information timing.
    const waits=pending?1:P;
    for(let w=0;w<waits;w++){
      const phase=(s.phase+w)%P;
      const ready=T.tasks.filter(a=>!(s.d&a.bit)&&(s.d&a.deps)===a.deps&&(a.cond<0||s.k[a.cond]===1)&&allowed(a,phase,S));
      for(const b of batches(ready,parallel))add(b,w,phase);
      if(pending)add([],0,phase);
    }
    ok(row.length>0,"deadlock");
  }
  const order=Array.from({length:V.length},(_,i)=>i).sort((a,b)=>progress(V[b],D)-progress(V[a],D)||a-b);
  return {T,S,D,parallel,V,actions,order,start,stats:{states:V.length,actions:actionCount,outcome_edges:outcomes,parallel_actions:parallelActions,report_wait_actions:delayedWait,max_batch:maxBatch}};
}

function charge(a,t){return a.c.reduce((s,x,i)=>s+x*t[i],0);}

function agg(values,vs,mode){
  if(mode==="robust")return Math.max(...vs.map(v=>values[v]));
  if(mode==="optimistic")return Math.min(...vs.map(v=>values[v]));
  const n=vs.reduce((s,v)=>s+values[v],0);ok(n%vs.length===0,"exact dyadic scaling");return n/vs.length;
}

function solve(g,t,mode){
  const scale=mode==="expected"?4:1,values=Array(g.V.length).fill(0),policy=Array(g.V.length).fill(-1);let checks=0;
  for(const u of g.order){
    if(g.V[u].terminal)continue;
    let best=Infinity,b=-1;
    for(let i=0;i<g.actions[u].length;i++){
      const a=g.actions[u][i],q=scale*charge(a,t)+agg(values,a.vs,mode);
      if(q<best){best=q;b=i;}
    }
    ok(Number.isSafeInteger(best)&&b>=0,"finite solution");values[u]=best;policy[u]=b;
  }
  for(let u=0;u<g.V.length;u++){
    if(g.V[u].terminal){ok(values[u]===0,"terminal value");continue;}
    for(let i=0;i<g.actions[u].length;i++){
      const a=g.actions[u][i],q=scale*charge(a,t)+agg(values,a.vs,mode);
      ok(values[u]<=q&&(policy[u]!==i||values[u]===q),"Bellman certificate");checks++;
    }
  }
  return {root:values[g.start]/scale,values,policy,scale,checks};
}

function evaluate(g,t,res,mode){
  const memo=new Map();
  function rec(u){
    if(memo.has(u))return memo.get(u);
    if(g.V[u].terminal){const x={min:0,max:0,mean4:0,minSlots:0,maxSlots:0,meanSlots4:0};memo.set(u,x);return x;}
    const a=g.actions[u][res.policy[u]],rows=a.vs.map(rec),c=charge(a,t),s=a.c[0];
    const z={min:c+Math.min(...rows.map(x=>x.min)),max:c+Math.max(...rows.map(x=>x.max)),mean4:4*c+rows.reduce((v,x)=>v+x.mean4,0)/rows.length,
      minSlots:s+Math.min(...rows.map(x=>x.minSlots)),maxSlots:s+Math.max(...rows.map(x=>x.maxSlots)),meanSlots4:4*s+rows.reduce((v,x)=>v+x.meanSlots4,0)/rows.length};
    ok(Number.isInteger(z.mean4)&&Number.isInteger(z.meanSlots4),"exact policy mean");memo.set(u,z);return z;
  }
  const root=rec(g.start);
  ok((mode==="robust"?root.max:mode==="optimistic"?root.min:root.mean4/4)===res.root,"independent policy evaluation");
  const branches=[];
  function trace(u,prob,resource,path){
    if(g.V[u].terminal){branches.push({probability:prob,resources:resource,charge:resource.reduce((s,x,i)=>s+x*t[i],0),outcomes:g.V[u].k,path});return;}
    const a=g.actions[u][res.policy[u]];
    for(const v of a.vs)trace(v,prob/a.vs.length,resource.map((x,i)=>x+a.c[i]),[...path,{phase:g.V[u].phase,live:g.V[u].live,known:g.V[u].k,wait:a.wait,tasks:a.tasks,revealed:g.V[v].k}]);
  }
  trace(g.start,1,[0,0,0,0,0],[]);
  ok(branches.length===2**g.T.meas.length&&branches.reduce((s,b)=>s+b.probability,0)===1,"complete policy branch tree");
  return {...root,mean:root.mean4/4,meanSlots:root.meanSlots4/4,policy_states:memo.size,branches};
}

function deadline(g,H){
  // Maximum success probability within H slots; exact quarters (<=2 fair reports).
  const dp=Array.from({length:H+1},()=>new Uint8Array(g.V.length));
  let checks=0;
  for(let h=0;h<=H;h++)for(const u of g.order){
    if(g.V[u].terminal){dp[h][u]=4;continue;}
    let best=0;
    for(const a of g.actions[u])if(a.c[0]<=h){
      const x=a.vs.reduce((s,v)=>s+dp[h-a.c[0]][v],0);
      ok(x%a.vs.length===0,"deadline dyadic");best=Math.max(best,x/a.vs.length);checks++;
    }
    dp[h][u]=best;
  }
  return {curve:dp.map(x=>x[g.start]/4),checks};
}

function audit(){
  const names=["unitary","hybrid_left","hybrid_right","swap"],templates=names.map(makeTemplate),quantum=templates.map(verifyTemplate);
  const staticS={name:"static",links:[["01","12","23"]],measureAt:[0]};
  const window={name:"alternating",links:[["01","23"],["12"]],measureAt:[1]};
  const configs=[
    {S:staticS,D:0,parallel:false},{S:staticS,D:0,parallel:true},
    {S:staticS,D:2,parallel:true},{S:staticS,D:4,parallel:true},
    {S:window,D:0,parallel:true},{S:window,D:2,parallel:true},{S:window,D:4,parallel:true}
  ];
  const rows=[];
  for(const {S,D,parallel} of configs){
    const r={schedule:S.name,delay:D,parallel,templates:[]};
    for(const T of templates){
      const g=build(T,S,D,parallel),t=[1,1,0,1,0],sol={};
      for(const mode of ["robust","expected","optimistic"]){
        const x=solve(g,t,mode),w=evaluate(g,t,x,mode);
        sol[mode]={base:x.root,checks:x.checks,policy:w};
      }
      ok(sol.optimistic.base<=sol.expected.base&&sol.expected.base<=sol.robust.base,"risk ordering");
      const time=solve(g,[1,0,0,0,0],"robust"),d=deadline(g,time.root);
      ok(d.curve[time.root]===1&&(time.root===0||d.curve[time.root-1]<1),"deadline vs robust minimum");
      r.templates.push({name:T.name,CNOT:T.cx,graph:g.stats,base:sol,min_robust_slots:time.root,deadline:d});
    }
    rows.push(r);
  }
  return {status:"CBS05_REFERENCE_PASS",scope:"four fixed four-qubit nearest-neighbor templates; complete schedule DAG, not full Clifford graph",tariff_order:["slots","live_slots","CNOT","local","measurement"],base_tariff:[1,1,0,1,0],quantum,rows};
}

if(typeof module!=="undefined"&&require.main===module){
 if((process.argv[2]||"audit")!=="audit")throw Error("unknown command");
 console.log(JSON.stringify(audit(),null,2));
}
if(typeof module!=="undefined")module.exports={makeTemplate,verifyTemplate,build,solve,evaluate,deadline,audit};
