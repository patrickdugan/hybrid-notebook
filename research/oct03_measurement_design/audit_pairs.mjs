import {readFileSync} from "node:fs";
import {join} from "node:path";
function audit(report,cal,raw){
 const d=report.design;
 let assertions=0;
 const ck=(v,msg)=>{if(!v)throw Error(msg);assertions++};
 const near=(a,b,msg)=>ck(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b)),msg);
 ck(cal.length===4&&raw.length===32&&report.rows.length===16&&d.settings===64,"experiment shape");
 ck(d.holdout_roots.every(x=>!d.dev_roots.includes(x)),"split disjoint");
 near(d.per_event_alpha,d.alpha_test/(2*raw.length),"event allocation");
 near(d.eps_s,Math.sqrt(Math.log(2*80/d.alpha_cal)/(2*d.calibration_shots_per_cell)),"calibration box s");
 near(d.eps_b,2*d.eps_s,"calibration box b");
 let calShots=0,measurementShots=0,precision=0,zero=0,oracleCover=0;
 for(const s of cal){
   ck(s.counts.length===10&&s.fit.length===20,"calibration shape");
   let cover=true;
   for(let i=0;i<10;i++){
      const t=s.counts[i];ck(t.shots===d.calibration_shots_per_cell&&[t.leak,t.minus,t.plus].every(x=>Number.isSafeInteger(x)&&x>=0)&&t.leak+t.minus+t.plus===t.shots,"cal counts");
      near(s.fit[2*i],1-t.leak/t.shots,"fit s");near(s.fit[2*i+1],2*t.minus/t.shots,"fit b");
      ck(s.fit[2*i]>=s.fit[2*i+1]&&s.fit[2*i+1]>=0&&s.fit[2*i]<=1,"CP");
      cover=cover&&Math.abs(s.fit[2*i]-t.calibration_s)<=d.eps_s&&Math.abs(s.fit[2*i+1]-t.calibration_b)<=d.eps_b;
      calShots+=t.shots;
   }ck(cover===s.covered,"coverage flag");
 }
 const scenarios=report.summary.map(r=>r.scenario);
 const keys=new Set(),details=[];
 for(const a of raw){
   const key=[a.scenario,a.root,a.design].join("/");
   ck(!keys.has(key)&&scenarios.includes(a.scenario)&&d.holdout_roots.includes(a.root)&&["uniform","robust"].includes(a.design),"registered arm");
   keys.add(key);
   const r=report.rows.find(r=>r.scenario===a.scenario&&r.root===a.root),p=r.designs[a.design];
   ck(a.settings.length===64&&p.allocations.length===64,"settings shape");
   let mean=0,varHat=0,h=0,b=0,shots=0,leaks=0;
   for(let i=0;i<64;i++){
      const s=a.settings[i],n=s.shots,k=s.labels.length;
      ck(s.setting===i&&n===p.allocations[i]&&Number.isSafeInteger(n)&&n%2===0&&n>=d.min_per_setting,"registered allocation");
      ck(k>=2&&s.counts.length===k&&s.ordered_pair_counts.length===k*k&&s.labels.filter(x=>x.leak).length===1,"histogram shape");
      ck(s.counts.every(x=>Number.isSafeInteger(x)&&x>=0)&&s.ordered_pair_counts.every(x=>Number.isSafeInteger(x)&&x>=0),"counts");
      ck(s.counts.reduce((a,b)=>a+b,0)===n&&s.ordered_pair_counts.reduce((a,b)=>a+b,0)===n/2,"counts total");
      const marg=Array(k).fill(0);let pv=0;
      for(let x=0;x<k;x++)for(let y=0;y<k;y++){
         const count=s.ordered_pair_counts[x*k+y];marg[x]+=count;marg[y]+=count;pv+=count*(s.labels[x].score-s.labels[y].score)**2/2;
      }
      ck(marg.every((v,j)=>v===s.counts[j]),"pair marginal parity");
      const mu=s.counts.reduce((v,c,j)=>v+c*s.labels[j].score,0)/n;
      pv/=n/2;near(mu,s.mean,"mean");near(pv,s.pair_variance,"pair variance");
      const range=Math.max(...s.labels.map(x=>x.score))-Math.min(...s.labels.map(x=>x.score));
      mean+=mu;varHat+=pv/n;h+=(range*range/(2*n))**2/(n/2);b=Math.max(b,range/n);
      leaks+=s.counts.reduce((v,c,j)=>v+(s.labels[j].leak?c:0),0);shots+=n;
   }
   ck(shots===d.budget_per_sampled_arm,"budget");
   const upper=varHat+Math.sqrt(h*Math.log(1/d.per_event_alpha)/2),log=Math.log(2/d.per_event_alpha),radius=Math.sqrt(2*upper*log)+2*b*log/3;
   near(mean,p.observed_witness,"observed witness");near(varHat,p.paired_variance_estimate,"variance estimate");near(upper,p.paired_variance_upper,"upper bound");near(radius,p.shot_radius,"shot radius");
   const width=radius+r.calibration_radius,center=mean-r.model_witness;
   near(width,p.halfwidth,"halfwidth");near(center-width,p.residual_interval[0],"lower bound");near(center+width,p.residual_interval[1],"upper bound");
   ck(p.zero_excluded===(Math.abs(center)>width)&&p.precision_pass===(width<=d.half_target)&&p.oracle_covered===(Math.abs(mean-r.oracle_witness)<=radius),"decision flags");
   precision+=+p.precision_pass;zero+=+p.zero_excluded;oracleCover+=+p.oracle_covered;measurementShots+=shots;
   details.push({scenario:a.scenario,root:a.root,design:a.design,shots,leakage_count:leaks,halfwidth:width,zero_excluded:p.zero_excluded});
 }
 for(const r of report.rows)for(const k of ["uniform","neyman","robust"]){
    const p=r.designs[k];ck(p.allocations.length===64&&p.allocations.every(x=>Number.isSafeInteger(x)&&x%2===0&&x>=d.min_per_setting)&&p.allocations.reduce((a,b)=>a+b,0)===d.budget_per_sampled_arm,"allocation parity");
 }
 ck(measurementShots===d.measurement_shots&&calShots===d.calibration_shots,"shot totals");
 const matched=report.rows.filter(r=>r.scenario==="matched_history"),required=matched.map(r=>r.designs.robust.model_required_budget);
 ck(required.every(x=>Number.isSafeInteger(x)&&x>=d.budget_per_sampled_arm),"planning budget");
 return {schema:"oct03-paired-count-audit/v1",assertions,calibration_shots:calShots,measurement_shots:measurementShots,total_synthetic_shots:calShots+measurementShots,precision_passes:precision,sampled_arms:32,zero_exclusions:zero,oracle_sampling_coverage:oracleCover,matched_required_robust_budgets:required,details,scope:"Independent raw paired-count and uncertainty arithmetic audit. Expected budget planning is model-conditional."};
}
const root=process.argv[2]||".";const read=n=>JSON.parse(readFileSync(join(root,n),"utf8"));const report=read("receipt.json"),cal=read("calibration.json"),raw=report.summary.flatMap(r=>read("paired_counts_"+r.scenario+".json"));console.log(JSON.stringify(audit(report,cal,raw),null,2));
