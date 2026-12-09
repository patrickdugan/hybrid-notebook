import {N0,target,planTarget,sum,ck,radii,fitRatios,samplerAudit,sample,sampleCertificate,combined} from "./statistics.mjs";
import {trueModel,dist,calibrate,roots,floatBox} from "./model.mjs";
import {allocate,makePlan,levels,regs} from "./planning.mjs";
export function run(L,prior,archived,certifier,physical,selected=null){
  const allRoots=roots(L),C=certifier(L),rows=[],plans=[],counts=[],audit=samplerAudit(),baseNs=Array(12).fill(N0),baseRad=radii(baseNs);
  for(const [s,S] of L.scenarios.entries()){
    if(selected!==null&&selected!==S.name)continue;
    const a=archived.find(x=>x.scenario===S.name),ctx=prior.conditional_counts.find(x=>x.scenario===S.name);
    const pilotRat=fitRatios([...a.data,...ctx.counts.map(x=>({...x,g:x.g+4}))],a.read,baseNs),pilot=L.fitRat(pilotRat,(n,d)=>n/d);
    const pilots=allRoots.map(R=>{const p=dist(R,pilot),cert=C.certify(R,pilotRat,baseRad,p.witness);ck(p.minPath>=-1e-10,"pilot physical paths");return {root:R.seed,settings:p.settings,cert};});
    const plan=makePlan(pilots),ns=plan.selected.f.map(x=>x*N0),rad=radii(ns),seed=(0xc76ca01+s)>>>0;
    plans.push({scenario:S.name,...plan,pilot_certificates:pilots.map(p=>({root:p.root,radius:p.cert.radius,first:p.cert.first_order,quadratic:p.cert.quadratic,tail:p.cert.degree_ge_3,reg:p.reg}))});
    const truth=trueModel(S),cal=calibrate(truth,ns,seed),fitRat=fitRatios(cal.data,cal.read,ns),fit=L.fitRat(fitRat,(n,d)=>n/d),phy=fitRat.maps.map((m,g)=>({g,...physical(m,ns[g])}));
    const covered=fit.maps.every((M,g)=>M.every((row,i)=>row.every((x,j)=>Math.abs(x-truth.maps[g][i][j])<=rad[g*16+4*i+j])))&&fit.read.every((row,i)=>row.every((x,j)=>Math.abs(x-truth.read[i][j])<=rad[176+3*i+j]));
    ck(cal.data.every(x=>sum(x.counts)===ns[x.g])&&cal.read.every(x=>sum(x.counts)===ns[11]),"calibration totals");
    counts.push({scenario:S.name,seed,ns,calibration:cal,fit,ratios:fitRat,physicality:phy,covered,witness:[]});
    for(const [i,R] of allRoots.entries()){
      const p=pilots[i],alloc=plan.selected.arms[i],pred=dist(R,fit),actual=dist(R,truth),oracle=L.dist(R,S,S.hidden);
      ck(Math.abs(oracle.witness-actual.witness)<1e-10&&L.discrepancy(oracle,actual).max<1e-10,"history oracle parity");
      const cert=C.certify(R,fitRat,rad,pred.witness);
      if(covered)ck(Math.abs(actual.witness-pred.witness)<=cert.radius,"calibration oracle containment");
      const raw=sample(actual,alloc.ns,(seed^R.seed^0x916abc01)>>>0),sampling=sampleCertificate(raw);
      counts.at(-1).witness.push({root:R.seed,settings:raw});ck(sampling.draws===alloc.shots,"witness budget");
      const half=combined(cert,sampling),box=floatBox(R,fit,rad,{radius:cert.radius,center:pred.witness},(seed^R.seed)>>>0);
      const oldNs=allocate(p.settings,alloc.shots,.02),uniform=allocate(p.settings,alloc.shots,-1),v=ns=>sum(actual.settings.map((x,j)=>Math.max(0,x.variance)/ns[j]));
      rows.push({scenario:S.name,split:i<4?"replay":"fresh",root:R.seed,params:R.params,prediction:pred.witness,oracle:actual.witness,calibration_certificate:cert,sampling,halfwidth:half,precision_pass:half<=target,physical_admission:phy.every(x=>x.strict_cp&&x.trace_nonincreasing)&&pred.minPath>=-1e-10,sampling_coverage:Math.abs(actual.witness-sampling.mean)<=sampling.radius,calibration_coverage:covered,zero_excluded:Math.abs(sampling.mean-pred.witness)>half,joint_tv:L.discrepancy(actual,pred).mean,box_max_deviation:box,variance:{selected:v(alloc.ns),parent_regularization:v(oldNs),uniform:v(uniform)},allocations:alloc.ns});
    }
  }
  return {schema:"oct06-joint-precision/v1",scope:"CPU synthetic aggregate paired-count replay, augmented history model; ideal SPAM and observable prior flag; no hardware intervention or universal exclusion established.",target,plan_target:planTarget,alpha_calibration:.025,alpha_sampling:.025,log_bound:9,levels,regs,roots:allRoots.map(x=>({root:x.seed,params:x.params})),plans,rows,counts,sampler_audit:audit,calibration_represented_draws:sum(plans.map(p=>p.selected.calibration_shots)),witness_represented_draws:sum(plans.map(p=>p.selected.witness_shots)),precision_passes:rows.filter(x=>x.precision_pass).length,sampling_coverage:rows.filter(x=>x.sampling_coverage).length,physical_fits:counts.flatMap(x=>x.physicality).filter(x=>x.strict_cp&&x.trace_nonincreasing).length,box_probes:rows.length*12,qpu_seconds:0};
}
