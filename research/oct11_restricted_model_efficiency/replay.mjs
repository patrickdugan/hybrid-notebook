import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {roots,trueModel,dist} from "../oct06_joint_precision/model.mjs";
import {tree,optimizeFixed} from "../oct10_statistical_efficiency/efficiency.mjs";
import {rng} from "../oct06_joint_precision/statistics.mjs";
import {multinomial} from "../oct08_functional_calibration/witness.mjs";
import {readFileSync,writeFileSync} from "node:fs";
function run({library,roots,trueModel,dist,tree,optimizeFixed,rng,multinomial,prior}){
 const sum=x=>x.reduce((a,b)=>a+b,0),assert=(x,m)=>{if(!x)throw Error(m);checks++},families=Object.keys(prior),H=1408/15625/2,target=323302195,alpha=.025/24,alphaGuard=.025/96,beta=.05,etas=[0,1e-7,1e-6,1e-5,1e-4],L=library(),out=[],checks0=0;let checks=checks0;
 const klbin=(a,b)=>a*Math.log(a/b)+(1-a)*Math.log((1-a)/(1-b));
 const altKeys=[["fixed",1],["fixed",-1],["adaptive",1],["adaptive",-1]];
 const ts=Array.from({length:99},(_,i)=>(i+1)/100);
 function guard(p,u,sign,N){
   // Sum p*((1+sign*u)^t-1) with expm1/log1p: avoid subtracting two near-unit numbers.
   const logMs=ts.map(t=>Math.log1p(sum(p.map((v,i)=>v*Math.expm1(t*Math.log1p(sign*u[i]))))));
   let required=Infinity,requiredSim=Infinity,powerBound=1,threshold=0,tBest=0;
   for(let j=0;j<ts.length;j++){const t=ts[j],m=logMs[j];if(m>=0)continue;
     required=Math.min(required,Math.ceil(((1-t)*Math.log(1/alphaGuard)+t*Math.log(1/beta))/-m));
     requiredSim=Math.min(requiredSim,Math.ceil(((1-t)*Math.log(1/alphaGuard)+t*Math.log(96/.05))/-m));
     const c=(N*m+Math.log(1/alphaGuard))/t,b=Math.min(1,Math.exp(N*m+(1-t)*c));
     if(b<powerBound||j===0){powerBound=b;threshold=c;tBest=t;}
   }return {required,requiredSim,betaBound:powerBound,threshold,t:tBest};
 }
 function sampleProb(b,d,theta,eta=0){return b.map(x=>x.p*(1+theta*x.u[d]+eta*x.r))}
 function intervals(b,c,W,S,eta){
   const grid=Array.from({length:17},(_,i)=>-2+i/4);
   function ll(d,t,e){return sum(b.map((x,i)=>c[i]*Math.log1p(t*x.u[d]+e*x.term)))}
   const logs=[0,...[0,1].flatMap(d=>grid.filter(t=>t!==0).map(t=>ll(d,t,0)))],m=Math.max(...logs),mix=m+Math.log(sum(logs.map(x=>Math.exp(x-m)))/logs.length),cut=mix-Math.log(1/alpha);
   const seg=[];
   for(const d of [0,1]){
     const deriv=t=>sum(b.map((x,i)=>c[i]*x.u[d]/(1+t*x.u[d]+eta*x.term)));
     let a=-2,z=2;for(let i=0;i<50;i++){const t=(a+z)/2;if(deriv(t)>0)a=t;else z=t}const mode=(a+z)/2;
     if(ll(d,mode,eta)+1e-8<cut)continue;
     let lo=-2,hi=mode;if(ll(d,lo,eta)<cut){for(let i=0;i<50;i++){const t=(lo+hi)/2;if(ll(d,t,eta)<cut)lo=t;else hi=t}}else hi=lo;
     const left=lo;lo=mode;hi=2;if(ll(d,hi,eta)<cut){for(let i=0;i<50;i++){const t=(lo+hi)/2;if(ll(d,t,eta)<cut)hi=t;else lo=t}}else lo=hi;
     seg.push([left,hi]);
   }
   if(!seg.length)return {empty:true};
   const low=W+1.05*H*Math.min(...seg.map(s=>s[0]))-eta*S,high=W+1.05*H*Math.max(...seg.map(s=>s[1]))+eta*S;
   return {low,high,half:(high-low)/2,empty:false};
 }
 // Build full-path laws for both archived remaps, preserving even rare positive paths.
 for(const family of families){
  const scenario=L.scenarios.find(x=>x.name===family),M=trueModel(scenario),rows=[];
  for(const R of roots(L)){
   const D=dist(R,M),T=tree(D),f=optimizeFixed(T,true).f,A=prior[family].rows.find(x=>x.root===R.seed);
   assert(!!A,"parent root");let S=0,resShift=0,wShift=[0,0],small=0,negative=0,maxConditional=Array(4).fill(0);
   const xBySetting=Array.from({length:64},()=>[]),map=new Map();
   for(const n of T.list.filter(x=>x.t===4)){
    const k=n.ks[0];map.set(k+"|"+n.h,n);
    if(n.p>1e-18){
     S+=n.p*sum(n.out.map(x=>Math.max(0,x.q)*Math.abs(x.delta)));
     const max=Math.max(...n.out.map(x=>Math.abs(x.delta))),rr=n.out.map(x=>max>0?(k&1?-1:1)*x.delta/max:0);
     for(let j=0;j<n.out.length;j++){const x=n.out[j];resShift+=n.p*x.q*x.A*rr[j];}
     for(let j=0;j<4;j++){const [d,sg]=altKeys[j],vals=n.out.map(x=>n.var>1e-30?A[d].epsilon*x.delta/(d==="fixed"?f[k]:Math.sqrt(n.var)):0);
      const kl=sum(n.out.map((x,i)=>{const u=sg*vals[i];return Math.max(0,x.q)*(1+u)*Math.log1p(u)}));maxConditional[j]=Math.max(maxConditional[j],kl);
     }
    }
   }
   for(let k=0;k<64;k++){
    for(const x of D.settings[k].joint){
     if(x.p<0){assert(x.p>-1e-12,"negative float probability");negative++}
     const p=Math.max(0,x.p);if(p>0&&p<1e-8)small++;
     const n=x.leak?null:map.get(k+"|"+x.id.slice(0,4));let u=[0,0],r=0;
     if(n&&n.p>1e-18){const y=n.out.find(y=>y.y===x.id[4]);assert(!!y,"terminal outcome");
      if(n.var>1e-30)u=[A.fixed.epsilon*y.delta/f[k],A.adaptive.epsilon*y.delta/Math.sqrt(n.var)];
      const mx=Math.max(...n.out.map(y=>Math.abs(y.delta)));r=mx>0?(k&1?-1:1)*y.delta/mx:0;
     }
     assert(Math.max(...u.map(Math.abs))*2+etas.at(-1)<1,"positive tilt domain");
     for(let j=0;j<2;j++)wShift[j]+=p*x.score*u[j];
     xBySetting[k].push({p,u,r,term:x.leak?0:1});
    }
    const mass=sum(xBySetting[k].map(x=>x.p));assert(Math.abs(mass-1)<1e-10,"path mass");
    for(const x of xBySetting[k])x.p/=mass;
    for(let d=0;d<2;d++)assert(Math.abs(sum(xBySetting[k].map(x=>x.p*x.u[d])))<1e-12,"tilt zero mean");
    assert(Math.abs(sum(xBySetting[k].map(x=>x.p*x.r)))<1e-12,"residual zero mean");
   }
   for(const shift of wShift)assert(Math.abs(shift-1.05*H)<1e-9,"archived witness shift");
   assert(Math.abs(resShift)<=S+1e-10,"misspecification slack");
   const full=xBySetting.flatMap((xs,k)=>xs.map(x=>({...x,p:x.p*f[k]}))).filter(x=>x.p>0);
   const maxU=[0,1].map(d=>Math.max(...full.map(x=>Math.abs(x.u[d])))),bins=new Map();
   for(const x of full){
    const key=[x.term,...x.u.map((u,d)=>Math.floor(32*u/maxU[d]))].join("|");
    let b=bins.get(key);if(!b){b={p:0,u:[0,0],r:0,term:x.term};bins.set(key,b)}
    b.p+=x.p;for(let d=0;d<2;d++)b.u[d]+=x.p*x.u[d];b.r+=x.p*x.r;
   }
   const b=[...bins.values()].map(x=>({...x,u:x.u.map(u=>u/x.p),r:x.r/x.p}));assert(Math.abs(sum(b.map(x=>x.p))-1)<1e-10,"coarse mass");
   const ideal=dist(R,{maps:M.maps,read:[[1,0,0],[0,1,0],[0,0,1]]}),coeff=[0,0,0];
   for(const s of ideal.settings){const w=new Map(s.joint.filter(x=>!x.leak&&x.id.endsWith("0")).map(x=>[x.id.slice(0,4),x.score]));for(const x of s.joint)if(!x.leak)coeff[+x.id[4]]+=w.get(x.id.slice(0,4))*x.p}
   const center=sum(coeff.map((a,i)=>a*(M.read[i][0]-M.read[i][2])));assert(Math.abs(center-D.witness)<1e-10,"stationary readout linearity");
   const lo=altKeys.map(([d,sg],j)=>{const i=d==="fixed"?0:1;const term=x=>{const u=sg*x.u[i];return x.p*(1+u)*Math.log1p(u)};const selected=sum(full.map(term)),maxSetting=Math.max(...xBySetting.map(xs=>sum(xs.map(term))));const q=klbin(.95,alpha);return {d,sg,selected,maxSetting,maxConditional:maxConditional[j],lower_selected:Math.ceil(q/selected),lower_fixed:Math.ceil(q/maxSetting),lower_adaptive:Math.ceil(q/maxConditional[j])}});
   rows.push({root:R.seed,oracle:D.witness,coeff,cal_n:Math.ceil(2*Math.log(2/alpha)*sum(coeff.map(x=>x*x))/(H/4)**2),S,resShift,K:A.fixed.K,bins:b,full,lo,small,negative,maxU});
  }
  const n=Math.max(...rows.map(r=>r.cal_n)),read=M.read,cal=read.map((p,i)=>multinomial(n,p,rng((scenario.seed^0x8f11000f^i)>>>0)));
  for(const r of rows){r.cal_center=sum(r.coeff.map((a,i)=>a*(cal[i][0]-cal[i][2])/n));r.cal_radius=Math.sqrt(2*Math.log(2/alpha)*sum(r.coeff.map(x=>x*x))/n);assert(r.cal_radius<=H/4+1e-12,"calibration plan")}
  out.push({family,cal_per_row:n,cal_shots:3*n,cal_counts:cal,rows});
 }
 const totalCal=sum(out.map(x=>x.cal_shots)),all=out.flatMap(x=>x.rows),remaining=target-totalCal,K=sum(all.map(x=>x.K));
 let left=remaining;
 for(const r of all){r.N=Math.floor(remaining*r.K/K);left-=r.N}
 for(let i=0;i<left;i++)all[i].N++;
 assert(sum(all.map(r=>r.N))+totalCal===target,"budget");
 for(const f of out)for(const r of f.rows){
  const b=r.bins,p=b.map(x=>x.p),N=r.N;
  r.guards=altKeys.map(([d,sg])=>{const i=d==="fixed"?0:1;return {d,sg,full:guard(r.full.map(x=>x.p),r.full.map(x=>x.u[i]),sg,N),coarse:guard(p,b.map(x=>x.u[i]),sg,N)}});
  for(const g of r.guards)assert(g.full.required<=g.coarse.required+2,"data processing Chernoff");
  const cases=[["null",0,0,0],["fixed+",0,1,0],["fixed-",0,-1,0],["adaptive+",1,1,0],["adaptive-",1,-1,0],["off_direction",0,0,etas.at(-1)]];
  r.arms=cases.map(([name,d,t,eta],i)=>{
    const pp=sampleProb(b,d,t,eta);assert(pp.every(x=>x>=0)&&Math.abs(sum(pp)-1)<1e-10,"sample law");
    const c=multinomial(N,pp,rng((r.root^0x8f110001^(i*0x10001)^(f.family==="matched_joint"?0x1111:f.family==="matched_phase_flip"?0x2222:0x3333))>>>0));
    const W=r.oracle+1.05*H*t+eta*r.resShift;
    const cis=etas.map(e=>{const z=intervals(b,c,r.oracle,r.S,e);return {eta:e,...z,covers:!z.empty&&z.low<=W+1e-10&&W<=z.high+1e-10,precision:!z.empty&&z.half<=H}});
    const guardFlags=r.guards.map(g=>sum(b.map((x,j)=>c[j]*Math.log1p(g.sg*x.u[g.d==="fixed"?0:1])))>=g.coarse.threshold);
    return {name,W,cis,guardFlags,counts:c};
  });
  r.bins=r.bins.map(x=>[x.p,...x.u,x.r,x.term]);delete r.full;
 }
 const nominal=all.flatMap(r=>r.arms.slice(0,5)),stress=all.map(r=>r.arms[5]),byEta=etas.map((e,i)=>({eta:e,coverage:nominal.filter(a=>a.cis[i].covers).length,precision:nominal.filter(a=>a.cis[i].precision).length,stress_coverage:stress.filter(a=>a.cis[i].covers).length,stress_precision:stress.filter(a=>a.cis[i].precision).length,half_range:[Math.min(...nominal.filter(a=>!a.cis[i].empty).map(a=>a.cis[i].half)),Math.max(...nominal.filter(a=>!a.cis[i].empty).map(a=>a.cis[i].half))]}));
 const guardSummary={full_required:sum(all.map(r=>Math.max(...r.guards.map(g=>g.full.required)))),coarse_required:sum(all.map(r=>Math.max(...r.guards.map(g=>g.coarse.required)))),full_simultaneous_required:sum(all.map(r=>Math.max(...r.guards.map(g=>g.full.requiredSim)))),lower_selected:sum(all.map(r=>Math.max(...r.lo.map(g=>g.lower_selected)))),lower_fixed:sum(all.map(r=>Math.max(...r.lo.map(g=>g.lower_fixed)))),lower_adaptive:sum(all.map(r=>Math.max(...r.lo.map(g=>g.lower_adaptive)))),at_budget_power_certified_full:sum(all.map(r=>r.guards.filter(g=>g.full.betaBound<=beta).length)),at_budget_power_certified_coarse:sum(all.map(r=>r.guards.filter(g=>g.coarse.betaBound<=beta).length)),observed_null_reject:all.filter(r=>r.arms[0].guardFlags.some(Boolean)).length,observed_alt_reject:sum(all.map(r=>r.arms.slice(1,5).filter(a=>a.guardFlags.some(Boolean)).length)),beta_bound_range_full:[Math.min(...all.flatMap(r=>r.guards.map(g=>g.full.betaBound))),Math.max(...all.flatMap(r=>r.guards.map(g=>g.full.betaBound)))]};
 return {schema:"oct11-oracle-restricted-readout/v1",summary:{target,remaining,cal_shots:totalCal,cal_by_family:out.map(f=>({family:f.family,n:f.cal_per_row,shots:f.cal_shots})),cal_coverage:all.filter(r=>Math.abs(r.cal_center-r.oracle)<=r.cal_radius).length,cal_radius_range:[Math.min(...all.map(r=>r.cal_radius)),Math.max(...all.map(r=>r.cal_radius))],S_range:[Math.min(...all.map(r=>r.S)),Math.max(...all.map(r=>r.S))],max_slack_eta_1e4:Math.max(...all.map(r=>r.S))*1e-4,negative_floating_entries:sum(all.map(r=>r.negative)),small_positive_entries:sum(all.map(r=>r.small)),bins_range:[Math.min(...all.map(r=>r.bins.length)),Math.max(...all.map(r=>r.bins.length))],guards:guardSummary,byEta,represented_draws:6*remaining+totalCal,checks,qpu_seconds:0},families:out};
}
const prior=Object.fromEntries(["matched_joint","matched_phase_flip","hidden_branch_memory"].map(f=>[f,JSON.parse(readFileSync(new URL("../oct10_statistical_efficiency/alternatives_"+f+".json",import.meta.url),"utf8"))]));
const result=run({library,roots,trueModel,dist,tree,optimizeFixed,rng,multinomial,prior});
writeFileSync(process.argv[2]||"actual.json",JSON.stringify(result)+"\n");
console.log(JSON.stringify(result.summary,null,2));
