import {readFileSync} from "node:fs";
function run(parent){
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)},sum=a=>a.reduce((s,x)=>s+x,0),avg=a=>sum(a)/a.length,clip=x=>Math.max(-1,Math.min(1,x)),near=(a,b,t=1e-12)=>Math.abs(a-b)<=t;
 const modes=["static","dynamic"],timings=["early","late"],axes=["X","Y"],commands=[0,3],alpha=.05,seed=431281,trials=2500;
 const roster=modes.flatMap(m=>timings.flatMap(t=>commands.flatMap(c=>axes.map(a=>({name:`${m}_${t}_p${c}_${a}`,mode:m,timing:t,command:c,axis:a})))));
 ck(parent.registered.id==="TG-SHOR-07"&&parent.registered.shots===8192&&parent.registered.interpretable_exposure_loss&&roster.length===16,"source and roster");
 const historical={};for(const m of modes)for(const c of commands)historical[`${m}_p${c}`]=parent.descriptive.per_pub[`${m}_early_p${c}`].spectator_free_span_ticks;
 const commonTarget=Math.max(...Object.values(historical));
 const duration_plan=roster.map(r=>{const old=r.timing==="early"?historical[`${r.mode}_p${r.command}`]:0;const target=r.timing==="early"?commonTarget:0;return {...r,archived_gap_ticks:old,target_gap_ticks:target,illustrative_padding_ticks:target-old}});
 ck(commonTarget===1024&&duration_plan.every(r=>r.illustrative_padding_ticks>=0),"matched timing plan");
 function rng(s){let t=s>>>0;return()=>{t=(t+0x6D2B79F5)>>>0;let x=Math.imul(t^(t>>>15),1|t);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296}}
 // For numerical stability, enumerate binomial probabilities from the mode,
 // using recurrence relative to mode weight=1, then normalize.
 function binomCDF(n,p){
   ck(p>=0&&p<=1&&Number.isInteger(n)&&n>0,"binomial parameters");
   if(p===0)return Array(n+1).fill(1);
   if(p===1)return Array.from({length:n+1},(_,i)=>+(i===n));
   const a=Array(n+1).fill(0),m=Math.floor((n+1)*p);a[m]=1;
   for(let k=m;k>0;k--)a[k-1]=a[k]*k/(n-k+1)*(1-p)/p;
   for(let k=m;k<n;k++)a[k+1]=a[k]*(n-k)/(k+1)*p/(1-p);
   const z=sum(a);let s=0;const c=a.map(x=>s+=x/z);c[n]=1;return c;
 }
 function draw(c,u){let a=0,b=c.length-1;while(a<b){const m=(a+b)>>1;if(u<c[m])b=m;else a=m+1}return a}
 const interval=(x,h)=>[clip(x-h),clip(x+h)];
 function absrange(a){return [a[0]<=0&&a[1]>=0?0:Math.min(...a.map(Math.abs)),Math.max(...a.map(Math.abs))]}
 function normRange(x,y){const a=absrange(x),b=absrange(y);return [Math.hypot(a[0],b[0]),Math.hypot(a[1],b[1])]}
 function product(a,b){const z=a.flatMap(x=>b.map(y=>x*y));return [Math.min(...z),Math.max(...z)]}
 function subtract(a,b){return [a[0]-b[1],a[1]-b[0]]}
 function crossRange(a,b){return subtract(product(a.X,b.Y),product(a.Y,b.X))}
 function excludesZero(a){return a[0]>0||a[1]<0}
 function analyze(means,h){
   const rectangles={},norms={},loss={},phase={};
   for(const m of modes)for(const t of timings){
     const k=`${m}_${t}`,g=means[k];rectangles[k]={X:interval(g.X,h),Y:interval(g.Y,h)};
     norms[k]=normRange(rectangles[k].X,rectangles[k].Y);
   }
   for(const m of modes){
     loss[m]=subtract(norms[`${m}_late`],norms[`${m}_early`]);
     phase[m]=crossRange(rectangles[`${m}_late`],rectangles[`${m}_early`]);
   }
   return {rectangles,norms,loss,phase,lossDetected:Object.fromEntries(modes.map(m=>[m,loss[m][0]>0])),phaseDetected:Object.fromEntries(modes.map(m=>[m,excludesZero(phase[m])])),extraDynamicLoss:subtract(loss.dynamic,loss.static)};
 }
 const vector=(r,theta)=>({X:r*Math.cos(theta),Y:r*Math.sin(theta)});
 const baseline=.98,phi=Math.acos(.5/baseline);
 // Per-command, per-mode means are specified independently of the sampler.
 const cases=[
   {name:"matched_null",rs:baseline,rd:baseline,ps:0,pd:0},
   {name:"shared_attenuation_0p48",rs:.5,rd:.5,ps:0,pd:0},
   {name:"shared_rotation_same_X",rs:baseline,rd:baseline,ps:phi,pd:phi},
   {name:"mixed_rotation_attenuation",rs:.65,rd:.65,ps:.65,pd:.65},
   {name:"opposite_command_phases_same_X",rs:baseline,rd:baseline,ps:phi,pd:phi,opposite:true},
   {name:"within_command_phase_mixture_same_X",rs:baseline,rd:baseline,ps:phi,pd:phi,randomPhase:true},
   {name:"extra_dynamic_attenuation_0p10",rs:.70,rd:.60,ps:0,pd:0},
   {name:"extra_dynamic_rotation_0p12",rs:.70,rd:.70,ps:0,pd:.12}
 ];
 function meanFor(c,r){
   if(r.timing==="late")return vector(baseline,0)[r.axis];
   const rad=r.mode==="static"?c.rs:c.rd,theta=r.mode==="static"?c.ps:c.pd;
   if(c.randomPhase)return r.axis==="X"?rad*Math.cos(theta):0;
   return vector(rad,theta*(c.opposite&&r.command===3?-1:1))[r.axis];
 }
 function aggregate(c){return Object.fromEntries(modes.flatMap(m=>timings.map(t=>[`${m}_${t}`,Object.fromEntries(axes.map(a=>[a,avg(roster.filter(r=>r.mode===m&&r.timing===t&&r.axis===a).map(r=>meanFor(c,r)))]))])))}
 const truths=Object.fromEntries(cases.map(c=>[c.name,aggregate(c)]));
 const att=truths.shared_attenuation_0p48,rot=truths.shared_rotation_same_X,mix=truths.within_command_phase_mixture_same_X,opp=truths.opposite_command_phases_same_X;
 for(const m of modes){const k=`${m}_early`;ck(near(att[k].X,rot[k].X)&&near(att[k].X,mix[k].X)&&near(att[k].X,opp[k].X)&&near(opp[k].Y,0)&&near(mix[k].Y,0),"X-only and average-vector ambiguity");ck(rot[k].Y>.8,"Y discriminates coherent rotation");}
 // Within-command random +/- phase is indistinguishable even in each
 // individually sampled binary X/Y marginal from attenuation.
 for(const r of roster)ck(near(meanFor(cases[1],r),meanFor(cases[5],r)),"shot-mixture exact observational equality");
 // Validate rectangular projection at exact populations.
 const a=analyze(att,0),b=analyze(rot,0);
 ck(a.lossDetected.static&&a.lossDetected.dynamic&&!a.phaseDetected.static&&!a.phaseDetected.dynamic,"exact attenuation control");
 ck(!b.lossDetected.static&&!b.lossDetected.dynamic&&b.phaseDetected.static&&b.phaseDetected.dynamic,"exact phase control");
 const d=analyze(truths.extra_dynamic_attenuation_0p10,0);ck(near(d.extraDynamicLoss[0],.1)&&near(d.extraDynamicLoss[1],.1),"interaction control");
 const cfgs=[128,256,512,1024];
 const results=[];
 const rand=rng(seed);
 for(const n of cfgs){
   const h=Math.sqrt(Math.log(16/alpha)/n); // 8 signed means, each 2*n shots
   const prefixCDF=binomCDF(n,.98);
   const nominal_seconds=16*n*.00035+2.5; // explicit illustrative charge, not conservative hardware upper bound
   for(const c of cases){
     const cdfs=roster.map(r=>binomCDF(n,(1+meanFor(c,r))/2));
     let ct={all8_covered:0,quality_pass:0,static_loss:0,dynamic_loss:0,any_loss:0,both_loss:0,static_transverse:0,dynamic_transverse:0,any_transverse:0,both_transverse:0,extra_dynamic_loss:0,loss_and_transverse:0};
     const truth=truths[c.name];
     for(let rep=0;rep<trials;rep++){
       const means={};let quality=true;
       for(let j=0;j<roster.length;j++){
         const r=roster[j],k=`${r.mode}_${r.timing}`,s=2*draw(cdfs[j],rand())/n-1;
         means[k]??={X:0,Y:0};means[k][r.axis]+=s/2;
         if(draw(prefixCDF,rand())/n<.90)quality=false;
       }
       quality&&=modes.every(m=>means[`${m}_late`].X>=.85);
       const a=analyze(means,h);
       const cover=Object.keys(means).every(k=>axes.every(ax=>truth[k][ax]>=a.rectangles[k][ax][0]-1e-12&&truth[k][ax]<=a.rectangles[k][ax][1]+1e-12));
       ct.all8_covered+=+cover;ct.quality_pass+=+quality;
       if(!quality)continue;
       const l=modes.map(m=>a.lossDetected[m]),p=modes.map(m=>a.phaseDetected[m]);
       ct.static_loss+=+l[0];ct.dynamic_loss+=+l[1];ct.any_loss+=+l.some(Boolean);ct.both_loss+=+l.every(Boolean);
       ct.static_transverse+=+p[0];ct.dynamic_transverse+=+p[1];ct.any_transverse+=+p.some(Boolean);ct.both_transverse+=+p.every(Boolean);
       ct.extra_dynamic_loss+=+(a.extraDynamicLoss[0]>0);ct.loss_and_transverse+=+(l.some(Boolean)&&p.some(Boolean));
     }
     results.push({shots_per_pub:n,total_shots:16*n,nominal_one_chunk_seconds:nominal_seconds,within_five_second_proxy:nominal_seconds<=5,halfwidth:h,scenario:c.name,truth,frequencies:Object.fromEntries(Object.entries(ct).map(([k,v])=>[k,v/trials]))});
   }
 }
 const selected=results.filter(x=>x.shots_per_pub===256);
 const row=name=>selected.find(r=>r.scenario===name);
 const gate={null_any_loss_below_0p05:row("matched_null").frequencies.any_loss<=.05,null_any_transverse_below_0p05:row("matched_null").frequencies.any_transverse<=.05,large_loss_both_at_least_0p80:row("shared_attenuation_0p48").frequencies.both_loss>=.80,large_rotation_both_at_least_0p80:row("shared_rotation_same_X").frequencies.both_transverse>=.80,within_five_second_proxy:row("matched_null").within_five_second_proxy};
 return {id:"TG-SHOR-08",scope:"CPU-only prospective statistical design for generic spectator Ramsey responses; no circuit export, QPU execution, or physical mechanism identification",parent_id:parent.registered.id,roster,duration_plan,common_target_ticks:commonTarget,historical_early_gaps:historical,planning:{seed,trials_per_scenario_per_shot_size:trials,total_trials:trials*cases.length*cfgs.length,alpha,raw_means_family_size:8,commands,shot_sizes:cfgs,prefix_match_probability:.98,selected_shots_per_pub:256,last_reported_balance:69,reserve:64,available_discretionary_seconds:5,proxy:"16*N*350us + 2.5s, single chunk illustration only; no guaranteed timing"},cases,truths,exact_controls:{x_only_equivalence:true,coherent_rotation_Y_separation:rot.static_early.Y,within_command_random_phase_observational_equivalence:true,opposite_command_average_vector_equivalence:true,zero_radius_controls_pass:true},results,planning_gate:gate,planning_gate_pass:Object.values(gate).every(Boolean),qpu_authorized:false,qpu_seconds:0};
}
const p=JSON.parse(readFileSync(new URL("../tensor_stage07/hardware_execution/analysis-receipt.json",import.meta.url),"utf8"));
console.log(JSON.stringify(run(p),null,2));
