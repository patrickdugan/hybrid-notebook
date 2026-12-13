"use strict";
function library() {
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
 const hash=x=>{x=(x^(x>>>16))>>>0;x=Math.imul(x,0x7feb352d)>>>0;x=(x^(x>>>15))>>>0;x=Math.imul(x,0x846ca68b)>>>0;return ((x^(x>>>16))>>>0)||1};
 function sampleGraph(n,seed,family){
  let f=fixture(n,hash(seed),family,true),r=rnd(hash(seed^0x59e7c120)),perm=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){let j=Math.floor(r()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
  const h=Array(n);f.h.forEach((v,i)=>h[perm[i]]=v);
  const edges=f.edges.map(([i,j,J])=>[Math.min(perm[i],perm[j]),Math.max(perm[i],perm[j]),J]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return {...f,h,edges,seed};
 }

 const spin=(s,i)=>2*bit(s,i)-1, methods=["graphmix","graphmix07","full","quarter","half_graph","half_gibbs","eighth_graph","quarter_graph","pt4"];
 const leaves=methods.slice(0,8),families=["sparse","geometric","heterodegree","overlap"],featureNames=["n","m_over_n","max_degree_fraction","gauge_frustration","largest07","largest14","beta_mean_abs_J"];
 const clock=typeof performance!=="undefined"&&typeof performance.now==="function"?()=>performance.now():()=>Date.now();
 const clockType=typeof performance!=="undefined"&&typeof performance.now==="function"?"performance.now":"Date.now";

 function heterogeneous(n,seed,j){
  const r=rnd(hash(seed)),g=Array.from({length:n},()=>r()<.5?-1:1),h=Array.from({length:n},()=> (r()-.5)*(.2+1.1*r()));
  const x=Array.from({length:n},()=>r()),y=Array.from({length:n},()=>r()),degreeWeight=Array.from({length:n},()=>.25+3*r()**3);
  const phase=Array.from({length:n},()=>r()*2*Math.PI),beta=.65+.8*r(),edges=[],seen=new Set();
  function add(i,k,J){const a=Math.min(i,k),b=Math.max(i,k),key=a+":"+b;if(!seen.has(key)){seen.add(key);edges.push([a,b,J])}}
  // Random weak backbone, independent of geometric positions or soft domains.
  let order=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){let k=Math.floor(r()*(i+1));[order[i],order[k]]=[order[k],order[i]]}
  for(let i=0;i<n;i++)add(order[i],order[(i+1)%n],(r()<.5?-1:1)*(.05+.4*r()));
  const density=.17+.21*r(),noise=.08+.28*r();
  for(let i=0;i<n;i++)for(let k=i+1;k<n;k++){
   if(seen.has(i+":"+k))continue;
   let p,mag,sign;
   if(j===0){p=density;mag=.3+2.4*r();sign=r()<.5?-1:1}
   else if(j===1){const dist=Math.hypot(x[i]-x[k],y[i]-y[k]);p=.07+.82*Math.exp(-dist*dist/.15);mag=.3+2.6*Math.exp(-dist*dist/.20)*(.5+.5*r());sign=g[i]*g[k]*(r()<noise?-1:1)}
   else if(j===2){p=Math.min(.9,.12*degreeWeight[i]*degreeWeight[k]);mag=.25+2.8*r();sign=r()<.5?-1:1}
   else {const affinity=(1+Math.cos(phase[i]-phase[k]))/2;p=.08+.65*affinity;mag=.25+2.5*affinity*(.5+.5*r());sign=g[i]*g[k]*(r()<noise?-1:1)}
   if(r()<p)add(i,k,sign*mag);
  }
  const perm=Array.from({length:n},(_,i)=>i),rr=rnd(hash(seed^0x59e7c120));for(let i=n-1;i>0;i--){let k=Math.floor(rr()*(i+1));[perm[i],perm[k]]=[perm[k],perm[i]]}
  const hh=Array(n);h.forEach((v,i)=>hh[perm[i]]=v);
  const ee=edges.map(([i,k,J])=>[Math.min(perm[i],perm[k]),Math.max(perm[i],perm[k]),J]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return {n,N:1<<n,seed,family:families[j],h:hh,edges:ee,beta};
 }
 function graph(stage,n,j){
  if(stage!=="dev"&&stage!=="test")throw Error("stage");
  return heterogeneous(n,(stage==="dev"?20100:24100)+100*n+j,j);
 }
 function directEnergy(f,s){
  let e=0;for(let i=0;i<f.n;i++)e-=f.h[i]*spin(s,i);for(const [i,j,J] of f.edges)e-=J*spin(s,i)*spin(s,j);return e;
 }
 function adjacency(f){
  const adj=Array.from({length:f.n},()=>[]);
  for(const [i,j,J] of f.edges){adj[i].push([j,J]);adj[j].push([i,J])}return adj;
 }
 function gaugeMask(f){
  const p=Array.from({length:f.n},(_,i)=>i),root=i=>{while(p[i]!==i)i=p[i];return i},adj=Array.from({length:f.n},()=>[]);
  for(const [i,j,J] of [...f.edges].sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])||a[0]-b[0]||a[1]-b[1])){let a=root(i),b=root(j);if(a!==b){p[a]=b;adj[i].push([j,Math.sign(J)]);adj[j].push([i,Math.sign(J)])}}
  const g=Array(f.n).fill(0);let mask=0;
  for(let i=0;i<f.n;i++)if(!g[i]){g[i]=1;let q=[i];for(let k=0;k<q.length;k++)for(const [j,s] of adj[q[k]])if(!g[j]){g[j]=g[q[k]]*s;q.push(j)}}
  for(let i=0;i<f.n;i++)if(g[i]>0)mask|=1<<i;
  return mask;
 }
 function feature(f,i){
  if(i===0)return f.n;
  if(i===1)return f.edges.length/f.n;
  if(i===2){const deg=new Int32Array(f.n);for(const [a,b] of f.edges){deg[a]++;deg[b]++}return Math.max(...deg)/f.n}
  if(i===3){const mask=gaugeMask(f);let bad=0,total=0;for(const [a,b,J] of f.edges){const w=Math.abs(J);total+=w;if(spin(mask,a)*spin(mask,b)*J<0)bad+=w}return total?bad/total:0}
  if(i===4||i===5)return Math.max(...groups(f,i===4?.7:1.4).map(pop))/f.n;
  if(i===6)return f.edges.length?f.beta*mean(f.edges.map(e=>Math.abs(e[2]))):0;
  throw Error("feature");
 }
 function dispatch(f,tree){return tree.feature===null?tree.left:feature(f,tree.feature)<=tree.threshold?tree.left:tree.right}
 function reference(f){
  const {n,N,beta}=f,adj=adjacency(f),E=new Float64Array(N),gauge=gaugeMask(f);let s=0,e=directEnergy(f,0),min=e,maxDrift=0;
  E[0]=e;
  for(let k=1;k<N;k++){
   const i=31-Math.clz32(k&-k),mask=1<<i;let h=f.h[i];for(const [j,J] of adj[i])h+=J*spin(s,j);
   e+=2*spin(s,i)*h;s^=mask;
   if((k&4095)===0||k===N-1){const d=directEnergy(f,s);maxDrift=Math.max(maxDrift,Math.abs(d-e));audit("gray_direct",Math.abs(d-e)<1e-7);e=d}
   E[s]=e;if(e<min)min=e;
  }
  let Z=0,em=0,e2=0,om=0,o2=0,ones=new Float64Array(n);
  for(let s=0;s<N;s++){
   const w=Math.exp(-beta*(E[s]-min)),x=E[s]/n,o=1-2*pop(s^gauge)/n;Z+=w;em+=w*x;e2+=w*x*x;om+=w*o;o2+=w*o*o;
   for(let m=s;m;m&=m-1)ones[31-Math.clz32(m&-m)]+=w;
  }
  em/=Z;e2/=Z;om/=Z;o2/=Z;
  const spinMean=Array.from(ones,x=>2*x/Z-1),highThreshold=em+.25;
  let normalized=0,high=0;
  for(let s=0;s<N;s++){const p=Math.exp(-beta*(E[s]-min))/Z;normalized+=p;if(E[s]/n>highThreshold)high+=p}
  audit("normalization",Math.abs(normalized-1)<1e-8);
  let directMax=null,directEnergyMean=null,directSpinMax=null,directOrderMean=null;
  if(n===12){
   let z=0,v=0,o=0,ss=new Float64Array(n);directMax=0;
   for(let s=0;s<N;s++){const d=directEnergy(f,s),w=Math.exp(-beta*(d-min));directMax=Math.max(directMax,Math.abs(d-E[s]));z+=w;v+=w*d/n;o+=w*(1-2*pop(s^gauge)/n);for(let i=0;i<n;i++)ss[i]+=w*spin(s,i)}
   directEnergyMean=v/z;directOrderMean=o/z;directSpinMax=Math.max(...Array.from(ss,(x,i)=>Math.abs(x/z-spinMean[i])));
   audit("direct_reference",directMax<1e-7&&Math.abs(directEnergyMean-em)<1e-9&&Math.abs(directOrderMean-om)<1e-9&&directSpinMax<1e-9);
  }
  const info={n,states:N,minEnergy:min,energyMean:em,energyVariance:Math.max(0,e2-em*em),spinMean,orderMean:om,orderVariance:Math.max(0,o2-om*om),gaugeMask:gauge,highThreshold,highProbability:high,normalization:normalized,maxGrayDrift:maxDrift,directMax,directEnergyMean,directOrderMean,directSpinMax};
  return {E,info};
 }
 function stats(){return {clusterCalls:0,clusterAccept:0,clusterChanged:0,largestSum:0,giant:0,swapAttempts:0,swapAccept:0,moves:0}}
 function compile(f,name,tree=null){
  if(name==="dispatch"){if(!tree)throw Error("missing frozen tree");const chosen=dispatch(f,tree),step=compile(f,chosen);step.chosen=chosen;return step}
  const {n,N,edges,h,beta}=f,adj=adjacency(f),all=N-1;
  function single(s,i,b,r){let v=h[i];for(const [j,J] of adj[i])v+=J*spin(s,j);return r()<1/(1+Math.exp(2*b*spin(s,i)*v))?s^(1<<i):s}
  const gibbs=(s,r)=>single(s,Math.floor(r()*n),beta,r);
  function block(B){const sites=[];for(let i=0;i<n;i++)if(bit(B,i))sites.push(i);return {B,sites,cross:edges.filter(([i,j])=>bit(B,i)!==bit(B,j))}}
  const global=block(all),bs=groups(f,name==="graphmix07"?.7:1.4).filter(B=>pop(B)>1).map(block);
  function flip(s,c,r){let v=0;for(const i of c.sites)v+=h[i]*spin(s,i);for(const [i,j,J] of c.cross)v+=J*spin(s,i)*spin(s,j);return r()<Math.min(1,Math.exp(-2*beta*v))?s^c.B:s}
  const glob=(s,r)=>r()<.35?flip(s,global,r):gibbs(s,r);
  const graph=(s,r)=>bs.length&&r()<.35?flip(s,bs[Math.floor(r()*bs.length)],r):gibbs(s,r);
  const graphmix=(s,r)=>r()<.5?glob(s,r):graph(s,r);
  const gibbsglobal=(s,r)=>r()<.5?gibbs(s,r):glob(s,r);
  function cluster(strength){
   const occ=edges.map(e=>-Math.expm1(-2*beta*strength*Math.abs(e[2]))),p=new Int32Array(n),H=new Float64Array(n),masks=new Int32Array(n),sizes=new Int32Array(n);
   function root(i){while(p[i]!==i){p[i]=p[p[i]];i=p[i]}return i}
   return function(s,r,st){
    for(let i=0;i<n;i++){p[i]=i;H[i]=0;masks[i]=0;sizes[i]=0}
    for(let k=0;k<edges.length;k++){const [i,j,J]=edges[k];if(spin(s,i)*spin(s,j)*J>0&&r()<occ[k])p[root(i)]=root(j)}
    let largest=0;
    for(let i=0;i<n;i++){let a=root(i);H[a]+=h[i]*spin(s,i);masks[a]|=1<<i;sizes[a]++;if(sizes[a]>largest)largest=sizes[a]}
    let t=s;
    for(let i=0;i<n;i++)if(masks[i]&&r()<1/(1+Math.exp(2*beta*H[i])))t^=masks[i];
    let delta=0;
    if(strength!==1){const change=s^t;for(const [i,j,J] of edges)if(bit(change,i)!==bit(change,j))delta+=2*(1-strength)*J*spin(s,i)*spin(s,j)}
    const accepted=strength===1||r()<Math.min(1,Math.exp(-beta*delta));
    st.clusterCalls++;st.clusterAccept+=+accepted;st.clusterChanged+=+(accepted&&t!==s);st.largestSum+=largest/n;st.giant+=+(largest/n>=.875);
    return accepted?t:s;
   }
  }
  const strengths={full:1,quarter:.25,half_gibbs:.5,half_graph:.5,eighth_graph:.5,quarter_graph:.5};
  const cl=Object.hasOwn(strengths,name)?cluster(strengths[name]):null;
  const betas=[1,.65,.35,.15].map(x=>x*beta);
  function step(state,r,st){
   const s=state[0];let t;
   if(name==="pt4"){
    for(let k=0;k<4;k++)for(let i=0;i<n;i++)state[k]=single(state[k],i,betas[k],r);
    for(const [a,b] of [[0,1],[2,3],[1,2]]){
     const ea=directEnergy(f,state[a]),eb=directEnergy(f,state[b]);st.swapAttempts++;
     if(r()<Math.min(1,Math.exp((betas[a]-betas[b])*(ea-eb)))){[state[a],state[b]]=[state[b],state[a]];st.swapAccept++}
    }
    t=state[0];
   }else if(name==="graphmix"||name==="graphmix07")t=graphmix(s,r);
   else if(name==="gibbsglobal")t=gibbsglobal(s,r);
   else if(name==="half_gibbs")t=r()<.5?cl(s,r,st):gibbs(s,r);
   else if(name==="half_graph")t=r()<.5?cl(s,r,st):graphmix(s,r);
   else if(name==="eighth_graph"||name==="quarter_graph")t=r()<(name==="eighth_graph"?.125:.25)?cl(s,r,st):graphmix(s,r);
   else if(cl)t=cl(s,r,st);
   else throw Error("method "+name);
   state[0]=t;st.moves+=+(t!==s);
  }
  step.chosen=name;return step;
 }
 function chainInit(f,k){
  const r=rnd(hash(f.seed^Math.imul(k+1,0x9e3779b9)^0x53ac9d17)),s=k%4<2?Math.floor(r()*f.N):(k%4===2?0xaaaaaaaa:0x55555555)&(f.N-1);
  return {r,s,state:[s,s,s,s]};
 }
 function ess(xs,targetVariance){
  if(targetVariance<1e-8)return null;
  const N=xs.length;if(N<128)return 0;
  const b=Math.max(8,Math.floor(Math.sqrt(N))),k=Math.floor(N/b);if(k<2)return 0;
  let avg=0;for(let i=0;i<k*b;i++)avg+=xs[i];avg/=k*b;
  let v=0,bv=0;
  for(let j=0;j<k;j++){let m=0;for(let i=j*b;i<(j+1)*b;i++){const x=xs[i]-avg;v+=x*x;m+=x}bv+=(m/b)**2}
  v/=(k*b-1);bv/=(k-1);
  if(v<1e-15)return 0;
  if(bv<1e-15)return k*b;
  return Math.min(k*b,(k*b)*v/(b*bv));
 }
 function metrics(f,ref,samples,st){
  const {E,info}=ref,{n}=f,N=samples.length,ones=new Float64Array(n),en=new Float64Array(N),order=new Float64Array(N),windows=Array.from({length:10},()=>[0,0]);
  let e=0,o=0,high=0,switches=0,previous=null;
  for(let i=0;i<N;i++){
   const s=samples[i],x=E[s]/n,y=1-2*pop(s^info.gaugeMask)/n,z=x>info.highThreshold;
   en[i]=x;order[i]=y;e+=x;o+=y;high+=+z;if(previous!==null)switches+=+(z!==previous);previous=z;
   for(let m=s;m;m&=m-1)ones[31-Math.clz32(m&-m)]++;
   const w=windows[Math.min(9,Math.floor(10*i/N))];w[0]+=x;w[1]++;
  }
  const v=N?{energyMean:e/N,spinMean:Array.from(ones,x=>2*x/N-1),orderMean:o/N,highOccupancy:high/N,highSwitches:switches,energyWindows:windows.map(([v,k])=>k?v/k:null),energyESS:ess(en,info.energyVariance),orderESS:ess(order,info.orderVariance)}:{energyMean:null,spinMean:null,orderMean:null,highOccupancy:null,highSwitches:0,energyWindows:windows.map(()=>null),energyESS:0,orderESS:0};
  const err=N?{energy:Math.abs(v.energyMean-info.energyMean),spin:mean(v.spinMean.map((x,i)=>Math.abs(x-info.spinMean[i]))),order:Math.abs(v.orderMean-info.orderMean),high:Math.abs(v.highOccupancy-info.highProbability)}:{energy:null,spin:null,order:null,high:null};
  const score=N?Math.max(err.energy/.05,err.spin/.10,err.order/.10,err.high/.10):null;
  const quality=N>=128&&score<=1&&(v.energyESS===null||v.energyESS>=20)&&(v.orderESS===null||v.orderESS>=20);
  return {samples:N,...v,errors:err,score,quality,movement:N?st.moves/N:null,clusterCalls:st.clusterCalls,clusterAcceptance:st.clusterCalls?st.clusterAccept/st.clusterCalls:null,clusterMovement:st.clusterCalls?st.clusterChanged/st.clusterCalls:null,largestMean:st.clusterCalls?st.largestSum/st.clusterCalls:null,giantFraction:st.clusterCalls?st.giant/st.clusterCalls:null,swapAcceptance:st.swapAttempts?st.swapAccept/st.swapAttempts:null};
 }
 function chain(f,ref,name,k,mode,counts,tree){
  const {r,s,state}=chainInit(f,k),samples=[],burnStats=stats(),obs=stats();let burn=0,setup=null,elapsed=null;
  const start=mode==="timed"?clock():0,step=compile(f,name,tree);
  if(mode==="timed"){
   setup=clock()-start;
   while(clock()<start+20){for(let i=0;i<8;i++){step(state,r,burnStats);burn++}}
   while(clock()<start+80){for(let i=0;i<8;i++){step(state,r,obs);samples.push(state[0])}}
   elapsed=clock()-start;
  }else{
   burn=counts.burn;for(let i=0;i<burn;i++)step(state,r,burnStats);
   for(let i=0;i<counts.samples;i++){step(state,r,obs);samples.push(state[0])}
  }
  const m=metrics(f,ref,samples,obs);
  return {chosen:step.chosen,start:s,burn,samples:samples.length,setup_ms:setup,elapsed_ms:elapsed,valid:samples.length>=128&&(mode!=="timed"||elapsed<=88)&&m.score!==null&&Number.isFinite(m.score),metrics:m,final:state.slice()};
 }
 function summarizeChains(chains){
  const scores=chains.map(c=>c.metrics.score===null?null:c.metrics.score);
  const worst=scores.includes(null)?null:Math.max(...scores),passes=chains.every(c=>c.valid&&c.metrics.quality);
  let disagreement=0;for(let i=0;i<chains.length;i++)for(let j=i+1;j<chains.length;j++){const x=chains[i].metrics.spinMean,y=chains[j].metrics.spinMean;if(x&&y)disagreement=Math.max(disagreement,mean(x.map((v,k)=>Math.abs(v-y[k]))))}
  return {graphPass:passes,worstScore:worst,worstEnergy:Math.max(...chains.map(c=>c.metrics.errors.energy??Infinity)),worstSpin:Math.max(...chains.map(c=>c.metrics.errors.spin??Infinity)),maxBetweenSpinMAE:disagreement,invalid:chains.filter(c=>!c.valid).length,passChains:chains.filter(c=>c.valid&&c.metrics.quality).length,meanSamples:mean(chains.map(c=>c.samples))};
 }

 function run(stage,n,j,mode="timed",saved=null,tree=null){
  const f=graph(stage,n,j),ref=reference(f),active=stage==="test"?[...methods,"dispatch"]:methods,repeats=stage==="test"?2:1,rows=Object.fromEntries(active.map(a=>[a,[]]));
  if(saved&&JSON.stringify(saved.reference)!==JSON.stringify(ref.info))throw Error("reference replay");
  for(let k=0;k<4*repeats;k++)for(let m=0;m<active.length;m++){
   const name=active[(m+j+k)%active.length];
   if(mode==="timed"){
    const warm=compile(f,name,tree),r=rnd(hash(f.seed+7919*m+313*k+71)),st=[0,0,0,0],z=stats();for(let i=0;i<250;i++)warm(st,r,z);
   }
   const c=chain(f,ref,name,k,mode,mode==="replay"?saved.rows[name].chains[k]:null,tree);
   if(mode==="replay"){
    const old=saved.rows[name].chains[k];
    if(JSON.stringify(c.metrics)!==JSON.stringify(old.metrics)||c.chosen!==old.chosen||c.start!==old.start||JSON.stringify(c.final)!==JSON.stringify(old.final)||c.burn!==old.burn||c.samples!==old.samples)throw Error("chain replay "+name+" "+k);
    c.setup_ms=old.setup_ms;c.elapsed_ms=old.elapsed_ms;c.valid=old.valid;
   }
   rows[name].push(c);
  }
  const features=featureNames.map((_,i)=>feature(f,i));
  return {study:"PHYCOMP-01G",stage,n:f.n,j,seed:f.seed,hashed_seed:hash(f.seed),family:f.family,edges:f.edges.length,beta:f.beta,clock:clockType,mode:mode==="replay"?"timed":mode,repeats,features,featureNames,tree:stage==="test"?tree:null,reference:ref.info,rows:Object.fromEntries(active.map(a=>[a,{chains:rows[a],summary:summarizeChains(rows[a]),repeatSummaries:Array.from({length:repeats},(_,k)=>summarizeChains(rows[a].slice(k*4,k*4+4)))}])),checks};
 }
 function fit(dev){
  const start=clock(),score=(rs,a)=>({pass:rs.filter(r=>r.rows[a].summary.graphPass).length,err:sum(rs.map(r=>r.rows[a].summary.worstScore??1e9))});
  function better(a,b){return !b||a.pass>b.pass||a.pass===b.pass&&a.err<b.err}
  let candidates=0,best=null;
  function add(tree,pass,err){candidates++;if(better({pass,err},best))best={tree,pass,err}}
  for(const a of leaves){const v=score(dev,a);add({feature:null,threshold:null,left:a,right:a},v.pass,v.err)}
  for(let i=0;i<featureNames.length;i++){
   const vals=[...new Set(dev.map(r=>r.features[i]))].sort((a,b)=>a-b);
   for(let k=1;k<vals.length;k++){
    const t=(vals[k]+vals[k-1])/2,l=dev.filter(r=>r.features[i]<=t),rr=dev.filter(r=>r.features[i]>t);
    if(l.length<2||rr.length<2)continue;
    for(const a of leaves)for(const b of leaves){const x=score(l,a),y=score(rr,b);add({feature:i,threshold:t,left:a,right:b},x.pass+y.pass,x.err+y.err)}
   }
  }
  return {study:"PHYCOMP-01G frozen fit",tree:best.tree,passes:best.pass,meanWorstScore:best.err/dev.length,candidates,fit_ms:clock()-start,dev_count:dev.length,featureNames,static:Object.fromEntries(methods.map(a=>{const x=score(dev,a);return [a,{passes:x.pass,meanWorstScore:x.err/dev.length}]})),seeds:dev.map(x=>[x.seed,x.hashed_seed])};
 }
 function selftest(){
  const f=heterogeneous(6,29111,2),ref=reference(f),weights=Array.from(ref.E,e=>Math.exp(-f.beta*(e-ref.info.minEnergy))),Z=sum(weights),pi=weights.map(w=>w/Z);
  function cdf(b){const w=Array.from(ref.E,e=>Math.exp(-b*(e-ref.info.minEnergy))),z=sum(w);let s=0;return w.map(x=>s+=x/z)}
  const cds=[1,.65,.35,.15].map(x=>cdf(x*f.beta));
  function draw(c,r){const u=r();let i=0;while(i<c.length-1&&u>c[i])i++;return i}
  const out={};
  for(const name of methods){
   const step=compile(f,name),r=rnd(hash(202601+methods.indexOf(name))),hist=new Float64Array(f.N),z=stats(),M=32768;
   for(let k=0;k<M;k++){const s=draw(cds[0],r),state=[s,draw(cds[1],r),draw(cds[2],r),draw(cds[3],r)];step(state,r,z);hist[state[0]]++}
   const error=tv(Array.from(hist,x=>x/M),pi);audit("one_step_stationarity_mc",error<.07);out[name]=error;
  }
  return {study:"PHYCOMP-01G selftest",fixture:{n:f.n,seed:f.seed,edges:f.edges.length},draws:32768,stationarityTV:out,checks};
 }
 return {run,selftest,fit,methods,leaves};
}

if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),mode=process.argv[2],stage=process.argv[3],n=Number(process.argv[4]),j=Number(process.argv[5]),lib=library();
 const fitFile=process.argv[6],savedFile=process.argv[7];
 const r=mode==="selftest"?lib.selftest():mode==="fit"?lib.fit(process.argv.slice(3).map(p=>JSON.parse(fs.readFileSync(p,"utf8")))):lib.run(stage,n,j,mode,mode==="replay"?JSON.parse(fs.readFileSync(savedFile,"utf8")):null,stage==="test"?JSON.parse(fs.readFileSync(fitFile,"utf8")).tree:null);
 console.log(JSON.stringify(r,null,2));
}
