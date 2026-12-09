import {q,qa,qm,neg,sub,le,sqrtUp,ceilDyadic,num,fromDouble,combined,ck,sum} from "../oct06_joint_precision/statistics.mjs";
import {physicalRatios} from "../oct05_cancellation_tomography/physical.mjs";
import {N0,probes,ratiosFrom,gradient,scores,dotGrad,functionalMean,correctedCenter,exactCalRadius,coordinateLinear} from "./functional_statistics.mjs";
import {diagnosticTests} from "./diagnostics.mjs";
const SCALE=4096,eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],abs=a=>a[0]<0n?neg(a):a;
const key=(id,d)=>{const i=id.indexOf("L");return i>=0&&i<=d?id.slice(0,i+1):id.slice(0,d);};
export function auditFamily(L,D,C,S,raw,stress=null,stressRaw=[],stressOnly=false){
 let checks=0,pairCells=0,pathEntries=0,draws=0,stressDraws=0,suffixDraws=0;
 const check=(v,m)=>{ck(v,m);checks++;},same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
 const ns=D.plan.selected.ns,pilotNs=probes.map(()=>N0),geo=L.geometry(L.ar);
 check(ns.length===201&&ns.every(n=>Number.isSafeInteger(n)&&n>=8192&&Number.isInteger(Math.log2(n))),"dyadic probe allocation");
 same(ratiosFrom(D.pilot_counts,pilotNs),D.pilotRat,"pilot ratios");same(ratiosFrom(C.counts,ns),C.fitRat,"confirmation ratios");
 check(sum(ns)===C.shots&&C.shots===D.plan.selected.calibration,"confirmation cost");
 for(const [g,M] of C.fitRat.maps.entries())same({g,...physicalRatios(M,Math.max(...ns))},C.physical[g],"exact physical fit");
 for(const p of D.rows){
   const c=C.rows.find(x=>x.root===p.root),g=gradient(p.cert,D.pilot_rad);
   same(g,p.gradient,"gradient enclosure");same(scores(g.ints),p.score,"raw probe score");
   check(eq(dotGrad(g.ints,D.pilotRat),functionalMean(p.score,D.pilot_counts,pilotNs)),"pilot linear functional identity");
   check(eq(dotGrad(g.ints,C.fitRat),functionalMean(p.score,C.counts,ns)),"confirmation linear functional identity");
   same(correctedCenter(p.prediction,g.ints,D.pilotRat,p.score,C.counts,ns),c.center,"one-step center");
   same(exactCalRadius(g,p.score,ns,c.center),c.calibration,"calibration radius");
   const coord=coordinateLinear(g.ints,ns);check(Number(coord[0])/Number(coord[1])===c.coordinate_linear,"coordinate comparator");
   // Pointwise cancellation of frozen integer controls.
   for(let depth=0;depth<3;depth++){
     const groups=new Map();
     for(let k=0;k<64;k++){
       const [p0,f,c,a,b,o]=Array.from({length:6},(_,i)=>k>>i&1),id=[p0,f,...(depth>=1?[c]:[]),...(depth>=2?[o,o?b:a]:[])].join("/");
       if(!groups.has(id))groups.set(id,[]);groups.get(id).push(k);
     }
     for(const group of groups.values()){
       const keys=Object.keys(p.control[group[0]][depth]).sort();
       for(const k of group)same(Object.keys(p.control[k][depth]).sort(),keys,"prefix alphabet");
       for(const y of keys)check(group.every(k=>Number.isSafeInteger(p.control[k][depth][y]))&&sum(group.map(k=>p.control[k][depth][y]))===0,"prefix coefficient cancellation");
     }
   }
 }
 function alphabet(S){
   const m=new Map();
   function visit(i,p,w){if(i===4){for(let j=0;j<3;j++)m.set(p+j,Math.round(SCALE*w*(1-j)));return;}
     for(let j=0;j<S.stages[i].length;j++){const f=S.stages[i][j];if(f.g>=0)m.set(p+j+"L",0);visit(i+1,p+j,w*f.w);}}
   visit(0,"",S.sign);return m;
 }
 function checkArm(arm,ref,isStress){
   const p=D.rows.find(x=>x.root===arm.root),c=C.rows.find(x=>x.root===arm.root),w=D.plan.selected.arms.find(x=>x.root===arm.root);
   check(!!p&&!!c&&!!w&&arm.settings.length===64&&ref.stress===isStress,"arm identity");
   let mean=q(0),V=q(0),H=q(0),b=q(0),nAll=0;
   for(const [k,r] of arm.settings.entries()){
     const n=r.shots,m=r.labels.length,labels=r.labels,ids=alphabet(geo.settings(p.params,k));
     check(r.setting===k&&n===w.ns[k]&&n%2===0&&n>=8192,"setting allocation");
     check(labels.every((x,i)=>Number.isSafeInteger(x)&&(!i||x>labels[i-1])),"score order");
     check(r.counts.length===m&&r.pairs.length===m*m&&r.pairs.every(x=>Number.isSafeInteger(x)&&x>=0)&&r.counts.every(x=>Number.isSafeInteger(x)&&x>=0),"pair domain");
     check(sum(r.pairs)===n/2&&sum(r.counts)===n,"pair totals");
     check(Object.keys(r.paths).length===ids.size,"full path alphabet");
     const counts=Array(m).fill(0),marg=Array(m).fill(0),idx=new Map(labels.map((x,i)=>[x,i]));let diff=0n;
     for(const [id,w0] of ids){const c0=r.paths[id],v=w0-sum(p.control[k].map((h,d)=>h[key(id,d+1)])),j=idx.get(v);
       check(Number.isSafeInteger(c0)&&c0>=0&&j!==undefined,"path count and score");counts[j]+=c0;pathEntries++;}
     for(let i=0;i<m;i++)for(let j=0;j<m;j++){const x=r.pairs[i*m+j];marg[i]+=x;marg[j]+=x;diff+=BigInt(x)*BigInt(labels[i]-labels[j])**2n;pairCells++;}
     check(counts.every((x,i)=>x===r.counts[i]&&x===marg[i]),"both marginal reconstructions");
     const N=BigInt(n),D=BigInt(SCALE),rr=BigInt(labels.at(-1)-labels[0]);
     mean=qa(mean,q(labels.reduce((s,x,i)=>s+BigInt(x)*BigInt(marg[i]),0n),D*N));V=qa(V,q(diff,D*D*N*N));H=qa(H,q(rr**4n,2n*D**4n*N**3n));const bi=q(rr,D*N);if(le(b,bi))b=bi;nAll+=n;
   }
   const U=qa(V,sqrtUp(qm(H,q(5)))),rad=ceilDyadic(qa(sqrtUp(qm(U,q(20))),qm(b,q(20,3)))),hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
   const a=ref.sampling;
   same(mean.map(String),a.mean_exact,"exact sampling mean");same(rad.map(String),a.radius_exact,"exact sampling radius");
   check(nAll===a.draws&&nAll===w.budget&&a.mean===num(hi)&&a.radius===num(rad)&&a.mean_interval[0]===num(lo)&&a.mean_interval[1]===num(hi),"sampling receipt");
   const half=combined({radius:c.calibration.radius},a);check(half===ref.halfwidth&&ref.precision_pass===(half<=1408/15625/2),"combined precision");
   check(ref.zero_excluded===!le(abs(sub(fromDouble(a.mean),fromDouble(c.center.value))),fromDouble(half)),"scalar exclusion");
   same(diagnosticTests(arm.settings,p.diagnostic),ref.diagnostics,"path event and prefix diagnostic");
   if(isStress){
     stressDraws+=nAll;
     const a=arm.suffix_counts[0],b=arm.suffix_counts[1],f=id=>id[0]==="1"&&!id.startsWith("1L");
     for(const x of [a,b]){
       const ids=alphabet(geo.settings(p.params,x.setting));check(Object.keys(x.paths).length===ids.size&&[...ids.keys()].every(id=>Number.isSafeInteger(x.paths[id])&&x.paths[id]>=0)&&sum(Object.values(x.paths))===x.shots,"suffix counts");
       check(x.shots===w.ns[x.setting],"suffix allocation");
     }
     check(a.setting===p.diagnostic.pair.a&&b.setting===p.diagnostic.pair.b,"suffix settings");
     const pa=q(sum(Object.entries(a.paths).filter(([id])=>f(id)).map(([,n])=>n)),a.shots),pb=q(sum(Object.entries(b.paths).filter(([id])=>f(id)).map(([,n])=>n)),b.shots),r=qa(sqrtUp(q(7,a.shots)),sqrtUp(q(7,b.shots)));
     same([num(pa),num(pb)],ref.suffix.observed,"suffix observed");check(ref.suffix.radius===num(r)&&ref.suffix.excluded===!le(abs(sub(pa,pb)),r)&&ref.suffix.shots===a.shots+b.shots,"suffix exclusion");suffixDraws+=a.shots+b.shots;
   }else draws+=nAll;
 }
 for(const a of raw)checkArm(a,S.rows.find(x=>x.root===a.root),false);
 if(stress)for(const a of stressRaw)checkArm(a,stress.rows.find(x=>x.root===a.root),true);
 check((stressOnly?raw.length===0&&draws===0&&!!stress:raw.length===8&&draws===D.plan.selected.witness)&&(!stress||stressRaw.length===4),"total witness cost");
 return {schema:"oct08-count-audit/v1",scenario:D.scenario,checks,pairCells,pathEntries,confirmationDraws:C.shots,witnessDraws:draws,stressDraws,suffixDraws};
}
