import {sum,ck,q,qa,qm,num,rng} from "../oct06_joint_precision/statistics.mjs";
import {multinomial} from "../oct08_functional_calibration/witness.mjs";
import {SCALE,collect,prefixCost,opCost} from "./adaptive.mjs";
function moment(r){
  if(r.p<=1e-15)return {mean:0,variance:0,suffix:0};
  const mean=r.t/r.p/SCALE,variance=Math.max(0,r.u/r.p/SCALE**2-mean*mean);
  return {mean,variance};
}
function info(D,d){
  return collect(D,d).map(({ks,keys,B})=>{
    const strata=keys.map(y=>{
      const a=B.map(b=>b.get(y)),p=Math.max(0,a[0].p),m=a.map(moment);
      return {y,p,a,m,mu:sum(m.map(x=>x.mean)),prefixWork:prefixCost(y,d),active:a.map(r=>new Set(r.paths.map(x=>x.scoreInt)).size>1)};
    });
    const mu=sum(strata.map(x=>x.p*x.mu)),A=sum(strata.map(x=>x.p*(x.mu-mu)**2)),prefixWork=sum(strata.map(x=>x.p*x.prefixWork));
    return {ks,strata,mu,A,prefixWork};
  });
}
// Cauchy-Schwarz lower bound on cost * variance for the independent
// prefix-frequency / conditional-continuation product estimator.
// Ignore the positive finite-m cross term and integer/floor constraints.
export function restartBound(D,d){
  let a=0,b=0,c=0,e=0,active=0,zero=0;
  for(const g of info(D,d)){
    a+=Math.sqrt(g.A);b+=Math.sqrt(g.A);c+=Math.sqrt(g.A*g.prefixWork);e+=Math.sqrt(g.A*g.prefixWork);
    for(const y of g.strata)for(let i=0;i<g.ks.length;i++){
      if(!y.active[i])continue;active++;const p=y.p,v=y.m[i].variance;
      if(p<=1e-15){zero++;continue;}
      const B=p*p*v,suffix=sum(y.a[i].paths.map(x=>x.p*(opCost(x.id)-y.prefixWork)))/p;
      a+=Math.sqrt(B/p);b+=Math.sqrt(B);
      c+=Math.sqrt(B*(g.prefixWork/p+suffix));e+=Math.sqrt(B*Math.max(0,suffix));
    }
  }return {depth:d,restart_preparation_coefficient:a*a,free_acceptance_preparation_coefficient:b*b,restart_operation_coefficient:c*c,free_checkpoint_operation_coefficient:e*e,active,zero_probability:zero,scope:"Oracle continuous lower bounds within independent product-estimator class, ignoring positive cross term. Free acceptance/checkpoint are hypothetical."};
}
export function fixedCoefficient(D,ns){
  const V=sum(D.settings.map((s,i)=>Math.max(0,sum(s.joint.map(x=>x.p*x.scoreInt*x.scoreInt))/SCALE**2-s.mean*s.mean)/ns[i]));
  const work=sum(D.settings.map((s,i)=>ns[i]*sum(s.joint.map(x=>x.p*opCost(x.id)))));
  return {variance:V,preparation_coefficient:V*sum(ns),operation_coefficient:V*work,work};
}
// Small fixed-count CPU pilot. Prefix m and conditional n fixed before
// the oracle is used. Simulate every rejected attempt in aggregate: a
// geometric failure count for each accepted prefix, then conditional
// multinomial failures and suffix labels. No retry is free.
export function replayTrial(D,d,seed,m=4096,n=64,cap=50000000){
  const r=rng(seed),rows=[];let mean=q(0),prep=0,work=0,variance=0,accepted=0,rejected=0;
  for(const [g,G] of info(D,d).entries()){
    const p=G.strata.map(x=>x.p),counts=multinomial(m,p,r);
    prep+=m;work+=sum(counts.map((x,i)=>x*G.strata[i].prefixWork));
    let group=q(0),cross=0;const conditional=[];
    for(const [j,y] of G.strata.entries()){
      let Y=q(0),vy=0;
      for(let i=0;i<G.ks.length;i++){
        const paths=y.a[i].paths,vals=[...new Set(paths.map(x=>x.scoreInt))];
        if(vals.length===1){Y=qa(Y,q(vals[0],SCALE));conditional.push({prefix:y.y,setting:G.ks[i],constant:vals[0]});continue;}
        if(y.p<=1e-15)return {aborted:true,reason:"zero-probability nonconstant conditional prefix",depth:d,preparations:prep,work,accepted,rejected};
        let fails=0;
        for(let k=0;k<n;k++){
          const u=Math.max(Number.MIN_VALUE,1-r()),f=y.p>=1?0:Math.floor(Math.log(u)/Math.log1p(-y.p));
          fails+=f;
          if(prep+n+fails>cap)return {aborted:true,reason:"restart cap; no conditional-success claim",depth:d,preparations:prep,work,accepted,rejected,pending_rejections:fails};
        }
        const failProb=p.map((x,h)=>h===j?0:x/(1-y.p)),fc=fails?multinomial(fails,failProb,r):Array(p.length).fill(0);
        const sc=multinomial(n,paths.map(x=>Math.max(0,x.p)/y.p),r),z=paths.reduce((s,x,k)=>s+BigInt(x.scoreInt)*BigInt(sc[k]),0n);
        Y=qa(Y,q(z,BigInt(n)*BigInt(SCALE)));vy+=y.m[i].variance/n;
        const wc=sum(fc.map((x,h)=>x*G.strata[h].prefixWork))+n*y.prefixWork+sum(sc.map((x,h)=>x*(opCost(paths[h].id)-y.prefixWork)));
        prep+=n+fails;work+=wc;accepted+=n;rejected+=fails;
        conditional.push({prefix:y.y,setting:G.ks[i],accepted:n,rejected:fails,fail_prefix_counts:fc,paths:paths.map((x,k)=>[x.id,x.scoreInt,sc[k]]),work:wc});
      }
      group=qa(group,qm(q(counts[j],m),Y));cross+=(y.p*y.p+y.p*(1-y.p)/m)*vy;
    }
    variance+=G.A/m+cross;mean=qa(mean,group);
    rows.push({group:g,settings:G.ks,prefixes:G.strata.map(x=>x.y),prefix_counts:counts,conditional});
  }
  ck(prep===m*rows.length+accepted+rejected,"restart ledger");
  return {aborted:false,depth:d,prefix_samples_per_group:m,conditional_samples:n,preparations:prep,work,accepted,rejected,mean:num(mean),mean_exact:mean.map(String),oracle:D.witness,oracle_variance:variance,rows,scope:"One synthetic fixed-count replay; no precision or tail guarantee. Exact variance formula under iid independent prefix and conditional samples, including finite-prefix cross term."};
}
