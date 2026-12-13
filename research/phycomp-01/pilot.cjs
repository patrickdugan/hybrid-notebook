"use strict";
function pilot(){
  const rounded=x=>Number(x.toFixed(9));
  const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
  const checks={normalization:0,detailed_balance:0,stochastic_rows:0,stationarity:0,propagation_mass:0,tv_contraction:0,budget:0,split:0};
  const audit=(kind,b)=>{if(!b)throw Error(kind);checks[kind]++};
  function rng(seed){let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
  const bit=(s,i)=>(s>>>i)&1;
  function fixture(n,seed,family){
    const r=rng(seed), gauge=Array.from({length:n},()=>r()<.5?-1:1), h=gauge.map(g=>g*(r()-.5)*.18);
    const edges=[], seen=new Set(); 
    function edge(i,j,mag,sign){const key=Math.min(i,j)+":"+Math.max(i,j);if(i===j||seen.has(key))return;seen.add(key);edges.push([i,j,mag*sign]);}
    for(let i=0;i<n;i++){let j=(i+1)%n,weak=(i===n/2-1||i===n-1);
      if(family==="glass")edge(i,j,.45+2.4*r(),r()<.5?-1:1);
      else edge(i,j,weak?.2+.5*r():1.6+1.3*r(),gauge[i]*gauge[j]);}
    if(family==="chord"||family==="glass")for(let i=0;i<n;i++){
      const j=(i+2)%n;
      if(family==="glass")edge(i,j,.45+2.4*r(),r()<.5?-1:1);
      else if((i<n/2)===(j<n/2))edge(i,j,.5+1.1*r(),gauge[i]*gauge[j]*(r()<.35?-1:1));
      else edge(i,j,.12+.45*r(),r()<.5?-1:1);
    }
    const beta=1+(.4*(r()-.5)), N=1<<n, E=new Float64Array(N), pi=new Float64Array(N);
    let min=Infinity;
    for(let s=0;s<N;s++){let e=0;for(let i=0;i<n;i++)e-=h[i]*(2*bit(s,i)-1);for(const [i,j,J] of edges)e-=J*(2*bit(s,i)-1)*(2*bit(s,j)-1);E[s]=e;min=Math.min(min,e);}
    let z=0;for(let s=0;s<N;s++){pi[s]=Math.exp(-beta*(E[s]-min));z+=pi[s];}for(let s=0;s<N;s++)pi[s]/=z;
    audit("normalization",Math.abs(pi.reduce((a,b)=>a+b,0)-1)<1e-12);
    // Two fixed stress starts: hidden generating gauge and its complement.
    // The sampler gets only n, edges, fields, beta, never this gauge.
    const start=gauge.reduce((s,g,i)=>s|((g>0?1:0)<<i),0);
    return {n,seed,family,edges,h,beta,N,E,pi,starts:[start,start^(N-1)]};
  }
  function blocks(f,threshold){
    const par=Array.from({length:f.n},(_,i)=>i);
    const root=i=>{while(par[i]!==i)i=par[i];return i};
    for(const [i,j,J] of f.edges)if(Math.abs(J)>=threshold){const a=root(i),b=root(j);par[a]=b;}
    const m=new Map();
    for(let i=0;i<f.n;i++){const k=root(i);m.set(k,(m.get(k)||0)|(1<<i));}
    return [...m.values()];
  }
  const pop=m=>{let c=0;while(m){m&=m-1;c++}return c};
  function shuffleBlocks(f,groups){
    const r=rng(f.seed^0x9e3779b9), ix=Array.from({length:f.n},(_,i)=>i);
    for(let i=ix.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[ix[i],ix[j]]=[ix[j],ix[i]];}
    let off=0;return groups.map(g=>{let m=0;for(let j=0;j<pop(g);j++)m|=1<<ix[off++];return m;});
  }
  function evaluate(f,kind,threshold,p,budgets){
    let groups=[],prep=0;
    if(kind==="global")groups=[f.N-1];
    if(kind==="graph"||kind==="shuffle"){groups=blocks(f,threshold);prep=f.n+f.edges.length;if(kind==="shuffle"){groups=shuffleBlocks(f,groups);prep+=f.n;}}
    if(kind==="gibbs")p=0;
    groups=groups.filter(m=>pop(m)>1);if(!groups.length)p=0;
    const moves=[];
    function add(mask,weight,heat){
      if(weight===0)return;
      const cost=2*pop(mask)+f.edges.filter(([i,j])=>bit(mask,i)!==bit(mask,j)).length;
      const a=new Float64Array(f.N);
      for(let s=0;s<f.N;s++){let de=f.beta*(f.E[s^mask]-f.E[s]);a[s]=weight*(heat?1/(1+Math.exp(de)):Math.min(1,Math.exp(-de)));}
      for(let s=0;s<f.N;s++)audit("detailed_balance",Math.abs(f.pi[s]*a[s]-f.pi[s^mask]*a[s^mask])<1e-12);
      moves.push({mask,weight,cost,a});
    }
    for(let i=0;i<f.n;i++)add(1<<i,(1-p)/f.n,true);
    for(const m of groups)add(m,p/groups.length,false);
    const cost=moves.reduce((s,m)=>s+m.cost*m.weight,0);
    const stay=new Float64Array(f.N);stay.fill(1);
    for(const m of moves)for(let s=0;s<f.N;s++)stay[s]-=m.a[s];
    for(let s=0;s<f.N;s++)audit("stochastic_rows",stay[s]>=-1e-12&&stay[s]<=1+1e-12&&Math.abs(stay[s]+moves.reduce((v,m)=>v+m.a[s],0)-1)<1e-12);
    function step(cur,next){
      for(let s=0;s<f.N;s++)next[s]=cur[s]*stay[s];
      for(const m of moves)for(let s=0;s<f.N;s++)next[s^m.mask]+=cur[s]*m.a[s];
    }
    const stat=new Float64Array(f.N);step(f.pi,stat);
    audit("stationarity",stat.reduce((sum,v,s)=>sum+Math.abs(v-f.pi[s]),0)<1e-12);
    const ks=budgets.map(b=>Math.max(0,Math.floor((b-prep)/cost+1e-12)));
    ks.forEach((k,i)=>audit("budget",prep+k*cost<=budgets[i]+1e-9));
    const byStart=[], hit=[]; 
    for(const start of f.starts){
      let cur=new Float64Array(f.N),next=new Float64Array(f.N);cur[start]=1;
      let prev=1,found=null;const results=[];
      for(let k=0;k<=Math.max(...ks);k++){
        let tv=0,mass=0;for(let s=0;s<f.N;s++){tv+=Math.abs(cur[s]-f.pi[s]);mass+=cur[s];}tv*=.5;
        audit("propagation_mass",Math.abs(mass-1)<1e-10);
        audit("tv_contraction",tv<=prev+1e-11);prev=tv;
        if(found===null&&tv<=.1)found=rounded(prep+k*cost);
        for(let i=0;i<ks.length;i++)if(ks[i]===k)results[i]=rounded(tv);
        if(k<Math.max(...ks)){step(cur,next);[cur,next]=[next,cur];}
      }
      byStart.push(results);hit.push(found);
    }
    return {kind,threshold,p,prep,mean_cost:rounded(cost),steps:ks,group_sizes:groups.map(pop),tv_by_start:byStart,tv:ks.map((_,i)=>Math.max(...byStart.map(a=>a[i]))),cost_to_tv_0_1:hit.includes(null)?null:Math.max(...hit),state_move_visits:2*f.N*moves.length*Math.max(...ks)};
  }
  const train=Array.from({length:4},(_,i)=>fixture(8,101+i,"ring"));
  const test=[...Array.from({length:4},(_,i)=>fixture(10,201+i,"ring")),...Array.from({length:4},(_,i)=>fixture(10,301+i,"chord")),...Array.from({length:4},(_,i)=>fixture(10,401+i,"glass"))];
  audit("split",new Set([...train,...test].map(f=>f.seed)).size===train.length+test.length);
  const candidates=[];
  for(const threshold of [.7,1.4,2.1])for(const p of [.15,.35,.65]){
    const runs=train.map(f=>evaluate(f,"graph",threshold,p,[256]));
    candidates.push({threshold,p,score:rounded(avg(runs.map(r=>r.tv[0]))),training_state_move_visits:runs.reduce((s,r)=>s+r.state_move_visits,0)});
  }
  const best=[...candidates].sort((a,b)=>a.score-b.score||a.threshold-b.threshold||a.p-b.p)[0];
  const budgets=[128,512];
  const arms=[["gibbs","gibbs",0,0],["global_flip","global",0,.35],["fixed_graph","graph",1.4,.35],["shuffled_graph","shuffle",best.threshold,best.p],["fitted_graph","graph",best.threshold,best.p]];
  const rows=test.map(f=>({seed:f.seed,family:f.family,n:f.n,beta:rounded(f.beta),edges:f.edges.length,starts:f.starts,arms:Object.fromEntries(arms.map(([name,k,t,p])=>[name,evaluate(f,k,t,p,budgets)]))}));
  const summary={};
  for(const family of ["ring","chord","glass"]){
    const selected=rows.filter(r=>r.family===family);
    summary[family]=Object.fromEntries(arms.map(([name])=>[name,{mean_tv:budgets.map((_,i)=>rounded(avg(selected.map(r=>r.arms[name].tv[i])))),reached_tv_0_1:selected.filter(r=>r.arms[name].cost_to_tv_0_1!==null).length}]));
  }
  const gate={};
  for(const family of ["ring","chord","glass"]){
    const s=summary[family], baseline=Math.min(...arms.filter(a=>a[0]!=="fitted_graph").map(a=>s[a[0]].mean_tv[1]));
    gate[family]={best_baseline:baseline,relative_tv_reduction:rounded(1-s.fitted_graph.mean_tv[1]/baseline),passes:s.fitted_graph.mean_tv[1]<=.8*baseline};
  }
  return {study:"PHYCOMP-01A",contract:"finite-state full-law propagation in float64; expected structural cost, two stress starts; exploratory",train_seeds:train.map(f=>f.seed),budgets,candidates,selected:best,training_state_move_visits:candidates.reduce((s,c)=>s+c.training_state_move_visits,0),rows,summary,gate,verdict:gate.ring.passes&&gate.chord.passes?"ADVANCE_EXPLORATORY":"NO_LEARNED_ADVANTAGE_GATE",checks};
}
console.log(JSON.stringify(pilot(),null,2));
