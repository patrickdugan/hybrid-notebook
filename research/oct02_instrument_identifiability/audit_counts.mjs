import {readFileSync} from "node:fs";
import {join} from "node:path";
function audit(report,cal,score,joint){
 let assertions=0;
 const ck=(x,m)=>{if(!x)throw Error(m);assertions++};
 const close=(a,b,m)=>ck(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b)),m);
 const reg=report.registered,N=reg.shots_per_setting,Ncal=reg.calibration_shots_per_cell,Nj=reg.joint_shots_per_setting;
 ck(cal.length===2&&score.length===8&&joint.arms.length===8&&joint.index.length===64,"registered shapes");
 const eps=Math.sqrt(Math.log(2*40/reg.alpha_calibration)/(2*Ncal));
 close(eps,reg.eps_s,"calibration radius");close(2*eps,reg.eps_b,"b radius");
 let calibrationTotal=0,scoreTotal=0,jointTotal=0;
 for(const c of cal){
   ck(c.counts.length===10,"cal cells");
   let covered=true;for(const t of c.counts){
     ck(t.shots===Ncal&&[t.leak,t.minus,t.plus].every(x=>Number.isSafeInteger(x)&&x>=0)&&t.leak+t.minus+t.plus===Ncal,"cal counts");
     close(t.fit_s,1-t.leak/Ncal,"fit survival");close(t.fit_b,2*t.minus/Ncal,"fit dephasing");
     close(t.fit_gamma,t.fit_b/t.fit_s,"gamma");
     ck(t.fit_b>=0&&t.fit_b<=t.fit_s&&t.fit_s<=1,"CP constraints");
     covered=covered&&Math.abs(t.fit_s-t.truth_s)<=eps&&Math.abs(t.fit_b-t.truth_b)<=2*eps;
     calibrationTotal+=Ncal;
   }
   ck(covered===c.covered,"cal coverage");
 }
 for(let i=0;i<5;i++){const a=cal[0].counts[i],b=cal[1].counts[i];ck(a.group===b.group&&a.history==="fresh"&&b.history==="fresh"&&a.truth_s===b.truth_s&&a.truth_b===b.truth_b,"identical fresh calibration laws")}
 let pathCount=0;for(let i=0;i<64;i++){const s=joint.index[i];ck(s.setting===i&&new Set(s.paths.map(p=>p.id)).size===s.paths.length,"joint IDs");for(const p of s.paths)ck(typeof p.id==="string"&&Number.isFinite(p.score)&&p.leak===p.id.endsWith("L")&&(!p.leak||p.score===0),"path index");pathCount+=s.paths.length;}
 ck(pathCount===6688,"registered joint support");
 let precisionGate=0;const details=[];
 for(let i=0;i<report.rows.length;i++){
   const r=report.rows[i],a=score[i],j=joint.arms[i];
   ck(r.root===a.root&&r.root===j.root&&r.scenario===a.scenario&&r.scenario===j.scenario&&a.settings.length===64&&j.settings.length===64,"arm pairing");
   let m=0,m2=0,leak=0,squareRanges=0,maxRange=0,jm=0,jl=0;
   for(let k=0;k<64;k++){
     const s=a.settings[k],t=j.settings[k],idx=joint.index[k].paths;
     ck(s.setting===k&&t.setting===k&&s.shots===N&&t.shots===Nj&&t.counts.length===idx.length,"setting pairing");
     ck(s.counts.every(b=>Number.isSafeInteger(b.count)&&b.count>=0)&&s.counts.reduce((v,b)=>v+b.count,0)===N,"score counts");
     ck(t.counts.every(n=>Number.isSafeInteger(n)&&n>=0)&&t.counts.reduce((v,n)=>v+n,0)===Nj,"joint counts");
     const first=s.counts.reduce((v,b)=>v+b.score*b.count,0)/N,second=s.counts.reduce((v,b)=>v+b.score**2*b.count,0)/N;
     close(first,s.mean,"mean");close(second,s.second_moment,"second moment");
     m+=first;m2+=second;leak+=s.counts.reduce((v,b)=>v+(b.leak?b.count:0),0);
     const ss=s.counts.map(x=>x.score);squareRanges+=Math.max(...ss.map(Math.abs))**4;maxRange=Math.max(maxRange,Math.max(...ss)-Math.min(...ss));
     jm+=t.counts.reduce((v,n,z)=>v+n*idx[z].score,0)/Nj;jl+=t.counts.reduce((v,n,z)=>v+(idx[z].leak?n:0),0);
     scoreTotal+=N;jointTotal+=Nj;
   }
   close(m,r.observed_witness,"observed witness");close(leak/(64*N),r.observed_leakage,"leakage");
   close(jm,r.joint_path_sample.observed_witness,"joint observed witness");close(jl/(64*Nj),r.joint_path_sample.observed_leakage,"joint observed leakage");
   const a0=reg.alpha_test/(2*reg.holdout_arms),upper=m2+Math.sqrt(squareRanges*Math.log(1/a0)/(2*N)),log=Math.log(2/a0),rad=Math.sqrt(2*upper*log/N)+2*maxRange*log/(3*N);
   close(upper,r.second_moment_upper,"second moment upper");close(rad,r.shot_radius,"shot radius");
   ck((Math.abs(m-r.oracle_witness)<=rad)===r.shot_interval_covers_oracle,"coverage");
   for(const p of Object.values(r.predictions)){
      const res=m-p.predicted,width=rad+p.calibration_radius;
      close(res,p.observed_residual,"observed residual");close(res-width,p.residual_interval[0],"lower bound");close(res+width,p.residual_interval[1],"upper bound");
      ck((Math.abs(res)>width)===p.excludes_zero,"exclusion");
   }
   const matched=r.predictions.history_calibrated;
   const halfwidth=rad+matched.calibration_radius;
   precisionGate+=+(halfwidth<=reg.target_witness/2);
   details.push({scenario:r.scenario,root:r.root,matched_halfwidth:halfwidth,fresh_interval:r.predictions.fresh_only.residual_interval,matched_interval:matched.residual_interval});
 }
 ck(calibrationTotal===reg.calibration_shots&&scoreTotal===reg.holdout_shots&&jointTotal===reg.joint_shots,"all shot totals");
 return {schema:"oct02-independent-count-audit/v1",assertions,calibrationTotal,scoreTotal,jointTotal,total:calibrationTotal+scoreTotal+jointTotal,jointPathsPerArm:pathCount,precisionGate_half_target:{passes:precisionGate,arms:8,threshold:reg.target_witness/2},details,scope:"Independent receipt count and interval arithmetic audit; no physical data."};
}
const dir=process.argv[2]||".";const read=n=>JSON.parse(readFileSync(join(dir,n),"utf8"));console.log(JSON.stringify(audit(read("receipt.json"),read("calibration.json"),read("shots.json"),read("joint_shots.json")),null,2));
