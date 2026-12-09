import {q,qa,qm,neg,sub,le,fromDouble,radii,ck} from "./statistics.mjs";
export function exactAudit(L,report,counts){
  let checks=0;
  const check=(ok,m)=>{ck(ok,m);checks++;},z=q(0),v=x=>fromDouble(x),div=(a,b)=>q(a[0]*b[1],a[1]*b[0]);
  const geo=L.geometry({v,plus:qa,mul:qm,div,neg}),dot=(a,b)=>a.reduce((s,x,i)=>qa(s,qm(x,b[i])),z),mv=(M,x)=>M.map(r=>dot(r,x)),add=(a,b)=>a.map((x,i)=>qa(x,b[i])),scale=(x,t)=>x.map(a=>qm(a,t)),abs=a=>a[0]<0n?neg(a):a;
  function witness(params,fit){
    let total=z;
    for(let k=0;k<64;k++){
      const S=geo.settings(params,k);let x=[scale(S.prep,v(S.sign)),Array(9).fill(z)];
      for(const stage of S.stages){
        const y=[Array(9).fill(z),Array(9).fill(z)];
        for(let h=0;h<2;h++)for(const f of stage){
          if(!f.w)continue;
          const u=f.g<0?mv(f.M,x[h]):mv(f.F,mv(fit.maps[f.g+(h&&f.g>=3?4:0)],mv(f.E,x[h])));
          const dest=f.g<0?h:1;y[dest]=add(y[dest],scale(u,v(f.w)));
        }x=y;
      }
      for(let j=0;j<3;j++)total=qa(total,qm(dot(S.read[j],add(x[0],x[1])),sub(fit.read[j][0],fit.read[j][2])));
    }return total;
  }
  const selected=[report.rows.find(x=>x.scenario==="matched_joint"),report.rows.find(x=>x.scenario==="hidden_branch_memory"&&x.split==="fresh")],details=[];
  for(const row of selected){
    const C=counts.find(x=>x.scenario===row.scenario),rad=radii(C.ns),c=row.calibration_certificate;
    function fit(sign){
      const r=L.fitRat(C.ratios,(n,d)=>q(n,d));
      if(sign){
        r.maps=r.maps.map((M,g)=>M.map((r,i)=>r.map((x,j)=>qa(x,qm(v(rad[g*16+4*i+j]),q(sign*((g*7+i*3+j)%2?1:-1)))))));
        r.read=r.read.map((r,i)=>r.map((x,j)=>qa(x,qm(v(rad[176+3*i+j]),q(sign*((i*5+j)%2?1:-1))))));
      }return r;
    }
    const center=witness(row.params,fit(0));
    check(le(v(c.center_interval[0]),center)&&le(center,v(c.center_interval[1])),"exact center enclosure");
    const corners=[];
    for(const sign of [-1,1]){
      const value=witness(row.params,fit(sign)),delta=abs(sub(value,v(row.prediction)));
      check(le(delta,v(c.radius)),"exact history corner containment");corners.push({sign,deviation:delta.map(String)});
    }
    details.push({scenario:row.scenario,root:row.root,center:center.map(String),corners});
  }return {checks,exact_centers:2,exact_corners:4,details,scope:"Independent exact rational block propagation for selected probes; not exhaustive proof."};
}
