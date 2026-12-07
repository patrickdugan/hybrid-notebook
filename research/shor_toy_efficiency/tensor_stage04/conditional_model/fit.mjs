import {readFileSync} from "node:fs";
function run(counts,reg,prior,registered){
 const ck=(b,m)=>{if(!b)throw Error(m)},sum=a=>a.reduce((x,y)=>x+y,0),key=y=>y.toString(2).padStart(4,"0"),tol=1e-12;
 const ideal=reg.reference_distribution,refresh=prior.synthetic_mixture_control.refresh_distribution,uniform=Array(16).fill(1/16);
 const good=new Set(reg.success_bins),arms=["coherent4","block3","block2","recycle1"];
 ck(reg.id==="TG-SHOR-04"&&reg.shots_per_pub===1024&&reg.groups.flatMap(g=>g.order).length===12,"frozen roster");
 for(const n of reg.groups.flatMap(g=>g.order)){const c=counts[n];ck(c&&Object.keys(c).every(x=>/^[01]{4}$/.test(x))&&Object.values(c).every(x=>Number.isInteger(x)&&x>=0)&&sum(Object.values(c))===1024,"counts "+n)}
 const dist=(j,a)=>Array.from({length:16},(_,y)=>(counts[`j${j}_${a}`][key(y)]??0)/1024);
 const mass=p=>Array.from({length:4},(_,u)=>sum(Array.from({length:4},(_,z)=>p[u+4*z])));
 const conditional=(p,u)=>{const m=mass(p)[u];ck(m>0,"empty prefix");return Array.from({length:4},(_,z)=>p[u+4*z]/m)};
 const normalize=p=>{ck(p.every(x=>Number.isFinite(x)&&x>=-tol)&&Math.abs(sum(p)-1)<tol,"probability normalization");return p};
 const tv=(a,b)=>sum(a.map((x,i)=>Math.abs(x-b[i])))/2;
 const ce=(a,b)=>-sum(a.map((x,i)=>x?x*Math.log(Math.max(1e-15,b[i])):0));
 const success=p=>sum(p.filter((_,y)=>good.has(y)));
 const conditionalCE=(obs,p)=>ce(obs,p)-ce(mass(obs),mass(p));
 const emit=(pi,K)=>normalize(Array.from({length:16},(_,y)=>pi[y%4]*K[y%4][Math.floor(y/4)]));
 const library=[ideal,uniform,refresh].map(p=>{normalize(p);return Array.from({length:4},(_,u)=>conditional(p,u))});
 ck(mass(ideal).every((v,i)=>Math.abs(v-mass(refresh)[i])<tol),"refresh prefix marginal");
 const mix=(w,arr)=>arr[0].map((_,i)=>sum(w.map((v,j)=>v*arr[j][i])));
 function fitGrid(obs,make,withRefresh){
   let best=null;
   for(let u=0;u<=100;u++)for(let r=0;r<=(withRefresh?100-u:0);r++){
      const weights=[(100-u-r)/100,u/100,r/100],prediction=make(weights),loss=ce(obs,prediction);
      if(best===null||loss<best.loss-1e-15)best={weights,prediction,loss};
   }
   return best;
 }
 function fit(obs,mode,n=1024){
   const prefix=mass(obs).map(v=>(v*n+.5)/(n+2)); // half pseudocount per prefix
   const global=mode==="global2"||mode==="global3";
   if(global){const b=fitGrid(obs,w=>mix(w,[ideal,uniform,refresh]),mode==="global3");return {prediction:b.prediction,weights:b.weights,free_parameters:mode==="global3"?2:1}}
   if(mode==="prefix_product"){
      const high=Array.from({length:4},(_,z)=>sum(obs.slice(4*z,4*z+4))).map(x=>(x*n+.5)/(n+2));
      return {prediction:emit(prefix,Array.from({length:4},()=>high)),prefix,suffix:high,free_parameters:6};
   }
   if(mode==="empirical"){
      return {prediction:normalize(obs.map(x=>(x*n+.5)/(n+8))),free_parameters:15};
   }
   if(mode==="prefix_shared2"||mode==="prefix_shared3"){
      const b=fitGrid(obs,w=>emit(prefix,Array.from({length:4},(_,u)=>mix(w,library.map(L=>L[u])))),mode==="prefix_shared3");
      return {prediction:b.prediction,prefix,weights:b.weights,free_parameters:mode==="prefix_shared3"?5:4};
   }
   if(mode==="prefix_local3"){
      const w=Array.from({length:4},(_,u)=>fitGrid(conditional(obs,u),w=>mix(w,library.map(L=>L[u])),true).weights);
      return {prediction:emit(prefix,w.map((v,u)=>mix(v,library.map(L=>L[u])))),prefix,weights:w,free_parameters:11};
   }
   throw Error(mode);
 }
 const modes=["global2","global3","prefix_product","prefix_shared2","prefix_shared3","prefix_local3","empirical"];
 const rows=[];
 for(const [train,test] of [[1,2],[2,1]]){
   const tr=dist(train,"block2"),te=dist(test,"block2");
   ck(Math.abs(success(tr)-registered.per_job[`j${train}_block2`])<tol,"registered replay");
   for(const mode of modes){
      const fitted=fit(tr,mode),pred=normalize(fitted.prediction);
      rows.push({train,test,mode,...fitted,train_ce:ce(tr,pred),test_ce:ce(te,pred),test_tv:tv(te,pred),test_prefix_tv:tv(mass(te),mass(pred)),test_conditional_ce:conditionalCE(te,pred),predicted_success:success(pred),observed_success:success(te),absolute_success_error:Math.abs(success(pred)-success(te))});
   }
 }
 const aggregate=modes.map(mode=>{
    const a=rows.filter(r=>r.mode===mode),mean=k=>sum(a.map(x=>x[k]))/a.length;
    return {mode,free_parameters:a[0].free_parameters,mean_test_ce:mean("test_ce"),mean_test_tv:mean("test_tv"),mean_test_prefix_tv:mean("test_prefix_tv"),mean_test_conditional_ce:mean("test_conditional_ce"),mean_absolute_success_error:mean("absolute_success_error")};
 });
 // Exact synthetic controls with shared and prefix-specific conditional weights.
 // Set n very large to remove prior smoothing at the stated comparison tolerance.
 const pi=[.31,.24,.18,.27],w=[.28,.37,.35];
 const truth=emit(pi,Array.from({length:4},(_,u)=>mix(w,library.map(L=>L[u]))));
 const recovered=fit(truth,"prefix_shared3",1e10);
 ck(tv(truth,recovered.prediction)<1e-8,"shared conditional exact control");
 const localW=[[.15,.35,.50],[.50,.20,.30],[.05,.45,.50],[.60,.30,.10]];
 const truthLocal=emit(pi,localW.map((v,u)=>mix(v,library.map(L=>L[u]))));
 const recoveredLocal=fit(truthLocal,"prefix_local3",1e10);
 ck(tv(truthLocal,recoveredLocal.prediction)<1e-8,"local conditional exact control");
 const sharedOnLocal=fit(truthLocal,"prefix_shared3",1e10);
 ck(tv(truthLocal,sharedOnLocal.prediction)>1e-3,"shared misspecification negative control");
 // Explicit nonidentifiability witness: two distinct output channels
 // with the same two calibrated columns. No assumption of physical transfer.
 const c0=dist(1,"feedback0"),c1=dist(1,"feedback1"),basis=y=>Array.from({length:16},(_,i)=>+(i===y));
 const low=Array.from({length:16},(_,x)=>x===0?c0:x===15?c1:basis(0));
 const high=Array.from({length:16},(_,x)=>x===0?c0:x===15?c1:basis(5));
 const transfer=T=>normalize(Array.from({length:16},(_,y)=>sum(ideal.map((v,x)=>v*T[x][y]))));
 for(const T of [low,high])for(const col of T)normalize(col);
 const lo=transfer(low),hi=transfer(high);
 ck(tv(low[0],high[0])===0&&tv(low[15],high[15])===0,"control equality");
 ck(Math.abs(success(hi)-success(lo)-(1-ideal[0]-ideal[15]))<tol,"channel gap");
 // Distinct actual prefix and conditional distributions across each arm.
 const comparison=arms.map(a=>{
    const tr=dist(1,a),te=dist(2,a);
    return {arm:a,cross_window_tv:tv(tr,te),prefix_tv:tv(mass(tr),mass(te)),conditional_diagnostic:conditionalCE(te,fit(tr,"empirical").prediction)};
 });
 return {scope:"retrospective finite toy conditional-distribution modeling; no physical channel identified or new recovery gate",method:"fixed 1% simplex grid; half-count prefix/empirical smoothing; train one window and predict the other; all seven models retained",rows,aggregate,synthetic_controls:{shared_recovery_tv:tv(truth,recovered.prediction),local_recovery_tv:tv(truthLocal,recoveredLocal.prediction),shared_on_local_tv:tv(truthLocal,sharedOnLocal.prediction)},channel_witness:{calibration_columns:[0,15],low_success:success(lo),high_success:success(hi),success_gap:success(hi)-success(lo),identical_controls:true,low_output:lo,high_output:hi},comparison,additional_qpu_seconds:0};
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
console.log(JSON.stringify(run(read("../hardware_execution/counts.json"),read("../hosted-summary.json"),read("../diagnostics/receipt.json"),read("../hardware_execution/registered-analysis.json")),null,2));
