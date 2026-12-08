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
for(const r of totals)row(r);
const T=[1,2,3].map(k=>sum(totals.map(r=>r[k])));ck(T.join(",")==="7,65536,32","campaign totals");row(["**Total**",...T.map(x=>"**"+x+"**"),"Selected campaign only"]);
ck(I.t1.exact_cosine_interface["16"].exact_rational_rank===9&&I.t1.exact_cosine_interface["64"].exact_rational_rank===30&&I.t1.direct_DFT_checks===2400,"finite rank receipts");
ck(I.t2.case_count===390&&I.t2.probability_checks===149760&&I.t2.max_total_variation<5.54e-13,"finite distribution receipt");
ck(I.t3.tpu_measured===false&&I.t3.rows.filter(x=>x.batch===2048&&x.dtype==="bfloat16").every(x=>x.reduction_ns>x.numpy_best_ns),"CPU timing negative");
ck(I.feedback.feedback_totals.wrong===172&&I.feedback.feedback_totals.suffix_run_wrong===165,"suffix counts");
eq(I.cond.channel_witness.success_gap,.6612457842670862,"channel witness");
ck(I.cond.aggregate.find(x=>x.mode==="prefix_local3").mean_test_tv>I.cond.aggregate.find(x=>x.mode==="empirical").mean_test_tv,"conditional baseline");
ck(I.d6.aggregate.find(x=>x.name==="calibrated_uniform_refresh").mean_tv>I.d6.aggregate.find(x=>x.name==="empirical").mean_tv,"calibration baseline");
ck(I.model.exact_controls.endpoint_checks===36&&I.model.cross_validation.filter(x=>x.model==="complex_shared").every(x=>x.component_rmse>I.model.cross_validation.find(y=>y.kind===x.kind&&y.model==="direct_early_mean").component_rmse),"endpoint model checks");
ck(I.d8.execution.remaining_after_seconds===66&&I.d8.execution.authorized_reserve_seconds===64,"recorded reserve");
console.log(JSON.stringify({paper_evidence_verified:true,source_blobs:Object.keys(manifest.inputs).length,jobs:T[0],shots:T[1],billed_qpu_seconds:T[2],registered_studies:5,additional_qpu_seconds:0}));

// Recompute the frozen controller table from pinned raw timing samples.
const controllerDir = "../../research/clifford_rewrite/notebook_cache/controller/";
const controllerInput = (name, expected) => {
 const bytes = readFileSync(new URL(controllerDir+name,here));
 const blob = createHash("sha1").update(Buffer.concat([Buffer.from("blob "+bytes.length),Buffer.from([0]),bytes])).digest("hex");
 ck(blob===expected,"controller source hash "+name);
 return JSON.parse(bytes.toString("utf8"));
};
const ct = controllerInput("timing.json","20863717f2c14fc2eb6bc59f1e7508a7ca0e93d8");
const cr = controllerInput("receipt.json","595b08b331b38ff9f01f49e83498e33e2f3205d6");
const modesFixed=["fresh","syntax","root","raw","orbit","split","state"],allModes=[...modesFixed,"adaptive"];
ck(ct.timing.length===12&&ct.strata.length===6&&ct.memory.length===36&&cr.rows.length===12,"controller roster");
ck(cr.comparisons===18432&&cr.stream_refactor_checks===7488&&cr.causal_prefix_controls===48&&cr.qpu_seconds===0,"controller exact controls");
ck(cr.policy.interval===4&&cr.policy.feature_bytes===152&&cr.policy.repeat_threshold===.5&&cr.policy.cone_threshold===.5&&cr.policy.state_if_fits,"frozen selector");
const med = samples => {ck(samples.length===5&&samples.every(x=>Number.isSafeInteger(x)&&x>0),"five timing samples");return [...samples].sort((a,b)=>a-b)[2]};
const ctRows=[];
let fixedNs=0,adaptiveNs=0;
for(const s of ct.strata){
 const matches=ct.timing.filter(x=>x.n===s.n&&x.budget===s.budget);
 ck(matches.length===2,"controller stratum trace count");
 const totals=Object.fromEntries(allModes.map(mode=>[mode,sum(matches.map(x=>{const v=med(x.samples_ns[mode]);eq(v,x.median_ns[mode],"controller median");return v}))]));
 for(const mode of allModes)eq(totals[mode],s.sums_ns[mode],"controller stratum sum");
 const best=modesFixed.reduce((a,b)=>totals[a]<=totals[b]?a:b);
 ck(best===s.best_fixed,"controller best fixed");
 eq(totals[best],s.baseline_ns,"controller fixed");
 eq(totals.adaptive,s.adaptive_ns,"controller adaptive");
 ck(totals.adaptive>totals[best],"controller loses each stratum");
 fixedNs+=totals[best];adaptiveNs+=totals.adaptive;
 ctRows.push("| "+[s.n,s.budget,best,(totals[best]/1e6).toFixed(3),(totals.adaptive/1e6).toFixed(3),"+"+(100*(totals.adaptive/totals[best]-1)).toFixed(2)+"%"].join(" | ")+" |");
}
eq(fixedNs,ct.baseline_ns,"controller total fixed");eq(adaptiveNs,ct.adaptive_ns,"controller total adaptive");
eq(1-adaptiveNs/fixedNs,ct.improvement,"controller improvement");ck(ct.required_improvement===.2&&!ct.gate_pass&&ct.improvement<ct.required_improvement,"controller negative gate");
const ctTotal="| **Total** | | | **"+(fixedNs/1e6).toFixed(3)+"** | **"+(adaptiveNs/1e6).toFixed(3)+"** | **+"+(-100*ct.improvement).toFixed(2)+"%** |";
ck(paper.includes([...ctRows,ctTotal].join("\n")),"controller table text drift");
eq(sum(cr.rows.map(x=>x.arms.adaptive.ledger.switches)),21,"controller switches");
eq(sum(cr.rows.map(x=>x.arms.adaptive.ledger.controller_units)),239841,"controller feature and switching work");
ck(cr.rows.every(x=>allModes.every(mode=>x.arms[mode].ledger.retained_typed_bytes<=x.budget)),"controller retained caps");
const aw=sum(cr.rows.map(x=>x.arms.adaptive.ledger.charged_units));
const fw=sum(cr.strata.map(x=>Math.min(...modesFixed.map(mode=>sum(x.indices.map(i=>cr.rows[i].arms[mode].ledger.charged_units))))));
eq(aw,cr.work.adaptive,"controller work adaptive");eq(fw,cr.work.baseline,"controller work fixed");
const rss=ct.memory.filter(x=>x.mode==="adaptive").map(x=>x.maxRSSKiB);
ck(rss.length===12&&Math.min(...rss)===56076&&Math.max(...rss)===69908,"controller RSS summary");
console.log(JSON.stringify({controller_table_verified:true,raw_timing_samples:12*8*5,strata:6,fixed_ns:fixedNs,adaptive_ns:adaptiveNs,gate_pass:false,additional_qpu_seconds:0}));

// Quantum-space claims use the same pinned preflight and hardware inputs.
const ws=I.d4Summary;
ck(ws.logical_distribution_checks===6&&ws.native_distribution_checks===12&&ws.qpy_roundtrip_checks===12,"width preflight checks");
const widthNames=["coherent4","block3","block2","recycle1"],expectedWidths=[7,6,5,4];
let maxWidthError=0;
for(let i=0;i<widthNames.length;i++){
 const arm=ws.arms[widthNames[i]],s=arm.selected;
 ck(s.active_physical_wires===expectedWidths[i]&&s.logical_width===expectedWidths[i],"selected quantum width");
 ck(s.physical_sites.length===expectedWidths[i]&&new Set(s.physical_sites).size===expectedWidths[i],"active site roster");
 ck(s.ideal_distribution.length===16,"output contract");
 ck(Math.max(...s.ideal_distribution.map((x,k)=>Math.abs(x-ws.reference_distribution[k])))<1.7e-15,"selected ideal output");
 eq(sum(s.ideal_distribution.filter((x,k)=>[5,6,10,11].includes(k))),ws.ideal_success,"ideal accepted probability");
 for(const trial of arm.trials){maxWidthError=Math.max(maxWidthError,trial.max_distribution_error);ck(trial.ideal_distribution.length===16&&Math.max(...trial.ideal_distribution.map((x,k)=>Math.abs(x-ws.reference_distribution[k])))<1.7e-15,"native trial ideal output")}
}
for(const key of ["feedback0","feedback1"])for(const trial of ws.arms[key].trials)maxWidthError=Math.max(maxWidthError,trial.max_distribution_error);
ck(maxWidthError<1.7e-15,"all native trial precision");
eq(ws.ideal_success,.5767677536661793,"ideal recovery");
ck(expectedWidths.slice(1).map(x=>(100*(7-x)/7).toFixed(2)).join(",")==="14.29,28.57,42.86","width percentages");
ck(paper.includes("42.86%")&&paper.includes("28.57%")&&paper.includes("1.2083"),"width prose");
ck((B[2].r/5)/(B[0].r/7)>1.2082&&(B[2].r/5)/(B[0].r/7)<1.2084,"descriptive recovery per active site");
ck(B[2].tv<B[0].tv&&B[3].r<.25,"descriptive hardware comparisons");
ck(I.t2.resource_model.filter(x=>[1,3,11].includes(x.block_width)).map(x=>x.peak_logical_wires).join(",")==="7,9,17","illustrative width model");
console.log(JSON.stringify({quantum_width_verified:true,active_sites:expectedWidths,ideal_max_component_error:maxWidthError,hardware_recovery_gate:false,additional_qpu_seconds:0}));
