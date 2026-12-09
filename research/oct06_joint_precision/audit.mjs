import {readFileSync} from "node:fs";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {physicalRatios} from "../oct05_cancellation_tomography/physical.mjs";
import {sampleCertificate,fitRatios,combined,sum} from "./statistics.mjs";
import {exactAudit} from "./rational_audit.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8")),families=["matched_joint","matched_phase_flip","hidden_branch_memory"];
const receipts=families.map(s=>read("receipt_"+s+".json")),counts=families.map(s=>read("counts_"+s+".json")),rows=receipts.flatMap(x=>x.rows);
let checks=0;function ck(v,m){if(!v)throw Error(m);checks++;}
for(const [i,C] of counts.entries()){
 const R=receipts[i],ns=C.ns,seen=new Set();ck(C.calibration.data.length===198&&C.calibration.read.length===3,"calibration shape");
 for(const p of C.calibration.data){const key=[p.g,p.input,p.sign,p.measure].join("/");ck(!seen.has(key)&&p.g>=0&&p.g<11&&[1,2,3].includes(p.input)&&[-1,1].includes(p.sign)&&[1,2,3].includes(p.measure),"probe key");seen.add(key);ck(p.counts.length===3&&p.counts.every(x=>Number.isSafeInteger(x)&&x>=0)&&sum(p.counts)===ns[p.g],"calibration count");}
 for(const [j,p] of C.calibration.read.entries())ck(p.input===j&&p.counts.length===3&&p.counts.every(x=>Number.isSafeInteger(x)&&x>=0)&&sum(p.counts)===ns[11],"readout count");
 const fit=fitRatios(C.calibration.data,C.calibration.read,ns);ck(JSON.stringify(fit)===JSON.stringify(C.ratios),"exact fit ratios");
 for(const [g,m] of fit.maps.entries()){const a=physicalRatios(m,ns[g]);ck(a.strict_cp&&a.trace_nonincreasing,"physical map");}
 ck(sum(C.calibration.data.map(p=>sum(p.counts)))+sum(C.calibration.read.map(p=>sum(p.counts)))===R.calibration_represented_draws,"calibration total");
 let shots=0;
 for(const w of C.witness){const r=R.rows.find(x=>x.root===w.root);ck(!!r&&w.settings.length===64,"witness shape");
  for(const [j,p] of w.settings.entries())ck(p.setting===j&&p.shots===r.allocations[j],"allocation");
  const a=sampleCertificate(w.settings);shots+=a.draws;ck(JSON.stringify(a)===JSON.stringify(r.sampling),"exact sampling recomputation");
  ck(combined(r.calibration_certificate,a)===r.halfwidth&&r.precision_pass===(r.halfwidth<=R.target),"combined precision");}
 ck(shots===R.witness_represented_draws,"witness total");
}
const exact=exactAudit(library(),{rows},counts);ck(JSON.stringify(exact)===JSON.stringify(read("rational_audit_receipt.json")),"exact history audit");
console.log(JSON.stringify({checks,exact_checks:exact.checks,physical_fits:33,arms:24},null,2));
