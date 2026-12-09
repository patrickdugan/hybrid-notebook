import {sum,ck} from "../oct06_joint_precision/statistics.mjs";
import {dist,trueModel,roots} from "../oct06_joint_precision/model.mjs";
import {adjusted} from "../oct07_measurement_compression/compression.mjs";
import {distLonger} from "../oct08_functional_calibration/witness.mjs";
import {HALF,tree,fixedValue,optimizeFixed,optimizeAdaptive,scoreVariance,influence,terminalAlternative,localFull} from "./efficiency.mjs";
import {controls,score,design,runSample} from "./martingale.mjs";
export function runFamily(L,P,C,stress=false){
  const S=L.scenarios.find(x=>x.name===P.scenario),truth=trueModel(S),pilot=L.fitRat(P.pilotRat,(n,d)=>n/d),R=roots(L),rows=[],raw=[];
  for(const p of P.rows){
    if(stress&&p.root<209061377)continue;
    const r=R.find(x=>x.seed===p.root),w=P.plan.selected.arms.find(x=>x.root===p.root),c=C.rows.find(x=>x.root===p.root),B=dist(r,pilot),TB=tree(B),optPilot=optimizeFixed(TB),plan=design(TB,B,optPilot.f,w.calibration),A=stress?distLonger(r,truth):dist(r,truth),T=tree(A),opt=optimizeFixed(T),adaptive=optimizeAdaptive(T),terminal=optimizeFixed(T,true),terminalAdaptive=optimizeAdaptive(T,true),f=w.ns.map(n=>n/w.budget);
    const base=adjusted(A,p.control),eff=influence(T,A,w.ns),rawVariance=scoreVariance(A,w.ns),prefixVariance=scoreVariance(base,w.ns),pilotVariance=scoreVariance(score(A,controls(TB,w.ns)),w.ns),oracleVariance=scoreVariance(score(A,controls(T,w.ns)),w.ns);
    ck(Math.abs(oracleVariance-eff.coefficient)<1e-5*Math.max(1,eff.coefficient),"quantized oracle efficiency");
    const local=localFull(T,A,opt.f),alt=terminalAlternative(T,A,terminal.f);
    const x=runSample(TB,B,A,plan,c.calibration.radius,c.center.value,(p.root^S.seed^(stress?0x8f100002:0x8f100001))>>>0),data=x.raw;delete x.raw;
    const {cross_controls,cross_centers,...sample}=x;
    raw.push({root:p.root,folds:data,cross_controls,cross_centers});
    rows.push({root:p.root,split:p.root<209061377?"replay":"fresh",stress,params:r.params,oracle:A.witness,parent_budget:w.budget,calibration:c.calibration.radius,calibration_center:c.center.value,plan,raw_coefficient:rawVariance,prefix_coefficient:prefixVariance,pilot_coefficient:pilotVariance,oracle_quantized_coefficient:oracleVariance,efficient_parent_coefficient:eff.coefficient,efficient_fixed:opt,efficient_adaptive:adaptive,terminal_fixed:terminal,terminal_adaptive:terminalAdaptive,tree_checks:T.checks,max_prefix_error:T.maxPrefix,nodes:T.list.length,influence_max_mean:eff.maxMean,local,terminal_alternative:alt,normal_fixed_95_shots:Math.ceil(1.959963984540054**2*opt.coefficient/HALF**2),normal_adaptive_95_shots:Math.ceil(1.959963984540054**2*adaptive.coefficient/HALF**2),normal_terminal_adaptive_95_shots:Math.ceil(1.959963984540054**2*terminalAdaptive.coefficient/HALF**2),log10_fixed_shots:Math.ceil(20*opt.coefficient/HALF**2),log10_adaptive_shots:Math.ceil(20*adaptive.coefficient/HALF**2),sample});
  }
  return {schema:stress?"oct10-stress/v1":"oct10-family/v1",scenario:P.scenario,rows,raw};
}
