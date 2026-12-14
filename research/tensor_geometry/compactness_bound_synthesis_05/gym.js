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

function build(T,S,D,parallel,micro=false){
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
        ok(micro&&!batch.length&&!pending||progress(V[v],D)>progress(s,D),"strict DAG progress");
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
    const waits=pending||micro?1:P;
    for(let w=0;w<waits;w++){
      const phase=(s.phase+w)%P;
      const ready=T.tasks.filter(a=>!(s.d&a.bit)&&(s.d&a.deps)===a.deps&&(a.cond<0||s.k[a.cond]===1)&&allowed(a,phase,S));
      for(const b of batches(ready,parallel))add(b,w,phase);
      if(pending||micro)add([],0,phase);
    }
    ok(row.length>0,"deadlock");
  }
  const order=Array.from({length:V.length},(_,i)=>i).sort((a,b)=>progress(V[b],D)-progress(V[a],D)||a-b);
  return {T,S,D,parallel,micro,V,actions,order,start,stats:{states:V.length,actions:actionCount,outcome_edges:outcomes,parallel_actions:parallelActions,report_wait_actions:delayedWait,max_batch:maxBatch}};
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


function microCosts(g,t,H,mode){
  const scale=mode==="expected"?4:1;
  let v=g.V.map(s=>s.terminal?0:Infinity),checks=0;
  for(let h=1;h<=H;h++){
    const p=v;v=g.V.map((s,u)=>{
      if(s.terminal)return 0;
      let b=Infinity;
      for(const a of g.actions[u]){
        ok(a.c[0]===1,"micro slot");
        const x=a.vs.map(i=>p[i]);
        const y=mode==="robust"?Math.max(...x):mode==="optimistic"?Math.min(...x):x.reduce((a,b)=>a+b,0)/x.length;
        b=Math.min(b,scale*charge(a,t)+y);checks++;
      }
      return b;
    });
  }
  return {root:v[g.start]/scale,checks};
}
function clippingAudit(g,t,res,mode){
  const B=res.values[g.start],L=res.values.map(x=>Math.min(x,B)),scale=res.scale;
  let violations=0,witness=null,checks=0;
  for(let u=0;u<g.V.length;u++)for(const a of g.actions[u]){
    const vs=a.vs.map(v=>L[v]),n=vs.length,c=scale*charge(a,t);
    const left=mode==="expected"?n*(L[u]-c):L[u]-c;
    const right=mode==="expected"?vs.reduce((s,x)=>s+x,0):mode==="robust"?Math.max(...vs):Math.min(...vs);
    if(left>right){
      violations++;
      if(!witness)witness={state:u,action:a.tasks,wait:a.wait,scaled_source:res.values[u],scaled_children:a.vs.map(v=>res.values[v]),scaled_price:c,clip:B,clipped_source:L[u],clipped_children:vs};
    }
    checks++;
  }
  if(mode!=="expected")ok(violations===0,"min/max clipping");
  // Full expected values, grouped by equality, preserve every local inequality
  // only when the successor multiplicities/probabilities are retained.
  const vals=[...new Set(res.values)],P=res.values.map(x=>vals.indexOf(x)),seen=new Map();
  for(let u=0;u<g.V.length;u++)for(const a of g.actions[u]){
    const v=a.vs.map(x=>P[x]).sort((a,b)=>a-b),k=P[u]+"|"+v.join(","),c=charge(a,t)*scale;
    if(!seen.has(k)||c<seen.get(k).c)seen.set(k,{u:P[u],v,c});
  }
  for(const a of seen.values()){
    const vs=a.v.map(i=>vals[i]),n=vs.length;
    const left=mode==="expected"?n*(vals[a.u]-a.c):vals[a.u]-a.c;
    const right=mode==="expected"?vs.reduce((s,x)=>s+x,0):mode==="robust"?Math.max(...vs):Math.min(...vs);
    ok(left<=right,"grouped probabilistic lower certificate");
  }
  return {clipping_violations:violations,witness,checks,full_value_classes:vals.length,clipped_classes:new Set(L).size,grouped_actions:seen.size};
}
function gcd(a,b){while(b){const t=a%b;a=b;b=t;}return Math.abs(a)||1;}
function rational(n,d){const g=gcd(n,d);return {num:n/g,den:d/g};}
function hull(ts,mode){
  // Multiply intercepts by 4. Compare intersections exactly.
  const lines=ts.map(t=>({name:t.name,k:t.CNOT,b:4*t.base[mode].base}));
  const atZero=lines.slice().sort((a,b)=>a.b-b.b||a.k-b.k||a.name.localeCompare(b.name))[0];
  let x=atZero,start={num:0,den:1};const segments=[];
  for(;;){
    let best=null,next=null;
    for(const y of lines)if(y.k<x.k){
      const z=rational(y.b-x.b,4*(x.k-y.k));
      if(z.num*start.den<start.num*z.den)throw Error("hull below");
      if(!best||z.num*best.den<best.num*z.den||z.num*best.den===best.num*z.den&&y.k<next.k){best=z;next=y;}
    }
    const value=(line,r)=>line.b*r.den+4*line.k*r.num;
    ok(lines.every(l=>value(x,start)<=value(l,start)),"left endpoint lower");
    if(best)ok(lines.every(l=>value(x,best)<=value(l,best)),"right endpoint lower");
    else ok(lines.every(l=>l.k>=x.k),"last slope lower");
    segments.push({template:x.name,CNOT:x.k,base:x.b/4,from:start,to:best});
    if(!best)break;
    start=best;x=next;
  }
  return segments.filter(s=>!s.to||s.from.num*s.to.den!==s.to.num*s.from.den);
}
function verifyProposal(g,t,mode,cert){
  if(!cert||!Array.isArray(cert.lower)||!Array.isArray(cert.policy)||cert.lower.length!==g.V.length||cert.policy.length!==g.V.length)return false;
  const L=cert.lower,scale=mode==="expected"?4:1;
  if(!L.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000))return false;
  const U=Array(g.V.length).fill(0);
  for(const u of g.order){
    if(g.V[u].terminal){if(L[u]!==0||cert.policy[u]!==-1)return false;continue;}
    for(const a of g.actions[u]){
      const vs=a.vs.map(v=>L[v]),c=scale*charge(a,t);
      if(mode==="expected"?vs.length*(L[u]-c)>vs.reduce((s,x)=>s+x,0):L[u]>c+(mode==="robust"?Math.max(...vs):Math.min(...vs)))return false;
    }
    const a=g.actions[u][cert.policy[u]];
    if(!Number.isInteger(cert.policy[u])||!a)return false;
    U[u]=scale*charge(a,t)+agg(U,a.vs,mode);
  }
  return L[g.start]===U[g.start];
}
function curriculum(){
  const out=[],names=["unitary","hybrid_left","hybrid_right","swap"],links=["01","12","23"];
  for(const [split,count,seed] of [["train",16,0x43533511],["dev",8,0x43533522],["test",8,0x43533533]]){
    let st=seed;function rnd(m){st^=st<<13;st^=st>>>17;st^=st<<5;return(st>>>0)%m;}
    for(let i=0;i<count;i++){
      const P=split==="train"?1+rnd(2):split==="dev"?3:4;
      const l=Array.from({length:P},()=>[]);
      for(const link of links){const p=rnd(P);l[p].push(link);for(let j=0;j<P;j++)if(j!==p&&rnd(3)===0)l[j].push(link);}
      l.forEach(x=>x.sort());
      const measureAt=[rnd(P)];for(let j=0;j<P;j++)if(!measureAt.includes(j)&&rnd(3)===0)measureAt.push(j);
      measureAt.sort((a,b)=>a-b);
      const D=split==="train"?rnd(3):split==="dev"?3+rnd(2):5+rnd(4);
      const name=names[i%names.length],S={name:split+"-"+i,links:l,measureAt},parallel=!!rnd(2);
      const tariff=[1+rnd(3),rnd(4),rnd(36),rnd(4),rnd(4)],mode=Math.floor(i/4)%2===0?"expected":"robust";
      const item={id:split+"-"+String(i).padStart(2,"0"),split,name,S,D,parallel,tariff,mode};
      out.push(item);
    }
  }
  return out;
}
function taskGraph(item){return build(makeTemplate(item.name),item.S,item.D,item.parallel);}
function dataset(){
  return curriculum().map(item=>{
    const g=taskGraph(item),x=solve(g,item.tariff,item.mode);
    const z={...item,states:g.V.length,actions:g.stats.actions};
    if(item.split==="train")z.certificate={lower:x.values,policy:x.policy,scale:x.scale};
    return z;
  });
}
function curriculumAudit(){
  const counts={train:0,dev:0,test:0},keys=new Set();let states=0,actions=0,checks=0,rejections=0;
  for(const x of curriculum()){
    const key=JSON.stringify([x.name,x.S.links,x.S.measureAt,x.D,x.parallel,x.tariff,x.mode]);
    ok(!keys.has(key),"duplicate curriculum task");keys.add(key);counts[x.split]++;
    const g=taskGraph(x),r=solve(g,x.tariff,x.mode),c={lower:r.values,policy:r.policy};
    ok(verifyProposal(g,x.tariff,x.mode,c),"reference proposal");
    const wrong={lower:r.values.slice(),policy:r.policy};wrong.lower[g.start]++;
    ok(!verifyProposal(g,x.tariff,x.mode,wrong),"forged lower");
    const bad={lower:r.values,policy:r.policy.slice()};bad.policy[g.start]=-1;
    ok(!verifyProposal(g,x.tariff,x.mode,bad),"forged action");
    rejections+=2;states+=g.V.length;actions+=g.stats.actions;checks+=r.checks;
  }
  return {counts,states,actions,certificate_checks:checks,forged_rejections:rejections,holdout:"public deterministic generator; disjoint phase-count and report-delay ranges; no secret evaluation"};
}


function stochasticControls(){
  const T={meas:[0]},V=[{terminal:false},{terminal:false},{terminal:true}],actions=[
    [{tasks:["fair report"],wait:0,vs:[1,2],c:[1,0,0,0,0]}],
    [{tasks:["costly continuation"],wait:0,vs:[2],c:[8,0,0,0,0]}],
    []
  ];
  const g={T,V,actions,order:[2,1,0],start:0},t=[1,0,0,0,0],e=solve(g,t,"expected"),r=solve(g,t,"robust");
  const a=clippingAudit(g,t,e,"expected"),b=clippingAudit(g,t,r,"robust");
  ok(e.root===5&&r.root===9&&a.clipping_violations===1&&b.clipping_violations===0,"expected clipping counterexample");
  // Four equally probable outcomes, three in one class and one in another.
  // Dropping duplicate successor classes changes a conditional probability.
  const four=[8,8,8,0],exact=1+four.reduce((s,x)=>s+x,0)/4,unique=[...new Set(four)],wrong=1+unique.reduce((s,x)=>s+x,0)/unique.length;
  ok(exact===7&&wrong===5,"probability multiplicity control");
  return {root_clipping:{expected:e.root,robust:r.root,violation:a.witness},multiplicity:{true_expected:exact,deduplicated_wrong:wrong,outcome_values:four}};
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
      const g=build(T,S,D,parallel),micro=build(T,S,D,parallel,true),t=[1,1,0,1,0],sol={};
      for(const mode of ["robust","expected","optimistic"]){
        const x=solve(g,t,mode),w=evaluate(g,t,x,mode);
        const m=microCosts(micro,t,w.maxSlots,mode);ok(m.root===x.root,"micro cost cross-check");
        sol[mode]={base:x.root,checks:x.checks,policy:w,micro:m,compression:clippingAudit(g,t,x,mode)};
      }
      ok(sol.optimistic.base<=sol.expected.base&&sol.expected.base<=sol.robust.base,"risk ordering");
      const time=solve(g,[1,0,0,0,0],"robust"),d=deadline(g,time.root);
      ok(d.curve[time.root]===1&&(time.root===0||d.curve[time.root-1]<1),"deadline vs robust minimum");
      const dm=deadline(micro,time.root);ok(JSON.stringify(dm.curve)===JSON.stringify(d.curve),"micro deadline cross-check");
      r.templates.push({name:T.name,CNOT:T.cx,graph:g.stats,micro_graph:micro.stats,base:sol,min_robust_slots:time.root,deadline:d,micro_deadline_checks:dm.checks});
    }
    r.frontier=Object.fromEntries(["robust","expected","optimistic"].map(mode=>[mode,hull(r.templates,mode)]));rows.push(r);
  }
  return {status:"CBS05_REFERENCE_PASS",scope:"four fixed four-qubit nearest-neighbor templates; complete schedule DAG, not full Clifford graph",tariff_order:["slots","live_slots","CNOT","local","measurement"],base_tariff:[1,1,0,1,0],quantum,rows,stochastic_controls:stochasticControls(),curriculum:curriculumAudit()};
}


if(typeof module!=="undefined"&&require.main===module){
 const cmd=process.argv[2]||"audit";
 if(cmd==="audit")console.log(JSON.stringify(audit()));
 else if(cmd==="dataset")console.log(JSON.stringify(dataset()));
 else if(cmd==="graph"||cmd==="verify"){
  const fs=require("node:fs"),x=cmd==="graph"?{id:process.argv[3]}:JSON.parse(fs.readFileSync(0,"utf8"));
  const item=curriculum().find(t=>t.id===x.id);ok(item,"unknown task");
  const g=taskGraph(item);
  if(cmd==="graph")console.log(JSON.stringify({item,start:g.start,states:g.V,actions:g.actions}));
  else {const pass=verifyProposal(g,item.tariff,item.mode,x.certificate);console.log(JSON.stringify({pass}));if(!pass)process.exitCode=1;}
 }else throw Error("unknown command");
}
if(typeof module!=="undefined")module.exports={makeTemplate,verifyTemplate,build,solve,evaluate,deadline,verifyProposal,curriculum,dataset,audit};
