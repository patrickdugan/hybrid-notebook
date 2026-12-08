"use strict";
const S=require("./scored");
const dirs=["ix41q_fez_observable","ix42q_matched_phase","ix43q_phase_depth"];
const parent="451f4b6971d76f2572f5d5ea3ae72dfcfc6616b5";
const provenance=dir=>"https://github.com/patrickdugan/hybrid-notebook/tree/"+parent+"/paper/strategy9/"+dir;
function need(x,m){if(!x)throw Error(m)}
function point(x,kind="ideal"){return {lo:x,hi:x,kind}}
function bound(x){return {lo:Number(x.lo)/Number(x.den),hi:Number(x.hi)/Number(x.den),kind:"certified ideal"}}
const weights=o=>Object.entries(o).filter(([,weight])=>weight!==0).map(([circuit,weight])=>({circuit,weight}));
const parity=(id,shots)=>({id,bits:1,shots,score:{kind:"parity",mask:"1"}});
function job(dir,m,data,u,title,circuits,comparisons){
 need(u.status==="DONE"&&u.job_id&&Number.isFinite(u.actual_billed_qpu_seconds),"completed provider receipt required");
 need(circuits.length===m.total_circuits,"circuit count");
 const spec={schema:S.SPEC,id:m.id,title,referenceSource:provenance(dir),alpha:m.alpha,circuits,comparisons};
 const counts={schema:S.COUNTS,experimentId:m.id,source:{kind:"hardware",label:"Archived IBM Fez job "+u.job_id,backend:"ibm_fez",jobId:u.job_id,createdUtc:u.job_metrics?.timestamps?.created??null,historicalQpuSeconds:u.actual_billed_qpu_seconds},counts:data};
 return {spec,counts};
}
function character(m,c,u){
 const W=m.terms.reduce((s,t)=>s+t.w,0),Q=Number(m.quantization),N=m.shots_per_circuit,ws=m.terms.map(t=>t.w/W);
 const score=Array.from({length:64},(_,i)=>m.terms.reduce((s,t)=>s+t.w*Number(m.quantized_cos[((t.a*(i%8)+t.b*Math.floor(i/8))%t.M)*(8/t.M)]),0));
 const allowance=Number(m.quantization_max_error_numerator)/Number(m.scale),circuits=[],comparisons=[];
 const add=(id,w,ref,a=0)=>comparisons.push({id,weights:weights(w),reference:ref,allowance:a});
 for(const state of m.states){
  const name=state.id,b=name+"__basis",ch=state.terms.map((_,j)=>name+"__char"+j);
  circuits.push({id:b,bits:6,shots:N,score:{kind:"table",denominator:Q*W,values:score}});
  add(b,{[b]:1},bound(state.exact),allowance);
  const w={};ch.forEach((k,j)=>{circuits.push(parity(k,N));add(k,{[k]:1},bound(state.terms[j]));w[k]=ws[j]});
  add(name+"__weighted_hadamard",w,bound(state.exact));
  add(name+"__basis_minus_hadamard",{[b]:1,...Object.fromEntries(Object.entries(w).map(([k,v])=>[k,-v]))},point(0,"protocol agreement"),allowance);
 }
 need(comparisons.length===m.simultaneous_tests,"registered count");
 return job(dirs[0],m,c,u,"Fez: independent protocols for a diagonal observable",circuits,comparisons);
}
function matched(m,c,u){
 const N=m.shots_per_circuit,ideals=Object.fromEntries(m.circuits.map(x=>[x.name,x.ideal])),w={};
 for(const x of m.circuits)w[x.name]={[x.name]:1};
 for(const p of [1,3])for(const a of ["X","Y"])w["matched_minus_shallow_p"+p+"_"+a]={["matched_p"+p+"_"+a]:1,["shallow_p"+p+"_"+a]:-1};
 w.matched_X_sum={matched_p1_X:1,matched_p3_X:1};w.matched_Y_difference={matched_p3_Y:1,matched_p1_Y:-1};
 for(const p of [1,3])w["replay_minus_matched_p"+p+"_X"]={["replay_p"+p+"_X"]:1,["matched_p"+p+"_X"]:-1};
 w.common_rotation_residual_readout_adjusted={matched_p1_X:1,matched_p3_X:1,matched_p3_Y:-1,matched_p1_Y:1,readout_z0:-1,readout_z1:-1};
 const comparisons=Object.entries(w).map(([id,a])=>({id,weights:weights(a),reference:point(Object.entries(a).reduce((s,[k,v])=>s+v*ideals[k],0),Object.keys(a).length===1?"ideal":"ideal contrast")}));
 need(comparisons.length===25,"registered count");
 return job(dirs[1],m,c,u,"Fez: matched phase tomography and shallow controls",m.circuits.map(x=>parity(x.name,N)),comparisons);
}
function depth(m,c,u){
 const {delta:d,v,g}=m.fit,N=m.shots_per_circuit,w={};
 for(const k of [1,2])for(const type of ["T","R"]){
  const [x,y]=type==="R"?[Math.cos(d),Math.sin(d)]:[-Math.sin(d),Math.cos(d)];
  w[type+k]={["depth"+k+"_p0_X"]:x/2,["depth"+k+"_p4_X"]:-x/2,["depth"+k+"_p0_Y"]:y/2,["depth"+k+"_p4_Y"]:-y/2};
 }
 w.T2_minus_T1={...w.T2,...Object.fromEntries(Object.entries(w.T1).map(([k,a])=>[k,-a]))};
 const predictions={T1:0,T2:g*v*v*Math.sin(d),R1:g*v,R2:g*v*v*Math.cos(d)};predictions.T2_minus_T1=predictions.T2;
 return job(dirs[2],m,c,u,"Fez: phase-depth model transfer",m.circuits.map(x=>parity(x.name,N)),Object.entries(w).map(([id,a])=>({id,weights:weights(a),reference:point(predictions[id],"historical model prediction; conditional on frozen fit")})));
}
const adapters=[character,matched,depth];
function replay(inputs){
 let checks=0,maxError=0;
 function same(x,y){const e=Math.abs(x-y);need(e<=1e-12,"archived numerical mismatch: "+x+" vs "+y);maxError=Math.max(maxError,e);checks++}
 const jobs=[],specs=[];
 for(let i=0;i<dirs.length;i++){
  const dir=dirs[i],a=inputs[dir],m=a["manifest.json"],c=a["results/counts.json"],u=a["results/usage.json"],old=a["results/analysis.json"],q=adapters[i](m,c,u);
  const result=S.analyze(q.spec,q.counts);need(result.totalShots===m.total_shots,"total shot mismatch");checks++;
  let expected={};
  if(i===0)for(const [id,s] of Object.entries(old.states)){
   expected[id+"__basis"]=s.basis;s.characters.forEach((x,j)=>expected[id+"__char"+j]=x);expected[id+"__weighted_hadamard"]=s.weighted_hadamard;expected[id+"__basis_minus_hadamard"]=s.basis_minus_hadamard;
  }else expected=i===1?old.comparisons:old.primary;
  need(result.rows.length===Object.keys(expected).length,"comparison count mismatch");checks++;
  for(const x of result.rows){
   const y=expected[x.id];need(y,"missing historical comparison");
   same(x.estimate,y.value??y.estimate);same(x.halfwidth,y.halfwidth);
   if(y.ideal_interval){same(x.reference.lo,y.ideal_interval[0]);same(x.reference.hi,y.ideal_interval[1])}
   else {same(x.reference.lo,y.ideal??y.historical_repeated_channel_prediction??0);same(x.reference.hi,y.ideal??y.historical_repeated_channel_prediction??0)}
   if(y.interval){same(x.interval[0],y.interval[0]);same(x.interval[1],y.interval[1])}
   need(x.intersects===(y.ideal_intersects??y.intersects??y.prediction_intersects??y.zero_in_interval),"historical flag mismatch");checks++;
  }
  jobs.push(result);specs.push(q.spec);
 }
 const by=(i,id)=>jobs[i].rows.find(x=>x.id===id),mean=(i,id)=>jobs[i].means.find(x=>x.id===id).mean;
 const angle=(x,y)=>Math.atan2(y,x)*180/Math.PI;
 const anchor=k=>{const x=(mean(2,"depth"+k+"_p0_X")-mean(2,"depth"+k+"_p4_X"))/2,y=(mean(2,"depth"+k+"_p0_Y")-mean(2,"depth"+k+"_p4_Y"))/2;return {blocks:k,x,y,visibility:Math.hypot(x,y),angleDegrees:angle(x,y)}};
 const b=(mean(1,"readout_z0")+mean(1,"readout_z1"))/2,g=(mean(1,"readout_z0")-mean(1,"readout_z1"))/2;
 const phase=(arm,p)=>{const x=mean(1,arm+"_p"+p+"_X"),y=mean(1,arm+"_p"+p+"_Y");return {arm,phaseDegrees:p*45,x,y,visibility:Math.hypot(x,y),phaseResidualDegrees:angle(Math.cos(Math.atan2(y,x)-p*Math.PI/4),Math.sin(Math.atan2(y,x)-p*Math.PI/4))}};
 const anchors=[anchor(1),anchor(2)],oldDepth=inputs[dirs[2]]["results/analysis.json"];
 for(const a of anchors){same(a.angleDegrees,oldDepth.anchor_point_estimates[a.blocks].angle_degrees);same(a.visibility,oldDepth.anchor_point_estimates[a.blocks].raw_length)}
 const depthGate=by(2,"T1").zeroIntersects&&by(2,"T2").interval[1]<0&&by(2,"T2_minus_T1").interval[1]<0;
 need(depthGate===(oldDepth.negative_depth_effect&&oldDepth.single_depth_compatible_with_historical_direction),"depth decision mismatch");checks++;
 return {schema:"hybrid-debugger-hardware-series-v1",title:"IBM Fez: measurement protocol and phase diagnostics",sourceCommit:parent,summary:{jobs:jobs.length,circuits:jobs.reduce((s,j)=>s+j.circuitCount,0),shots:jobs.reduce((s,j)=>s+j.totalShots,0),comparisons:jobs.reduce((s,j)=>s+j.comparisonCount,0),disagreements:jobs.reduce((s,j)=>s+j.comparisonCount-j.intersections,0),historicalQpuSeconds:jobs.reduce((s,j)=>s+j.source.historicalQpuSeconds,0),newQpuSeconds:0},audit:{checks,maxError},jobs,diagnostics:{phaseReplay:[{name:"Original full",estimate:by(0,"singleton__char1").estimate},{name:"Historical sequence replay",estimate:by(1,"replay_p3_X").estimate},{name:"Matched full",estimate:by(1,"matched_p3_X").estimate},{name:"Shallow control",estimate:by(1,"shallow_p3_X").estimate}],readout:{offset:b,gain:g},phasePairs:[phase("matched",1),phase("matched",3),phase("shallow",1),phase("shallow",3)],anchors,depthGate},specs};
}
module.exports={dirs,parent,replay};
