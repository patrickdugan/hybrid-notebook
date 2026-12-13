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
 function cluster(f){
  const {N,n,edges,h,beta,pi}=f,m=edges.length;
  if(m>25)throw Error("finite cluster edge cap");
  const occ=edges.map(e=>-Math.expm1(-2*beta*Math.abs(e[2]))),partitions=new Map(),P=new Float64Array(N*N);
  function components(bonds){
   if(partitions.has(bonds))return partitions.get(bonds);
   const par=Array.from({length:n},(_,i)=>i),root=i=>{while(par[i]!==i)i=par[i];return i};
   for(let k=0;k<m;k++)if(bonds&(1<<k)){let [i,j]=edges[k];par[root(i)]=root(j)}
   const bs=new Map();for(let i=0;i<n;i++){let a=root(i);bs.set(a,(bs.get(a)||0)|(1<<i))}
   const ans=[...bs.values()];partitions.set(bonds,ans);return ans;
  }
  for(let s=0;s<N;s++){
   const sat=[];for(let k=0;k<m;k++){let [i,j,J]=edges[k];if(spin(s,i)*spin(s,j)*J>0)sat.push(k)}
   const field=new Float64Array(N);for(let B=1;B<N;B++){let low=B&-B,i=31-Math.clz32(low);field[B]=field[B^low]+h[i]*spin(s,i)}
   const flip=Float64Array.from(field,v=>1/(1+Math.exp(2*beta*v))),ix=s*N;
   function bondWalk(i,B,p){
    if(i===sat.length){
     work.bond_leaves++;const bs=components(B);
     function orient(k,t,w){if(k===bs.length){P[ix+t]+=w;work.orientation_leaves++;return}let mask=bs[k],q=flip[mask];orient(k+1,t,w*(1-q));orient(k+1,t^mask,w*q)}
     orient(0,s,p);return;
    }
    let k=sat[i],q=occ[k];bondWalk(i+1,B,p*(1-q));bondWalk(i+1,B|(1<<k),p*q)
   }
   bondWalk(0,0,1);
   let z=0;for(let t=0;t<N;t++){let v=P[ix+t];audit("cluster_entry",v>=0&&v<=1+1e-12);z+=v}audit("cluster_row",Math.abs(z-1)<1e-10);
   if(!m)for(let t=0;t<N;t++)audit("independent_exact",Math.abs(P[ix+t]-pi[t])<1e-12);
  }
  work.partitions+=partitions.size;
  for(let s=0;s<N;s++)for(let t=s+1;t<N;t++)audit("cluster_balance",Math.abs(pi[s]*P[s*N+t]-pi[t]*P[t*N+s])<1e-11);
  function step(cur,out){out.fill(0);for(let s=0;s<N;s++){let a=cur[s];if(a===0)continue;for(let t=0;t<N;t++)out[t]+=a*P[s*N+t]}}
  const stat=new Float64Array(N);step(pi,stat);audit("cluster_stationarity",tv(stat,pi)<1e-10);
  let refTV=null;
  if(n===6){
   const s=f.starts[0],sat=[];for(let k=0;k<m;k++){let [i,j,J]=edges[k];if(spin(s,i)*spin(s,j)*J>0)sat.push(k)}
   const fw=Float64Array.from({length:N},(_,t)=>{let v=0;for(let i=0;i<n;i++)v+=h[i]*spin(t,i);return Math.exp(beta*v)});
   const ref=new Float64Array(N);
   for(let b=0;b<(1<<sat.length);b++){
    let p=1,occupied=[];for(let k=0;k<sat.length;k++){let e=sat[k];if(bit(b,k)){p*=occ[e];occupied.push(e)}else p*=1-occ[e]}
    const allowed=[];let z=0;for(let t=0;t<N;t++)if(occupied.every(k=>{let [i,j,J]=edges[k];return spin(t,i)*spin(t,j)*J>0})){allowed.push(t);z+=fw[t]}
    for(const t of allowed)ref[t]+=p*fw[t]/z;
   }
   refTV=tv(ref,P.subarray(s*N,(s+1)*N));audit("cluster_independent_reference",refTV<1e-10);
  }
  const s=f.starts[0],mc=new Float64Array(N),draw=clusterSampler(f),rng=rnd(hash(f.seed^0x3d21aab1)),M=16384;
  for(let i=0;i<M;i++)mc[draw(s,rng)]++;
  for(let t=0;t<N;t++)mc[t]/=M;
  const mcTV=tv(mc,P.subarray(s*N,(s+1)*N));audit("cluster_mc_row",mcTV<.14);
  return {step,cost:4*n+3*m,prep:n+m,work:N*N,refTV,mcTV,partitions:partitions.size};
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
 if(stage==="timing"){
  const clock=typeof performance!=="undefined"&&typeof performance.now==="function"?()=>performance.now():()=>Date.now();
  const clockType=typeof performance!=="undefined"&&typeof performance.now==="function"?"performance.now":"Date.now";
  const rows=[];
  for(const n of [8,24]){
   let f=sampleGraph(n,10100+100*familyIndex+n,fams[familyIndex]),t=clock(),methods=samplers(f,fit.fraction),setup=clock()-t;
   const keys=Object.keys(methods),by={};for(const key of keys)by[key]=[];
   for(let trial=0;trial<3;trial++)for(let j=0;j<keys.length;j++){
    const key=keys[(j+trial)%keys.length],fn=methods[key],r=rnd(hash(f.seed+trial*101+j)),state=[Math.floor(r()*f.N),Math.floor(r()*f.N)];
    for(let i=0;i<1000;i++)fn(state,r);
    const start=clock();for(let i=0;i<10000;i++)fn(state,r);const ms=clock()-start;
    by[key].push({ms,final:state[0],hot:state[1]});
   }
   rows.push({n,family:f.family,edges:f.edges.length,seed:f.seed,setup_ms_all:setup,trials:by});
  }return {study:"PHYCOMP-01D timing",clock:clockType,transitions_per_trial:10000,warmup:1000,fraction:fit.fraction,rows};
 }
 if(stage==="dev"){
  const rows=[];
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){
   let f=relabel(6,7100+100*j+i,fams[j]),built=build(f);
   const results=fractions.map(fr=>{let c=ptCurve(f,built,fr);return budgets.map(b=>value(c,b,0))});
   rows.push({family:f.family,seed:f.seed,hashed_seed:f.hashed_seed,n:f.n,results});
  }
  let scores=fractions.map((_,i)=>mean(rows.map(r=>r.results[i][0]))),fraction=fractions[argmin(scores)];
  return {study:"PHYCOMP-01D dev",fractions,scores,fraction,rows,checks};
 }
 if(stage!=="test"||!fit||!fams[familyIndex])throw Error("stage");
 const rows=[];
 for(const n of [6,8])for(let i=0;i<4;i++){
  const f=relabel(n,(n===6?8100:9100)+100*familyIndex+i,fams[familyIndex]),built=build(f),qs=[...built.k];
  for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)qs.push(blend(f,qs[a],qs[b],.5));
  const cl=cluster(f);qs.push(cl);
  const cs=qs.map(q=>curve(f,q,"test"));cs.push(ptCurve(f,built,fit.fraction));
  const stat=Object.fromEntries(expanded.map((a,i)=>[a,budgets.map(b=>value(cs[i],b,0))]));
  const oracle=budgets.map(b=>grid.map(over=>{
   let vals=cs.map(c=>value(c,b,over)),eligible=vals.map((v,i)=>v===null?Infinity:v),a=argmin(eligible);return {tv:eligible[a],action:expanded[a]};
  }));
  rows.push({seed:f.seed,hashed_seed:f.hashed_seed,family:f.family,n,edges:f.edges.length,starts:f.starts,stat,oracle,curves:Object.fromEntries(expanded.map((a,i)=>[a,{cost:cs[i].cost,prep:cs[i].prep,vals:[...cs[i].vals]}])),cluster:{referenceTV:cl.refTV,mcTV:cl.mcTV,partitions:cl.partitions}});
 }
 function summary(rs){
  let means=Object.fromEntries(expanded.map(a=>[a,budgets.map((_,i)=>mean(rs.map(r=>r.stat[a][i])))]));
  let bestOld=budgets.map((_,i)=>menu.reduce((a,b)=>means[b][i]<means[a][i]?b:a)),bestNew=budgets.map((_,i)=>expanded.reduce((a,b)=>means[b][i]<means[a][i]?b:a));
  const relative=(v,b)=>b<1e-6?null:1-v/b,oracle=budgets.map((_,i)=>grid.map((_,j)=>mean(rs.map(r=>r.oracle[i][j].tv))));
  return {count:rs.length,means,bestOld,bestNew,gain:budgets.map((_,i)=>relative(means[bestNew[i]][i],means[bestOld[i]][i])),oracle,headroom:budgets.map((_,i)=>oracle[i].map(v=>relative(v,means[bestNew[i]][i])))};
 }
 return {study:"PHYCOMP-01D test",family:fams[familyIndex],fraction:fit.fraction,budgets,grid,menu,expanded,rows,summary:{pooled:summary(rows),n6:summary(rows.filter(r=>r.n===6)),n8:summary(rows.filter(r=>r.n===8))},work,checks};
}
if(typeof require!=="undefined"&&require.main===module){const stage=process.argv[2],fit=stage!=="dev"?JSON.parse(require("node:fs").readFileSync(process.argv[3],"utf8")):null;console.log(JSON.stringify(campaign(stage,fit,Number(process.argv[4])),null,2));}
