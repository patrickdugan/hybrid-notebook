import {sum,ck} from "../oct06_joint_precision/statistics.mjs";
import {dist,trueModel,roots} from "../oct06_joint_precision/model.mjs";
import {distLonger} from "../oct08_functional_calibration/witness.mjs";
import {diagnosticTests,suffixStress} from "../oct08_functional_calibration/diagnostics.mjs";
export function recheck(L,parent,R,raw){
  const model=trueModel(L.scenarios.find(x=>x.name===parent.scenario)),rs=roots(L);
  return {schema:"oct10-path-diagnostics/v1",scenario:parent.scenario,stress:R.rows[0].stress,rows:R.rows.map(row=>{
    const p=parent.rows.find(x=>x.root===row.root),r=rs.find(x=>x.seed===row.root),a=raw.find(x=>x.root===row.root),[A,B]=a.folds;
    const counts=A.map((x,k)=>({setting:k,shots:x.shots+B[k].shots,paths:Object.fromEntries(Object.entries(x.paths).map(([id,n])=>[id,n+B[k].paths[id]]))}));
    const law=row.stress?distLonger(r,model):dist(r,model),rare=law.settings.flatMap((s,k)=>s.joint.map(x=>({p:x.p,n:counts[k].paths[x.id]})));
    ck(counts.every(x=>sum(Object.values(x.paths))===x.shots),"diagnostic count conservation");
    const positive=rare.filter(x=>x.p>0),small=positive.filter(x=>x.p<1e-8),tiny=positive.filter(x=>x.p<1e-15);
    return {root:row.root,tests:diagnosticTests(counts,p.diagnostic),rare:{total_paths:rare.length,positive_paths:positive.length,zero_or_negative_float:rare.length-positive.length,positive_under_1e8:small.length,positive_under_1e15:tiny.length,unobserved_positive:positive.filter(x=>!x.n).length,unobserved_under_1e8:small.filter(x=>!x.n).length,min_positive:Math.min(...positive.map(x=>x.p))}};
  }),scope:"Inherited fixed-schedule event and prefix diagnostics on the same full-path samples; rare-path counts use floating oracle probabilities, not exact structural support."};
}
export function suffix(L,parent){
  const model=trueModel(L.scenarios.find(x=>x.name===parent.scenario)),rs=roots(L),ns=Array(64).fill(262144);
  ck(parent.scenario==="hidden_branch_memory","suffix family");
  return {schema:"oct10-suffix-diagnostics/v1",scenario:parent.scenario,rows:parent.rows.filter(p=>p.root>=209061377).map(p=>{
    const r=rs.find(x=>x.seed===p.root),s=suffixStress(r,model,ns,p.diagnostic,(p.root^0x8f1000cc)>>>0);
    return {root:p.root,...s};
  }),scope:"Additional fixed-schedule synthetic control: same preparation/first measurement, a preannounced suffix-dependent survival change. Counts charged separately."};
}
