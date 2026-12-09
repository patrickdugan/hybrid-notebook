import {sum,avg,ck,rng,q,qa,sub,le,fromDouble,combined,radii} from "../oct06_joint_precision/statistics.mjs";
import {dist,trueModel,roots} from "../oct06_joint_precision/model.mjs";
import {adjusted} from "../oct07_measurement_compression/compression.mjs";
import {physicalRatios} from "../oct05_cancellation_tomography/physical.mjs";
import {functionalCertifier} from "./functional_certificate.mjs";
import {N0,probes,rawCounts,ratiosFrom,gradient,scores,dotGrad,functionalMean,correctedCenter,coordinateLinear,exactCalRadius,checkPilot} from "./functional_statistics.mjs";
import {makePlan} from "./planning.mjs";
import {multinomial,sampleExact,distLonger} from "./witness.mjs";
import {diagnosticDesign,diagnosticTests,suffixStress} from "./diagnostics.mjs";
const target=1408/15625/2;
const dot=(a,b)=>sum(a.map((x,i)=>x*b[i])),mv=(A,x)=>A.map(r=>dot(r,x));
function calibrate(model,ns,seed){
  const r=rng(seed);
  return probes.map((p,k)=>{
    if(p.g===11)return multinomial(ns[k],model.read[p.input],r);
    const v=[1,0,0,0];v[p.input]=p.sign;const w=mv(model.maps[p.g],v);
    return multinomial(ns[k],[(w[0]+w[p.measure])/2,(w[0]-w[p.measure])/2,1-w[0]],r);
  });
}
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export function design(L,prior,archive,oct07,scenario){
  const a=archive.find(x=>x.scenario===scenario),ctx=prior.conditional_counts.find(x=>x.scenario===scenario),ns=probes.map(()=>N0),counts=rawCounts(a,ctx),pilotRat=ratiosFrom(counts,ns),pilot=L.fitRat(pilotRat,(n,d)=>n/d),rad=radii(Array(12).fill(N0)),C=functionalCertifier(L),R=roots(L);
  const pilots=R.map(r=>{
    const old=oct07.rows.find(x=>x.root===r.seed),p=dist(r,pilot),cert=C.certify(r,pilotRat,rad,p.witness),gr=gradient(cert,rad),score=scores(gr.ints);
    ck(eq(dotGrad(gr.ints,pilotRat),functionalMean(score,counts,ns)),"exact pilot raw-probe score identity");
    const A=adjusted(p,old.control);ck(Math.abs(A.witness-p.witness)<1e-10,"pilot prefix identity");
    return {root:r.seed,params:r.params,prediction:p.witness,cert,gradient:gr,score,control:old.control,adjusted:A};
  });
  const plan=makePlan(pilots);
  // Diagnostic event selection uses only pilot predictions and planned shots.
  const rows=pilots.map((p,i)=>{
    const w=plan.selected.arms[i],diag=diagnosticDesign(L,R[i],pilot,pilotRat,rad,w.ns);
    const {adjusted,...row}=p;return {...row,diagnostic:diag};
  });
  return {schema:"oct08-design/v1",scenario,pilotRat,pilot_counts:counts,pilot_rad:rad,plan,rows};
}
export function confirm(L,D,scenario){
  const S=L.scenarios.find(x=>x.name===scenario),truth=trueModel(S),ns=D.plan.selected.ns,seed=(S.seed^0xc780001)>>>0,counts=calibrate(truth,ns,seed),fitRat=ratiosFrom(counts,ns),maxN=Math.max(...ns),physical=fitRat.maps.map((M,g)=>({g,...physicalRatios(M,maxN)}));
  const covered=checkPilot(L,D.pilotRat,truth,D.pilot_rad),R=roots(L);
  const rows=D.rows.map((p,i)=>{
    ck(eq(dotGrad(p.gradient.ints,fitRat),functionalMean(p.score,counts,ns)),"exact confirmation raw-probe score identity");
    const center=correctedCenter(p.prediction,p.gradient.ints,D.pilotRat,p.score,counts,ns),cal=exactCalRadius(p.gradient,p.score,ns,center),coord=coordinateLinear(p.gradient.ints,ns),oracle=dist(R[i],truth).witness;
    // The linear estimator has a simultaneous statistical radius; realized
    // synthetic coverage is reported, not asserted as a deterministic fact.
    const fit=L.fitRat(fitRat,(n,d)=>n/d);
    return {root:p.root,params:p.params,center,calibration:cal,coordinate_linear:Number(coord[0])/Number(coord[1]),pilot_first_order:p.cert.first_order,oracle,calibration_coverage:Math.abs(center.value-oracle)<=cal.radius,pilot_coverage:covered,full_fit_witness:dist(R[i],fit,false).witness};
  });
  return {schema:"oct08-confirmation/v1",scenario,seed,counts,fitRat,physical,pilot_coverage:covered,rows,shots:sum(ns)};
}
function sampleRow(D,C,L,p,stress=false){
  const S=L.scenarios.find(x=>x.name===D.scenario),truth=trueModel(S),R=roots(L).find(x=>x.seed===p.root),w=D.plan.selected.arms.find(x=>x.root===p.root),c=C.rows.find(x=>x.root===p.root);
  const A=stress?distLonger(R,truth):dist(R,truth),B=adjusted(A,p.control);
  ck(Math.abs(A.witness-B.witness)<1e-10,"prefix witness equality");
  const a=sampleExact(B,w.ns,(p.root^S.seed^(stress?0x8c780002:0x8c780001))>>>0),raw=a.rows;delete a.rows;
  const hw=combined({radius:c.calibration.radius},a),residual=a.mean-c.center.value,diag=diagnosticTests(raw,p.diagnostic);
  return {root:p.root,stress,expected:A.witness,adjusted_expected:B.witness,calibration_center:c.center.value,calibration_radius:c.calibration.radius,sampling:a,halfwidth:hw,precision_pass:hw<=target,coverage:Math.abs(A.witness-a.mean)<=a.radius,zero_excluded:Math.abs(residual)>hw,diagnostics:diag,raw};
}
export function sampleFamily(L,D,C,selected="all"){
  const rows=[],raw=[];
  for(const p of D.rows){
    if(selected==="fresh"&&p.root<209061377||selected==="replay"&&p.root>=209061377)continue;
    const a=sampleRow(D,C,L,p);raw.push({root:p.root,settings:a.raw});delete a.raw;rows.push(a);
  }return {scenario:D.scenario,selected,rows,raw};
}
export function stressFamily(L,D,C){
  const S=L.scenarios.find(x=>x.name===D.scenario),truth=trueModel(S),rows=[],raw=[];
  for(const p of D.rows.filter(x=>x.root>=209061377)){
    const a=sampleRow(D,C,L,p,true),R=roots(L).find(x=>x.seed===p.root),w=D.plan.selected.arms.find(x=>x.root===p.root),suffix=suffixStress(R,truth,w.ns,p.diagnostic,(p.root^S.seed^0x8c780003)>>>0);
    raw.push({root:p.root,settings:a.raw,suffix_counts:suffix.counts});delete a.raw;delete suffix.counts;rows.push({...a,suffix});
  }return {scenario:D.scenario,rows,raw};
}
