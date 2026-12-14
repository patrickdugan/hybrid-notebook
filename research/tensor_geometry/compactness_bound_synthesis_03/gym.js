"use strict";
// CBS-03 exact stabilizer group and amplitude CEGAR; no external dependencies.
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function pop(x){let n=0;while(x){x&=x-1;n++;}return n;}

function mul(a,b){return [a[0]^b[0],a[1]^b[1],(a[2]+b[2]+2*pop(a[1]&b[0]))&3];}

function canonical(G){return G.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);}

function key(G){return G.map(a=>a.join(",")).join(";");}

function initial(n){return Array.from({length:2**n},(_,z)=>[0,z,0]);}

function gates(n){const g=[];for(let q=0;q<n;q++)for(const type of ["H","S","X"])g.push({type,q,label:type+q});
for(let q=0;q<n;q++)for(let t=0;t<n;t++)if(q!==t)g.push({type:"CX",q,t,label:"CX"+q+">"+t});return g;}

function conj(a,g){
  let [x,z,p]=a;const b=1<<g.q,xb=!!(x&b),zb=!!(z&b);
  if(g.type==="H"){if(xb!==zb){x^=b;z^=b;}if(xb&&zb)p+=2;}
  else if(g.type==="S"){if(xb){z^=b;p++;}}
  else if(g.type==="X"){if(zb)p+=2;}
  else if(g.type==="CX"){const t=1<<g.t;if(xb)x^=t;if(z&t)z^=b;}
  else throw Error("unknown gate");
  return [x,z,p&3];
}

function gate(G,g){return canonical(G.map(a=>conj(a,g)));}

function measure(G,q,b){
  const m=1<<q,P=[0,m,2*b],same=G.find(a=>a[0]===0&&a[1]===m);
  if(same)return same[2]===P[2]?{G,den:1}:null;
  const central=G.filter(a=>!(a[0]&m));
  ok(central.length*2===G.length,"measurement subgroup");
  return {G:canonical([...central,...central.map(a=>mul(a,P))]),den:2};
}

function groupAudit(G,n){
  ok(G.length===2**n&&key(G)===key(canonical(G)),"group size/order");
  const k=new Set(G.map(a=>a.join(",")));
  ok(k.size===G.length&&k.has("0,0,0")&&!k.has("0,0,2"),"group identity");
  for(const a of G){ok((a[2]&1)===(pop(a[0]&a[1])&1),"hermitian");for(const b of G)ok(k.has(mul(a,b).join(",")),"closure");}
}

function cadd(a,b){return [a[0]+b[0],a[1]+b[1]];}

function csub(a,b){return [a[0]-b[0],a[1]-b[1]];}

function cmul(a,b){return [a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];}

function nz(a){return a[0]!==0||a[1]!==0;}

function phase(p){return [[1,0],[0,1],[-1,0],[0,-1]][p&3];}

function normalize(v){
  const a=v.find(nz);if(!a)return null;
  const d=a[0]*a[0]+a[1]*a[1],out=v.map(b=>{const [x,y]=cmul(b,[a[0],-a[1]]);
    ok(x%d===0&&y%d===0,"non-stabilizer ratio");
    const r=[x/d,y/d];ok(r[0]*r[0]+r[1]*r[1]<=1,"unequal support norm");return r;});
  return out;
}

function projector(G,n){
  for(let b=0;b<2**n;b++){
    const v=Array.from({length:2**n},()=>[0,0]);
    for(const [x,z,p] of G)v[b^x]=cadd(v[b^x],phase(p+2*pop(z&b)));
    const out=normalize(v);if(out)return out;
  }
  throw Error("zero projector");
}

function ampGate(v,g){
  const m=1<<g.q,out=Array.from({length:v.length},()=>[0,0]);
  if(g.type==="H"){for(let i=0;i<v.length;i++)if(!(i&m)){out[i]=cadd(v[i],v[i|m]);out[i|m]=csub(v[i],v[i|m]);}}
  else for(let i=0;i<v.length;i++){
    if(g.type==="S")out[i]=cmul(v[i],phase(i&m?1:0));
    else if(g.type==="X")out[i^m]=v[i];
    else if(g.type==="CX")out[i^(i&m?1<<g.t:0)]=v[i];
    else throw Error("bad amplitude gate");
  }
  return normalize(out);
}

function ampMeasure(v,q,b){
  const out=normalize(v.map((a,i)=>((i>>q)&1)===b?a:[0,0]));
  if(!out)return null;
  return {v:out,den:v.filter(nz).length/out.filter(nz).length};
}

function eq(a,b){return JSON.stringify(a)===JSON.stringify(b);}

function cuts(n){return Array.from({length:(1<<n)-2},(_,i)=>i+1).filter(m=>m&1);}

function rankHeight(G,S,n){
  const count=G.filter(([x,z])=>!((x|z)&(((1<<n)-1)^S))).length;
  const r=Math.log2(count);ok(Number.isInteger(r),"local stabilizer count");
  return pop(S)-r;
}

function compress(x,mask,n){let v=0,j=0;for(let i=0;i<n;i++)if(mask&(1<<i)){v|=((x>>i)&1)<<j;j++;}return v;}

function ampRank(v,S,n){
  const T=((1<<n)-1)^S,R=2**pop(S),C=2**pop(T),a=Array.from({length:R},()=>Array(C));
  for(let x=0;x<v.length;x++)a[compress(x,S,n)][compress(x,T,n)]=v[x];
  let r=0;for(let j=0;j<C&&r<R;j++){
    const k=a.findIndex((row,i)=>i>=r&&nz(row[j]));if(k<0)continue;
    [a[k],a[r]]=[a[r],a[k]];
    for(let i=r+1;i<R;i++)if(nz(a[i][j])){
      const x=a[i][j],y=a[r][j];
      for(let l=j;l<C;l++)a[i][l]=csub(cmul(y,a[i][l]),cmul(x,a[r][l]));
    }
    r++;
  }return r;
}

function enumerate(n){
  ok(n>=1&&n<=3,"exhaustive enumeration limit");
  const G=[initial(n)],map=new Map([[key(G[0]),0]]),ops=gates(n),edges=[];
  for(let i=0;i<G.length;i++){
    const row=[];
    function insert(dst,g,den){
      const k=key(dst);if(!map.has(k)){map.set(k,G.length);G.push(dst);}
      row.push({to:map.get(k),g,den});
    }
    for(const g of ops)insert(gate(G[i],g),g,1);
    for(let q=0;q<n;q++)for(let b=0;b<2;b++){const m=measure(G[i],q,b);if(m)insert(m.G,{type:"M",q,b,label:"M"+q+":"+b},m.den);}
    edges.push(row);
  }
  return {n,G,edges,cuts:cuts(n)};
}

function verifyStates(data){
  const {n,G,edges,cuts:S}=data,amps=G.map(g=>projector(g,n));
  ok(new Set(amps.map(a=>JSON.stringify(a))).size===G.length,"distinct rays");
  let count=0,unitary=0,measurements=0,impossible=0,half=0,loss=0,rankChecks=0,chargeChecks=0;
  const h=G.map((g,i)=>{
    groupAudit(g,n);
    return S.map(s=>{const z=rankHeight(g,s,n);ok(z>=0&&z<=Math.min(pop(s),n-pop(s))&&ampRank(amps[i],s,n)===2**z,"flattening rank");rankChecks++;return z;});
  });
  for(let i=0;i<G.length;i++){
    for(const e of edges[i]){
      let av;
      if(e.g.type==="M"){const m=ampMeasure(amps[i],e.g.q,e.g.b);ok(m&&m.den===e.den,"branch probability");av=m.v;measurements++;if(e.den===2)half++;}
      else{av=ampGate(amps[i],e.g);unitary++;}
      ok(eq(av,amps[e.to]),"amplitude transition");count++;
      let drops=false;
      for(let j=0;j<S.length;j++){
        const crossing=e.g.type==="CX"&&!!(S[j]&(1<<e.g.q))!==!!(S[j]&(1<<e.g.t));
        ok(h[e.to][j]-h[i][j]<=Number(crossing),"fixed-cut charge");
        if(e.g.type==="M"&&h[e.to][j]<h[i][j])drops=true;
        chargeChecks++;
      }
      if(drops)loss++;
    }
    for(let q=0;q<n;q++)for(let b=0;b<2;b++){
      const e=edges[i].find(e=>e.g.type==="M"&&e.g.q===q&&e.g.b===b);
      if(!e){ok(ampMeasure(amps[i],q,b)===null,"impossible outcome");impossible++;}
    }
  }
  data.h=h;data.amps=amps;
  return {states:G.length,nontrivial_cuts:S.length,rank_checks:rankChecks,amplitude_transitions:count,unitary,measurement_branches:measurements,half_probability:half,impossible_outcomes:impossible,rank_loss_branches:loss,fixed_cut_charge_checks:chargeChecks};
}

function concrete(data,moving=true){
  const S=moving?data.cuts:[data.cuts[0]],k=S.length,V=[],E=[],out=[];
  for(let i=0;i<data.G.length;i++)for(let j=0;j<k;j++){
    V.push({state:i,cut:j,h:data.h[i][moving?j:0],H:Math.max(...data.h[i])});out.push([]);
  }
  function edge(u,v,label,local,global,den){
    const e={id:E.length,u,v,label,dh:V[v].h-V[u].h,local,global,den};
    E.push(e);out[u].push(e);
  }
  for(let u=0;u<V.length;u++){
    const {state:i,cut:j}=V[u];
    for(const e of data.edges[i]){
      const cx=e.g.type==="CX",cross=cx&&!!(S[j]&(1<<e.g.q))!==!!(S[j]&(1<<e.g.t));
      edge(u,e.to*k+j,e.g.label,Number(cross),Number(cx),e.den);
    }
    if(moving)for(let l=0;l<k;l++)if(l!==j)edge(u,i*k+l,"cut:"+l,0,0,1);
  }
  const prev=Array(V.length).fill(null),q=[0];prev[0]=-1;
  for(let i=0;i<q.length;i++)for(const e of out[q[i]])if(prev[e.v]===null){prev[e.v]=e.id;q.push(e.v);}
  ok(q.length===V.length,"concrete reachable");
  return {V,E,out,prev,start:0};
}

function weight(e,mode){
  if(mode==="signed")return e.dh;
  if(mode==="local")return e.dh-e.local;
  if(mode==="global")return e.dh-e.global;
  if(mode==="positive")return Math.max(0,e.dh);
  throw Error("unknown mode");
}

function quotient(g,P,mode){
  const n=Math.max(...P)+1,M=new Map();
  for(const e of g.E){
    const u=P[e.u],v=P[e.v],w=weight(e,mode),k=u+"|"+v+"|"+e.label;
    let a=M.get(k);
    if(!a){a={id:M.size,u,v,w,label:e.label,real:[e.id]};M.set(k,a);}
    else if(w>a.w){a.w=w;a.real=[e.id];}
    else if(w===a.w)a.real.push(e.id);
  }
  const E=[...M.values()],out=Array.from({length:n},()=>[]);for(const e of E)out[e.u].push(e);
  for(const e of g.E)ok(M.get(P[e.u]+"|"+P[e.v]+"|"+e.label).w>=weight(e,mode),"upper simulation");
  return {n,E,out,s:P[g.start]};
}

function solve(q){
  const d=Array(q.n).fill(-Infinity),pred=Array(q.n).fill(null);d[q.s]=0;
  let last=-1;
  for(let i=0;i<q.n;i++){
    last=-1;for(const e of q.E)if(d[e.u]+e.w>d[e.v]){d[e.v]=d[e.u]+e.w;pred[e.v]=e;last=e.v;}
    if(last<0)break;
  }
  if(last>=0){
    let v=last;for(let i=0;i<q.n;i++){ok(pred[v]!==null,"pred");v=pred[v].u;}
    const s=v,cycle=[];do{const e=pred[v];cycle.push(e);v=e.u;ok(cycle.length<=q.n,"cycle size");}while(v!==s);
    cycle.reverse();
    ok(cycle.reduce((a,e)=>a+e.w,0)>0&&cycle.every((e,i)=>e.v===cycle[(i+1)%cycle.length].u),"positive abstract cycle");
    return {kind:"escape",cycle};
  }
  ok(d.every(Number.isFinite)&&d[q.s]===0,"finite potential");
  const B=Math.max(...d);for(const e of q.E)ok(d[e.v]>=d[e.u]+e.w,"potential inequality");
  const p=Array(q.n).fill(null),queue=[q.s];p[q.s]=-1;let t=q.s;
  for(let i=0;i<queue.length;i++){const u=queue[i];if(d[u]===B){t=u;break;}
    for(const e of q.out[u])if(p[e.v]===null&&d[e.v]===d[u]+e.w){p[e.v]=e;queue.push(e.v);}}
  ok(d[t]===B,"sharp abstract path");
  const path=[];while(t!==q.s){const e=p[t];path.push(e);t=e.u;}path.reverse();
  return {kind:"bound",B,potential:d,path};
}

function prefix(g,v){const p=[];while(v!==g.start){const e=g.E[g.prev[v]];p.push(e.id);v=e.u;}return p.reverse();}

function checkWalk(g,start,ids,mode){let v=start,w=0;for(const id of ids){const e=g.E[id];ok(e&&e.u===v,"concrete continuity");v=e.v;w+=weight(e,mode);}return {v,w};}

function exactLift(g,cycle,mode){
  // Phase-indexed maximum-weight relations; iterative dead-end removal.
  const n=g.V.length,k=cycle.length,N=n*k,out=Array.from({length:N},()=>[]),rev=Array.from({length:N},()=>[]);
  for(let j=0;j<k;j++)for(const id of cycle[j].real){
    const e=g.E[id],u=j*n+e.u,v=((j+1)%k)*n+e.v;
    out[u].push({v,id});rev[v].push(u);
  }
  const deg=out.map(a=>a.length),dead=[];
  for(let i=0;i<N;i++)if(deg[i]===0)dead.push(i);
  for(let i=0;i<dead.length;i++)for(const u of rev[dead[i]])if(--deg[u]===0)dead.push(u);
  if(dead.length===N)return null;
  let u=deg.findIndex(x=>x>0);const pos=new Map(),ids=[],vertices=[];
  while(!pos.has(u)){pos.set(u,ids.length);vertices.push(u);const e=out[u].find(e=>deg[e.v]>0);ok(e,"live phase");ids.push(e.id);u=e.v;}
  const j=pos.get(u),v=vertices[j]%n,loop=ids.slice(j),pre=prefix(g,v);
  const a=checkWalk(g,g.start,pre,mode),b=checkWalk(g,v,loop,mode);
  ok(a.v===v&&b.v===v&&b.w>0,"lifted positive lasso");
  return {prefix:pre,cycle:loop,cycle_weight:b.w,periods:loop.length/k};
}

function pathLift(g,path){
  let R=new Map([[g.start,[]]]);
  for(const a of path){
    const next=new Map(),sources=new Set();
    for(const id of a.real){const e=g.E[id];sources.add(e.u);if(R.has(e.u)&&!next.has(e.v))next.set(e.v,[...R.get(e.u),id]);}
    if(next.size===0)return {pass:false,at:a.u,reached:[...R.keys()],sources:[...sources]};
    R=next;
  }
  return {pass:true,ids:R.values().next().value};
}

function split(P,c,feature,g){
  const vals=[...new Set(P.flatMap((p,i)=>p===c?[feature(g.V[i],i)]:[]))];
  if(vals.length<2)return null;
  const base=Math.max(...P),m=new Map(vals.map((v,i)=>[v,i===0?c:base+i]));
  return P.map((p,i)=>p===c?m.get(feature(g.V[i],i)):p);
}

function tightWitness(g,P,potential,B,mode){
  const prev=Array(g.V.length).fill(null),q=[g.start];prev[g.start]=-1;
  let target=-1;
  for(let i=0;i<q.length;i++){
    const u=q[i];if(potential[P[u]]===B){target=u;break;}
    for(const e of g.out[u])if(prev[e.v]===null&&potential[P[e.v]]-potential[P[u]]===weight(e,mode)){
      prev[e.v]=e.id;q.push(e.v);
    }
  }
  if(target<0)return null;
  const ids=[];while(target!==g.start){const e=g.E[prev[target]];ids.push(e.id);target=e.u;}
  return ids.reverse();
}

function abstractTrace(g,mode){
  // Only signed rank minus nonnegative charges. Positive-part objectives require
  // a different refinement policy; audit an explicit lift for that control.
  ok(["signed","local","global"].includes(mode),"signed CEGAR contract");
  let P=g.V.map(()=>0),trace=[];
  for(let step=0;step<16;step++){
    const q=quotient(g,P,mode),a=solve(q);
    if(a.kind==="escape"){
      const lift=exactLift(g,a.cycle,mode),record={classes:q.n,kind:"escape",cycle:a.cycle.map(e=>({u:e.u,v:e.v,label:e.label,w:e.w})),exact_lift:!!lift};
      trace.push(record);ok(!lift,"signed concrete lasso impossible");
      let next=null;
      for(const e of a.cycle){next=split(P,e.u,v=>v.h,g);if(next){record.refine="active_rank";record.class=e.u;break;}}
      ok(next,"mixed-height refinement");P=next;continue;
    }
    const lift=pathLift(g,a.path),record={classes:q.n,kind:"bound",B:a.B,path:a.path.map(e=>({u:e.u,v:e.v,label:e.label,w:e.w})),exact_lift:lift.pass};
    trace.push(record);
    const witness=lift.pass?lift.ids:tightWitness(g,P,a.potential,a.B,mode);
    record.tight_witness=witness!==null;
    if(witness!==null){
      ok(checkWalk(g,g.start,witness,mode).w===a.B,"concrete sharpness");
      return {B:a.B,classes:q.n,trace,witness,partition:P,potential:a.potential};
    }
    let next=null;
    for(const [name,f] of [["max_rank",v=>v.H],["active_rank",v=>v.h],["cut",v=>v.cut],["identity",(_,i)=>i]]){
      const src=new Set(lift.sources.map(i=>f(g.V[i],i)));
      const reached=new Set(lift.reached.map(i=>f(g.V[i],i)));
      if([...reached].some(v=>!src.has(v))){next=split(P,lift.at,f,g);if(next){record.refine=name;record.class=lift.at;break;}}
    }
    ok(next,"path refinement");P=next;
  }
  throw Error("refinement budget");
}

function proofAudit(g,mode,result){
  const P=result.partition,p=result.potential;
  ok(p[P[g.start]]===0&&Math.max(...p)===result.B,"root and cap");
  for(const e of g.E)ok(p[P[e.v]]-p[P[e.u]]>=weight(e,mode),"independent lifted potential");
  ok(checkWalk(g,g.start,result.witness,mode).w===result.B,"sharp final");
}

function fourAudit(){
  const n=4,S=cuts(n),ops=gates(n);
  let state=0x43534233;
  function rnd(m){state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)%m;}
  let G=initial(n),v=projector(G,n),trans=0,ranks=0,half=0,loss=0,impossible=0,maxRank=0;
  function test(g){
    const old=S.map(s=>rankHeight(G,s,n));let next,av;
    if(g.type==="M"){next=measure(G,g.q,g.b);av=ampMeasure(v,g.q,g.b);ok(!!next===!!av,"4q possible");if(!next){impossible++;return false;}ok(next.den===av.den,"4q probability");if(next.den===2)half++;next=next.G;av=av.v;}
    else{next=gate(G,g);av=ampGate(v,g);}
    G=next;v=av;ok(eq(v,projector(G,n)),"4q amplitudes");trans++;
    let drop=false;
    for(let j=0;j<S.length;j++){
      const s=S[j],h=rankHeight(G,s,n),cross=g.type==="CX"&&!!(s&(1<<g.q))!==!!(s&(1<<g.t));
      ok(ampRank(v,s,n)===2**h&&h-old[j]<=Number(cross),"4q rank/charge");ranks++;maxRank=Math.max(maxRank,h);if(h<old[j])drop=true;
    }
    if(g.type==="M"&&drop)loss++;return true;
  }
  for(const g of [{type:"H",q:0},{type:"CX",q:0,t:2},{type:"H",q:1},{type:"CX",q:1,t:3}])test(g);
  ok(rankHeight(G,3,n)===2,"two Bell links");
  test({type:"M",q:0,b:1});ok(rankHeight(G,3,n)===1,"Bell measurement loss");
  for(let i=0;i<512;i++){
    if(i%4===0){const q=rnd(n),b=rnd(2);if(!test({type:"M",q,b}))test({type:"M",q,b:1-b});}
    else test(ops[rnd(ops.length)]);
  }
  return {tested_transitions:trans,rank_checks:ranks,charge_checks:ranks,half_probability:half,impossible_outcomes:impossible,rank_loss_branches:loss,max_rank:maxRank,coverage:"targeted and seeded trajectory, not exhaustive"};
}

function audit(){
  const d=enumerate(3),st=verifyStates(d);
  ok(st.states===1080,"full stabilizer count");
  const g=concrete(d),fixed=concrete(d,false),results={};
  const compact=(graph,mode,i)=>{const e=graph.E[i];return {u:e.u,v:e.v,label:e.label,w:weight(e,mode),den:e.den};};
  for(const [name,graph,mode,expected] of [["signed",g,"signed",1],["local_moving",g,"local",1],["global_moving",g,"global",0],["local_fixed",fixed,"local",0]]){
    const x=abstractTrace(graph,mode);proofAudit(graph,mode,x);
    ok(x.B===expected,"expected "+name);
    // Merge equal certified potential values, then verify the new quotient.
    const values=[...new Set(x.potential)],P=x.partition.map(i=>values.indexOf(x.potential[i]));
    const compressed={B:x.B,partition:P,potential:values,witness:x.witness};
    proofAudit(graph,mode,compressed);
    const q=solve(quotient(graph,P,mode));ok(q.kind==="bound"&&q.B===x.B,"compressed quotient cap");
    const coarse=solve(quotient(graph,graph.V.map(()=>0),mode));
    ok(values.length===(name==="local_fixed"?1:2)&& (values.length===1||coarse.kind==="escape"),"minimal class count");
    results[name]={kind:"bound",B:x.B,refined_classes:x.classes,compressed_classes:values.length,trace:x.trace,potential:x.potential,compressed_potential:values,
      witness:x.witness.map(i=>compact(graph,mode,i)),class_histogram:x.potential.map((_,j)=>x.partition.filter(k=>k===j).length)};
  }
  const S=d.cuts,index=S.indexOf(3),j=S.indexOf(1);
  const bell=gate(gate(initial(3),{type:"H",q:0}),{type:"CX",q:0,t:1});
  const b=d.G.findIndex(G=>key(G)===key(bell));ok(b>=0,"Bell state");
  const u=b*S.length+index,v=b*S.length+j;
  const x=g.out[u].find(e=>e.v===v&&e.label==="cut:"+j),y=g.out[v].find(e=>e.v===u&&e.label==="cut:"+index);
  ok(x&&y&&x.dh+y.dh===0&&weight(x,"positive")+weight(y,"positive")===1,"physical cut switch");
  const P=g.V.map(v=>v.h),Q=quotient(g,P,"positive");
  const cycle=[x,y].map(e=>Q.E.find(a=>a.u===P[e.u]&&a.v===P[e.v]&&a.label===e.label&&a.w===weight(e,"positive")));
  ok(cycle.every(Boolean),"abstract cut lasso");
  const lift=exactLift(g,cycle,"positive");
  ok(lift&&lift.cycle.every(i=>g.E[i].den===1),"deterministic periodic lift");
  // The explicit Bell preparation and cut cycle are deterministic.
  const pre=prefix(g,u),pr=checkWalk(g,0,pre,"positive"),cy=checkWalk(g,u,[x.id,y.id],"positive");
  ok(pr.v===u&&cy.v===u&&cy.w===1&&pre.every(i=>g.E[i].den===1),"explicit true lasso");
  results.positive_variation={kind:"escape",classes:2,cycle_weight:cy.w,prefix:pre.map(i=>compact(g,"positive",i)),cycle:[x.id,y.id].map(i=>compact(g,"positive",i)),phase_lift_periods:lift.periods};
  for(const e of g.E)ok(g.V[e.v].h-g.V[e.v].H-(g.V[e.u].h-g.V[e.u].H)>=weight(e,"global"),"global charge invariant");
  return {status:"CBS03_REFERENCE_PASS",stabilizer:st,concrete:{moving_vertices:g.V.length,moving_edges:g.E.length,fixed_vertices:fixed.V.length,fixed_edges:fixed.E.length},cegar:results,four_qubit:fourAudit(),physical_cut_cycle:{signed:0,positive:1},compute:"CPU only"};
}

if(typeof module!=="undefined"&&require.main===module){
  if((process.argv[2]||"audit")!=="audit")throw Error("unknown command");
  console.log(JSON.stringify(audit(),null,2));
}
if(typeof module!=="undefined")module.exports={enumerate,verifyStates,concrete,quotient,solve,exactLift,pathLift,abstractTrace,tightWitness,proofAudit,audit};
