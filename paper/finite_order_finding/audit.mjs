import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const here=new URL("./",import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("sources.json",here),"utf8"));
const I={};
for(const [k,s] of Object.entries(manifest.inputs)){
 const b=readFileSync(new URL("../../"+s.path,here));
 const h=createHash("sha1").update(Buffer.concat([Buffer.from("blob "+b.length),Buffer.from([0])])).update(b).digest("hex");
 if(h!==s.git_blob)throw Error("input hash "+s.path);
 I[k]=s.path.endsWith(".md")?b.toString("utf8"):JSON.parse(b.toString("utf8"));
}
const ck=(b,m)=>{if(!b)throw Error(m)},sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>sum(a)/a.length;
const eq=(a,b,m)=>ck(typeof a==="number"&&typeof b==="number"&&Math.abs(a-b)<1e-11,m+": "+a+" "+b),pair=(a,b,m)=>{eq(a[0],b[0],m);eq(a[1],b[1],m)};
const raw=(c,p,n,width=4)=>{ck(Object.keys(c).length===p,"PUB roster");for(const [k,v] of Object.entries(c))ck(Object.keys(v).every(x=>x.length===width&&/^[01]+$/.test(x))&&Object.values(v).every(x=>Number.isInteger(x)&&x>=0)&&sum(Object.values(v))===n,"raw counts "+k);return p*n};
const accepted=c=>sum(Object.entries(c).filter(([k])=>[5,6,10,11].includes(parseInt(k,2))).map(([,v])=>v));
const table=readFileSync(new URL("TABLES.md",here),"utf8").trim();
const paper=readFileSync(new URL("MANUSCRIPT.md",here),"utf8");
ck(paper.includes(table),"paper tables unchanged");
const p=x=>(100*x).toFixed(2)+"%",f=x=>x.toFixed(4),ci=(a,fmt=f)=>"["+a.map(fmt).join(", ")+"]";
const row=(values)=>ck(table.includes("| "+values.join(" | ")+" |"),"display row drift "+values.join(" / "));
const armRows=(c,receipt,arms,family,ideal,resources,show)=>{
 const h=Math.sqrt(Math.log(2*family/.05)/(2*2048)),d=h*Math.sqrt(2);
 return arms.map((k,i)=>{
  const count=sum([1,2].map(j=>accepted(c["j"+j+"_"+k]))),r=count/2048,inter=[r-h,r+h];
  eq(r,receipt.success[k].estimate,"arm mean "+k);pair(inter,receipt.success[k].interval,"arm CI");
  const prob=Array.from({length:16},(_,y)=>sum([1,2].map(j=>c["j"+j+"_"+k][y.toString(2).padStart(4,"0")]??0))/2048);
  const tv=sum(prob.map((x,i)=>Math.abs(x-ideal[i])))/2;
  show(resources[i],count,r,inter,tv);
  return {r,inter,count,tv,d};
 });
};
const a=I.shor,ideal=a.secondary.ideal_distribution;
ck(I.shorReport.includes("| 340 | 1223 |")&&I.shorReport.includes("| 143 | 348 |"),"native metrics source");
const A=armRows(I.shorCounts,a.registered,["generic_exact","structured_exact"],3,ideal,[["Generic exact",7,340,1223],["Structured exact",7,143,348]],(rs,n,r,c,t)=>row([...rs,n,p(r),ci(c,p)]));
eq(A[0].count,398,"generic count");eq(A[1].count,691,"structured count");
const delta=A[1].r-A[0].r,sd=a.registered.differences.structured_exact_minus_generic_exact;
eq(delta,sd.estimate,"structural contrast");pair([delta-A[0].d,delta+A[0].d],sd.interval,"structural CI");
ck(sd.improved&&sd.interval[0]>0,"registered positive");
const d=I.d4,keys=["coherent4","block3","block2","recycle1"],labels=["Coherent","Block 3","Block 2","Recycle 1"];
const B=armRows(I.d4Counts,d.registered,keys,7,I.d4Summary.reference_distribution,keys.map((k,i)=>[labels[i],I.d4Summary.arms[k].selected.active_physical_wires,I.d4Summary.arms[k].selected.cz]),(rs,n,r,c,t)=>row([...rs,n,p(r),ci(c,p),f(t)]));
for(let i=1;i<4;i++){const v=B[i].r-B[0].r,r=d.registered.differences_vs_coherent[keys[i]];eq(v,r.estimate,"dynamic contrast");pair([v-B[i].d,v+B[i].d],r.interval,"dynamic CI")}
const g=d.registered.gate_components;
ck(!g.both_lower_above_uniform&&!g.block2_lower_difference_at_least_minus_0p075&&g.block2_active_width_reduction_at_least_15pct&&g.feedback_controls_at_least_90pct&&!d.registered.pilot_advancement,"negative advancement");
ck(B[2].inter[0]<.25&&B[2].r-B[0].r-B[2].d<-.075,"failed thresholds");
for(const j of [1,2])for(const b of [0,1]){const k="j"+j+"_feedback"+b;eq(I.d4Counts[k][b?"1111":"0000"]/1024,d.registered.feedback_control_success[k],"feedback")}
const sign=(c,b,n)=>sum(Object.entries(c).map(([k,v])=>v*(1-2*((parseInt(k,2)>>b)&1))))/n;
const mean=(c,ks,b,n)=>avg(ks.map(k=>sign(c[k],b,n)));
const modes=["static","dynamic"],axes=["X","Y"],times=["early","late"];
const cap=s=>s[0].toUpperCase()+s.slice(1);
for(const ax of axes){
 const m=mode=>mean(I.d5Counts,[0,1,2,3].map(u=>mode+"_p"+u+"_"+ax),2,2048),v=m("dynamic")-m("static"),h=Math.sqrt(Math.log(4/.05)/2048),inter=[v-h,v+h];
 eq(v,I.d5.analysis.contrasts[ax].estimate,"TG05");pair(inter,I.d5.analysis.contrasts[ax].interval,"TG05 CI");ck(inter[0]<0&&inter[1]>0,"TG05 unresolved");row(["TG05","Dynamic minus static "+ax,f(v),ci(inter),"Unresolved"]);
}
for(const m of modes){
 const mu=t=>mean(I.d7Counts,[0,1,2,3].map(u=>m+"_"+t+"_p"+u),3,512),v=mu("early")-mu("late"),h=Math.sqrt(Math.log(4/.05)/512),inter=[v-h,v+h];
 eq(v,I.d7.registered.primary_contrasts[m].estimate,"TG07");pair(inter,I.d7.registered.primary_contrasts[m].interval,"TG07 CI");ck(inter[1]<0,"TG07 resolved");row(["TG07",cap(m)+" early minus late X",f(v),ci(inter),"Loss resolved"]);
}
const h8=Math.sqrt(Math.log(16/.05)/256),clip=x=>Math.max(-1,Math.min(1,x)),sub=(a,b)=>[a[0]-b[1],a[1]-b[0]],prod=(a,b)=>{const v=a.flatMap(x=>b.map(y=>x*y));return[Math.min(...v),Math.max(...v)]},abs=a=>[a[0]<=0&&a[1]>=0?0:Math.min(...a.map(Math.abs)),Math.max(...a.map(Math.abs))],norm=(x,y)=>{const a=abs(x),b=abs(y);return[Math.hypot(a[0],b[0]),Math.hypot(a[1],b[1])]};
const M={},R={},N={};
for(const m of modes)for(const t of times){
 const k=m+"_"+t;M[k]=Object.fromEntries(axes.map(a=>[a,mean(I.d8Counts,[0,3].map(u=>k+"_p"+u+"_"+a),3,256)]));
 for(const a of axes)eq(M[k][a],I.d8.registered.means[k][a],"TG08 means");
 R[k]=Object.fromEntries(axes.map(a=>[a,[clip(M[k][a]-h8),clip(M[k][a]+h8)]]));N[k]=norm(R[k].X,R[k].Y);
 pair(N[k],I.d8.registered.norm_intervals[k],"TG08 norm");
}
const loss={};
for(const m of modes){
 const l=m+"_late",e=m+"_early",u=M[l],v=M[e],a=R[l],b=R[e];
 loss[m]=sub(N[l],N[e]);const cross=sub(prod(a.X,b.Y),prod(a.Y,b.X)),point=u.X*v.Y-u.Y*v.X,r=Math.hypot(u.X,u.Y)-Math.hypot(v.X,v.Y);
 pair(loss[m],I.d8.registered.exposure_loss_intervals[m],"TG08 loss");pair(cross,I.d8.registered.transverse_intervals[m],"TG08 transverse");
 ck(cross[1]<0&&loss[m][0]<=0&&loss[m][1]>=0,"TG08 registered outcome");
 row(["TG08",cap(m)+" transverse",f(point),ci(cross),"Resolved"]);
 row(["TG08",cap(m)+" late minus early norm",f(r),ci(loss[m]),"Unresolved"]);
}
pair(sub(loss.dynamic,loss.static),I.d8.registered.extra_dynamic_loss_interval,"TG08 extra");
const sched=I.d8.registered.schedule_audit;
ck(sched.matched_schedule_pass&&Object.keys(sched.rows).length===16&&Object.entries(sched.rows).every(([n,v])=>v.ordering_verified&&v.gap_ticks===(n.includes("_early_")?1024:0)),"schedule receipts");
const totals=[
 ["SHOR-01",2,raw(I.shorCounts,8,1024),sum(a.billing.jobs.map(j=>j.billed_qpu_seconds)),"Synthesis comparison passes"],
 ["TG-SHOR-04",2,raw(I.d4Counts,12,1024),sum(I.d4Execution.map(j=>j.billed_qpu_seconds)),"Recycling advancement fails"],
 ["TG-SHOR-05",1,raw(I.d5Counts,16,2048),I.d5.execution.billed_qpu_seconds,"Both aggregate contrasts unresolved"],
 ["TG-SHOR-07",1,raw(I.d7Counts,16,512),I.d7.execution.actual_billed_qpu_seconds,"Both X exposure losses resolved"],
 ["TG-SHOR-08",1,raw(I.d8Counts,16,256),I.d8.execution.actual_billed_qpu_seconds,"Both transverse responses resolved; norm loss unresolved"]
];
for(const r of totals)row(r);
const T=[1,2,3].map(k=>sum(totals.map(r=>r[k])));ck(T.join(",")==="7,65536,32","campaign totals");
ck(I.t1.exact_cosine_interface["16"].exact_rational_rank===9&&I.t1.exact_cosine_interface["64"].exact_rational_rank===30&&I.t1.direct_DFT_checks===2400,"finite rank receipts");
ck(I.t2.case_count===390&&I.t2.probability_checks===149760&&I.t2.max_total_variation<5.54e-13,"finite distribution receipt");
ck(I.t3.tpu_measured===false&&I.t3.rows.filter(x=>x.batch===2048&&x.dtype==="bfloat16").every(x=>x.reduction_ns>x.numpy_best_ns),"CPU timing negative");
ck(I.feedback.feedback_totals.wrong===172&&I.feedback.feedback_totals.suffix_run_wrong===165,"suffix counts");
eq(I.cond.channel_witness.success_gap,.6612457842670862,"channel witness");
ck(I.cond.aggregate.find(x=>x.mode==="prefix_local3").mean_test_tv>I.cond.aggregate.find(x=>x.mode==="empirical").mean_test_tv,"conditional baseline");
ck(I.d6.aggregate.find(x=>x.name==="calibrated_uniform_refresh").mean_tv>I.d6.aggregate.find(x=>x.name==="empirical").mean_tv,"calibration baseline");
ck(I.model.exact_controls.endpoint_checks===36&&I.model.cross_validation.filter(x=>x.model==="complex_shared").every(x=>x.component_rmse>I.model.cross_validation.find(y=>y.kind===x.kind&&y.model==="direct_early_mean").component_rmse),"endpoint model checks");
ck(I.d8.execution.remaining_after_seconds===66&&I.d8.execution.authorized_reserve_seconds===64,"recorded reserve");
const final10 = I.final10Analysis;
const final10Total = raw(I.final10Counts, 3, 1024, 5);
const final10Counts = I.final10Counts.selected;
const finalBins = [6, 7, 13, 19, 25, 26];
const finalCount = sum(finalBins.map(y => final10Counts[y.toString(2).padStart(5, "0")] ?? 0));
const finalRecovery = finalCount / 1024;
const finalRadius = Math.sqrt(Math.log(2 / .05) / (2 * 1024));
const finalInterval = [finalRecovery - finalRadius, finalRecovery + finalRadius];
// The reduced counting state retains coherence between exponents of the same residue mod 5.
const finalIdeal = Array.from({length: 32}, (_, y) => {
 let probability = 0;
 for (let residue = 0; residue < 5; residue++) {
  let real = 0, imaginary = 0;
  for (let exponent = residue; exponent < 32; exponent += 5) {
   const angle = 2 * Math.PI * y * exponent / 32;
   real += Math.cos(angle);
   imaginary += Math.sin(angle);
  }
  probability += (real * real + imaginary * imaginary) / 32 ** 2;
 }
 return probability;
});
const finalTV = sum(finalIdeal.map((v, y) => Math.abs((final10Counts[y.toString(2).padStart(5, "0")] ?? 0) / 1024 - v))) / 2;
eq(sum(finalBins.map(y => finalIdeal[y])), I.final10Cpu.idealRecovery, "final10 independent ideal recovery");
eq(finalRecovery, final10.raw.selected.recovery, "final10 recovery");
pair(finalInterval, final10.raw.selected.interval, "final10 interval");
eq(finalTV, final10.raw.selected.tvToIdeal, "final10 total variation");
eq((I.final10Counts.selected_readout_zero["00000"] ?? 0) / 1024, final10.descriptiveReadoutControls.selected_readout_zero, "final10 zero control");
eq((I.final10Counts.selected_readout_one["11111"] ?? 0) / 1024, final10.descriptiveReadoutControls.selected_readout_one, "final10 one control");
ck(final10.mode === "single" && I.final10Cpu.evaluatorOrder === 5 && I.final10Cpu.pairedGate === false
   && finalCount === final10.raw.selected.accepted && finalCount === 210
   && finalInterval[0] < .1875 && final10.feasibilityGate === false, "final10 registered negative");
const finalExecution = I.final10Execution;
ck(finalExecution.total_shots === final10Total && finalExecution.provider_fingerprints_verified
   && finalExecution.actual_billed_qpu_seconds === 3 && finalExecution.balance_after_seconds === 63,
   "final10 finalized receipt");
ck(paper.includes("210 of 1,024") && paper.includes("[16.26%, 24.75%]") && paper.includes("0.62636"),
   "final10 manuscript metrics");

const confirmation = I.periodConfirm;
const confirmationExecution = I.periodConfirmExecution;
const confirmationTotal = raw(I.periodConfirmPubs, 6, 1024, 5);
const confirmationPubs = confirmationExecution.executed_pubs;
ck(confirmationPubs.map(pub => pub.circuit).join(",") ===
   "selected,selected,selected,selected,selected_readout_zero,selected_readout_one", "confirmation PUB order");
ck(new Set(confirmationPubs.map(pub => pub.id)).size === 6
   && confirmationPubs.every(pub => pub.shots === 1024 && pub.id in I.periodConfirmPubs),
   "confirmation distinct PUB receipts");
const freshSelected = I.periodConfirmCounts.selected;
for (let y = 0; y < 32; y++) {
 const bits = y.toString(2).padStart(5, "0");
 const pooled = sum(confirmationPubs.slice(0, 4).map(pub => I.periodConfirmPubs[pub.id][bits] ?? 0));
 ck(pooled === (freshSelected[bits] ?? 0), "confirmation fresh-only aggregation");
}
for (const name of ["selected_readout_zero", "selected_readout_one"]) {
 const pooled = I.periodConfirmCounts[name];
 const rawControl = I.periodConfirmPubs[name];
 ck(Object.keys(pooled).length === Object.keys(rawControl).length
    && Object.entries(rawControl).every(([bits, n]) => pooled[bits] === n), "confirmation control identity");
}
const primary = confirmation.primary;
ck(confirmation.job_id === confirmationExecution.job_id && confirmation.job_id !== finalExecution.job_id
   && confirmation.raw_shots === 4096 && confirmation.conditional_shots === 4096 - freshSelected["00000"]
   && confirmation.conditional_shots === 3974 && confirmation.quality_passed, "confirmation independence and quality");
ck(primary.rankings.length === 30 && new Set(primary.rankings.map(row => row.period)).size === 30
   && primary.draws === 8192 && primary.target_rank === 14 && !primary.unique_target_winner
   && !confirmation.primary_passed, "confirmation registered decision");
eq(primary.scan_tail, (primary.scan_hits + 1) / 8193, "confirmation full-scan correction");
eq(primary.scan_tail, 0.6453069693640913, "confirmation full-scan result");
const freshRecovery = sum(finalBins.map(y => freshSelected[y.toString(2).padStart(5, "0")] ?? 0)) / 4096;
eq(confirmation.new_recovery.rate, freshRecovery, "confirmation ordinary recovery");
eq(confirmation.new_recovery.tv_to_ideal,
   sum(finalIdeal.map((v, y) => Math.abs((freshSelected[y.toString(2).padStart(5, "0")] ?? 0) / 4096 - v))) / 2,
   "confirmation total variation");
eq(confirmation.readout_controls.zero, I.periodConfirmPubs.selected_readout_zero["00000"] / 1024, "confirmation zero control");
eq(confirmation.readout_controls.one, I.periodConfirmPubs.selected_readout_one["11111"] / 1024, "confirmation one control");
ck(confirmationExecution.shots_total === confirmationTotal && confirmationExecution.provider_fingerprints_verified
   && confirmationExecution.actual_billed_qpu_seconds === 4 && confirmationExecution.remaining_after_seconds === 59
   && paper.includes("0.6453") && paper.includes("74,752"), "confirmation accounting and manuscript");
const finalCampaign=[T[0]+2,T[1]+final10Total+confirmationTotal,T[2]+finalExecution.actual_billed_qpu_seconds+confirmationExecution.actual_billed_qpu_seconds];
ck(finalCampaign.join(",")==="9,74752,39","closed campaign totals");
row(["SHOR-FINAL10",1,final10Total,finalExecution.actual_billed_qpu_seconds,"Ten-wire feasibility fails"]);
row(["FINAL10 confirmation",1,confirmationTotal,confirmationExecution.actual_billed_qpu_seconds,"Residual period-five confirmation fails"]);
row(["**Total**",...finalCampaign.map(x=>"**"+x+"**"),"Complete campaign"]);
const freshCount=sum(finalBins.map(y=>freshSelected[y.toString(2).padStart(5,"0")]??0));
const freshRadius=Math.sqrt(Math.log(40)/(2*4096));
const freshInterval=[freshRecovery-freshRadius,freshRecovery+freshRadius];
pair(freshInterval,confirmation.new_recovery.interval,"fresh interval");
ck(freshCount===746&&confirmation.new_recovery.accepted===freshCount,"fresh accepted");
const uniformTV=(c,n)=>sum(Array.from({length:32},(_,i)=>Math.abs((c[i.toString(2).padStart(5,"0")]??0)/n-1/32)))/2;
const tv0=uniformTV(final10Counts,1024),tv1=uniformTV(freshSelected,4096);
eq(tv0,.0927734375,"initial TV uniform");eq(tv1,.042236328125,"fresh TV uniform");
row(["Feasibility",finalCount+" / 1024",p(finalRecovery),ci(finalInterval,p),finalTV.toFixed(5),tv0.toFixed(5),"Feasibility fails"]);
row(["Confirmation",freshCount+" / 4096",p(freshRecovery),ci(freshInterval,p),confirmation.new_recovery.tv_to_ideal.toFixed(5),tv1.toFixed(5),"Period replication fails"]);
ck(primary.target_lr===0&&confirmation.uniform_sensitivity.target_rank===15&&confirmation.uniform_sensitivity.rankings[0].period===8,"secondary period diagnostic");
eq(confirmation.uniform_sensitivity.scan_tail,(confirmation.uniform_sensitivity.scan_hits+1)/8193,"secondary full scan");
const abstract=paper.split("## Abstract\n")[1].split("## 1. Introduction")[0];
ck(abstract.includes("74,752 shots and 39 billed QPU seconds")&&abstract.includes("failed to replicate"),"abstract covers complete campaign");
ck(I.final10Intent.reserve_seconds===60&&I.final10Intent.requested_limit_seconds===6,"feasibility authorization receipt");
ck(I.confirmIntent.protected_reserve_seconds===null&&I.confirmIntent.timing_override===true&&I.confirmIntent.requested_limit_seconds===7,"confirmation authorization receipt");
ck(I.confirmProtocol.statistics.draws===8192&&I.confirmProtocol.statistics.minNonzeroShots===3072&&I.confirmProtocol.statistics.noPooling&&I.confirmProtocol.payload.wirePubs.length===6,"confirmation protocol");
ck(I.periodDiscovery.cases.find(x=>x.mode==="nonzero_bit").target_rank===1,"discovery receipt");
ck([I.d8LiveTiming.backend_dt_s,I.d8LiveTiming.backend_config_dt_s,I.d8LiveTiming.target_dt_s].every(v=>v===4e-9),"live scheduler dt");
const jobDelta=[1,2].map(j=>accepted(I.shorCounts["j"+j+"_structured_exact"])-accepted(I.shorCounts["j"+j+"_generic_exact"]));
ck(jobDelta.join(",")==="118,175","job-level synthesis differences");
ck(primary.rankings.filter(x=>x.lr<=1e-10).length===17,"zero gain ties");
const bitCounts=Array.from({length:5},(_,i)=>sum(Object.entries(freshSelected).map(([k,v])=>((parseInt(k,2)>>i)&1)*v)));
ck(bitCounts.join(",")==="1974,1978,2066,2044,2079","fresh bit marginals");
const div4=sum(Object.entries(freshSelected).filter(([k])=>parseInt(k,2)>0&&parseInt(k,2)%4===0).map(([,v])=>v));
ck(div4===976,"conditional multiples of four");
eq(sum(primary.background.map((v,i)=>(i+1)%4===0?v:0)),.2445305617764093,"period 8 background mass");
eq(primary.rankings.find(x=>x.period===8).lr,.02806978921093184,"period 8 fitted background gain");
const compBytes=readFileSync(new URL("review-comparator.json",here));
ck(createHash("sha256").update(compBytes).digest("hex")==="880c4876a0574bfffcaaab7d0a31f0b61f0bcd75eb9c034dca3b408d188095e3","comparator artifact hash");
const comp=JSON.parse(compBytes);
ck(comp.qpu_seconds===0&&comp.rows.length===4&&comp.rows.every(x=>x.trials.length===3&&x.max_oracle_matrix_error<1e-10&&x.trials.every(t=>t.max_distribution_error<1e-9)),"review comparator");
const display=["Dense unitary","Original structured","Generic basis permutation","Stock wire permutation"];
for(let i=0;i<4;i++){const x=comp.rows[i].selected;ck(paper.includes("| "+display[i]+" | "+x.cz+" | "+x.depth+" |"),"comparator table");}
console.log(JSON.stringify({paper_evidence_verified:true,source_blobs:Object.keys(manifest.inputs).length,
 jobs:T[0],shots:T[1],billed_qpu_seconds:T[2],registered_studies:5,
 additional_qpu_seconds:finalExecution.actual_billed_qpu_seconds+confirmationExecution.actual_billed_qpu_seconds,
 final10:{jobs:1,shots:final10Total,accepted:finalCount,feasibility_gate:final10.feasibilityGate},
 campaign_including_final10:{jobs:T[0]+1,shots:T[1]+final10Total,billed_qpu_seconds:T[2]+finalExecution.actual_billed_qpu_seconds},
 period_confirmation:{jobs:1,shots:confirmationTotal,primary_passed:confirmation.primary_passed,
  billed_qpu_seconds:confirmationExecution.actual_billed_qpu_seconds},
 campaign_closed:{jobs:T[0]+2,shots:T[1]+final10Total+confirmationTotal,
  billed_qpu_seconds:T[2]+finalExecution.actual_billed_qpu_seconds+confirmationExecution.actual_billed_qpu_seconds}}));
