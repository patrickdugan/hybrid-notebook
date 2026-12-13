"use strict";
function campaign(stage, fit, familyIndex) {
 const F=10,A=7,budgets=[512,1024], names=["gibbs","global","graph07","graph14","graph21","pair","color"];
 const checks={}, audit=(k,b)=>{if(!b)throw Error(k);checks[k]=(checks[k]||0)+1};
 const rnd=s=>{let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296}};
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length, sum=a=>a.reduce((s,x)=>s+x,0);
 const argmin=a=>a.reduce((j,x,i)=>x<a[j]?i:j,0), round=x=>+x.toFixed(9);
 const bit=(x,i)=>(x>>i)&1, pop=x=>{let n=0;while(x){x&=x-1;n++}return n};
 const tv=(x,p)=>.5*x.reduce((s,v,i)=>s+Math.abs(v-p[i]),0);
 function law(E,beta){const m=Math.min(...E),p=Float64Array.from(E,e=>Math.exp(-beta*(e-m))),z=sum(p);for(let i=0;i<p.length;i++)p[i]/=z;audit("normalize",Math.abs(sum(p)-1)<1e-12);return p}
 function fixture(n,seed,family,graphOnly=false){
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
  const beta=.8+.5*rng(),N=1<<n;if(graphOnly)return {n,N,seed,family,h,edges,beta};const E=new Float64Array(N);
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
 function ptCurve(f,built,fraction){
  const {N,n,E,pi,beta}=f,hot=law(E,beta*fraction),coldP=built.one,hotP=Array.from({length:n},(_,i)=>built.probs(1<<i,beta*fraction,true));
  const charge=2*built.k[6].cost+2*(n+f.edges.length),prep=n+f.edges.length;
  const swap=new Float64Array(N*N);
  for(let a=0;a<N;a++)for(let b=0;b<N;b++)swap[a*N+b]=Math.min(1,Math.exp((beta-beta*fraction)*(E[a]-E[b])));
  for(let a=0;a<N;a++)for(let b=a+1;b<N;b++)audit("pt_swap_balance",Math.abs(pi[a]*hot[b]*swap[a*N+b]-pi[b]*hot[a]*swap[b*N+a])<1e-12);
  function sweep(out){
   for(const i of built.order){let m=1<<i,p=coldP[i];for(let a=0;a<N;a++)if(!(a&m)){let t=a|m,ia=a*N,it=t*N,pa=p[a],pb=p[t];for(let b=0;b<N;b++){let v=out[ia+b],u=out[it+b];out[ia+b]=v*(1-pa)+u*pb;out[it+b]=u*(1-pb)+v*pa}}}
   for(const i of built.order){let m=1<<i,p=hotP[i];for(let a=0;a<N;a++){let ix=a*N;for(let b=0;b<N;b++)if(!(b&m)){let t=b|m,v=out[ix+b],u=out[ix+t];out[ix+b]=v*(1-p[b])+u*p[t];out[ix+t]=u*(1-p[t])+v*p[b]}}}
   for(let a=0;a<N;a++)for(let b=a+1;b<N;b++){let i=a*N+b,j=b*N+a,v=out[i],u=out[j];out[i]=v*(1-swap[i])+u*swap[j];out[j]=u*(1-swap[j])+v*swap[i]}
  }
  const prod=new Float64Array(N*N);for(let a=0;a<N;a++)for(let b=0;b<N;b++)prod[a*N+b]=pi[a]*hot[b];
  let copy=prod.slice();sweep(copy);audit("pt_stationary",tv(copy,prod)<1e-11);
  const max=steps({cost:charge,prep},1024,0),answer=Array(max+1).fill(0);
  for(const start of f.starts){let cur=new Float64Array(N*N);cur[start*N+start]=1;
   for(let i=0;i<=max;i++){audit("pt_mass",Math.abs(sum(cur)-1)<1e-10);audit("pt_nonnegative",cur.every(x=>x>=-1e-12));
    {let marginal=new Float64Array(N);for(let a=0;a<N;a++)for(let b=0;b<N;b++)marginal[a]+=cur[a*N+b];answer[i]=Math.max(answer[i],tv(marginal,pi))}
    if(i<max)sweep(cur);
   }
  }return {vals:answer,cost:charge,prep};
 }

 const fams=["ring","glass","independent","modular","grid"],grid=[0,16,32,64,96,128],fractions=[.2,.5,.8];
 const menu=[...names];for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)menu.push(names[a]+"+"+names[b]);
 const expanded=[...menu,"signed_cluster","tuned_pt"];
 const hash=x=>{x=(x^(x>>>16))>>>0;x=Math.imul(x,0x7feb352d)>>>0;x=(x^(x>>>15))>>>0;x=Math.imul(x,0x846ca68b)>>>0;return ((x^(x>>>16))>>>0)||1};
 const work={dev:0,test:0,bond_leaves:0,orientation_leaves:0,partitions:0};
 function relabel(n,logical,family){
  let f=fixture(n,hash(logical),family),r=rnd(hash(logical^0x59e7c120)),perm=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){let j=Math.floor(r()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
  const permute=s=>perm.reduce((v,p,i)=>v|(bit(s,i)<<p),0);
  const h=Array(n);f.h.forEach((v,i)=>h[perm[i]]=v);
  const edges=f.edges.map(([i,j,J])=>[Math.min(perm[i],perm[j]),Math.max(perm[i],perm[j]),J]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let E=new Float64Array(f.N);
  for(let s=0;s<f.N;s++){let e=0;for(let i=0;i<n;i++)e-=h[i]*(2*bit(s,i)-1);for(const [i,j,J] of edges)e-=J*(2*bit(s,i)-1)*(2*bit(s,j)-1);E[s]=e}
  for(let s=0;s<f.N;s++)audit("relabel_energy",Math.abs(E[permute(s)]-f.E[s])<1e-10);
  const pi=law(E,f.beta),ground=argmin(E);
  return {...f,seed:logical,hashed_seed:hash(logical),h,edges,E,pi,starts:[ground,ground^(f.N-1)],perm};
 }
 function blend(f,a,b,w){
  const tmp1=new Float64Array(f.N),tmp2=new Float64Array(f.N);
  const q={cost:w*a.cost+(1-w)*b.cost,prep:a.prep+b.prep,work:a.work+b.work,step(cur,out){a.step(cur,tmp1);b.step(cur,tmp2);for(let i=0;i<f.N;i++)out[i]=w*tmp1[i]+(1-w)*tmp2[i]}};
  const st=new Float64Array(f.N);q.step(f.pi,st);audit("mixture_stationary",tv(st,f.pi)<1e-12);return q;
 }
 function curve(f,q,kind){
  const k=Math.max(0,Math.floor((1024-q.prep)/q.cost+1e-12)),vals=new Float64Array(k+1);
  for(const start of f.starts){let cur=new Float64Array(f.N),out=new Float64Array(f.N);cur[start]=1;let prev=1;
   for(let s=0;s<=k;s++){let d=tv(cur,f.pi);audit("curve_mass",Math.abs(sum(cur)-1)<1e-10);audit("curve_nonnegative",cur.every(x=>x>=-1e-12));audit("curve_contract",d<=prev+1e-10);prev=d;vals[s]=Math.max(vals[s],d);
    if(s<k){q.step(cur,out);[cur,out]=[out,cur]}
   }
  }work[kind]+=2*k*q.work;return {cost:q.cost,prep:q.prep,vals};
 }
 function at(c,b,over){
  if(b<over+c.prep)return c.vals[0];
  const k=Math.min(c.vals.length-1,Math.floor((b-over-c.prep)/c.cost+1e-12));return c.vals[k];
 }
 function actual(c,b,over){
  const feasible=b>=over+c.prep;
  if(feasible){let k=Math.min(c.vals.length-1,Math.floor((b-over-c.prep)/c.cost+1e-12));audit("policy_budget",over+c.prep+k*c.cost<=b+1e-9)}
  else audit("infeasible_policy_flag",true);
  return {tv:at(c,b,over),feasible};
 }

 const spin=(s,i)=>2*bit(s,i)-1;
 function clusterSampler(f){
  const {n,edges,h,beta}=f,occ=edges.map(e=>-Math.expm1(-2*beta*Math.abs(e[2]))),par=new Int32Array(n),fields=new Float64Array(n),masks=new Int32Array(n);
  function root(x){while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x}
  return function(s,rng){
   for(let i=0;i<n;i++){par[i]=i;fields[i]=0;masks[i]=0}
   for(let k=0;k<edges.length;k++){let [i,j,J]=edges[k];if(spin(s,i)*spin(s,j)*J>0&&rng()<occ[k])par[root(i)]=root(j)}
   for(let i=0;i<n;i++){let a=root(i);fields[a]+=h[i]*spin(s,i);masks[a]|=1<<i}
   for(let i=0;i<n;i++)if(masks[i]&&rng()<1/(1+Math.exp(2*beta*fields[i])))s^=masks[i];
   return s;
  }
 }
 function value(c,b,over){
  if(b<over+c.prep)return null;
  let k=Math.min(c.vals.length-1,Math.floor((b-over-c.prep)/c.cost+1e-12));
  audit("price",over+c.prep+k*c.cost<=b+1e-9);return c.vals[k];
 }
 function sampleGraph(n,seed,family){
  let f=fixture(n,hash(seed),family,true),r=rnd(hash(seed^0x59e7c120)),perm=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){let j=Math.floor(r()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
  const h=Array(n);f.h.forEach((v,i)=>h[perm[i]]=v);
  const edges=f.edges.map(([i,j,J])=>[Math.min(perm[i],perm[j]),Math.max(perm[i],perm[j]),J]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return {...f,h,edges,seed};
 }
 function samplers(f,hot){
  const {n,N,edges,h,beta}=f,all=N-1,single=Array.from({length:n},(_,i)=>1<<i);
  function compile(B){const sites=[];for(let i=0;i<n;i++)if(bit(B,i))sites.push(i);return {B,sites,cross:edges.filter(([i,j])=>bit(B,i)!==bit(B,j))}}
  const ss=single.map(compile),global=compile(all),blocks=groups(f,1.4).filter(m=>pop(m)>1).map(compile);
  function update(s,c,b,heat,rng){let d=0;for(const i of c.sites)d+=h[i]*spin(s,i);for(const [i,j,J] of c.cross)d+=J*spin(s,i)*spin(s,j);d*=2*b;return rng()<(heat?1/(1+Math.exp(d)):Math.min(1,Math.exp(-d)))?s^c.B:s}
  function gibbs(s,rng){return update(s,ss[Math.floor(rng()*n)],beta,true,rng)}
  function glob(s,rng){return rng()<.35?update(s,global,beta,false,rng):gibbs(s,rng)}
  function graph14(s,rng){return blocks.length&&rng()<.35?update(s,blocks[Math.floor(rng()*blocks.length)],beta,false,rng):gibbs(s,rng)}
  const colors=[];for(let i=0;i<n;i++){const forbid=new Set();for(const [a,b] of edges){if(a===i&&b<i)forbid.add(colors[b]);if(b===i&&a<i)forbid.add(colors[a])}let c=0;while(forbid.has(c))c++;colors.push(c)}
  const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>colors[a]-colors[b]||a-b);
  function sweep(s,b,rng){for(const i of order)s=update(s,ss[i],b,true,rng);return s}
  function energy(s){let e=0;for(let i=0;i<n;i++)e-=h[i]*spin(s,i);for(const [i,j,J] of edges)e-=J*spin(s,i)*spin(s,j);return e}
  const cl=clusterSampler(f);
  return {"signed_cluster":(state,r)=>{state[0]=cl(state[0],r)},
   "global+graph14":(state,r)=>{state[0]=r()<.5?glob(state[0],r):graph14(state[0],r)},
   "gibbs+global":(state,r)=>{state[0]=r()<.5?gibbs(state[0],r):glob(state[0],r)},
   "color":(state,r)=>{state[0]=sweep(state[0],beta,r)},
   "tuned_pt":(state,r)=>{let a=sweep(state[0],beta,r),b=sweep(state[1],beta*hot,r);if(r()<Math.min(1,Math.exp(beta*(1-hot)*(energy(a)-energy(b))))){state[0]=b;state[1]=a}else{state[0]=a;state[1]=b}}
  };
 }

 const partialNames=["half","cut07","cut14","forest0","forest25","field"];
 const oldMenu=expanded.slice(),allMenu=[...oldMenu,...partialNames,"cluster+globalgraph","cut07+globalgraph"];
 function fractionsFor(f,name){
  const es=f.edges;
  if(name==="signed_cluster")return es.map(()=>1);
  if(name==="half")return es.map(()=>.5);
  if(name==="field")return es.map(()=>0);
  if(name==="cut07"||name==="cut14")return es.map(e=>+(Math.abs(e[2])>=(name==="cut07"?.7:1.4)));
  if(name!=="forest0"&&name!=="forest25")throw Error("partial name");
  const p=Array.from({length:f.n},(_,i)=>i),root=i=>{while(p[i]!==i)i=p[i];return i},adj=Array.from({length:f.n},()=>[]);
  const sorted=[...es].sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])||a[0]-b[0]||a[1]-b[1]);
  for(const [i,j,J] of sorted){const a=root(i),b=root(j);if(a===b)continue;p[a]=b;adj[i].push([j,Math.sign(J)]);adj[j].push([i,Math.sign(J)])}
  const g=Array(f.n).fill(0);
  for(let i=0;i<f.n;i++)if(!g[i]){g[i]=1;const q=[i];for(let k=0;k<q.length;k++)for(const [j,sg] of adj[q[k]])if(!g[j]){g[j]=g[q[k]]*sg;q.push(j)}}
  return es.map(([i,j,J])=>g[i]*g[j]===Math.sign(J)?1:name==="forest0"?0:.25);
 }
 function splitEnergy(f,name){
  const r=fractionsFor(f,name),active=[],res=[];
  for(let i=0;i<r.length;i++){const [a,b,J]=f.edges[i];if(r[i]>0)active.push([a,b,r[i]*J]);if(r[i]<1)res.push([a,b,(1-r[i])*J])}
  const er=s=>{let e=0;for(const [i,j,J] of res)e-=J*spin(s,i)*spin(s,j);return e};
  const total=sum(f.edges.map(e=>Math.abs(e[2]))),retained=sum(active.map(e=>Math.abs(e[2])));
  const prep=name==="signed_cluster"?f.n+f.edges.length:2*(f.n+f.edges.length)+(name.startsWith("forest")?f.edges.length*Math.ceil(Math.log2(Math.max(2,f.edges.length))):0);
  return {r,active,res,er,retained:total?retained/total:1,prep,cost:4*f.n+3*active.length+2*res.length};
 }
 function partialSampler(f,name){
  const z=splitEnergy(f,name),draw=clusterSampler({...f,edges:z.active});
  return {draw(s,rng){const t=draw(s,rng);const accept=z.res.length===0||rng()<Math.min(1,Math.exp(-f.beta*(z.er(t)-z.er(s))));return {s:accept?t:s,accept,changed:accept&&t!==s}},z};
 }
 function partial(f,name){
  const {n,N,h,beta,pi}=f,z=splitEnergy(f,name),edges=z.active,m=edges.length;
  const Er=Float64Array.from({length:N},(_,s)=>z.er(s)),E0=Float64Array.from(f.E,(v,s)=>v-Er[s]),pi0=law(E0,beta),occ=edges.map(e=>-Math.expm1(-2*beta*Math.abs(e[2])));
  for(let s=0;s<N;s++){let e=0;for(let i=0;i<n;i++)e-=h[i]*spin(s,i);for(const [i,j,J] of edges)e-=J*spin(s,i)*spin(s,j);audit("split_energy",Math.abs(e+Er[s]-f.E[s])<1e-10)}
  const partitions=new Map(),Q=new Float64Array(N*N),P=new Float64Array(N*N);let clusterSize=0,accept=0,move=0;
  function components(bonds){
   if(partitions.has(bonds))return partitions.get(bonds);
   const p=Array.from({length:n},(_,i)=>i),root=i=>{while(p[i]!==i)i=p[i];return i};
   for(let k=0;k<m;k++)if(bonds&(1<<k)){const [a,b]=edges[k];p[root(a)]=root(b)}
   const bs=new Map();for(let i=0;i<n;i++){const a=root(i);bs.set(a,(bs.get(a)||0)|(1<<i))}
   const masks=[...bs.values()],out={masks,max:Math.max(...masks.map(pop))};partitions.set(bonds,out);return out;
  }
  for(let s=0;s<N;s++){
   const sat=[];for(let k=0;k<m;k++){const [a,b,J]=edges[k];if(spin(s,a)*spin(s,b)*J>0)sat.push(k)}
   const field=new Float64Array(N);for(let B=1;B<N;B++){const low=B&-B,i=31-Math.clz32(low);field[B]=field[B^low]+h[i]*spin(s,i)}
   const flip=Float64Array.from(field,x=>1/(1+Math.exp(2*beta*x))),ix=s*N;
   function bonds(i,B,p){
    if(i===sat.length){work.bond_leaves++;const c=components(B);clusterSize+=pi[s]*p*c.max/n;
     function orientations(k,t,w){if(k===c.masks.length){Q[ix+t]+=w;work.orientation_leaves++;return}const mask=c.masks[k],v=flip[mask];orientations(k+1,t,w*(1-v));orientations(k+1,t^mask,w*v)}
     orientations(0,s,p);return;
    }
    const k=sat[i],q=occ[k];bonds(i+1,B,p*(1-q));bonds(i+1,B|(1<<k),p*q);
   }
   bonds(0,0,1);let qsum=0,psum=0;
   for(let t=0;t<N;t++){
    const q=Q[ix+t],a=Math.min(1,Math.exp(-beta*(Er[t]-Er[s]))),v=q*a;
    audit("proposal_entry",q>=0&&q<=1+1e-10);qsum+=q;
    P[ix+t]+=v;P[ix+s]+=q-v;accept+=pi[s]*v;if(t!==s)move+=pi[s]*v;
    if(name==="field"||!m)audit("field_proposal_product",Math.abs(q-pi0[t])<1e-10);
   }
   for(let t=0;t<N;t++){const v=P[ix+t];audit("corrected_entry",v>=-1e-15&&v<=1+1e-10);psum+=v;if(!f.edges.length)audit("zero_edge_target",Math.abs(v-pi[t])<1e-10);if(name==="signed_cluster")audit("full_strength_identity",Math.abs(v-Q[ix+t])<1e-10)}
   audit("proposal_row",Math.abs(qsum-1)<1e-10);audit("corrected_row",Math.abs(psum-1)<1e-10);
  }
  work.partitions+=partitions.size;
  for(let s=0;s<N;s++)for(let t=s+1;t<N;t++){
   audit("proposal_balance",Math.abs(pi0[s]*Q[s*N+t]-pi0[t]*Q[t*N+s])<1e-10);
   audit("corrected_balance",Math.abs(pi[s]*P[s*N+t]-pi[t]*P[t*N+s])<1e-10);
  }
  function step(cur,out){out.fill(0);for(let s=0;s<N;s++){const a=cur[s];if(!a)continue;for(let t=0;t<N;t++)out[t]+=a*P[s*N+t]}}
  const stat=new Float64Array(N);step(pi,stat);audit("corrected_stationary",tv(stat,pi)<1e-10);
  let refTV=null;
  if(n===6){
   const s=f.starts[0],sat=[];for(let k=0;k<m;k++){const [i,j,J]=edges[k];if(spin(s,i)*spin(s,j)*J>0)sat.push(k)}
   const fw=Float64Array.from({length:N},(_,t)=>{let v=0;for(let i=0;i<n;i++)v+=h[i]*spin(t,i);return Math.exp(beta*v)}),ref=new Float64Array(N);
   for(let b=0;b<(1<<sat.length);b++){
    let w=1;const occupied=[];for(let k=0;k<sat.length;k++){const e=sat[k];if(bit(b,k)){w*=occ[e];occupied.push(e)}else w*=1-occ[e]}
    const allowed=[];let norm=0;for(let t=0;t<N;t++)if(occupied.every(k=>{const [i,j,J]=edges[k];return spin(t,i)*spin(t,j)*J>0})){allowed.push(t);norm+=fw[t]}
    for(const t of allowed){const q=w*fw[t]/norm,a=Math.min(1,Math.exp(-beta*(Er[t]-Er[s])));ref[t]+=q*a;ref[s]+=q*(1-a)}
   }
   refTV=tv(ref,P.subarray(s*N,(s+1)*N));audit("independent_row_reference",refTV<1e-10);
  }
  const sampler=partialSampler(f,name),s=f.starts[0],mc=new Float64Array(N),rng=rnd(hash(f.seed^0x3d21aab1^((partialNames.indexOf(name)+2)*0x13579))),M=8192;
  for(let i=0;i<M;i++)mc[sampler.draw(s,rng).s]++;
  for(let t=0;t<N;t++)mc[t]/=M;
  const mcTV=tv(mc,P.subarray(s*N,(s+1)*N));audit("stochastic_row",mcTV<.14);
  audit("diagnostic_range",accept>=0&&accept<=1+1e-9&&move>=0&&move<=accept+1e-9&&clusterSize>=1/n-1e-9&&clusterSize<=1+1e-9);
  return {step,prep:z.prep,cost:z.cost,work:N*N,diag:{active:m,residual:z.res.length,retained:z.retained,accept,move,largest_component:clusterSize,refTV,mcTV}};
 }
 function allCurves(f,kind,withOld){
  const qs=new Map(),diag={};
  if(withOld){
   const built=build(f);
   for(let i=0;i<names.length;i++)qs.set(names[i],built.k[i]);
   for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)qs.set(names[a]+"+"+names[b],blend(f,built.k[a],built.k[b],.5));
   const c=partial(f,"signed_cluster");qs.set("signed_cluster",c);diag.signed_cluster=c.diag;
   for(const a of partialNames){const q=partial(f,a);qs.set(a,q);diag[a]=q.diag}
   qs.set("cluster+globalgraph",blend(f,c,qs.get("global+graph14"),.5));
   qs.set("cut07+globalgraph",blend(f,qs.get("cut07"),qs.get("global+graph14"),.5));
   const cs=new Map([...qs].map(([a,q])=>[a,curve(f,q,kind)]));cs.set("tuned_pt",ptCurve(f,built,.2));return {cs,diag};
  }
  return null;
 }
 function atQuality(c,target=.01){return Array.from(c.vals).findIndex(v=>v<=target)}
 function compactRow(f,kind){
  const {cs,diag}=allCurves(f,kind,true);
  const stat=Object.fromEntries(allMenu.map(a=>[a,budgets.map(b=>value(cs.get(a),b,0))]));
  function getOracle(menu){return budgets.map(b=>grid.map(over=>{const vs=menu.map(a=>value(cs.get(a),b,over)),eligible=vs.map(v=>v===null?Infinity:v),a=argmin(eligible);return {tv:eligible[a],action:menu[a]}}))}
  const oracleOld=getOracle(oldMenu),oracleNew=getOracle(allMenu);
  for(let i=0;i<budgets.length;i++)for(let j=0;j<grid.length;j++)audit("oracle_expansion",oracleNew[i][j].tv<=oracleOld[i][j].tv+1e-12);
  return {family:f.family,n:f.n,seed:f.seed,hashed_seed:f.hashed_seed,edges:f.edges.length,starts:f.starts,stat,oracleOld,oracleNew,diag,prices:Object.fromEntries(allMenu.map(a=>[a,{prep:cs.get(a).prep,cost:cs.get(a).cost,steps01:atQuality(cs.get(a))}]))};
 }
 const newNames=[...partialNames,"cluster+globalgraph","cut07+globalgraph"];
 function summarize(rows,choice){
  const means=Object.fromEntries(allMenu.map(a=>[a,budgets.map((_,i)=>mean(rows.map(r=>r.stat[a][i])))]));
  const best=(menu,i)=>menu.reduce((a,b)=>means[b][i]<means[a][i]?b:a);
  const oldBest=budgets.map((_,i)=>best(oldMenu,i)),newBest=budgets.map((_,i)=>best(allMenu,i));
  const rel=(v,b)=>b<1e-6?null:1-v/b;
  const oracles=key=>budgets.map((_,i)=>grid.map((_,j)=>mean(rows.map(r=>r[key][i][j].tv))));
  const oo=oracles("oracleOld"),on=oracles("oracleNew");
  return {count:rows.length,means,oldBest,newBest,staticGain:budgets.map((_,i)=>rel(means[newBest[i]][i],means[oldBest[i]][i])),chosenGain:choice?budgets.map((_,i)=>rel(means[choice][i],means[oldBest[i]][i])):null,oracleOld:oo,oracleNew:on,oracleGain:budgets.map((_,i)=>grid.map((_,j)=>rel(on[i][j],oo[i][j]))),headroom:budgets.map((_,i)=>grid.map((_,j)=>rel(on[i][j],means[newBest[i]][i]))),diagMeans:Object.fromEntries(["signed_cluster",...partialNames].map(a=>[a,Object.fromEntries(["accept","move","largest_component","retained"].map(k=>[k,mean(rows.map(r=>r.diag[a][k]))]))]))};
 }
 function actualSampler(f,name){
  if(name==="signed_cluster"||partialNames.includes(name)){const p=partialSampler(f,name);return (st,r)=>{const z=p.draw(st[0],r);st[0]=z.s;return z.accept}}
  const old=samplers(f,.2);
  if(name==="cluster+globalgraph"||name==="cut07+globalgraph"){
   const p=partialSampler(f,name==="cluster+globalgraph"?"signed_cluster":"cut07");
   return (st,r)=>{if(r()<.5){const z=p.draw(st[0],r);st[0]=z.s;return z.accept}old["global+graph14"](st,r);return null};
  }
  if(!old[name])throw Error("sampler "+name);
  return (st,r)=>{old[name](st,r);return null};
 }
 const clock=typeof performance!=="undefined"&&typeof performance.now==="function"?()=>performance.now():()=>Date.now();
 const clockType=typeof performance!=="undefined"&&typeof performance.now==="function"?"performance.now":"Date.now";
 if(stage==="dev"){
  if(familyIndex<0||familyIndex>=5)throw Error("family");
  const rows=[];for(let i=0;i<4;i++)rows.push(compactRow(relabel(6,11100+100*familyIndex+i,fams[familyIndex]),"dev"));
  return {study:"01E dev",family:fams[familyIndex],menu:allMenu,newNames,rows,checks,work};
 }
 if(stage==="test"){
  if(!fit||!newNames.includes(fit.choice))throw Error("frozen choice");
  const rows=[];for(const n of [6,8])for(let i=0;i<4;i++)rows.push(compactRow(relabel(n,(n===6?12100:13100)+100*familyIndex+i,fams[familyIndex]),"test"));
  return {study:"01E test",family:fams[familyIndex],choice:fit.choice,menu:allMenu,budgets,grid,rows,summary:{pooled:summarize(rows,fit.choice),n6:summarize(rows.filter(r=>r.n===6),fit.choice),n8:summarize(rows.filter(r=>r.n===8),fit.choice)},checks,work};
 }
 if(stage==="timing"){
  const methods=["signed_cluster",...partialNames,"global+graph14","gibbs+global","color","tuned_pt"];
  const rows=[];
  for(let i=0;i<4;i++){
   const f=relabel(8,13100+100*familyIndex+i,fams[familyIndex]),trials=Object.fromEntries(methods.map(a=>[a,[]]));
   for(let k=0;k<3;k++)for(let j=0;j<methods.length;j++){
    const a=methods[(j+k)%methods.length],t0=clock(),fn=actualSampler(f,a),setup=clock()-t0,r=rnd(hash(f.seed+k*103+j+1)),st=[Math.floor(r()*f.N),Math.floor(r()*f.N)];
    for(let q=0;q<300;q++)fn(st,r);
    let changes=0,accepts=0,ac=0;const start=clock();
    for(let q=0;q<3000;q++){const prev=st[0],ok=fn(st,r);if(ok!==null){ac++;accepts+=+ok}changes+=+(st[0]!==prev)}
    trials[a].push({ms:clock()-start,setup,changes,accept:ac?accepts/ac:null,final:st[0]});
   }
   rows.push({seed:f.seed,n:8,edges:f.edges.length,trials});
  }return {study:"01E timing",family:fams[familyIndex],clock:clockType,steps:3000,warmup:300,rows};
 }
 if(stage==="large"){
  if(!fit)throw Error("choice");
  const f=relabel(16,14100+100*familyIndex,fams[familyIndex]),methods=["signed_cluster",fit.choice,"global+graph14"],Emean=sum(f.E.map((e,s)=>e*f.pi[s])),Smean=Array.from({length:f.n},(_,i)=>sum(f.pi.map((p,s)=>p*spin(s,i))));
  const rows=[];
  for(const a of [...new Set(methods)]){
   const fn=actualSampler(f,a),chains=[];
   for(let k=0;k<4;k++){
    const r=rnd(hash(f.seed+1009*k+3)),s=k<2?Math.floor(r()*f.N):k===2?0xaaaa:0x5555,st=[s,s];
    for(let i=0;i<2000;i++)fn(st,r);
    let energy=0,changes=0,accepts=0,ac=0;const spinMean=Array(f.n).fill(0);
    for(let i=0;i<8000;i++){const prev=st[0],ok=fn(st,r);changes+=+(st[0]!==prev);if(ok!==null){ac++;accepts+=+ok}energy+=f.E[st[0]]/8000;for(let j=0;j<f.n;j++)spinMean[j]+=spin(st[0],j)/8000}
    chains.push({energy,spinMean,energyError:Math.abs(energy-Emean)/f.n,spinMAE:mean(spinMean.map((x,i)=>Math.abs(x-Smean[i]))),movement:changes/8000,accept:ac?accepts/ac:null});
   }
   const pair=chains.flatMap((x,i)=>chains.slice(i+1).map(y=>mean(x.spinMean.map((v,j)=>Math.abs(v-y.spinMean[j])))));
   rows.push({action:a,chains,worstEnergyErrorPerSpin:Math.max(...chains.map(x=>x.energyError)),worstSpinMAE:Math.max(...chains.map(x=>x.spinMAE)),maxBetweenChainSpinMAE:Math.max(...pair)});
  }
  return {study:"01E n16 diagnostic",family:f.family,seed:f.seed,hashed_seed:f.hashed_seed,n:f.n,edges:f.edges.length,Emean,Smean,rows,checks};
 }
 throw Error("stage");
}
if(typeof require!=="undefined"&&require.main===module){const stage=process.argv[2],j=Number(process.argv[3]),fit=process.argv[4]?JSON.parse(require("node:fs").readFileSync(process.argv[4],"utf8")):null;console.log(JSON.stringify(campaign(stage,fit,j),null,2));}
