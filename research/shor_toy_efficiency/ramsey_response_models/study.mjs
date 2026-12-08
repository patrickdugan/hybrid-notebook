import {readFileSync} from "node:fs";
function study(latest,prior){
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)},sum=a=>a.reduce((x,y)=>x+y,0),mean=a=>sum(a)/a.length,near=(a,b,e=1e-12)=>Math.abs(a-b)<=e;
 const modes=["static","dynamic"],cmds=[0,3],T=1024;
 const plus=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],conj=a=>[a[0],-a[1]],scale=(a,s)=>a.map(x=>x*s),mag=a=>Math.hypot(...a),arg=a=>Math.atan2(a[1],a[0]),polar=(r,p)=>[r*Math.cos(p),r*Math.sin(p)],vmean=a=>scale(a.reduce(plus,[0,0]),1/a.length),delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 const eq=(a,b)=>near(a[0],b[0])&&near(a[1],b[1]);
 const clip=x=>Math.max(-1,Math.min(1,x));
 ck(latest.registered.id==="TG-SHOR-08"&&latest.registered.total_shots===4096&&latest.registered.matched_schedule_interpretation,"parent08");
 ck(prior.registered.id==="TG-SHOR-07"&&prior.registered.shots===8192&&prior.registered.interpretable_exposure_loss,"parent07");
 ck(latest.execution.remaining_after_seconds===66&&latest.execution.authorized_reserve_seconds===64,"allocation provenance");
 const cells=[];
 for(const mode of modes)for(const command of cmds){
   function vec(timing){return ["X","Y"].map(axis=>latest.registered.per_pub[`${mode}_${timing}_p${command}_${axis}`].witness_sign_mean)}
   for(const timing of ["early","late"])for(const axis of ["X","Y"]){const r=latest.registered.schedule_audit.rows[`${mode}_${timing}_p${command}_${axis}`];ck(r.gap_ticks===(timing==="early"?T:0)&&r.ordering_verified,"exact source gap")}
   cells.push({mode,command,late:vec("late"),early:vec("early")});
 }
 for(const mode of modes)for(const timing of ["early","late"]){const q=vmean(cells.filter(c=>c.mode===mode).map(c=>c[timing])),p=latest.registered.means[`${mode}_${timing}`];ck(eq(q,[p.X,p.Y]),"replay parent means")}
 function fit(train,model){
   const cross=train.map(c=>mul(conj(c.late),c.early)).reduce(plus,[0,0]),den=sum(train.map(c=>mag(c.late)**2));ck(den>0,"fit denominator");
   let raw=scale(cross,1/den);
   if(model==="identity")return [1,0];
   if(model==="radial_only")return [Math.max(0,Math.min(1,raw[0])),0];
   if(model==="unit_rotation")return polar(1,arg(raw));
   if(model==="complex")return mag(raw)>1?scale(raw,1/mag(raw)):raw;
   throw Error(model);
 }
 const fits={pooled:fit(cells,"complex"),...Object.fromEntries(modes.map(m=>[m,fit(cells.filter(c=>c.mode===m),"complex")]))};
 for(const v of Object.values(fits))ck(mag(v)>0&&mag(v)<=1,"passive transfer");
 const splits=[
   ...cmds.map(c=>({label:`command_${c}_to_${3-c}`,kind:"command",train:cells.filter(x=>x.command===c),test:cells.filter(x=>x.command!==c)})),
   ...modes.map(m=>({label:`mode_${m}_to_${m==="static"?"dynamic":"static"}`,kind:"mode",train:cells.filter(x=>x.mode===m),test:cells.filter(x=>x.mode!==m)}))
 ];
 const comparisons=[];
 for(const s of splits){
   const models=["identity","radial_only","unit_rotation","complex_shared","direct_early_mean",...(s.kind==="command"?["complex_mode_specific"]:[])];
   for(const model of models){
     const transfer=model==="complex_mode_specific"?Object.fromEntries(modes.map(m=>[m,fit(s.train.filter(c=>c.mode===m),"complex")])):model==="direct_early_mean"?null:fit(s.train,model==="complex_shared"?"complex":model);
     const rows=s.test.map(c=>{
       const raw=model==="direct_early_mean"?vmean(s.train.map(r=>r.early)):mul(c.late,model==="complex_mode_specific"?transfer[c.mode]:transfer);
       const prediction=raw.map(clip);
       return {mode:c.mode,command:c.command,test_late:c.late,observed_early:c.early,prediction,error:delta(prediction,c.early),component_clips:raw.filter(v=>v>1||v< -1).length};
     });
     comparisons.push({split:s.label,kind:s.kind,model,transfer,rows,rmse:Math.sqrt(mean(rows.flatMap(r=>r.error.map(x=>x*x)))),mae:mean(rows.flatMap(r=>r.error.map(Math.abs)))});
   }
 }
 const cross_validation=[];
 for(const kind of ["command","mode"])for(const model of [...new Set(comparisons.filter(r=>r.kind===kind).map(r=>r.model))]){
   const a=comparisons.filter(r=>r.kind===kind&&r.model===model),errors=a.flatMap(r=>r.rows.flatMap(x=>x.error));
   cross_validation.push({kind,model,test_vectors:a.reduce((n,r)=>n+r.rows.length,0),component_rmse:Math.sqrt(mean(errors.map(x=>x*x))),component_mae:mean(errors.map(Math.abs)),component_clips:sum(a.flatMap(r=>r.rows.map(x=>x.component_clips)))});
 }
 // All models below are legitimate ensemble phase factors at each exposure
 // in their stated idealized setting. The first five have stationary
 // frequency/phase laws; the event-kick alternative is a different context.
 const families=["exponential","gaussian_quasistatic","binary_quasistatic","exponential_alias_plus1","exponential_alias_minus1","fixed_event_phase"];
 function transferAt(c,s,f){
   ck(s>=0,"nonnegative normalized exposure");
   const rho=mag(c),theta=arg(c);
   if(f==="exponential")return polar(rho**s,theta*s);
   if(f==="gaussian_quasistatic")return polar(rho**(s*s),theta*s);
   if(f==="binary_quasistatic")return polar(Math.cos(Math.acos(rho)*s),theta*s);
   if(f==="exponential_alias_plus1")return polar(rho**s,(theta+2*Math.PI)*s);
   if(f==="exponential_alias_minus1")return polar(rho**s,(theta-2*Math.PI)*s);
   if(f==="fixed_event_phase")return s===0?[1,0]:polar(rho**s,theta);
   throw Error(f);
 }
 const grid=[0,.25,.5,.75,1,1.25,1.5,2,3];
 let checks=0;
 for(const c of Object.values(fits))for(const f of families){
   ck(eq(transferAt(c,0,f),[1,0])&&eq(transferAt(c,1,f),c),"identical endpoint witness");checks+=2;
   for(const s of grid)ck(mag(transferAt(c,s,f))<=1+1e-12,"physical disk fixture");
 }
 const trajectories=[];
 for(const [k,c] of Object.entries(fits))for(const s of grid){
   const predictions=Object.fromEntries(families.map(f=>[f,transferAt(c,s,f)]));
   let largest=0,pair=null;
   for(let i=0;i<families.length;i++)for(let j=i+1;j<families.length;j++){
      const d=mag(delta(predictions[families[i]],predictions[families[j]]));if(d>largest+1e-12){largest=d;pair=[families[i],families[j]]}
   }
   trajectories.push({fit:k,normalized_exposure:s,predictions,max_vector_separation:largest,max_pair:pair});
 }
 // Historical X-only window: fit on the later XY fixture, retain all
 // four older commands. Condition on its observed late X, unknown late Y.
 // This is a compatibility stress test conditional on a stable transfer,
 // not a confidence interval or a new independent validation.
 const historical=[];
 for(const f of families){
   const rows=[];
   for(const m of modes)for(let cmd=0;cmd<4;cmd++){
      const early=`${m}_early_p${cmd}`,late=`${m}_late_p${cmd}`;
      const s=prior.descriptive.per_pub[early].spectator_free_span_ticks/T;
      const x=prior.registered.per_pub[late].witness_X,obs=prior.registered.per_pub[early].witness_X,c=transferAt(fits[m],s,f);
      const yMax=Math.sqrt(Math.max(0,1-x*x)),center=x*c[0],radius=Math.abs(c[1])*yMax;
      const interval=[center-radius,center+radius];
      const gap=Math.max(0,interval[0]-obs,obs-interval[1]);
      rows.push({mode:m,command:cmd,normalized_exposure:s,late_X:x,observed_early_X:obs,transfer:c,zero_late_Y_prediction:center,zero_late_Y_error:center-obs,conditional_X_range:interval,conditional_gap:gap,point_compatible:gap<1e-12});
   }
   historical.push({family:f,rows,zero_late_Y_rmse:Math.sqrt(mean(rows.map(r=>r.zero_late_Y_error**2))),mean_conditional_gap:mean(rows.map(r=>r.conditional_gap)),compatible_point_rows:sum(rows.map(r=>+r.point_compatible))});
 }
 ck(trajectories.filter(t=>t.normalized_exposure===1).every(t=>t.max_vector_separation<1e-12),"endpoint equality");
 ck(trajectories.find(t=>t.fit==="pooled"&&t.normalized_exposure===.5).max_vector_separation>1,"alias nonidentifiability");
 // Without aliasing, phase is common among these three models but their
 // envelope predictions diverge for longer times.
 const envelope=trajectories.filter(t=>t.fit==="pooled").map(t=>({
   normalized_exposure:t.normalized_exposure,
   exponential:mag(t.predictions.exponential),
   gaussian_quasistatic:mag(t.predictions.gaussian_quasistatic),
   binary_quasistatic:mag(t.predictions.binary_quasistatic),
   binary_signed_envelope:Math.cos(Math.acos(mag(fits.pooled))*t.normalized_exposure)
 }));
 return {id:"RAMSEY-RESPONSE-01",scope:"retrospective generic spectator-response modeling; no circuit generation, physical detuning identification, entangled-state transfer or QPU use",normalized_time_reference_ticks:T,normalized_time_reference_us:4.096,source_cells:cells,full_fit:Object.fromEntries(Object.entries(fits).map(([k,c])=>[k,{complex:c,modulus:mag(c),phase_deg:arg(c)*180/Math.PI}])),cross_validation,split_predictions:comparisons,families,trajectories,pooled_envelope:envelope,exact_controls:{endpoint_checks:checks,all_families_share_two_observed_times:true,distinct_half_time_predictions:true,all_grid_transfers_in_unit_disk:true},historical_X_only_stress_test:historical,allocation:{last_recorded_seconds:66,reserve_seconds:64,additional_qpu_seconds:0}};
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
console.log(JSON.stringify(study(read("../tensor_stage08/hardware_execution/analysis-receipt.json"),read("../tensor_stage07/hardware_execution/analysis-receipt.json")),null,2));
