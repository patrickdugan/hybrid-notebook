import {sum,avg,ck,rng} from "../oct06_joint_precision/statistics.mjs";
import {dist,trueModel,roots} from "../oct06_joint_precision/model.mjs";
import {adjusted} from "../oct07_measurement_compression/compression.mjs";
import {distLonger,multinomial} from "../oct08_functional_calibration/witness.mjs";
import {diagnosticTests,suffixStress} from "../oct08_functional_calibration/diagnostics.mjs";
import {SCALE,UNIT,MIN,PLAN,raw,policy,joint,freezeCenters,moments,allocate,projected,planBudget,sample,evaluate,opCost} from "./adaptive.mjs";
import {restartBound,fixedCoefficient,replayTrial} from "./restart.mjs";
export const DIAG_N=262144;
const REG=[0,.0005,.002,.01,.02];
function scoring(D,p,mode){return mode==="raw"?raw(D):adjusted(D,p.control);}
function candidates(D,p,w){
  const out=[],restart=[];
  for(const mode of ["raw","prefix"]){
    const A=scoring(D,p,mode);
    for(const d of [1,2,3]){
      restart.push({mode,...restartBound(A,d)});
      for(const adaptive of [false,true]){
        const P=policy(A,d,adaptive),J=joint(A,d,P),c=freezeCenters(J),m=moments(J,c);
        const reg=REG.map(reg=>({reg,radius:projected(m,allocate(m,w.budget,reg))})).sort((a,b)=>a.radius-b.radius||a.reg-b.reg)[0].reg;
        const plan=planBudget(m,w.calibration,reg),zero=planBudget(m,0,reg);
        const same=allocate(m,w.budget,reg),sameVar=sum(m.map((x,i)=>x.variance/same[i]));
        out.push({mode,depth:d,adaptive,reg,policy:P,centers:c,plan,zero,neyman:sum(m.map(x=>Math.sqrt(Math.max(0,x.variance))))**2,same_budget_variance:sameVar,same_budget_allocation:same,groups:J.strata.length,largest_range:Math.max(...m.map(x=>x.range)),predicted_work_per_shot:sum(same.map((n,i)=>n*m[i].work))/w.budget});
      }
    }
  }
  const feasible=out.filter(x=>x.plan).sort((a,b)=>a.plan.shots-b.plan.shots||a.plan.radius-b.plan.radius||b.depth-a.depth||Number(a.adaptive)-Number(b.adaptive));
  ck(feasible.length>0,"feasible adaptive design");
  const selected=feasible[0],zero=out.filter(x=>x.zero).sort((a,b)=>a.zero.shots-b.zero.shots||a.zero.radius-b.zero.radius)[0];
  const summary=out.map(({policy,centers,same_budget_allocation,...a})=>({...a,plan:a.plan?{shots:a.plan.shots,radius:a.plan.radius}:null,zero:a.zero?{shots:a.zero.shots,radius:a.zero.radius}:null}));
  const trial=restart.slice().sort((a,b)=>a.restart_preparation_coefficient-b.restart_preparation_coefficient)[0];
  return {selected,summary,zero_calibration_best:{mode:zero.mode,depth:zero.depth,adaptive:zero.adaptive,shots:zero.zero.shots},restart_pilot:restart,trial:{mode:trial.mode,depth:trial.depth}};
}
export function design(L,parent){
  const pilot=L.fitRat(parent.pilotRat,(n,d)=>n/d),R=roots(L),rows=[];
  for(const [i,p] of parent.rows.entries()){
    const r=R.find(x=>x.seed===p.root),w=parent.plan.selected.arms.find(x=>x.root===p.root),D=dist(r,pilot),c=candidates(D,p,w);
    const fixed=fixedCoefficient(adjusted(D,p.control),w.ns),diagnostic_settings=[...new Set([p.diagnostic.event.k,p.diagnostic.pair.a,p.diagnostic.pair.b])].sort((a,b)=>a-b);
    rows.push({root:p.root,params:r.params,split:i<4?"replay":"fresh",parent_budget:w.budget,projected_calibration:w.calibration,baseline_pilot:fixed,diagnostic_settings,diagnostic_shots:diagnostic_settings.length*DIAG_N,...c});
  }
  return {schema:"oct09-design/v1",scenario:parent.scenario,rows,scope:"All policies, centers, depths, score source, allocations and selected diagnostic settings frozen using archived pilot and parent design only. No confirmation or oracle input."};
}
function fixedDiagnostics(D,p,settings,seed){
  const r=rng(seed),rows=[],indexed=[];
  for(const k of settings){
    const a=D.settings[k].joint,c=multinomial(DIAG_N,a.map(x=>x.p),r),row={setting:k,shots:DIAG_N,paths:Object.fromEntries(a.map((x,i)=>[x.id,c[i]]))};
    indexed[k]=row;rows.push(row);
  }
  return {rows,shots:rows.length*DIAG_N,work:sum(rows.flatMap(x=>Object.entries(x.paths).map(([id,n])=>n*opCost(id)))),tests:diagnosticTests(indexed,p.diagnostic)};
}
function one(L,P,C,d,stress=false){
  const r=roots(L).find(x=>x.seed===d.root),S=L.scenarios.find(x=>x.name===P.scenario),model=trueModel(S),p=P.rows.find(x=>x.root===d.root),cal=C.rows.find(x=>x.root===d.root),w=P.plan.selected.arms.find(x=>x.root===d.root);
  const D=stress?distLonger(r,model):dist(r,model),a=d.selected,A=scoring(D,p,a.mode),J=joint(A,a.depth,a.policy),m=moments(J,a.centers);
  const seed=(d.root^S.seed^(stress?0x9c790002:0x9c790001))>>>0;
  const samp=sample(J,a.plan.ns,a.centers,seed),cert=evaluate(samp,cal.calibration.radius,D.witness,cal.center.value),diag=fixedDiagnostics(D,p,d.diagnostic_settings,(seed^0x9c7900aa)>>>0);
  const out={root:d.root,split:d.split,stress,expected:D.witness,adaptive_expected:J.witness,parity_error:Math.abs(D.witness-J.witness),score_identity_checks:J.checks,maximum_prefix_error:J.maxParity,depth:a.depth,adaptive:a.adaptive,mode:a.mode,calibration_radius:cal.calibration.radius,certificate:cert,diagnostic:{shots:diag.shots,work:diag.work,tests:diag.tests},represented_preparations:cert.draws+diag.shots,operation_units:cert.work+diag.work};
  if(!stress){
    const rawBase=adjusted(D,p.control),fixed=fixedCoefficient(rawBase,w.ns),sameV=sum(m.map((x,i)=>x.variance/a.same_budget_allocation[i])),sameWork=sum(m.map((x,i)=>x.work*a.same_budget_allocation[i]));
    const bounds=[];
    for(const mode of ["raw","prefix"])for(const depth of [1,2,3]){
      const B=restartBound(scoring(D,p,mode),depth);
      bounds.push({mode,...B,restart_preparation_ratio:B.restart_preparation_coefficient/fixed.preparation_coefficient,free_acceptance_ratio:B.free_acceptance_preparation_coefficient/fixed.preparation_coefficient,restart_operation_ratio:B.restart_operation_coefficient/fixed.operation_coefficient,free_checkpoint_operation_ratio:B.free_checkpoint_operation_coefficient/fixed.operation_coefficient});
    }
    out.oracle={fixed,same_budget_variance:sameV,same_budget_ratio:sameV/fixed.variance,same_budget_expected_work:sameWork,selected_expected_work:sum(m.map((x,i)=>x.work*a.plan.ns[i])),selected_neyman_coefficient:sum(m.map(x=>Math.sqrt(Math.max(0,x.variance))))**2,restart_bounds:bounds};
  }
  const raw={root:d.root,groups:samp.rows,diagnostic:diag.rows};
  if(stress){
    const ns=Array(64).fill(DIAG_N),s=suffixStress(r,model,ns,p.diagnostic,(seed^0x9c7900bb)>>>0);
    raw.suffix_counts=s.counts;delete s.counts;out.suffix=s;
  }
  return {row:out,raw};
}
export function runFamily(L,P,C,D){
  const rows=[],raw=[];
  for(const d of D.rows){const a=one(L,P,C,d,false);rows.push(a.row);raw.push(a.raw);}
  return {schema:"oct09-family/v1",scenario:P.scenario,rows,raw};
}
export function stressFamily(L,P,C,D){
  ck(P.scenario==="hidden_branch_memory","stress family");
  const rows=[],raw=[];
  for(const d of D.rows.filter(x=>x.split==="fresh")){const a=one(L,P,C,d,true);rows.push(a.row);raw.push(a.raw);}
  return {schema:"oct09-stress/v1",scenario:P.scenario,rows,raw};
}
export function replayDiagnostic(L,P,D){
  const S=L.scenarios.find(x=>x.name===P.scenario),d=D.rows.find(x=>x.root===209061377),p=P.rows.find(x=>x.root===d.root),r=roots(L).find(x=>x.seed===d.root),A=scoring(dist(r,trueModel(S)),p,d.trial.mode);
  const t=replayTrial(A,d.trial.depth,(d.root^S.seed^0x9c7900cc)>>>0);
  return {schema:"oct09-restart-trial/v1",scenario:P.scenario,root:d.root,mode:d.trial.mode,...t};
}
