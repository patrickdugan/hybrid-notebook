import {readFileSync} from "node:fs";
function auditReceipt(x){
 const sum=a=>a.reduce((s,x)=>s+x,0),H=1408/15625/2,alpha=.025/24,k=.95*Math.log(.95/alpha)+.05*Math.log(.05/(1-alpha));let checks=0;
 const ck=(v,m)=>{if(!v)throw Error(m);checks++},near=(a,b,m)=>ck(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)),m);
 const R=x.families.flatMap(f=>f.rows),s=x.summary;
 ck(R.length===24,"24 roots");ck(sum(R.map(r=>r.N))===s.remaining,"witness budget");
 ck(sum(x.families.map(f=>3*f.cal_per_row))===s.cal_shots,"calibration budget");ck(s.remaining+s.cal_shots===s.target,"total budget");ck(s.qpu_seconds===0,"CPU-only");
 for(const f of x.families){
  ck(f.cal_counts.length===3&&f.cal_counts.every(c=>sum(c)===f.cal_per_row&&c.every(Number.isSafeInteger)),"calibration counts");
  for(const r of f.rows){
   const center=sum(r.coeff.map((a,i)=>a*(f.cal_counts[i][0]-f.cal_counts[i][2])/f.cal_per_row));
   near(center,r.cal_center,"calibration center");
   near(Math.sqrt(2*Math.log(2/alpha)*sum(r.coeff.map(v=>v*v))/f.cal_per_row),r.cal_radius,"calibration radius");
   ck(r.cal_radius<=H/4,"calibration gate");
   for(const l of r.lo){ck(l.lower_selected===Math.ceil(k/l.selected),"selected KL lower");ck(l.lower_fixed===Math.ceil(k/l.maxSetting),"fixed KL lower");ck(l.lower_adaptive===Math.ceil(k/l.maxConditional),"adaptive KL lower");}
   ck(r.guards.every(g=>g.full.required<=g.coarse.required+2),"Chernoff coarsening");
   ck(r.arms.length===6,"six arms");
   for(const a of r.arms)for(const c of a.cis){
    ck(c.covers===(!c.empty&&c.low<=a.W+1e-10&&a.W<=c.high+1e-10),"coverage flag");
    ck(c.precision===(!c.empty&&c.half<=H),"precision flag");
    if(!c.empty)near((c.high-c.low)/2,c.half,"interval width");
   }
  }
 }
 const nom=R.flatMap(r=>r.arms.slice(0,5)),stress=R.map(r=>r.arms[5]);
 for(const [i,e] of s.byEta.entries()){
  ck(nom.filter(a=>a.cis[i].covers).length===e.coverage,"nominal coverage");
  ck(nom.filter(a=>a.cis[i].precision).length===e.precision,"nominal precision");
  ck(stress.filter(a=>a.cis[i].covers).length===e.stress_coverage,"stress coverage");
  ck(stress.filter(a=>a.cis[i].precision).length===e.stress_precision,"stress precision");
 }
 for(const [field,key] of [["lower_selected","lower_selected"],["lower_fixed","lower_fixed"],["lower_adaptive","lower_adaptive"]])ck(sum(R.map(r=>Math.max(...r.lo.map(l=>l[key]))))===s.guards[field],"aggregate KL lower");
 ck(sum(R.map(r=>Math.max(...r.guards.map(g=>g.full.required))))===s.guards.full_required,"full guard cost");
 ck(sum(R.map(r=>Math.max(...r.guards.map(g=>g.coarse.required))))===s.guards.coarse_required,"coarse guard cost");
 ck(sum(R.map(r=>Math.max(...r.guards.map(g=>g.full.requiredSim))))===s.guards.full_simultaneous_required,"simultaneous guard cost");
 ck(R.filter(r=>r.arms[0].guardFlags.some(Boolean)).length===s.guards.observed_null_reject,"null rejection");
 ck(sum(R.map(r=>r.arms.slice(1,5).filter(a=>a.guardFlags.some(Boolean)).length))===s.guards.observed_alt_reject,"alternative rejection");
 return checks;
}
const x=JSON.parse(readFileSync(process.argv[2]||"actual.json","utf8"));
const expected=JSON.parse(readFileSync(new URL("./receipt.json",import.meta.url),"utf8"));
let checks=auditReceipt(expected)+auditReceipt(x);
const ck=(v,m)=>{if(!v)throw Error(m);checks++};
const sum=a=>a.reduce((s,x)=>s+x,0);
function compare(a,b,path="receipt"){
 if(typeof a==="number"){ck(typeof b==="number"&&Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)),path);return}
 if(a!==null&&typeof a==="object"){
  ck(b!==null&&typeof b==="object"&&Object.keys(a).length===Object.keys(b).length,path+" shape");
  for(const k of Object.keys(a))compare(a[k],b[k],path+"."+k);return
 }ck(a===b,path)
}
const compact={schema:x.schema,summary:x.summary,families:x.families.map(f=>({...f,rows:f.rows.map(r=>{const {bins,arms,...v}=r;return {...v,bin_count:bins.length,arms:arms.map(({counts,...a})=>a)}})}))};
compare(expected,compact);
for(const r of x.families.flatMap(f=>f.rows)){
 const p=r.bins.map(b=>b[0]);ck(Math.abs(sum(p)-1)<1e-10,"coarse mass");
 for(let j=1;j<=3;j++)ck(Math.abs(sum(r.bins.map(b=>b[0]*b[j])))<1e-12,"zero-mean tilt/residual");
 ck(r.bins.every(b=>b[0]>0&&Math.max(Math.abs(b[1]),Math.abs(b[2]))*2+.0001<1&&Math.abs(b[3])<=1+1e-12),"bin probability domain");
 for(const a of r.arms){
  ck(a.counts.length===p.length&&sum(a.counts)===r.N&&a.counts.every(c=>Number.isSafeInteger(c)&&c>=0),"synthetic count conservation");
  for(let j=0;j<4;j++){const g=r.guards[j],d=g.d==="fixed"?1:2,lr=sum(r.bins.map((b,i)=>a.counts[i]*Math.log1p(g.sg*b[d])));ck((lr>=g.coarse.threshold)===a.guardFlags[j],"guard decision replay")}
 }
 for(const g of r.guards){
  const d=g.d==="fixed"?1:2,t=g.coarse.t,logM=Math.log1p(sum(r.bins.map(b=>b[0]*Math.expm1(t*Math.log1p(g.sg*b[d])))));
  const threshold=(r.N*logM+Math.log(96/.025))/t;
  ck(Math.abs(threshold-g.coarse.threshold)<1e-7,"Chernoff threshold");
  ck(Math.abs(Math.min(1,Math.exp(r.N*logM+(1-t)*threshold))-g.coarse.betaBound)<1e-8,"Chernoff power bound");
 }
}
console.log("OCT-11 receipt + count + likelihood guard audit: "+checks+" assertions");
