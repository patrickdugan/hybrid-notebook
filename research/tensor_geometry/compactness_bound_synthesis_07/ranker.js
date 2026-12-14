"use strict";
// CBS-07: CPU linear split ranker, supervised by finite one-step lookahead.
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function mean(a,vs){return vs.reduce((s,v)=>s+a[v],0)/vs.length;}

function teacher(g,t,groups,Q,P,c){
  const n=g.V.length,next=P.slice(),ids=new Map(),members=groups[c].members;
  for(const u of members){if(!ids.has(Q[u]))ids.set(Q[u],ids.size===0?c:groups.length+ids.size-1);next[u]=ids.get(Q[u]);}
  const bins=Array.from({length:groups.length+ids.size-1},()=>[]);
  for(let u=0;u<n;u++)bins[next[u]].push(u);
  const rank=Array(n).fill(0),L=Array(n).fill(0),U=Array(n).fill(0),pi=Array(n).fill(-1);
  for(const u of g.order)for(const a of g.actions[u])for(const v of a.vs)rank[u]=Math.max(rank[u],rank[v]+1);
  const order=bins.map((a,i)=>i).sort((a,b)=>rank[bins[a][0]]-rank[bins[b][0]]||a-b);
  const price=a=>4*a.c.reduce((s,x,i)=>s+x*t[i],0);
  let checks=0;
  for(const i of order){
    const b=bins[i];if(g.V[b[0]].terminal)continue;
    let z=Infinity;
    for(const u of b){
      let v=Infinity,j=-1;
      for(let k=0;k<g.actions[u].length;k++){
        const a=g.actions[u][k],x=price(a)+mean(L,a.vs);checks++;
        if(x<v){v=x;j=k;}
      }
      pi[u]=j;z=Math.min(z,v);
    }
    for(const u of b)L[u]=z;
  }
  for(const u of g.order)if(!g.V[u].terminal){
    const a=g.actions[u][pi[u]];U[u]=price(a)+mean(U,a.vs);
  }
  return {gap:U[g.start]-L[g.start],checks};
}

function fit(samples){
  // Frozen one-step teacher and pairwise logistic ranking. No dev/test tuning.
  const n=samples[0].diff.length,sd=Array(n).fill(0);
  for(const x of samples)for(let j=0;j<n;j++)sd[j]+=x.diff[j]**2;
  for(let j=0;j<n;j++)sd[j]=Math.max(0.1,Math.sqrt(sd[j]/samples.length));
  let w=Array(n).fill(0);
  for(let ep=0;ep<300;ep++){
    const grad=w.map(x=>0.01*x);
    for(const x of samples){
      let dot=0;for(let j=0;j<n;j++)dot+=w[j]*x.diff[j]/sd[j];
      const z=1/(1+Math.exp(Math.max(-40,Math.min(40,dot))));
      for(let j=0;j<n;j++)grad[j]-=z*x.diff[j]/sd[j]/samples.length;
    }
    for(let j=0;j<n;j++)w[j]-=0.2*grad[j];
  }
  const model=w.map((x,j)=>Math.round(x/sd[j]*1e9)/1e9);
  return {model,train_pair_accuracy:samples.filter(x=>x.diff.reduce((a,v,j)=>a+v*model[j],0)>0).length/samples.length};
}

function audit(parent,prev,inc,receipt){
  const gen=prev.generate(),items=[...parent.curriculum().map(x=>({...x,T:parent.makeTemplate(x.name)})),...receipt.fresh.map(x=>({id:x.id,split:"fresh",T:gen.templates.find(t=>t.name===x.template),S:x.schedule,D:x.delay,parallel:x.parallel,tariff:x.tariff}))];
  const pairs=[];let contexts=0,nontrivial=0,teacherChecks=0,teacherCandidates=0;
  for(const x of items.filter(x=>x.split==="train")){
    const g=parent.build(x.T,x.S,x.D,x.parallel),t=x.tariff;
    const r=inc.incremental(g,t,{onRound:(cs,_,groups,Q,L,P)=>{
      if(cs.length<2)return;contexts++;
      const a=cs.map(x=>{const z=teacher(g,t,groups,Q,P,x.c);teacherChecks+=z.checks;teacherCandidates++;return {...x,gap:z.gap};});
      a.sort((x,y)=>x.gap-y.gap||x.min-y.min);
      if(a[0].gap<a[a.length-1].gap)nontrivial++;
      for(let i=1;i<a.length;i++)if(a[i].gap>a[0].gap)pairs.push({diff:a[0].f.map((v,j)=>v-a[i].f[j])});
    }});
    ok(parent.verifyProposal(g,t,"expected",{lower:r.lower,policy:r.policy}),"training trace");
  }
  ok(pairs.length>0,"training pair signal");
  const trained=fit(pairs),rows=[];
  for(const x of items){
    const g=parent.build(x.T,x.S,x.D,x.parallel),t=x.tariff,arms={};
    for(const mode of ["occupancy","first","ratio","learned"]){
      const r=inc.incremental(g,t,{strategy:mode,model:trained.model});
      ok(r.lower&&parent.verifyProposal(g,t,"expected",{lower:r.lower,policy:r.policy}),"verified policy arm");
      arms[mode]={root:r.root,rounds:r.trace.length,classes:r.classes,scores:r.work.scores,reverse:r.work.reverse_visits,member_reads:r.work.class_member_reads,occupancy:r.work.occupancy_states};
    }
    ok(Object.values(arms).every(a=>a.root===arms.occupancy.root),"arms agree");
    rows.push({id:x.id,split:x.split,states:g.V.length,actions:g.stats.actions,arms});
  }
  return {status:"CBS07_RANKER_PILOT",training:{contexts,nontrivial,teacherCandidates,teacherChecks,pairs:pairs.length,...trained},rows,scope:"Public structural transfer, 16 train tasks only; no hidden holdout, no transformer or adapter training."};
}

if(typeof module!=="undefined"&&require.main===module){
 const parent=require("../compactness_bound_synthesis_05/gym.js"),prev=require("../compactness_bound_synthesis_06/gym.js"),inc=require("./incremental.js"),receipt=require("../compactness_bound_synthesis_06/receipt.json");
 console.log(JSON.stringify(audit(parent,prev,inc,receipt)));
}
if(typeof module!=="undefined")module.exports={teacher,fit,audit};
