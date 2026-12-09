import {sum,ck} from "../oct06_joint_precision/statistics.mjs";
import {allocate} from "../oct06_joint_precision/planning.mjs";
import {DEN,FLOOR,probes,projectedRadius} from "./functional_statistics.mjs";
const UNIT=262144,TARGET=.043,REG=[0,.0005,.002,.01,.02],LEVEL=[8192,16384,32768,65536,131072,262144,524288];
export function projected(settings,ns){
  const v=sum(settings.map((s,i)=>Math.max(0,s.variance)/ns[i])),H=sum(settings.map((s,i)=>s.range**4/(2*ns[i]**3))),b=Math.max(...settings.map((s,i)=>s.range/ns[i]));
  return Math.sqrt(20*(v+Math.sqrt(5*H)))+20*b/3;
}
function witnessBudget(p,cal){
  if(cal>=TARGET)return null;
  function at(k){
    const budget=k*UNIT;
    const ns=allocate(p.adjusted.settings,budget,p.reg);
    return {budget,ns,radius:projected(p.adjusted.settings,ns),reg:p.reg};
  }
  let lo=2,hi=4;while(hi<=4096&&at(hi).radius+cal>TARGET)hi*=2;
  if(hi>4096)return null;
  while(lo<hi){const m=(lo+hi)>>1;if(at(m).radius+cal<=TARGET)hi=m;else lo=m+1;}
  return at(lo);
}
function importance(pilots,budget){
  const weights=probes.map((_,i)=>sum(pilots.map(p=>((Math.max(...p.score[i])-Math.min(...p.score[i]))/Number(DEN))**2)));
  const n=probes.map(()=>FLOOR);let left=budget-sum(n);
  // Greedy dyadic doubling, weighted by summed squared score ranges.
  while(left>=FLOOR){
    let best=-1,v=-1;
    for(let j=0;j<n.length;j++)if(n[j]<=left&&n[j]<2097152){const z=weights[j]/(2*n[j]*n[j]);if(z>v){v=z;best=j;}}
    if(best<0||v===0)break;left-=n[best];n[best]*=2;
  }return n;
}
export function makePlan(pilots){
  for(const p of pilots)p.reg=REG.map(reg=>({reg,r:projected(p.adjusted.settings,allocate(p.adjusted.settings,4*8388608,reg))})).sort((a,b)=>a.r-b.r||a.reg-b.reg)[0].reg;
  function evaluate(ns,mode,level){
    const arms=pilots.map(p=>{
      const linear=projectedRadius(p.score,ns),cal=linear+p.gradient.remainder,w=witnessBudget(p,cal);
      return w?{root:p.root,linear,calibration:cal,...w}:null;
    });
    if(arms.some(x=>x===null))return null;
    const calibration=sum(ns),witness=sum(arms.map(x=>x.budget));return {mode,level,ns,calibration,witness,total:calibration+witness,arms};
  }
  const uniform=LEVEL.map(n=>evaluate(probes.map(()=>n),"uniform",n)).filter(Boolean).sort((a,b)=>a.total-b.total);
  const optimized=LEVEL.map(n=>evaluate(importance(pilots,probes.length*n),"importance",n)).filter(Boolean).sort((a,b)=>a.total-b.total);
  ck(uniform.length&&optimized.length,"feasible plans");
  const chosen=[uniform[0],optimized[0]].sort((a,b)=>a.total-b.total)[0],zero=pilots.map(p=>witnessBudget(p,0));
  return {uniform:uniform[0],importance:optimized[0],selected:chosen,grid:[...uniform,...optimized].map(({ns,arms,...a})=>a),zero_calibration_witness:sum(zero.map(x=>x.budget)),pilot_cost:probes.length*262144};
}
