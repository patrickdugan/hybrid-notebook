import {sum,ck} from "../oct06_joint_precision/statistics.mjs";
import {HALF,tree,optimizeFixed} from "./efficiency.mjs";
import {dist,trueModel,roots} from "../oct06_joint_precision/model.mjs";
const KLTEST=.9*Math.log(19);
function construct(T,D,mode,f){
  const terminal=T.list.filter(n=>n.t===4&&n.p>1e-18);
  const score=n=>n.out.map(x=>n.var>1e-30?x.delta/(mode==="fixed"?f[n.ks[0]]:Math.sqrt(n.var)):0);
  const K=sum(terminal.map(n=>n.p*sum(n.out.map((x,i)=>x.q*x.A*score(n)[i]))));
  const max=Math.max(...terminal.flatMap(n=>score(n).map(Math.abs))),eps=Math.min(1.05*HALF/K,.25/max);
  const perSetting=Array(64).fill(0);let maxConditional=0,maxMix=0,checks=0,plus=D.witness,minus=D.witness;
  for(const n of terminal){
    const h=score(n),mix=eps*Math.max(...h.map(Math.abs)),a=n.out.map((x,i)=>x.q*(1+eps*h[i])),b=n.out.map((x,i)=>x.q*(1-eps*h[i]));
    ck(a.every(x=>x>=0)&&b.every(x=>x>=0)&&Math.abs(sum(a)-1)<1e-9&&Math.abs(sum(b)-1)<1e-9,"physical probabilities");checks++;
    let chi=0;
    for(const [i,x] of n.out.entries()){
      if(mix>0){
        const rp=x.q*(1+eps*h[i]/mix),rm=x.q*(1-eps*h[i]/mix);
        ck(rp>=-1e-12&&rm>=-1e-12&&Math.abs((1-mix)*x.q+mix*rp-a[i])<1e-12&&Math.abs((1-mix)*x.q+mix*rm-b[i])<1e-12,"explicit classical postprocessing");checks++;
      }
      if(b[i]>0)chi+=(a[i]-b[i])**2/b[i];
      plus+=n.p*(a[i]-x.q)*x.A;minus+=n.p*(b[i]-x.q)*x.A;
    }
    perSetting[n.ks[0]]+=n.p*chi;maxConditional=Math.max(maxConditional,chi);maxMix=Math.max(maxMix,mix);
  }
  const gap=plus-minus;
  ck(Math.abs(gap-2*eps*K)<1e-9,"alternative gap");
  // Analytic uniform chi-square bound for exact normalized transitions.
  // Under fixed optimal terminal f, each setting has Fisher information
  // K; under history-normalized scores each reached terminal has <=1.
  const analytic=mode==="fixed"?4*eps*eps*K/(1-maxMix):4*eps*eps/(1-maxMix);
  const measured=mode==="fixed"?Math.max(...perSetting):maxConditional;
  ck(measured<=analytic*(1+1e-9),"uniform chi-square bound");
  return {mode,plus,minus,gap,epsilon:eps,K,maxMix,analytic_uniform_chi2_upper:analytic,measured_max_chi2:measured,testing_lower_shots:gap>2*HALF?Math.ceil(KLTEST/analytic):null,checks};
}
export function alternatives(L,scenario){
  const S=L.scenarios.find(x=>x.name===scenario),model=trueModel(S);
  return {schema:"oct10-uniform-alternatives/v1",scenario,rows:roots(L).map(R=>{
    const D=dist(R,model),T=tree(D),f=optimizeFixed(T,true).f;
    return {root:R.seed,fixed:construct(T,D,"fixed",f),adaptive:construct(T,D,"adaptive",f)};
  }),scope:"Physical context-gated recorded-outcome remapping after the complete witness sequence, absent in calibration probes. Exact analytic chi-square inequality evaluated with floating oracle probabilities; not a directed numerical certificate. Fixed alternative bounds any fixed or across-shot-selected setting; history-normalized alternative bounds any causal within-shot scheduler. Assumes bounded deterministic per-root sample cap and uniform 95% CI coverage over both alternatives."};
}
