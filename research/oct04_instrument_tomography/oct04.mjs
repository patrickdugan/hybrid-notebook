import {mkdirSync,writeFileSync} from "node:fs";
import {library} from "./tomography.mjs";
import {intervalCertifier} from "./interval_certificate.mjs";
function run(library,intervalCertifier){
 const L=library(),C=intervalCertifier(L),rows=[],calibration=[],raw=[];
 for(const S of L.scenarios){
   const cal=L.calibrate(S);let covered=true,maxRatio=0;
   for(let g=0;g<L.K;g++)for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=Math.abs(cal.fit.maps[g][i][j]-S.maps[g][i][j])/L.er[i][j];covered=covered&&v<=1;maxRatio=Math.max(maxRatio,v)}
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){const v=Math.abs(cal.fit.read[i][j]-S.read[i][j])/L.rr;covered=covered&&v<=1;maxRatio=Math.max(maxRatio,v)}
   calibration.push({scenario:S.name,...cal,covered,max_error_radius_ratio:maxRatio,truth:{maps:S.maps,read:S.read}});
   const old=L.restricted(cal.fit);
   for(const R of L.held){
     const fit=L.dist(R,cal.fit),limited=L.dist(R,old),cert=C.certify(R,cal,fit.witness),ns=L.allocate(fit);
     const actual=L.dist(R,S,S.hidden),noc=L.dist(R,S,false);
     L.ck(fit.minPath>=-1e-10&&limited.minPath>=-1e-10,"nonnegative predicted paths on registered frames");
     if(covered)L.ck(Math.abs(noc.witness-fit.witness)<=cert.radius,"calibration containment");
     const o=L.sample(actual,ns,(S.seed^R.seed^0x8a740011)>>>0),res=o.mean-fit.witness,hw=o.rad+cert.radius;
     rows.push({scenario:S.name,root:R.seed,params:R.params,oracle:actual.witness,oracle_no_context:noc.witness,restricted:{prediction:limited.witness,residual:actual.witness-limited.witness,joint_tv:L.discrepancy(actual,limited)},expanded:{prediction:fit.witness,residual:actual.witness-fit.witness,joint_tv:L.discrepancy(actual,fit),min_predicted_path:fit.minPath},calibration_certificate:cert,allocations:ns,observed:o.mean,sampling_radius:o.rad,sampling_variance_estimate:o.varHat,sampling_variance_upper:o.upper,halfwidth:hw,residual_interval:[res-hw,res+hw],zero_excluded:Math.abs(res)>hw,precision_pass:hw<=L.target/2,sampling_covers_oracle:Math.abs(o.mean-actual.witness)<=o.rad});
     raw.push({scenario:S.name,root:R.seed,settings:o.data});
   }
 }
 const summary=L.scenarios.map(S=>{const g=rows.filter(r=>r.scenario===S.name),avg=fn=>g.reduce((z,r)=>z+fn(r),0)/g.length;return {scenario:S.name,arms:g.length,restricted_mae:avg(r=>Math.abs(r.restricted.residual)),expanded_mae:avg(r=>Math.abs(r.expanded.residual)),restricted_joint_tv:avg(r=>r.restricted.joint_tv.mean),expanded_joint_tv:avg(r=>r.expanded.joint_tv.mean),mean_cert_radius:avg(r=>r.calibration_certificate.radius),max_cert_radius:Math.max(...g.map(r=>r.calibration_certificate.radius)),mean_halfwidth:avg(r=>r.halfwidth),precision_passes:g.filter(r=>r.precision_pass).length,zero_exclusions:g.filter(r=>r.zero_excluded).length}});
 return {receipt:{schema:"hybrid-notebook-oct04/v1",...L.stats(),design:{roots:L.roots,cells:L.cells,calibration_shots_per_probe:L.N,calibration_probes_per_scenario:L.K*18+3,calibration_shots:L.scenarios.length*(L.K*18+3)*L.N,witness_shots_per_arm:L.BUDGET,witness_shots:L.BUDGET*rows.length,min_per_setting:L.MIN,target:L.target,half_target:L.target/2,entry_radii:L.er,readout_radius:L.rr,alpha_cal:.025,per_sampling_event_alpha:L.alpha,scope:"Synthetic independently calibrated full rank-two process and readout tomography. Directed interval calibration certificate for admitted independent stage maps, statistical sampling bounds nominal. Hidden prior-branch memory excluded from fitted family."},summary,rows},calibration,raw};
}
const r=run(library,intervalCertifier);if(process.argv[2]){mkdirSync(process.argv[2],{recursive:true});writeFileSync(process.argv[2]+"/calibration.json",JSON.stringify(r.calibration,null,2)+"\n");for(const s of r.receipt.summary)writeFileSync(process.argv[2]+"/paired_counts_"+s.scenario+".json",JSON.stringify(r.raw.filter(x=>x.scenario===s.scenario))+"\n");}console.log(JSON.stringify(r.receipt,null,2));
