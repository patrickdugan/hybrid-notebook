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

 const frozen={"mlp":[-0.436369783,-0.535213951,-0.485024807,-0.561676219,-0.594361574,-0.675413655,-0.134967972,-0.347807904,-0.559835406,-0.537681415,-0.429479866,2.847477134,-1.190997143,-2.775833372,-2.923749224,1.525652562,-0.766031944,0.189286364,-1.483057714,4.325955562,-0.593887606,-0.341158735,-0.440653216,-0.458099239,-0.482903084,-0.321904295,-0.58649587,-0.642183642,-0.622627298,-0.347820565,0.984316904,-0.388402549,-0.601076937,-0.882291915,-0.402915604,-0.352164279,0.957764727,-0.842892512,-1.274257611,1.005267477,0.974503718,0.151844938,0.037614092,-0.722619043,-0.379332767,-1.084207266,1.31281274,-1.315871073,0.307233939,-0.225938938,1.036219371,0.0331843,-0.662718582,-0.85930482,-0.67726645,-0.594666631,1.026932924,-0.222116351,-0.692665181,-0.22339818,-0.041475547,-0.436844366,-0.926203337,-1.277912431,2.213264752,-0.244185059,0.889245596,-0.936717603,0.452474331,1.069437211,0.64919488,0.421673041,0.462947156,0.497544481,0.484667596,0.375754488,0.609636355,0.49256727,0.564994425,0.348860741,-0.280314844,-0.297875449,-0.772011515,1.082005361,1.106723561,1.062879186,0.115365351,0.548214111,-0.338880999,0.85574168,0.766096064,-0.906535989,-0.739973158,-0.931390172,-0.839866573,-0.148001312,0.65837979,0.287786117,0.872702114,-0.045998289,-0.909125363,-0.577435922,-0.536681353,-0.717221851,0.763986679,0.905131001,0.868975918,-0.227616792,-1.180876548,-0.945988927,0.837127795,-0.776642519,0.664494005,2.350285062,0.76403897,-0.951604483,-1.083034272,-0.916884795,0.171112895,-0.886950948,-0.339484126,1.407425054,0.629187754,-0.511702519,-1.873773435,-0.742850466,-1.313074716,-0.416033592,-0.553807625,0.741884845,0.865849198,-0.990165552,-0.572269143,-0.754368456,-0.515618806,0.010381777,-0.192331117,1.174907494,0.83178494,-1.232205155,-1.178222358,-1.270564915,-1.10869651,-0.402196947,-0.480010756,-0.696357731,-0.603788241,-0.717881383,-0.558081744,-0.704408888,-0.635704369],"rnn":[1.057458758,-0.622023863,0.082386852,-0.912495064,-0.352054606,-0.532392211,1.495803423,-0.264271138,-1.561536475,-0.398522659,-0.188758896,0.360420674,0.190010906,-0.376535501,1.115761381,-0.617718846,0.613276481,-0.881081612,0.777480198,-0.822473231,0.429133107,0.492017264,0.371146481,0.287413014,0.190773695,0.465320354,0.433698197,0.333006655,0.347342607,0.638071245,0.544374106,0.420646288,0.474910189,0.398130788,0.382860643,0.356406446,0.647426688,0.443195736,0.348387433,0.43760608,-0.561595048,-0.316631137,-0.339551542,-0.495884874,-0.252141711,-0.523699594,-0.523241663,-0.520990468,-0.600425854,-0.934630239,0.552293874,0.528398381,0.44045892,0.416393499,0.358385901,0.515731846,0.503116159,0.526410086,0.312120026,0.469059324,1.007647955,0.011338904,0.398324514,0.525657013,-0.594839144,0.40977743,1.337021728,-0.497766675,0.189980754,0.326569342,-0.342103872,0.224803163,1.315943271,0.360666247,0.332470586,0.111684715,-0.150836099,-0.012165256,0.419823642,-0.587724721,0.547945764,0.485635504,-0.536210994,0.560356156,0.533762475,-0.46883323,0.689998363,0.52734825,-0.457541001,0.545557477,-0.334232212,0.65756561,-0.697965225,-0.636924015,0.516935752,-0.689107525,0.565582613,-0.660678962,0.67016186,0.644074659,-0.402123198,0.67229273,-1.228237582,-1.849989348,0.300770319,-0.22358635,0.578729022,-0.346431189,-0.478573738,-0.36207093,-0.496472008,-0.669944293,0.560808791,-0.477716871,-1.573338161,0.24561837,-0.900760761,-0.747096689,0.747889804,-0.806777386,-1.591450805,-0.054272334,-0.731988143,-0.503369867,0.563042646,-0.639705917,-1.351498635,-2.55373486,-0.16530949,-0.164134935,0.536015097,-0.569201687,-1.254127109,-1.497134419,0.264791753,-0.172676882,0.513631825,-0.187021888,-1.635617002,-2.360338549,-0.04485622,-0.444105743,0.382967692,-0.380871036,-0.280162107,-0.621672287,-0.544191077,-0.676801354,-0.424899832,-0.520312269,-0.439932272]};
 const fams=["ring","glass","independent","modular","grid"], thresholds=[.7,1.4,2.1], grid=[0,16,32,64,96,128,192,256,384,512];
 const menu=[...names];for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)menu.push(names[a]+"+"+names[b]);
 const hash=x=>{x=(x^(x>>>16))>>>0;x=Math.imul(x,0x7feb352d)>>>0;x=(x^(x>>>15))>>>0;x=Math.imul(x,0x846ca68b)>>>0;return ((x^(x>>>16))>>>0)||1};
 const work={train:0,dev:0,test:0,dev_soft:0,test_soft:0,tree_leaf_scores:0,tree_splits:0};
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
 function extraFeatures(f){
  const x=features(f),tot=sum(f.edges.map(e=>Math.abs(e[2]))),hf=sum(f.h.map(Math.abs));
  for(const t of thresholds){
   const bs=groups(f,t),g=Array(f.n).fill(0);let cut=0,minCond=1,field=0,bad=0,strong=0;
   for(const B of bs){
    let inside=0,across=0;
    for(const [i,j,J] of f.edges){let a=bit(B,i),b=bit(B,j);if(a&&b)inside+=Math.abs(J);else if(a!==b)across+=Math.abs(J)}
    cut+=across;let volume=2*inside+across;
    if(B!==f.N-1&&volume>0&&2*tot-volume>0)minCond=Math.min(minCond,across/Math.min(volume,2*tot-volume));
    for(let i=0;i<f.n;i++)if(bit(B,i)&&!g[i]){
     g[i]=1;let q=[i];
     for(let k=0;k<q.length;k++)for(const [a,b,J] of f.edges){
      if(Math.abs(J)<t)continue;let v=a===q[k]?b:b===q[k]?a:-1;if(v>=0&&bit(B,v)&&!g[v]){g[v]=g[q[k]]*Math.sign(J);q.push(v)}
     }
    }
    field+=Math.abs(sum(f.h.map((h,i)=>bit(B,i)?h*g[i]:0)));
   }
   for(const [a,b,J] of f.edges)if(Math.abs(J)>=t){strong+=Math.abs(J);if(g[a]*g[b]!==Math.sign(J))bad+=Math.abs(J)}
   x.push(Math.max(...bs.map(pop))/f.n,tot?cut/(2*tot):0,minCond,hf?field/hf:0,strong?bad/strong:0);
  }
  audit("feature_finite",x.length===25&&x.every(Number.isFinite));return x;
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
 const allSeeds=[];
 function make(kind,n,seed,j){
  const f=relabel(n,seed,fams[j]),built=build(f),x=extraFeatures(f),qs=[...built.k];
  allSeeds.push([seed,f.hashed_seed]);
  for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)qs.push(blend(f,qs[a],qs[b],.5));
  let curves=qs.map(q=>curve(f,q,kind));
  return {f,built,qs,x,curves,unit:n+f.edges.length};
 }
 let train=[],dev=[],test=[];
 if(stage==="fit")for(let j=0;j<5;j++){
  for(let i=0;i<8;i++)train.push(make("train",8,3100+100*j+i,j));
  for(let i=0;i<4;i++)dev.push(make("dev",8,4100+100*j+i,j));
 }
 if(stage!=="fit"&&stage!=="test")throw Error("stage must be fit or test");
 function featureGroup(j){return j<10?0:1+Math.floor((j-10)/5)}
 function price(r,mask,depth){let p=0;for(let g=0;g<4;g++)if(mask&(1<<g))p+=(g===0?4:1)*r.unit;return p+depth}
 function leaf(rs,mask,depth){let scores=menu.map((_,a)=>{work.tree_leaf_scores+=rs.length;return sum(rs.map(r=>at(r.curves[a],512,price(r,mask,depth))))});let a=argmin(scores);return {node:{a},score:scores[a]}}
 function fitTree(rs,maxDepth,maxFeature,mask=0,depth=0){
  let l=leaf(rs,mask,depth),best=null;if(depth===maxDepth||rs.length<6)return l.node;
  for(let j=0;j<maxFeature;j++){
   let v=[...new Set(rs.map(r=>r.x[j]))].sort((a,b)=>a-b),next=mask|(1<<featureGroup(j));
   for(let k=1;k<v.length;k++){
    let t=(v[k-1]+v[k])/2,left=rs.filter(r=>r.x[j]<=t),right=rs.filter(r=>r.x[j]>t);
    if(left.length<3||right.length<3)continue;
    work.tree_splits++;let a=leaf(left,next,depth+1),b=leaf(right,next,depth+1),score=a.score+b.score;
    if(score<l.score-1e-12&&(!best||score<best.score-1e-12))best={j,t,left,right,next,score};
   }
  }
  if(!best)return l.node;
  return {j:best.j,t:best.t,left:fitTree(best.left,maxDepth,maxFeature,best.next,depth+1),right:fitTree(best.right,maxDepth,maxFeature,best.next,depth+1)};
 }
 const trees=stage==="fit"?{tree_old:fitTree(train,2,10),tree1:fitTree(train,1,25),tree2:fitTree(train,2,25)}:fit.model.trees;
 function treeAction(r,node){let mask=0,d=0;while(node.a===undefined){mask|=1<<featureGroup(node.j);d++;node=r.x[node.j]<=node.t?node.left:node.right}return {a:node.a,charge:price(r,mask,d),mask,depth:d}}
 const center=stage==="fit"?Array.from({length:25},(_,i)=>mean(train.map(r=>r.x[i]))):fit.model.center,scale=stage==="fit"?center.map((m,i)=>Math.sqrt(Math.max(1e-6,mean(train.map(r=>(r.x[i]-m)**2))))):fit.model.scale;
 const norm=x=>x.map((v,i)=>(v-center[i])/scale[i]),trainNorm=stage==="fit"?train.map(r=>norm(r.x)):fit.model.trainNorm;
 const knnPrice=r=>7*r.unit+2*25*trainNorm.length/16+trainNorm.length;
 const trainY=stage==="fit"?train.map(r=>r.curves.map(c=>at(c,512,knnPrice(r)))):fit.model.trainY;
 function nearest(r,k){
  let x=norm(r.x),ids=trainNorm.map((v,i)=>({i,d:sum(v.map((a,j)=>(a-x[j])**2))})).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,k).map(z=>z.i);
  return {scores:menu.map((_,a)=>mean(ids.map(i=>trainY[i][a]))),ids};
 }
 function frozenAction(r,name){
  let H=name==="mlp"?8:6,T=name==="mlp"?1:2,w=frozen[name],B=H*10,R=B+H,V=R+(T>1?H*H:0),C=V+7*H,h=Array(H).fill(0);
  for(let t=0;t<T;t++){let v=Array(H);for(let i=0;i<H;i++){let z=w[B+i];for(let j=0;j<10;j++)z+=w[i*10+j]*r.x[j];if(t)for(let j=0;j<H;j++)z+=w[R+i*H+j]*h[j];v[i]=Math.tanh(z)}h=v}
  let scores=Array.from({length:7},(_,a)=>{let z=w[C+a];for(let i=0;i<H;i++)z+=w[V+a*H+i]*h[i];return 1/(1+Math.exp(-z))});
  return {a:argmin(scores),charge:4*r.unit+(T*H*10+(T-1)*H*H+7*H)/16};
 }
 function pure(r,p){return {action:menu[p.a],charge:p.charge,results:budgets.map(b=>actual(r.curves[p.a],b,p.charge))}}
 function knn(r,k){let p=nearest(r,k);return {...pure(r,{a:argmin(p.scores),charge:knnPrice(r)}),neighbors:p.ids}}
 function soft(r,k,t,kind){
  let p=nearest(r,k),[a,b]=[0,1,2,3].sort((a,b)=>p.scores[a]-p.scores[b]||a-b),w=1/(1+Math.exp((p.scores[a]-p.scores[b])/t)),q=blend(r.f,r.qs[a],r.qs[b],w),c=curve(r.f,q,kind),charge=knnPrice(r)+1;
  return {action:menu[a]+"~"+menu[b],weight:w,charge,neighbors:p.ids,results:budgets.map(z=>actual(c,z,charge))};
 }
 function fixedPolicies(r){return {...Object.fromEntries(Object.entries(trees).map(([k,v])=>[k,pure(r,treeAction(r,v))])),mlp_frozen:pure(r,frozenAction(r,"mlp")),rnn_frozen:pure(r,frozenAction(r,"rnn"))}}
 let devRows=stage==="fit"?dev.map(r=>{
  let policies=fixedPolicies(r);
  for(let k of [1,3,5]){policies["knn"+k]=knn(r,k);for(let t of [.03,.1])policies["soft"+k+"_"+t]=soft(r,k,t,"dev_soft")}
  return {seed:r.f.seed,family:r.f.family,policies};
 }):[];
 const devScores=stage==="fit"?Object.fromEntries(Object.keys(devRows[0].policies).map(k=>[k,mean(devRows.map(r=>r.policies[k].results[0].tv))])):fit.devScores;
 const pick=keys=>keys.reduce((a,b)=>devScores[b]<devScores[a]?b:a);
 const bestK=pick(Object.keys(devScores).filter(k=>k.startsWith("knn"))),bestS=pick(Object.keys(devScores).filter(k=>k.startsWith("soft")));
 const finalNames=["tree_old","tree1","tree2","mlp_frozen","rnn_frozen",bestK,bestS],chosen=pick(finalNames);
 if(stage==="fit")return {study:"PHYCOMP-01C fit",budgets,grid,menu,train:train.map(r=>({seed:r.f.seed,hashed_seed:r.f.hashed_seed,family:r.f.family,features:r.x,static512:r.curves.map(c=>at(c,512,0)),charged512:r.curves.map(c=>at(c,512,knnPrice(r)))})),model:{trees,center,scale,trainNorm,trainY},devRows,devScores,bestK,bestS,chosen,allSeeds,work,checks};
 // Test set is constructed only after all policy and hyperparameter choices.
 audit("fit_frozen",chosen===fit.chosen&&bestK===fit.bestK&&bestS===fit.bestS);
 if(!Number.isInteger(familyIndex)||familyIndex<0||familyIndex>=5)throw Error("familyIndex");
 const j=familyIndex;for(let i=0;i<6;i++){test.push(make("test",8,5100+100*j+i,j));test.push(make("test",10,6100+100*j+i,j))}
 const combined=[...fit.allSeeds,...allSeeds];audit("seed_disjoint",new Set(combined.map(a=>a[0])).size===combined.length&&new Set(combined.map(a=>a[1])).size===combined.length);
 function oracle(r,b,over){
  let a=r.curves.map((c,i)=>b>=over+c.prep?at(c,b,over):Infinity),j=argmin(a);
  return Number.isFinite(a[j])?{tv:a[j],action:menu[j]}:{tv:r.curves[0].vals[0],action:null};
 }
 const rows=test.map(r=>{
  let policies=fixedPolicies(r);
  policies[bestK]=knn(r,+bestK.slice(3));let [k,t]=bestS.slice(4).split("_").map(Number);policies[bestS]=soft(r,k,t,"test_soft");
  const stat=Object.fromEntries(menu.map((a,i)=>[a,budgets.map(b=>actual(r.curves[i],b,0).tv)])),oracles=budgets.map(b=>grid.map(c=>oracle(r,b,c)));
  for(let i=0;i<budgets.length;i++)for(let j=1;j<grid.length;j++)audit("oracle_monotonic",oracles[i][j].tv>=oracles[i][j-1].tv-1e-10);
  let ptResult=r.f.n===8?pt(r.f,r.built):null;
  return {seed:r.f.seed,hashed_seed:r.f.hashed_seed,n:r.f.n,family:r.f.family,features:r.x,perm:r.f.perm,starts:r.f.starts,stat,policies,oracles,pt:ptResult};
 });
 function bootstrap(ds,seed){let r=rnd(hash(seed)),z=[];for(let i=0;i<2000;i++){let s=0;for(let j=0;j<ds.length;j++)s+=ds[Math.floor(r()*ds.length)];z.push(s/ds.length)}z.sort((a,b)=>a-b);return[z[50],z[1950]]}
 function summarize(rr,seed){
  const staticMeans=Object.fromEntries(menu.map(a=>[a,budgets.map((_,j)=>mean(rr.map(r=>r.stat[a][j])))])),policyMeans=Object.fromEntries(finalNames.map(a=>[a,budgets.map((_,j)=>mean(rr.map(r=>r.policies[a].results[j].tv)))]));
  let baselines=budgets.map((_,j)=>menu.reduce((a,b)=>staticMeans[b][j]<staticMeans[a][j]?b:a)),base=baselines[0],b=staticMeans[base][0],p=policyMeans[chosen][0],oracleMeans=budgets.map((_,j)=>grid.map((_,i)=>mean(rr.map(r=>r.oracles[j][i].tv))));
  const headroom=budgets.map((_,j)=>{let base=staticMeans[baselines[j]][j];return oracleMeans[j].map(x=>base<1e-6?null:1-x/base)});
  const maxOver=headroom.map(h=>{let ok=grid.filter((_,i)=>h[i]!==null&&h[i]>=.2);return ok.length?Math.max(...ok):null});
  const ds=rr.map(r=>r.stat[base][0]-r.policies[chosen].results[0].tv),reg=rr.map(r=>{let a=r.stat[base][0],b=r.policies[chosen].results[0].tv;return a<1e-6&&b<1e-6?0:(b-a)/Math.max(a,1e-6)}).sort((a,b)=>a-b);
  return {n:rr.length,staticMeans,policyMeans,baselines,chosen,relative_gain:b<1e-6?null:1-p/b,median_regression:(reg[Math.floor((reg.length-1)/2)]+reg[Math.floor(reg.length/2)])/2,paired_improvement_ci:bootstrap(ds,seed),oracleMeans,headroom,maxOver,mean_chosen_charge:mean(rr.map(r=>r.policies[chosen].charge)),chosen_action_counts:Object.fromEntries([...new Set(rr.map(r=>r.policies[chosen].action))].map(a=>[a,rr.filter(r=>r.policies[chosen].action===a).length])),pt_n8:rr.some(r=>r.pt)?budgets.map((_,j)=>mean(rr.filter(r=>r.pt).map(r=>r.pt.tv[j]))):null};
 }
 const summary={pooled:summarize(rows,7000+familyIndex),n8:summarize(rows.filter(r=>r.n===8),7100+familyIndex),n10:summarize(rows.filter(r=>r.n===10),7200+familyIndex)};
 return {study:"PHYCOMP-01C test",family:fams[familyIndex],budgets,grid,menu,chosen,bestK,bestS,rows,summary,allSeeds,work,checks};
}
if(typeof require!=="undefined"&&require.main===module){const stage=process.argv[2],fit=stage==="test"?JSON.parse(require("node:fs").readFileSync(process.argv[3],"utf8")):null;console.log(JSON.stringify(campaign(stage,fit,Number(process.argv[4])),null,2));}
