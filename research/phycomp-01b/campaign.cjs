"use strict";
function campaign() {
 const F=10,A=7,budgets=[256,512,1024], names=["gibbs","global","graph07","graph14","graph21","pair","color"];
 const checks={}, audit=(k,b)=>{if(!b)throw Error(k);checks[k]=(checks[k]||0)+1};
 const rnd=s=>{let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296}};
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length, sum=a=>a.reduce((s,x)=>s+x,0);
 const argmin=a=>a.reduce((j,x,i)=>x<a[j]?i:j,0), round=x=>+x.toFixed(9);
 const bit=(x,i)=>(x>>i)&1, pop=x=>{let n=0;while(x){x&=x-1;n++}return n};
 const tv=(x,p)=>.5*x.reduce((s,v,i)=>s+Math.abs(v-p[i]),0);
 function law(E,beta){const m=Math.min(...E),p=Float64Array.from(E,e=>Math.exp(-beta*(e-m))),z=sum(p);for(let i=0;i<p.length;i++)p[i]/=z;audit("normalize",Math.abs(sum(p)-1)<1e-12);return p}
 function fixture(n,seed,family){
  const rng=rnd(seed),g=Array.from({length:n},()=>rng()<.5?-1:1),h=g.map(x=>x*(rng()-.5)*(family==="independent"?3:.45)),edges=[],seen=new Set();
  const add=(i,j,J)=>{let key=Math.min(i,j)+":"+Math.max(i,j);if(i!==j&&!seen.has(key)){seen.add(key);edges.push([i,j,J])}};
  if(family==="ring"||family==="glass"){
   for(let i=0;i<n;i++){let j=(i+1)%n,weak=i===n/2-1||i===n-1;add(i,j,family==="glass"?(rng()<.5?-1:1)*(.3+2.4*rng()):g[i]*g[j]*(weak?.15+.5*rng():1.4+1.6*rng()))}
   if(family==="glass")for(let i=0;i<n;i++)add(i,(i+2)%n,(rng()<.5?-1:1)*(.3+2.4*rng()));
  }
  if(family==="modular"){
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if((i<n/2)===(j<n/2))add(i,j,g[i]*g[j]*(rng()<.12?-1:1)*(.9+1.8*rng()));
   for(let i=0;i<n/2;i++)add(i,i+n/2,g[i]*g[i+n/2]*(rng()<.5?-1:1)*(.05+.4*rng()));
  }
  if(family==="grid"){
   const w=n/2;for(let i=0;i<n;i++){if(i%w!==w-1)add(i,i+1,(rng()<.5?-1:1)*(.3+2.5*rng()));if(i<w)add(i,i+w,(rng()<.5?-1:1)*(.3+2.5*rng()))}
  }
  const beta=.8+.5*rng(),N=1<<n,E=new Float64Array(N);
  for(let s=0;s<N;s++){let e=0;for(let i=0;i<n;i++)e-=h[i]*(2*bit(s,i)-1);for(const [i,j,J] of edges)e-=J*(2*bit(s,i)-1)*(2*bit(s,j)-1);E[s]=e}
  const pi=law(E,beta), ground=argmin(E), starts=[ground,ground^(N-1)];
  return {n,N,seed,family,h,edges,E,beta,pi,starts};
 }
 function groups(f,t){
  const par=Array.from({length:f.n},(_,i)=>i),root=i=>{while(par[i]!==i)i=par[i];return i};
  for(const [i,j,J] of f.edges)if(Math.abs(J)>=t)par[root(i)]=root(j);
  const a=new Map();for(let i=0;i<f.n;i++){let r=root(i);a.set(r,(a.get(r)||0)|(1<<i))}return [...a.values()];
 }
 function features(f){
  const {n,edges,h,beta}=f,m=edges.length,J=edges.map(e=>Math.abs(e[2])),g=Array(n).fill(0);
  for(let i=0;i<n;i++)if(!g[i]){g[i]=1;const q=[i];for(let z=0;z<q.length;z++){let u=q[z];for(const [a,b,j] of edges){let v=a===u?b:b===u?a:-1;if(v>=0&&!g[v]){g[v]=g[u]*Math.sign(j);q.push(v)}}}}
  return [n/12,2*m/(4*n),m?mean(J)/3:0,m?J.filter(j=>j>=1.4).length/m:0,m?edges.filter(e=>e[2]<0).length/m:0,m?Math.max(...J)/3:0,mean(h.map(Math.abs)),beta/2,Math.max(...groups(f,1.4).map(pop))/n,m?edges.filter(([i,j,J])=>g[i]*g[j]!==Math.sign(J)).length/m:0];
 }
 function cflip(f,m){return 2*pop(m)+f.edges.filter(([i,j])=>bit(m,i)!==bit(m,j)).length}
 function build(f){
  const {N,n,E,pi,beta}=f,singles=Array.from({length:n},(_,i)=>1<<i);
  const probs=(m,b,heat)=>Float64Array.from(E,(e,s)=>{let de=b*(E[s^m]-e);return heat?1/(1+Math.exp(de)):Math.min(1,Math.exp(-de))});
  const one=singles.map(m=>probs(m,beta,true));
  function sparse(moves,cost,prep){
   const stay=new Float64Array(N);stay.fill(1);
   for(const [m,a] of moves)for(let s=0;s<N;s++){stay[s]-=a[s];audit("reversible_edge",Math.abs(pi[s]*a[s]-pi[s^m]*a[s^m])<1e-12)}
   for(let s=0;s<N;s++)audit("row_probability",stay[s]>=-1e-12&&stay[s]<=1+1e-12);
   function step(cur,out){for(let s=0;s<N;s++)out[s]=cur[s]*stay[s];for(const [m,a] of moves)for(let s=0;s<N;s++)out[s^m]+=cur[s]*a[s]}
   return {step,cost,prep,work:N*moves.length};
  }
  function mix(blocks,p,prep){
   blocks=blocks.filter(m=>pop(m)>1);if(!blocks.length)p=0;
   let moves=[],cost=0;const w=(1-p)/n;
   for(let i=0;i<n;i++){moves.push([singles[i],Float64Array.from(one[i],x=>w*x)]);cost+=w*cflip(f,singles[i])}
   if(p)for(const m of blocks){let v=p/blocks.length;moves.push([m,Float64Array.from(probs(m,beta,false),x=>v*x)]);cost+=v*cflip(f,m)}
   return sparse(moves,cost,prep)
  }
  const k=[mix([],0,0),mix([N-1],.35,0),mix(groups(f,.7),.65,n+f.edges.length),mix(groups(f,1.4),.35,n+f.edges.length),mix(groups(f,2.1),.35,n+f.edges.length)];
  // Greedy disjoint pairs (strongest edges first) plus singleton leftovers.
  let used=0,bs=[];for(const [i,j] of [...f.edges].sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])||a[0]-b[0]||a[1]-b[1])){let m=(1<<i)|(1<<j);if(!(used&m)){used|=m;bs.push(m)}}
  for(const m of singles)if(!(used&m))bs.push(m);
  let moves=[],cost=0;for(const b of bs){const masks=[];for(let m=b;m;m=(m-1)&b)masks.push(m);const w=1/bs.length;cost+=w*cflip(f,b)*masks.length;
   const den=Float64Array.from(E,(e,s)=>1+sum(masks.map(m=>Math.exp(-beta*(E[s^m]-e)))));
   for(const m of masks)moves.push([m,Float64Array.from(E,(e,s)=>w*Math.exp(-beta*(E[s^m]-e))/den[s])]);
  }
  k.push(sparse(moves,cost,n+f.edges.length));
  // Greedy coloring; within each color individual Gibbs updates commute.
  const colors=[];for(let i=0;i<n;i++){const forbid=new Set();for(const [a,b] of f.edges){if(a===i&&b<i)forbid.add(colors[b]);if(b===i&&a<i)forbid.add(colors[a])}let c=0;while(forbid.has(c))c++;colors.push(c)}
  for(const [a,b] of f.edges)audit("coloring",colors[a]!==colors[b]);
  const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>colors[a]-colors[b]||a-b);
  function sweep(cur,out){out.set(cur);for(const i of order){let m=1<<i,a=one[i];for(let s=0;s<N;s++)if(!(s&m)){let t=s|m,v=out[s],u=out[t];out[s]=v*(1-a[s])+u*a[t];out[t]=u*(1-a[t])+v*a[s]}}}
  k.push({step:sweep,cost:sum(singles.map(m=>cflip(f,m))),prep:n+f.edges.length,work:N*n});
  for(const q of k){let out=new Float64Array(N);q.step(pi,out);audit("stationarity",tv(out,pi)<1e-12);audit("positive_cost",q.cost>0)}
  return {k,order,one,probs};
 }
 function steps(q,b,extra){if(b<q.prep+extra){audit("infeasible_budget",true);return 0}let n=Math.floor((b-q.prep-extra)/q.cost+1e-12);audit("budget",q.prep+extra+n*q.cost<=b+1e-9);return n}
 function evaluate(f,q,requests){
  const ks=requests.map(([b,x])=>steps(q,b,x)),max=Math.max(...ks),answer=ks.map(()=>0);
  for(const start of f.starts){let cur=new Float64Array(f.N),out=new Float64Array(f.N);cur[start]=1;let prev=1;
   for(let i=0;i<=max;i++){let d=tv(cur,f.pi);audit("mass",Math.abs(sum(cur)-1)<1e-10);audit("nonnegative",cur.every(x=>x>=-1e-12));audit("tv_contract",d<=prev+1e-10);prev=d;
    for(let j=0;j<ks.length;j++)if(i===ks[j])answer[j]=Math.max(answer[j],d);
    if(i<max){q.step(cur,out);[cur,out]=[out,cur]}
   }
  }return {tv:answer,work:2*max*q.work,steps:ks};
 }
 function pt(f,built){
  const {N,n,E,pi,beta}=f,hot=law(E,beta/2),coldP=built.one,hotP=Array.from({length:n},(_,i)=>built.probs(1<<i,beta/2,true));
  const charge=2*built.k[6].cost+2*(n+f.edges.length),prep=n+f.edges.length;
  const swap=new Float64Array(N*N);
  for(let a=0;a<N;a++)for(let b=0;b<N;b++)swap[a*N+b]=Math.min(1,Math.exp((beta/2)*(E[a]-E[b])));
  for(let a=0;a<N;a++)for(let b=a+1;b<N;b++)audit("pt_swap_balance",Math.abs(pi[a]*hot[b]*swap[a*N+b]-pi[b]*hot[a]*swap[b*N+a])<1e-12);
  function sweep(out){
   for(const i of built.order){let m=1<<i,p=coldP[i];for(let a=0;a<N;a++)if(!(a&m)){let t=a|m,ia=a*N,it=t*N,pa=p[a],pb=p[t];for(let b=0;b<N;b++){let v=out[ia+b],u=out[it+b];out[ia+b]=v*(1-pa)+u*pb;out[it+b]=u*(1-pb)+v*pa}}}
   for(const i of built.order){let m=1<<i,p=hotP[i];for(let a=0;a<N;a++){let ix=a*N;for(let b=0;b<N;b++)if(!(b&m)){let t=b|m,v=out[ix+b],u=out[ix+t];out[ix+b]=v*(1-p[b])+u*p[t];out[ix+t]=u*(1-p[t])+v*p[b]}}}
   for(let a=0;a<N;a++)for(let b=a+1;b<N;b++){let i=a*N+b,j=b*N+a,v=out[i],u=out[j];out[i]=v*(1-swap[i])+u*swap[j];out[j]=u*(1-swap[j])+v*swap[i]}
  }
  const prod=new Float64Array(N*N);for(let a=0;a<N;a++)for(let b=0;b<N;b++)prod[a*N+b]=pi[a]*hot[b];
  let copy=prod.slice();sweep(copy);audit("pt_stationary",tv(copy,prod)<1e-11);
  const ks=budgets.map(b=>steps({cost:charge,prep},b,0)),max=Math.max(...ks),answer=ks.map(()=>0);
  for(const start of f.starts){let cur=new Float64Array(N*N);cur[start*N+start]=1;
   for(let i=0;i<=max;i++){audit("pt_mass",Math.abs(sum(cur)-1)<1e-10);audit("pt_nonnegative",cur.every(x=>x>=-1e-12));
    if(ks.includes(i)){let marginal=new Float64Array(N);for(let a=0;a<N;a++)for(let b=0;b<N;b++)marginal[a]+=cur[a*N+b];for(let j=0;j<ks.length;j++)if(i===ks[j])answer[j]=Math.max(answer[j],tv(marginal,pi))}
    if(i<max)sweep(cur);
   }
  }return {tv:answer,steps:ks,charge,prep};
 }
 const trainSpec=[["ring",1101],["glass",1201],["independent",1301]],testSpec=[["ring",2101],["glass",2201],["independent",2301],["modular",2401],["grid",2501]];
 const seeds=[...trainSpec.flatMap(([_,s])=>Array.from({length:12},(_,i)=>s+i)),...testSpec.flatMap(([_,s])=>Array.from({length:8},(_,i)=>s+i))];audit("split",new Set(seeds).size===seeds.length);
 const train=[];let teacherWork=0;
 for(const [family,s] of trainSpec)for(let i=0;i<12;i++){const f=fixture(6,s+i,family),b=build(f),x=features(f),y=b.k.map(q=>{let r=evaluate(f,q,[[512,0]]);teacherWork+=r.work;return r.tv[0]});train.push({seed:f.seed,family,x,y})}
 function fitStump(){
  let best=null;for(let j=0;j<F;j++){let sorted=[...new Set(train.map(r=>r.x[j]))].sort((a,b)=>a-b);let ts=[-1,...sorted.slice(1).map((v,i)=>(v+sorted[i])/2),2];
   for(const t of ts){let l=train.filter(r=>r.x[j]<=t),r=train.filter(r=>r.x[j]>t),ls=names.map((_,a)=>sum(l.map(v=>v.y[a]))),rs=names.map((_,a)=>sum(r.map(v=>v.y[a]))),a=argmin(ls),b=argmin(rs),loss=(ls[a]+rs[b])/train.length;if(!best||loss<best.loss)best={j,t,a,b,loss}}
  }return best;
 }
 // MLP h=8, steps=1; tied RNN h=6, steps=2; both 151 params.
 function fitModel(H,T,seed){
  let offset=0;const W=offset;offset+=H*F;const B=offset;offset+=H;const R=offset;if(T>1)offset+=H*H;const V=offset;offset+=A*H;const C=offset;offset+=A;const P=offset;
  const rng=rnd(seed),w=Float64Array.from({length:P},()=>.3*(rng()-.5)),m=new Float64Array(P),v=new Float64Array(P);
  function forward(x){
   const hs=[new Float64Array(H)];for(let t=0;t<T;t++){let h=new Float64Array(H);for(let i=0;i<H;i++){let z=w[B+i];for(let j=0;j<F;j++)z+=w[W+i*F+j]*x[j];if(t)for(let j=0;j<H;j++)z+=w[R+i*H+j]*hs[t][j];h[i]=Math.tanh(z)}hs.push(h)}
   const y=Array.from({length:A},(_,a)=>{let z=w[C+a];for(let i=0;i<H;i++)z+=w[V+a*H+i]*hs[T][i];return 1/(1+Math.exp(-z))});return {hs,y};
  }
  const epochs=400,lr=.025,trainLoss=[];
  for(let e=1;e<=epochs;e++){
   const g=new Float64Array(P);let loss=0;
   for(const ex of train){
    let {hs,y}=forward(ex.x),dh=new Float64Array(H);
    for(let a=0;a<A;a++){let diff=y[a]-ex.y[a],dz=2*diff*y[a]*(1-y[a])/A/train.length;loss+=diff*diff/A/train.length;g[C+a]+=dz;for(let i=0;i<H;i++){g[V+a*H+i]+=dz*hs[T][i];dh[i]+=dz*w[V+a*H+i]}}
    for(let t=T;t>0;t--){let prev=new Float64Array(H);for(let i=0;i<H;i++){let dz=dh[i]*(1-hs[t][i]*hs[t][i]);g[B+i]+=dz;for(let j=0;j<F;j++)g[W+i*F+j]+=dz*ex.x[j];if(t>1)for(let j=0;j<H;j++){g[R+i*H+j]+=dz*hs[t-1][j];prev[j]+=dz*w[R+i*H+j]}}dh=prev}
   }
   audit("finite_grad",g.every(Number.isFinite));
   for(let j=0;j<P;j++){m[j]=.9*m[j]+.1*g[j];v[j]=.999*v[j]+.001*g[j]*g[j];w[j]-=lr*(m[j]/(1-.9**e))/(Math.sqrt(v[j]/(1-.999**e))+1e-8)}
   if(e===1||e%100===0)trainLoss.push(loss);
  }
  const mac=T*H*F+(T-1)*H*H+A*H;
  return {predict:x=>forward(x).y,weights:[...w],params:P,mac,epochs,trainLoss,training_mac_proxy:3*mac*epochs*train.length};
 }
 const stump=fitStump(),mlp=fitModel(8,1,6001),rnn=fitModel(6,2,6001);
 audit("parameter_count",mlp.params===151&&rnn.params===151);
 const rows=[];
 for(const [family,s] of testSpec)for(let i=0;i<8;i++){
  const f=fixture(8,s+i,family),built=build(f),x=features(f),p1=mlp.predict(x),p2=rnn.predict(x),choices={stump:x[stump.j]<=stump.t?stump.a:stump.b,mlp:argmin(p1),rnn:argmin(p2)};
  const base=built.k.map(q=>evaluate(f,q,budgets.map(b=>[b,0])).tv);
  const feat=4*(f.n+f.edges.length),controllers={};
  for(const [name,a] of Object.entries(choices)){let mac=name==="stump"?1:name==="mlp"?mlp.mac:rnn.mac;
   let costs=[0,feat+mac/16,feat+mac],req=costs.flatMap(c=>budgets.map(b=>[b,c])),z=evaluate(f,built.k[a],req);
   controllers[name]={action:names[a],mac,costs,tv:[z.tv.slice(0,3),z.tv.slice(3,6),z.tv.slice(6,9)],steps:z.steps};
  }
  rows.push({family,seed:f.seed,x,starts:f.starts,static:Object.fromEntries(names.map((n,j)=>[n,base[j]])),pt:pt(f,built),oracle:budgets.map((_,j)=>Math.min(...base.map(r=>r[j]))),controllers,predictions:{mlp:p1,rnn:p2}});
 }
 const summary={},gate={};const staticNames=[...names,"pt"];
 function values(r,n,j){return n==="pt"?r.pt.tv[j]:staticNames.includes(n)?r.static[n][j]:n==="oracle"?r.oracle[j]:r.controllers[n].tv[1][j]}
 function bootstrap(ds,seed){const rng=rnd(seed),z=[];for(let b=0;b<2000;b++){let x=0;for(let i=0;i<ds.length;i++)x+=ds[Math.floor(rng()*ds.length)];z.push(x/ds.length)}z.sort((a,b)=>a-b);return [z[50],z[1950]]}
 for(const [family,s] of testSpec){
  const rr=rows.filter(r=>r.family===family),all=[...staticNames,"stump","mlp","rnn","oracle"];
  let tab=Object.fromEntries(all.map(n=>[n,budgets.map((_,j)=>mean(rr.map(r=>values(r,n,j))))]));
  const other=[...staticNames,"stump","mlp"],best=other[argmin(other.map(n=>tab[n][1]))],staticBest=staticNames[argmin(staticNames.map(n=>tab[n][1]))],diff=rr.map(r=>values(r,best,1)-values(r,"rnn",1)),reg=rr.map(r=>(values(r,"rnn",1)-values(r,staticBest,1))/Math.max(values(r,staticBest,1),1e-9)).sort((a,b)=>a-b);
  summary[family]={primary:tab,controller_sensitivity:Object.fromEntries(["stump","mlp","rnn"].map(n=>[n,[0,1,2].map(k=>mean(rr.map(r=>r.controllers[n].tv[k][1])))])),action_counts:Object.fromEntries(["stump","mlp","rnn"].map(n=>[n,Object.fromEntries(names.map(a=>[a,rr.filter(r=>r.controllers[n].action===a).length]))]))};
  gate[family]={best_nonrecurrent:best,best_static:staticBest,relative_reduction:1-tab.rnn[1]/Math.max(tab[best][1],1e-9),paired_tv_improvement_ci:bootstrap(diff,s^123456),median_relative_regression:(reg[3]+reg[4])/2};
 }
 const passed=gate.modular.relative_reduction>=.2&&gate.grid.relative_reduction>=.2&&gate.glass.median_relative_regression<=.05&&gate.independent.median_relative_regression<=.05;
 return {study:"PHYCOMP-01B CPU",budgets,teacher_work:teacherWork,train,stump,models:{mlp:{...mlp,predict:undefined},rnn:{...rnn,predict:undefined}},rows,summary,gate,verdict:passed?"PROXY_GATE_PASS":"PROXY_GATE_FAIL",checks};
}
console.log(JSON.stringify(campaign(),(k,v)=>typeof v==="number"?+v.toFixed(9):v,2));
