"use strict";
// CBS-08: cyclic probability-aware CEGAR, explicit properness and warm exact inverse updates.
function main(core,parent){
  const {ok,R,add,sub,mul,div,cmp,fmt,sum,validate,actionRow,avalue,supportSeed,chosenSupport,meter,buildCache,migrate,appendClone,values,fullAudit,optimize,ops}=core;
  function quotient(g,P,k){
    const maps=Array.from({length:k},()=>new Map());
    for(let u=0;u<g.n-1;u++)for(const a of g.actions[u]){
      const w=new Map();
      for(const [v,p] of a.out){const j=v===g.n-1?k:P[v];w.set(j,(w.get(j)||0)+p);}
      const out=[...w].sort((a,b)=>a[0]-b[0]),key=out.map(([v,p])=>v+":"+fmt(R(p,a.d))).join(",");
      const m=maps[P[u]],old=m.get(key);if(!old||a.c<old.c)m.set(key,{c:a.c,d:a.d,out});
    }
    return {n:k+1,start:P[g.start],actions:[...maps.map(m=>[...m.values()]),[]]};
  }
  function choose(g,L){
    const Q=[],ties=[];
    for(let u=0;u<g.n-1;u++){
      let best=null,a=[];
      for(let j=0;j<g.actions[u].length;j++){
        const x=avalue(g,g.actions[u][j],L),c=best===null?-1:cmp(x,best);
        if(c<0){best=x;a=[j];}else if(c===0)a.push(j);
      }
      ok(cmp(best,L[u])>=0,"lower lift");
      Q.push(best);ties.push(a);
    }
    return {Q:[...Q,R(0)],ties};
  }
  function cegar(g,{tie="support",maxRounds=1000,sparse=false}={}){
    validate(g);const concreteSeed=supportSeed(g);
    if(!concreteSeed.proper)return {status:"NO_ALL_STATE_PROPER_SEED",bad:concreteSeed.bad};
    const P=Array(g.n-1).fill(0);let k=1,qcache=null,ccache=null,previous=null;
    const work=meter(sparse),full=meter(sparse),concreteWork=meter(sparse),concreteFull=meter(sparse),trace=[];
    let localScores=0,abstractScores=0;
    for(let i=0;i<maxRounds;i++){
      const qg=quotient(g,P,k),a=optimize(qg,qcache,work,full);qcache=a.cache;
      abstractScores+=a.trace.length*qg.actions.reduce((s,r)=>s+r.length,0);
      const L=[...P.map(c=>a.U[c]),R(0)],root=L[g.start];
      if(previous)ok(L.every((x,u)=>cmp(x,previous[u])>=0),"monotonic lift");
      previous=L;
      const {Q,ties}=choose(g,L);localScores+=g.actions.reduce((s,r)=>s+r.length,0);
      const naive=[...ties.map(x=>x[0]),-1],naiveSupport=chosenSupport(g,naive),greedySupport=supportSeed(g,ties);
      const pi=tie==="naive"?naive:greedySupport.pi;
      const s=tie==="naive"?naiveSupport:greedySupport;
      const rec={classes:k+1,abstract_actions:qg.actions.reduce((s,r)=>s+r.length,0),lower:fmt(root),abstract_policy_rounds:a.trace.length,naive_proper:naiveSupport.proper,greedy_union_proper:greedySupport.proper};
      trace.push(rec);
      // Exact class equation. A positive residual at any representative gives
      // a strict split because another representative attains the minimum.
      for(let c=0;c<k;c++){
        const group=P.flatMap((v,u)=>v===c?[Q[u]]:[]);
        ok(group.length>0&&cmp(group.reduce((x,y)=>cmp(x,y)<=0?x:y),a.U[c])===0,"class minimum");
      }
      let c=-1;
      if(!s.proper){
        const bad=s.bad.slice().sort((u,v)=>cmp(L[u],L[v])||u-v),u=bad[0],a0=g.actions[u][ties[u][0]];
        ok(a0.out.every(([v])=>bad.includes(v))&&cmp(Q[u],add(L[u],R(1)))>=0,"closed-set residual");
        c=P[u];rec.kind="TRAP";rec.trap={states:bad,minimum:u,residual:fmt(sub(Q[u],L[u]))};
      }else{
        if(!ccache)ccache=buildCache(g,pi,concreteWork);
        else migrate(ccache,g,pi,s.order,concreteWork);
        fullAudit(ccache,concreteFull);
        const v=values(ccache,g.start),delta=Q.map((x,u)=>sub(x,L[u]));
        const weights=Array.from({length:k},()=>R(0));
        for(let u=0;u<P.length;u++)weights[P[u]]=add(weights[P[u]],mul(v.d[u],delta[u]));
        const gap=sub(v.U[g.start],root);
        ok(cmp(gap,sum(weights))===0&&cmp(gap,R(0))>=0,"exact occupancy gap");
        rec.kind="PROPER";rec.upper=fmt(v.U[g.start]);rec.gap=fmt(gap);rec.steps=fmt(v.W[g.start]);
        if(cmp(gap,R(0))===0){
          const cert={policy:pi.slice(),lower:L.map(fmt),upper:v.U.map(fmt),steps:v.W.map(fmt)};
          ok(parent.verify(g,cert),"independent proper policy certificate");
          return {status:"CERTIFIED",root:fmt(root),classes:k+1,trace,cert,work,full,concreteWork,concreteFull,localScores,abstractScores};
        }
        for(let j=0;j<k;j++)if(c<0||cmp(weights[j],weights[c])>0)c=j;
        ok(c>=0&&cmp(weights[c],R(0))>0,"positive weighted residual");
        rec.weighted_residual=fmt(weights[c]);
      }
      const members=P.flatMap((v,u)=>v===c?[u]:[]),bins=new Map();
      for(const u of members){const key=fmt(Q[u]);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(u);}
      ok(bins.size>=2,"strict split");
      const added=[];let first=true;
      for(const [label,group] of bins){
        const id=first?c:k++;
        if(!first){appendClone(qcache,c,work);added.push(id);}first=false;
        for(const u of group)P[u]=id;
      }
      rec.split={class:c,members,children:bins.size,values:[...bins.keys()],new_ids:added};
      ok(k<=g.n-1,"partition bound");
    }
    return {status:"UNKNOWN",trace,work,full,concreteWork,concreteFull};
  }
  function fixture(){
    const trap={id:"trap",n:3,start:0,actions:[
      [{c:1,d:1,out:[[0,1]]},{c:4,d:1,out:[[1,1]]}],
      [{c:1,d:1,out:[[2,1]]}],[]]};
    const tie={id:"tie",n:3,start:1,actions:[
      [{c:1,d:1,out:[[0,1]]},{c:2,d:1,out:[[2,1]]}],
      [{c:1,d:1,out:[[2,1]]}],[]]};
    const impossible={id:"bad-seed",n:3,start:0,actions:[
      [{c:1,d:1,out:[[2,1]]}],[{c:1,d:1,out:[[1,1]]}],[]]};
    const retry={id:"slow-retry",n:3,start:0,actions:[
      [{c:1,d:1024,out:[[0,1023],[1,1]]}],
      [{c:1,d:7,out:[[0,1],[2,6]]}],[]]};
    const a=cegar(trap),b=cegar(tie),c=cegar(tie,{tie:"naive"}),d=cegar(impossible),e=cegar(retry);
    ok(a.root==="5"&&a.trace[0].kind==="TRAP","forced trap");
    ok(b.root==="1"&&b.classes===2&&b.trace[0].greedy_union_proper&&!b.trace[0].naive_proper,"proper tie");
    ok(c.root==="1"&&c.classes===3&&c.trace[0].kind==="TRAP","naive tie");
    ok(d.status==="NO_ALL_STATE_PROPER_SEED","unsupported");
    ok(e.root==="7175/6","nonuniform retry");
    return {trap:a,tie_support:b,tie_naive:c,unsupported:d,slow_retry:e};
  }
  function fresh(seed=0x43534238,count=96){
    let s=seed>>>0;ok(s!==0,"nonzero seed");
    function rnd(m){s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)%m;}
    const out=[],den=[2,3,5,7,8,11,13];
    for(let i=0;i<count;i++){
      const n=3+rnd(6),actions=[];
      for(let u=0;u<n-1;u++){
        const d=den[rnd(den.length)],w=1+rnd(d),row=[{c:2+rnd(12),d,out:[[u+1,w],...(w<d?[[rnd(n-1),d-w]]:[])]}];
        for(let j=0;j<2;j++){
          const d=den[rnd(den.length)],out=[];let left=d;
          while(left){const w=1+rnd(left);out.push([rnd(n),w]);left-=w;}
          row.push({c:1+rnd(8),d,out});
        }
        actions.push(row);
      }
      actions.push([]);out.push({id:"fresh-"+String(i).padStart(3,"0"),n,start:rnd(n-1),actions,initial:Array.from({length:n},(_,u)=>u===n-1?-1:0)});
    }
    return out;
  }
  function run(parentGraphs,freshGraphs,{sparse=false}={}){
    const rows=[];
    for(const [split,graphs] of [["parent",parentGraphs],["fresh",freshGraphs]])for(const g of graphs){
      const x=cegar(g,{sparse});
      ok(x.status==="CERTIFIED","certified");
      // Exact independent CBS-07 concrete optimizer is called only after
      // the abstraction has produced a checked root certificate.
      const oracle=parent.optimize(g);
      ok(x.root===oracle.cert.lower[g.start],"oracle agreement "+g.id);
      rows.push({id:g.id,split,n:g.n,root:x.root,classes:x.classes,rounds:x.trace.length,
        traps:x.trace.filter(t=>t.kind==="TRAP").length,tie_repairs:x.trace.filter(t=>!t.naive_proper&&t.greedy_union_proper).length,
        trace:x.trace,work:x.work,full:x.full,concreteWork:x.concreteWork,concreteFull:x.concreteFull,localScores:x.localScores,abstractScores:x.abstractScores,cert:x.cert});
    }
    return rows;
  }
  function summarize(rows){
    const s=(f)=>rows.reduce((a,x)=>a+f(x),0);
    return {graphs:rows.length,states:s(x=>x.n),final_classes:s(x=>x.classes),rounds:s(x=>x.rounds),traps:s(x=>x.traps),tie_repairs:s(x=>x.tie_repairs),strictly_compressed:rows.filter(x=>x.classes<x.n).length,
      abstract_cache_ops:s(x=>ops(x.work)),abstract_full_ops:s(x=>ops(x.full)),abstract_row_updates:s(x=>x.work.row_updates),abstract_clones:s(x=>x.work.clones),
      concrete_cache_ops:s(x=>ops(x.concreteWork)),concrete_full_ops:s(x=>ops(x.concreteFull)),concrete_row_updates:s(x=>x.concreteWork.row_updates),
      local_scores:s(x=>x.localScores),abstract_scores:s(x=>x.abstractScores),abstract_cache_win:rows.filter(x=>ops(x.work)<ops(x.full)).length};
  }
  function audit(parentGraphs){
    const controls=fixture(),graphs=fresh(),rows=run(parentGraphs,graphs);
    const summary={parent:summarize(rows.filter(x=>x.split==="parent")),fresh:summarize(rows.filter(x=>x.split==="fresh")),all:summarize(rows)};
    const sparseRows=run(parentGraphs,graphs,{sparse:true});
    ok(rows.every((x,i)=>JSON.stringify(x.cert)===JSON.stringify(sparseRows[i].cert)&&JSON.stringify(x.trace)===JSON.stringify(sparseRows[i].trace)),"dense/sparse exact parity");
    const sparse={parent:summarize(sparseRows.filter(x=>x.split==="parent")),fresh:summarize(sparseRows.filter(x=>x.split==="fresh")),all:summarize(sparseRows),rows:sparseRows.map(x=>({id:x.id,work:x.work,full:x.full,concreteWork:x.concreteWork,concreteFull:x.concreteFull}))};
    return {status:"CBS08_CYCLIC_CEGAR_PASS",sparse,scope:"finite positive-cost full-information rational SSP; all-state proper policy exists",matrix_control:core.controls(),controls,summary,rows};
  }
  return {quotient,choose,cegar,fixture,fresh,run,summarize,audit};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("./rational.js"),parent=require("../compactness_bound_synthesis_07/cyclic.js"),p=main(core,parent);
 const cmd=process.argv[2]||"audit";
 // Parent cohort is regenerated using the original registered generator.
 const old=(function generate(){
  let s=0x43534237;
  function rnd(m){s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)%m;}
  const graphs=[];
  for(let i=0;i<96;i++){
    const n=2+rnd(4),actions=[];
    for(let u=0;u<n-1;u++){
      const row=[{c:2+rnd(12),d:1,out:[[n-1,1]]}];
      for(let j=0;j<2;j++){
        const d=2**(1+rnd(3)),out=[];let left=d;
        while(left>0){const w=1+rnd(left);out.push([rnd(n),w]);left-=w;}
        row.push({c:1+rnd(7),d,out});
      }
      actions.push(row);
    }
    actions.push([]);
    graphs.push({id:"ssp-"+String(i).padStart(3,"0"),n,start:rnd(n-1),initial:Array.from({length:n},(_,j)=>j===n-1?-1:0),actions});
  }
  return graphs;
})();
 if(cmd==="audit")console.log(JSON.stringify(p.audit(old)));
 else if(cmd==="fresh"){const seed=Number(process.argv[3]),count=Number(process.argv[4]||96);if(!Number.isInteger(seed)||seed<=0||seed>0xffffffff||!Number.isInteger(count)||count<1||count>1000)throw Error("invalid private seed/count");const rows=p.run([],p.fresh(seed,count));console.log(JSON.stringify({seed,count,summary:p.summarize(rows),rows}));}
 else throw Error("unknown command");
}
if(typeof module!=="undefined")module.exports={main};
