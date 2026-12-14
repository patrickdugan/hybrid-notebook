"use strict";
// CBS-07: exact positive-cost cyclic stochastic shortest paths over rational probabilities.
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t;}return a;}

function R(n,d=1n){n=BigInt(n);d=BigInt(d);ok(d!==0n,"zero denominator");if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return [n/g,d/g];}

function add(a,b){return R(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);}

function neg(a){return [-a[0],a[1]];}

function sub(a,b){return add(a,neg(b));}

function mul(a,b){return R(a[0]*b[0],a[1]*b[1]);}

function div(a,b){return R(a[0]*b[1],a[1]*b[0]);}

function cmp(a,b){const x=a[0]*b[1]-b[0]*a[1];return x<0n?-1:x>0n?1:0;}

function fmt(a){return a[1]===1n?String(a[0]):a[0]+"/"+a[1];}

function parse(s){if(typeof s!=="string"||!/^(-?[0-9]{1,100})(\/[1-9][0-9]{0,99})?$/.test(s))throw Error("invalid rational");const [a,b="1"]=s.split("/");return R(a,b);}

function validate(g){
  ok(g&&Number.isInteger(g.n)&&g.n>=2&&g.n<=8&&Number.isInteger(g.start)&&g.start>=0&&g.start<g.n-1&&Array.isArray(g.actions)&&g.actions.length===g.n&&g.actions[g.n-1].length===0,"graph");
  for(let u=0;u<g.n-1;u++){
    const row=g.actions[u];ok(Array.isArray(row)&&row.length>=1&&row.length<=5,"actions");
    for(const a of row){
      ok(Number.isSafeInteger(a.c)&&a.c>=1&&a.c<=1000&&Number.isSafeInteger(a.d)&&a.d>=1&&a.d<=1024&&Array.isArray(a.out)&&a.out.length>0&&a.out.length<=32,"action");
      ok(a.out.every(([v,w])=>Number.isInteger(v)&&v>=0&&v<g.n&&Number.isSafeInteger(w)&&w>=1&&w<=a.d)&&a.out.reduce((s,x)=>s+x[1],0)===a.d,"probabilities");
    }
  }
}

function expectation(v,a){let s=R(0);for(const [j,w] of a.out)s=add(s,mul(R(w,a.d),v[j]));return s;}

function q(v,a){return add(R(a.c),expectation(v,a));}

function proper(g,pi){
  if(!Array.isArray(pi)||pi.length!==g.n||pi[g.n-1]!==-1||pi.slice(0,-1).some((a,i)=>!Number.isInteger(a)||!g.actions[i][a]))return false;
  const seen=new Set([g.n-1]);let change=true;
  while(change){change=false;for(let u=0;u<g.n-1;u++)if(!seen.has(u)&&g.actions[u][pi[u]].out.some(([v])=>seen.has(v))){seen.add(u);change=true;}}
  return seen.size===g.n;
}

function matrix(g,pi,transpose=false){
  const n=g.n-1,M=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>R(Number(i===j))));
  for(let u=0;u<n;u++){const a=g.actions[u][pi[u]];for(const [v,w] of a.out)if(v<n){
    const i=transpose?v:u,j=transpose?u:v;M[i][j]=sub(M[i][j],R(w,a.d));
  }}
  return M;
}

function eliminate(M,rhs){
  const n=M.length,k=rhs[0].length,A=M.map((r,i)=>[...r,...rhs[i]]);
  for(let j=0;j<n;j++){
    const p=A.findIndex((r,i)=>i>=j&&r[j][0]!==0n);ok(p>=0,"singular policy");
    [A[p],A[j]]=[A[j],A[p]];
    const z=A[j][j];for(let i=j;i<n+k;i++)A[j][i]=div(A[j][i],z);
    for(let i=0;i<n;i++)if(i!==j&&A[i][j][0]!==0n){
      const b=A[i][j];for(let l=j;l<n+k;l++)A[i][l]=sub(A[i][l],mul(b,A[j][l]));
    }
  }
  return A.map(r=>r.slice(n));
}

function policyValue(g,pi){
  if(!proper(g,pi))return null;
  const n=g.n-1,z=eliminate(matrix(g,pi),Array.from({length:n},(_,i)=>[R(g.actions[i][pi[i]].c),R(1)]));
  const U=[...z.map(r=>r[0]),R(0)],W=[...z.map(r=>r[1]),R(0)];
  for(let u=0;u<n;u++){
    const a=g.actions[u][pi[u]];
    ok(cmp(U[u],q(U,a))===0&&cmp(W[u],add(R(1),expectation(W,a)))===0&&cmp(W[u],R(1))>=0,"policy equation");
  }
  return {U,W};
}

function verify(g,cert){
  try{
    validate(g);
    if(!cert||!Array.isArray(cert.policy)||!proper(g,cert.policy))return false;
    const vs=["lower","upper","steps"].map(k=>{if(!Array.isArray(cert[k])||cert[k].length!==g.n)throw Error("shape");return cert[k].map(parse);});
    const [L,U,W]=vs,z=R(0);
    if(vs.some(v=>v.some(x=>cmp(x,z)<0)||cmp(v[g.n-1],z)!==0))return false;
    for(let u=0;u<g.n-1;u++){
      for(const a of g.actions[u])if(cmp(L[u],q(L,a))>0)return false;
      const a=g.actions[u][cert.policy[u]];
      if(cmp(U[u],q(U,a))!==0||cmp(W[u],add(R(1),expectation(W,a)))<0)return false;
    }
    return cmp(L[g.start],U[g.start])===0;
  }catch{return false;}
}

function optimize(g){
  validate(g);
  // Registered instances supply an all-state proper initial policy.
  const pi=g.initial.slice();ok(proper(g,pi),"proper seed");
  const seen=new Set(),trace=[];let checks=0;
  for(;;){
    const k=pi.join(",");ok(!seen.has(k),"policy iteration cycle");seen.add(k);
    const {U,W}=policyValue(g,pi);
    const next=pi.slice();let changes=0;
    for(let u=0;u<g.n-1;u++){
      let best=U[u];
      for(let j=0;j<g.actions[u].length;j++){
        const v=q(U,g.actions[u][j]);checks++;
        if(cmp(v,best)<0){next[u]=j;best=v;}
      }
      if(next[u]!==pi[u])changes++;
    }
    trace.push({root:fmt(U[g.start]),changes});
    if(!changes){
      const cert={policy:pi.slice(),lower:U.map(fmt),upper:U.map(fmt),steps:W.map(fmt)};
      ok(verify(g,cert),"exact SSP certificate");
      return {cert,trace,checks};
    }
    // Value U is a positive drift witness for the simultaneously improved policy.
    for(let u=0;u<g.n-1;u++)ok(cmp(U[u],add(R(1),expectation(U,g.actions[u][next[u]])))>=0,"improved proper drift");
    const improved=policyValue(g,next);ok(improved&&improved.U.every((v,u)=>cmp(v,U[u])<=0)&&next.some((a,u)=>a!==pi[u]&&cmp(improved.U[u],U[u])<0),"strict policy improvement");
    pi.splice(0,pi.length,...next);
  }
}

function exhaustive(g){
  let properCount=0,improper=0,best=null,pi=Array(g.n).fill(-1);
  function visit(u){
    if(u===g.n-1){
      const r=policyValue(g,pi);
      if(!r){improper++;return;}properCount++;
      if(!best)best=r.U.slice();else best=best.map((v,i)=>cmp(v,r.U[i])<=0?v:r.U[i]);
      return;
    }
    for(let j=0;j<g.actions[u].length;j++){pi[u]=j;visit(u+1);}
  }
  visit(0);return {best:best.map(fmt),proper:properCount,improper};
}

function quotientAudit(g,cert){
  const L=cert.lower.map(parse),keys=new Map(),P=cert.lower.map((s,i)=>{
    const k=String(i===g.n-1)+"|"+fmt(L[i]);if(!keys.has(k))keys.set(k,keys.size);return keys.get(k);
  }),values=Array(keys.size),M=new Map();
  P.forEach((c,i)=>{values[c]=L[i];});
  for(let u=0;u<g.n-1;u++)for(const a of g.actions[u]){
    const weights=new Map();
    for(const [v,w] of a.out){const k=P[v];weights.set(k,add(weights.get(k)||R(0),R(w,a.d)));}
    const dist=[...weights].sort((a,b)=>a[0]-b[0]),k=P[u]+"|"+dist.map(([v,p])=>v+":"+fmt(p)).join(",");
    if(!M.has(k)||a.c<M.get(k).c)M.set(k,{u:P[u],c:a.c,dist});
  }
  for(const a of M.values()){
    const p=a.dist.reduce((s,[v,w])=>add(s,w),R(0));ok(cmp(p,R(1))===0,"mass");
    const rhs=a.dist.reduce((s,[v,w])=>add(s,mul(w,values[v])),R(a.c));
    ok(cmp(values[a.u],rhs)<=0,"weighted quotient");
  }
  return {classes:keys.size,actions:M.size};
}

function occupancyAudit(g,pi,L){
  const n=g.n-1,pv=policyValue(g,pi);ok(pv,"proper occupancy");
  const d=eliminate(matrix(g,pi,true),Array.from({length:n},(_,i)=>[R(Number(i===g.start))])).map(x=>x[0]);
  let res=R(0),visits=R(0);
  for(let u=0;u<n;u++){
    const a=g.actions[u][pi[u]],delta=sub(q(L,a),L[u]);
    ok(cmp(d[u],R(0))>=0&&cmp(delta,R(0))>=0,"occupancy positivity");
    res=add(res,mul(d[u],delta));visits=add(visits,d[u]);
    const incoming=Array.from({length:n},(_,v)=>g.actions[v][pi[v]].out.filter(([w])=>w===u).reduce((s,[,p])=>add(s,mul(d[v],R(p,g.actions[v][pi[v]].d))),R(0))).reduce(add,R(Number(u===g.start)));
    ok(cmp(incoming,d[u])===0,"flow");
  }
  ok(cmp(res,sub(pv.U[g.start],L[g.start]))===0&&cmp(visits,pv.W[g.start])===0,"cyclic residual");
  return {visits:d.map(fmt),total_steps:fmt(visits),residual:fmt(res)};
}

function controls(){
  // Retry with two calendar phases. Attempt costs differ and failed attempts advance phase.
  const phase={n:3,start:0,initial:[0,0,-1],actions:[
    [{c:2,d:4,out:[[1,3],[2,1]]},{c:1,d:1,out:[[1,1]]}],
    [{c:1,d:4,out:[[0,1],[2,3]]},{c:1,d:1,out:[[0,1]]}],[]]};
  const x=optimize(phase),o=exhaustive(phase);
  ok(x.cert.lower.join(",")==="8/3,5/3,0"&&x.cert.policy.join(",")==="1,0,-1","phase optimum");
  ok(x.cert.lower.join(",")===o.best.join(","),"phase oracle");
  const flow=occupancyAudit(phase,x.cert.policy,x.cert.lower.map(s=>div(parse(s),R(2))));
  const bad={...x.cert,policy:[1,1,-1]};ok(!verify(phase,bad),"improper wait loop");
  const fake={...x.cert,steps:["0","0","0"]};ok(!verify(phase,fake),"forged properness");
  const wrong={...x.cert,lower:["3","5/3","0"]};ok(!verify(phase,wrong),"forged lower");
  // Duplicate value classes must retain actual probability mass.
  const merge={n:4,start:0,initial:[0,0,0,-1],actions:[
    [{c:1,d:8,out:[[1,2],[2,4],[3,2]]}],
    [{c:8,d:1,out:[[3,1]]}],
    [{c:8,d:1,out:[[3,1]]}],[]]};
  const y=optimize(merge),z=quotientAudit(merge,y.cert);
  ok(y.cert.lower[0]==="7"&&z.classes===3,"nonuniform merge");
  const dedup=add(R(1),div(R(8),R(2)));ok(fmt(dedup)==="5","dedup counterexample");
  // Finite-horizon truncation with zero terminal continuation grows toward a
  // non-dyadic value; after eight rounds still strictly below the exact value.
  let h=[R(0),R(0),R(0)];const lower=[fmt(h[0])];
  for(let k=0;k<8;k++){h=phase.actions.map((a,i)=>i===2?R(0):a.map(a=>q(h,a)).reduce((x,y)=>cmp(x,y)<=0?x:y));lower.push(fmt(h[0]));}
  ok(cmp(h[0],parse(x.cert.lower[0]))<0,"nonfinite horizon");
  return {phase:{graph:phase,certificate:x.cert,trace:x.trace,oracle:o,occupancy:flow,finite_horizon_lowers:lower},nonuniform:{graph:merge,certificate:y.cert,quotient:z,incorrect_dedup:fmt(dedup)},forged_rejections:3};
}

function generate(){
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
}

function audit(){
  const ctl=controls(),rows=[];let policies=0,improper=0,checks=0,iterations=0,quotientActions=0;
  for(const g of generate()){
    const x=optimize(g),o=exhaustive(g);
    ok(x.cert.lower.join(",")===o.best.join(","),"enumerative oracle "+g.id);
    const z=quotientAudit(g,x.cert),flow=occupancyAudit(g,x.cert.policy,x.cert.lower.map(s=>div(parse(s),R(2))));
    policies+=o.proper+o.improper;improper+=o.improper;checks+=x.checks;iterations+=x.trace.length;quotientActions+=z.actions;
    rows.push({id:g.id,n:g.n,root:x.cert.lower[g.start],steps:x.cert.steps[g.start],policy:x.cert.policy,iterations:x.trace.length,proper:o.proper,improper:o.improper,classes:z.classes,occupancy:flow});
  }
  return {status:"CBS07_WEIGHTED_SSP_PASS",controls:ctl,random_graphs:rows.length,policy_enumerations:policies,improper_policies:improper,policy_improvement_iterations:iterations,bellman_checks:checks,quotient_actions:quotientActions,rows};
}

if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(audit()));
if(typeof module!=="undefined")module.exports={optimize,verify,exhaustive,quotientAudit,occupancyAudit,audit};
