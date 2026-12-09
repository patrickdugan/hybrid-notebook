import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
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
const raw=(c,p,n)=>{ck(Object.keys(c).length===p,"PUB roster");for(const [k,v] of Object.entries(c))ck(Object.keys(v).every(x=>/^[01]{4}$/.test(x))&&Object.values(v).every(x=>Number.isInteger(x)&&x>=0)&&sum(Object.values(v))===n,"raw counts "+k);return p*n};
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
// Uniform-448 exploratory physical parity-sector comparison, separate from all original gates.
const pc=I.pilotCounts,pa=I.pilotAnalysis,pe=I.pilotExecution,pp=I.pilotPacket,pr=I.pilotResources;
const pilotN=448,pilotH=Math.sqrt(Math.log(32/.05)/(2*pilotN));
const expectedPilotIds=["a7","b6_0","a4","b5_3","p4_1","b7_3","p5_2","a6","b4_0","b7_0","p5_1","b6_3","a5","b4_3","p4_2","b5_0"];
ck(pp.roster.length===16&&pp.roster.every((x,i)=>x.id===expectedPilotIds[i]&&x.shots===pilotN),"pilot frozen order and denominators");
ck(JSON.stringify(pe.pub_roster)===JSON.stringify(pp.roster),"executed roster");
ck(raw(pc,16,pilotN)===7168&&Object.keys(pa.rows).length===16&&pa.shots_per_pub===pilotN&&pa.shots_total===7168&&pa.confirmatory_claim===false,"pilot acquisition and scope");
ck(pe.status==="DONE"&&pe.one_guarded_submission===true&&pe.provider_fingerprints_verified===true&&pe.provider_parameters_equal_submitted===true&&pe.counts_verified===true&&pe.pubs_with_scheduler_timing===16,"pilot execution receipt");
ck(pe.actual_billed_qpu_seconds===4&&pe.job_metrics.usage.qpu_charge_time_seconds===4&&pe.job_metrics.usage.status==="complete"&&pe.balance_before_seconds===9&&pe.remaining_account_seconds===5&&pe.requested_runtime_limit_seconds===8,"pilot finalized billing");
ck(pp.total_shots===7168&&pp.proposed_complete_charge_cap_s===8&&pp.minimum_post_job_reserve_s===1&&pp.physical_qpy_sha256===pe.physical_qpy_sha256,"pilot packet");
const pilotIdeal=Array.from({length:16},(_,y)=>{let re=[0,0,0],im=[0,0,0];for(let x=0;x<16;x++){const t=-2*Math.PI*x*y/16;re[x%3]+=Math.cos(t);im[x%3]+=Math.sin(t)}return sum(re.map((a,i)=>a*a+im[i]*im[i]))/256});
eq(sum(pilotIdeal),1,"independent ideal normalization");
eq(sum([5,6,10,11].map(i=>pilotIdeal[i])),.5767677536661794,"pilot ideal acceptance");
for(let i=0;i<16;i++)eq(pilotIdeal[i],ideal[i],"pilot ideal distribution vs first study");
const pilotRows={},pilotControls=[];
const pilotNames={a7:"Full coherent",a6:"Sector coherent",a5:"Full block-two",a4:"Sector block-two"};
const pilotCZ={a7:169,a6:129,a5:140,a4:103};
const pilotExpectedCounts={a7:107,a6:125,a5:158,a4:167};
for(const id of expectedPilotIds){
 const h=Array.from({length:16},(_,i)=>pc[id][i.toString(2).padStart(4,"0")]??0);
 const q=pa.rows[id];ck(q.shots===pilotN&&h.every((x,i)=>x===q.counts[i]),"pilot raw bin check "+id);
 const alg=Object.hasOwn(pilotNames,id),target=id.startsWith("p")?Number(id.slice(-1)):id.endsWith("_3")?15:0;
 const n=alg?accepted(pc[id]):h[target],r=n/pilotN,inter=[Math.max(0,r-pilotH),Math.min(1,r+pilotH)];
 ck(q.success_count===n,"pilot count "+id);eq(r,q.raw_rate,"pilot mean "+id);pair(inter,q.simultaneous_95_interval,"pilot simultaneous CI "+id);
 if(alg){
  const w=Number(id[1]),cz=pr.circuits.find(x=>x.id===id).counts.cz,tv=sum(h.map((x,i)=>Math.abs(x/pilotN-pilotIdeal[i])))/2;
  ck(n===pilotExpectedCounts[id]&&new Set(pp.physical_fingerprints[id].physical_layout).size===w&&cz===pilotCZ[id],"pilot native width/resource "+id);
  eq(tv,q.tv_to_ideal,"pilot TV "+id);
  row([pilotNames[id],w,cz,n,p(r),ci(inter,p),f(tv)]);
  pilotRows[id]={r,inter,tv,n};
 }else pilotControls.push({id,r,inter,n});
}
ck(pilotControls.length===12&&pilotControls.every(c=>c.r>.9)&&pilotControls.filter(c=>c.inter[0]>.9).length===1&&pa.controls_below_90_percent.length===0,"pilot descriptive control screen; no confidence-qualified all-control claim");
ck(pilotRows.a4.inter[0]>.25&&pilotRows.a5.inter[0]>.25&&pilotRows.a6.inter[0]<.25&&pilotRows.a7.inter[0]<.25,"pilot absolute reference bounds");
ck(Object.keys(pa.contrasts).length===6,"pilot pairwise roster");
for(const [id,q] of Object.entries(pa.contrasts)){
 const [a,b]=id.split("-").map(k=>pilotRows[k]),v=a.r-b.r,inter=[a.inter[0]-b.inter[1],a.inter[1]-b.inter[0]];
 eq(v,q.difference,"pilot contrast "+id);pair(inter,q.simultaneous_rectangle_interval,"pilot contrast CI "+id);
 ck(inter[0]<=0&&inter[1]>=0,"pilot relative result unresolved");
}
eq(pilotRows.a4.r-pilotRows.a7.r,60/448,"four minus seven");
ck(pilotRows.a4.r===Math.max(...Object.values(pilotRows).map(x=>x.r))&&pilotRows.a5.tv===Math.min(...Object.values(pilotRows).map(x=>x.tv)),"pilot descriptive rank");
const oldT=[1,2,3].map(k=>sum(totals.map(r=>r[k])));
ck(oldT.join(",")==="7,65536,32","original campaign totals unchanged");
totals.push(["HYBRID-SHOR-PILOT-01",1,raw(pc,16,pilotN),pe.actual_billed_qpu_seconds,"Exploratory width comparison; relative recovery unresolved"]);
for(const r of totals)row(r);
const T=[1,2,3].map(k=>sum(totals.map(r=>r[k])));ck(T.join(",")==="8,72704,36","expanded campaign totals");
row(["**Total**",...T.map(x=>"**"+x+"**"),"Selected campaign only"]);
ck(I.t1.exact_cosine_interface["16"].exact_rational_rank===9&&I.t1.exact_cosine_interface["64"].exact_rational_rank===30&&I.t1.direct_DFT_checks===2400,"finite rank receipts");
ck(I.t2.case_count===390&&I.t2.probability_checks===149760&&I.t2.max_total_variation<5.54e-13,"finite distribution receipt");
ck(I.t3.tpu_measured===false&&I.t3.rows.filter(x=>x.batch===2048&&x.dtype==="bfloat16").every(x=>x.reduction_ns>x.numpy_best_ns),"CPU timing negative");
ck(I.feedback.feedback_totals.wrong===172&&I.feedback.feedback_totals.suffix_run_wrong===165,"suffix counts");
eq(I.cond.channel_witness.success_gap,.6612457842670862,"channel witness");
ck(I.cond.aggregate.find(x=>x.mode==="prefix_local3").mean_test_tv>I.cond.aggregate.find(x=>x.mode==="empirical").mean_test_tv,"conditional baseline");
ck(I.d6.aggregate.find(x=>x.name==="calibrated_uniform_refresh").mean_tv>I.d6.aggregate.find(x=>x.name==="empirical").mean_tv,"calibration baseline");
ck(I.model.exact_controls.endpoint_checks===36&&I.model.cross_validation.filter(x=>x.model==="complex_shared").every(x=>x.component_rmse>I.model.cross_validation.find(y=>y.kind===x.kind&&y.model==="direct_early_mean").component_rmse),"endpoint model checks");
ck(I.d8.execution.remaining_after_seconds===66&&I.d8.execution.authorized_reserve_seconds===64,"recorded reserve");
console.log(JSON.stringify({paper_evidence_verified:true,source_blobs:Object.keys(manifest.inputs).length,jobs:T[0],shots:T[1],billed_qpu_seconds:T[2],original_studies:5,exploratory_studies:1,total_studies:6,original_campaign:{jobs:oldT[0],shots:oldT[1],billed_qpu_seconds:oldT[2]},pilot_histogram_bins:256,pilot_rate_intervals:16,pilot_contrasts:6,pilot_tv_checks:4,pilot_confirmatory_claim:false,additional_qpu_seconds:0}));

const boundaryReceipt=readFileSync(new URL("distributed_boundary/receipt.json",here),"utf8");
const boundaryReplay=execFileSync(process.execPath,[fileURLToPath(new URL("distributed_boundary/audit.mjs",here))],{encoding:"utf8"});
ck(boundaryReplay===boundaryReceipt,"distributed boundary exact replay");
const boundary=JSON.parse(boundaryReceipt);
ck(boundary.cases===18&&boundary.outcome_checks===229320&&boundary.reduced_matrix_entry_checks===32760&&boundary.normalization_checks===252,"distributed boundary accounting");

const nonuniformReceipt=readFileSync(new URL("distributed_boundary/nonuniform_receipt.json",here),"utf8");
const nonuniformReplay=execFileSync(process.execPath,[fileURLToPath(new URL("distributed_boundary/nonuniform_audit.mjs",here))],{encoding:"utf8"});
ck(nonuniformReplay===nonuniformReceipt,"nonuniform boundary exact replay");
const nu=JSON.parse(nonuniformReceipt);
ck(nu.cases===162&&nu.coherence_entry_checks===147420&&nu.diagonal_checks===3402&&nu.hermiticity_checks===147420&&nu.fidelity_checks===162&&nu.certificate_checks===324&&nu.model_checks===77&&nu.first_pair_false_passes===45&&nu.star_zero_false_passes===0,"nonuniform boundary accounting");

const leakageReceipt=readFileSync(new URL("distributed_boundary/leakage_receipt.json",here),"utf8");
const leakageReplay=execFileSync(process.execPath,[fileURLToPath(new URL("distributed_boundary/leakage_audit.mjs",here))],{encoding:"utf8"});
ck(leakageReplay===leakageReceipt,"leakage boundary exact replay");
const lc=JSON.parse(leakageReceipt).counts;
ck(lc.cases===1440&&lc.projection_entry_checks===466920&&lc.trace_checks===1440&&lc.fidelity_equalities===1440&&lc.ceiling_checks===1440&&lc.interval_checks===1440&&lc.naive_applicable===648&&lc.naive_false_lower===283&&lc.naive_false_upper===8&&lc.naive_zero_loss_false_pass===92&&lc.zero_survival_cases===360&&lc.missing_label_cases===576&&lc.corrected_violations===0,"leakage boundary accounting");

const finiteShotReceipt=readFileSync(new URL("distributed_boundary/finite_shot_receipt.json",here),"utf8");
const finiteShotReplay=execFileSync(process.execPath,[fileURLToPath(new URL("distributed_boundary/finite_shot_audit.mjs",here))],{encoding:"utf8"});
ck(finiteShotReplay===finiteShotReceipt,"finite-shot boundary seeded replay");
const fsr=JSON.parse(finiteShotReceipt),fsc=fsr.counts;
ck(fsr.cell_count===189&&fsc.trials===18144&&fsc.population_draws===16257024&&fsc.pair_draws===135475200&&fsc.projector_equivalent_draws===151732224&&fsc.fixture_checks===126&&fsc.joint_event_failures===6&&fsc.conditional_bound_failures===0&&fsc.fallbacks===0,"finite-shot accounting");
ck(Object.values(fsr.summary).every(x=>x.star.covered===6048&&x.star.accept===0&&x.star.high_truth===1824&&x.star.false_accept===0&&x.star.false_reject===0),"finite-shot sparse validity and utility");
ck(fsr.summary["2048"].star.reject===2241&&fsr.summary["2048"].projector.accept===1824&&fsr.summary["2048"].projector.reject===4224,"finite-shot negative comparison");

const identReceipt=readFileSync(new URL("distributed_boundary/identifiability_receipt.json",here),"utf8");
const identReplay=execFileSync(process.execPath,[fileURLToPath(new URL("distributed_boundary/identifiability_audit.mjs",here))],{encoding:"utf8"});
ck(identReplay===identReceipt,"identifiability boundary replay");
const idr=JSON.parse(identReceipt),ic=idr.counts;
ck(ic.matched_fixtures===63&&ic.extra_fixtures===25&&ic.oracle_checks===88&&ic.endpoint_checks===176&&ic.endpoint_population_checks===2416&&ic.endpoint_star_checks===2240&&ic.endpoint_overlap_checks===176,"identifiability accounting");
ck(idr.matched_summary.old.accept===15&&idr.matched_summary.old.reject===36&&idr.matched_summary.old.ambiguous===12&&idr.matched_summary.sharp.accept===15&&idr.matched_summary.sharp.reject===38&&idr.matched_summary.sharp.ambiguous===10,"identifiability decision frontier");
