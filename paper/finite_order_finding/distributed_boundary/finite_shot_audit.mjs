// Finite-sample generic fidelity witness diagnostic. Node.js; no dependencies.
function run(){
 const ck=(c,m)=>{if(!c)throw Error(m)},sum=a=>a.reduce((s,x)=>s+x,0),clamp=x=>Math.max(0,Math.min(1,x)),tol=1e-10;
 const alpha=.05,threshold=.9,reps=96,seed=0x7c31a9d2;
 let state=seed>>>0;
 const rnd=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return ((state>>>0)+.5)/4294967296};
 // Stable finite binomial CDF, centered at its mode, for the ideal projector baseline.
 function binomial(n,p){
  if(p<=0)return ()=>0;if(p>=1)return ()=>n;
  const mode=Math.floor((n+1)*p),q=1-p,v=new Float64Array(n+1);v[mode]=1;
  for(let k=mode;k>0;k--)v[k-1]=v[k]*k/(n-k+1)*q/p;
  for(let k=mode;k<n;k++)v[k+1]=v[k]*(n-k)/(k+1)*p/q;
  let t=0;for(let k=0;k<=n;k++){t+=v[k];v[k]=t}
  return ()=>{const u=rnd()*t;let l=0,h=n;while(l<h){const m=(l+h)>>1;if(v[m]<u)l=m+1;else h=m}return l};
 }
 function interval(p,dx){return [Math.max(0,p-dx),Math.min(1,p+dx)]}
 function bounds(p,di,c,ed,ec){
  const R=p.length,lo=di.map(x=>Math.max(0,x-ed)),hi=di.map(x=>Math.min(1,x+ed));
  const a=p.map(Math.sqrt),L=c.map(x=>Math.max(-1,x-ec)),U=c.map(x=>Math.min(1,x+ec));
  const tU=Math.min(1,sum(hi.map((x,i)=>a[i]*Math.sqrt(x))));
  let bL=a[0]*lo[0],bU=a[0]*hi[0],lossL=0;
  for(let i=1;i<R;i++){
   bL+=a[i]*L[i-1]/2;bU+=a[i]*U[i-1]/2;
   lossL+=2*a[0]*a[i]*Math.max(0,Math.sqrt(lo[0]*lo[i])-U[i-1]/2);
  }
  const absmin=Math.max(0,bL,-bU);
  const lower=hi[0]>0?absmin*absmin/hi[0]:0,upper=tU*tU-lossL;
  if(lower>upper+tol||lower>1+tol||upper< -tol)return {lo:0,hi:1,fallback:true,popHi:tU*tU};
  return {lo:clamp(lower),hi:clamp(Math.max(lower,upper)),fallback:false,popHi:tU*tU};
 }
 const rows=[];
 const aggregate={};
 const sampleCounts={trials:0,population_draws:0,pair_draws:0,projector_equivalent_draws:0,fixture_checks:0,joint_event_failures:0,conditional_bound_failures:0,fallbacks:0};
 const fresh=()=>({trials:0,covered:0,width:0,accept:0,reject:0,false_accept:0,false_reject:0,high_truth:0,low_truth:0});
 function add(g,L,U,F){
  g.trials++;g.covered+=+(L<=F+tol&&F<=U+tol);g.width+=U-L;g.high_truth+=+(F>=threshold-tol);g.low_truth+=+(F<threshold-tol);
  if(L>=threshold){g.accept++;g.false_accept+=+(F<threshold-tol)}
  if(U<threshold){g.reject++;g.false_reject+=+(F>=threshold-tol)}
 }
 const finish=g=>({...g,coverage:Number((g.covered/g.trials).toFixed(8)),mean_width:Number((g.width/g.trials).toFixed(8)),width:undefined,inconclusive:g.trials-g.accept-g.reject});
 for(const R of [4,8,16]){
  for(const [profile,a] of Object.entries({flat:Array(R).fill(1),ramp:Array.from({length:R},(_,i)=>i+1),concentrated:Array.from({length:R},(_,i)=>i===0?R:1)})){
   const A=sum(a.map(x=>x*x)),p=a.map(x=>x*x/A);
   for(const name of ["ideal","dephase25","leakage25","reversed","split_flip","missing_anchor","full_leakage"]){
    const b=name==="reversed"?a.slice().reverse():name==="missing_anchor"?a.map((v,i)=>i===0?0:v):a.slice();
    const B=sum(b.map(x=>x*x)),s=name==="leakage25"?.75:name==="full_leakage"?0:1;
    const d=b.map(x=>s*x*x/B);
    const C=(i,j)=>i===j?1:name==="dephase25"?.75:name==="split_flip"?((i<R/2)===(j<R/2)?1:-1):1;
    const F=clamp(sum(p.map((v,i)=>sum(p.map((w,j)=>Math.sqrt(v*w*d[i]*d[j])*C(i,j))))));
    const t=sum(p.map((v,i)=>Math.sqrt(v*d[i])));
    const c=Array.from({length:R-1},(_,k)=>2*Math.sqrt(d[0]*d[k+1])*C(0,k+1));
    ck(F<=t*t+tol&&Math.abs(sum(d)-s)<tol,"fixture trace and ceiling");
    const exact=bounds(p,d,c,0,0);ck(exact.lo<=F+tol&&F<=exact.hi+tol&&!exact.fallback,"exact witness");sampleCounts.fixture_checks++;
    const plus=c.map((x,k)=>(d[0]+d[k+1]+x)/2);
    const minus=c.map((x,k)=>(d[0]+d[k+1]-x)/2);
    ck(plus.every((x,k)=>x>=-tol&&minus[k]>=-tol&&x+minus[k]<=1+tol),"pair POVM probabilities");sampleCounts.fixture_checks++;
    const cumulative=[];let accum=0;for(const x of d){accum+=x;cumulative.push(Math.min(1,accum))}
    for(const n of [128,512,2048]){
     const k=2*R-1,ed=Math.sqrt(Math.log(2*k/alpha)/(2*n)),ec=2*ed;
     const N=R*n,ep=Math.sqrt(Math.log(2/alpha)/(2*N)),sampleProjector=binomial(N,F);
     const g={star:fresh(),projector:fresh(),population:fresh()};
     const ag=aggregate[n]??={star:fresh(),projector:fresh(),population:fresh(),good_event:0,conditional_failures:0,fallbacks:0};
     let eventFailures=0,fallbacks=0;
     for(let rep=0;rep<reps;rep++){
      const dHat=Array(R).fill(0),cHat=Array(R-1).fill(0);
      for(let l=0;l<n;l++){
       const u=rnd();let x=0;while(x<R&&u>=cumulative[x])x++;if(x<R)dHat[x]++;
      }
      for(let i=0;i<R;i++)dHat[i]/=n;
      for(let i=0;i<R-1;i++){
       let total=0;const pp=Math.max(0,plus[i]),pm=Math.max(0,minus[i]),lim=Math.min(1,pp+pm);
       for(let l=0;l<n;l++){const u=rnd();if(u<pp)total++;else if(u<lim)total--}
       cHat[i]=total/n;
      }
      const good=dHat.every((x,i)=>Math.abs(x-d[i])<=ed+tol)&&cHat.every((x,i)=>Math.abs(x-c[i])<=ec+tol);
      const bound=bounds(p,dHat,cHat,ed,ec),bad=F<bound.lo-tol||F>bound.hi+tol;
      ck(!good||!bad,"simultaneous input coverage implies fidelity coverage");
      if(!good){eventFailures++;sampleCounts.joint_event_failures++}else ag.good_event++;
      if(good&&bad){sampleCounts.conditional_bound_failures++;ag.conditional_failures++}
      if(bound.fallback){fallbacks++;ag.fallbacks++;sampleCounts.fallbacks++}
      const proj=interval(sampleProjector()/N,ep);
      for(const target of [g,ag]){add(target.star,bound.lo,bound.hi,F);add(target.population,0,bound.popHi,F);add(target.projector,proj[0],proj[1],F)}
      sampleCounts.trials++;sampleCounts.population_draws+=n;sampleCounts.pair_draws+=(R-1)*n;sampleCounts.projector_equivalent_draws+=N;
     }
     rows.push({R,profile,fixture:name,shots_per_setting:n,total_shots:N,truth:Number(F.toFixed(12)),event_failures:eventFailures,fallbacks,...Object.fromEntries(Object.entries(g).map(([k,v])=>[k,finish(v)]))});
    }
   }
  }
 }
 const summary=Object.fromEntries(Object.entries(aggregate).map(([n,v])=>[n,{star:finish(v.star),population:finish(v.population),projector:finish(v.projector),joint_event_coverage:v.good_event/v.star.trials,conditional_failures:v.conditional_failures,fallbacks:v.fallbacks}]));
 return {scope:"Synthetic generic bipartite-state verification, ideal projective measurements, independent shots, no device/network/cryptographic computation or resource estimates",alpha,threshold,reps,seed,cell_count:rows.length,counts:sampleCounts,summary,rows};
}
process.stdout.write(JSON.stringify(run(),null,2)+'\n');
