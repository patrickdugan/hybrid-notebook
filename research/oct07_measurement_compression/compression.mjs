import {sum,avg,ck,rng,q,qa,qm,neg,sub,le,sqrtUp,ceilDyadic,num,fromDouble,combined} from "../oct06_joint_precision/statistics.mjs";
import {dist,trueModel,roots} from "../oct06_joint_precision/model.mjs";
import {allocate} from "../oct06_joint_precision/planning.mjs";
const SCALE=4096,UNIT=262144,FLOOR=8192,PLAN_TARGET=.043,THRESHOLD=1408/15625/2;
function projected(settings,ns){
  const v=sum(settings.map((s,i)=>Math.max(0,s.variance)/ns[i])),H=sum(settings.map((s,i)=>s.range**4/(2*ns[i]**3))),b=Math.max(...settings.map((s,i)=>s.range/ns[i]));
  return Math.sqrt(20*(v+Math.sqrt(5*H)))+20*b/3;
}
// Mode-centered binomial sampler with Bernstein tail truncation. Ideal
// omitted mass <=2 exp(-80) per call; floating probabilities and deterministic
// PRNG remain approximate synthetic sampling. Width is variance-adaptive.
function binomial(n,p,r){
  ck(Number.isSafeInteger(n)&&n>=0&&p>=0&&p<=1,"binomial args");if(!n||!p)return 0;if(p===1)return n;
  const m=Math.min(n,Math.floor((n+1)*p)),h=Math.ceil(Math.sqrt(160*n*p*(1-p))+160/3)+4,lo=Math.max(0,m-h),hi=Math.min(n,m+h),w=new Float64Array(hi-lo+1);w[m-lo]=1;
  let t=1,s=1;
  for(let k=m;k>lo;k--){t*=k/(n-k+1)*(1-p)/p;w[k-1-lo]=t;s+=t;}
  t=1;for(let k=m;k<hi;k++){t*=(n-k)/(k+1)*p/(1-p);w[k+1-lo]=t;s+=t;}
  ck(Number.isFinite(s)&&s>=1,"binomial normalization");let u=r()*s;
  for(let j=0;j<w.length;j++){u-=w[j];if(u<0)return lo+j;}return hi;
}
function multinomial(n,prob,r){
  ck(prob.every(x=>x>=-1e-10),"multinomial probability");const p=prob.map(x=>Math.max(0,x)),total=sum(p);ck(Math.abs(total-1)<1e-9,"multinomial mass");
  // Suffix sums avoid cancellation of the remaining probability mass.
  const tail=Array(p.length+1).fill(0);for(let i=p.length-1;i>=0;i--)tail[i]=tail[i+1]+p[i];
  let left=n;const out=[];for(let i=0;i<p.length-1;i++){const c=binomial(left,tail[i]===0?0:Math.min(1,p[i]/tail[i]),r);out.push(c);left-=c;}out.push(left);ck(sum(out)===n&&out.every(x=>Number.isSafeInteger(x)&&x>=0),"multinomial counts");return out;
}
export function samplerAudit(){
  const r=rng(0xc7700aa),cases=[];
  for(const [n,p] of [[10,.1],[32,.5],[100,.9],[1000000,.000001],[1000000,.003],[1000000,.47]]){
    const k=2048,a=Array.from({length:k},()=>binomial(n,p,r)),mean=avg(a),v=n*p*(1-p),vh=avg(a.map(x=>(x-n*p)**2));
    ck(Math.abs(mean-n*p)<=6*Math.sqrt(v/k)&&Math.abs(vh-v)<=.25*v,"synthetic sampler moments");cases.push({n,p,repetitions:k,mean,variance:vh,expected_mean:n*p,expected_variance:v});
  }return cases;
}

const add=(a,b)=>a.map((x,i)=>x+b[i]),sc=(a,b)=>a.map(x=>x*b),dot=(a,b)=>sum(a.map((x,i)=>x*b[i])),mv=(A,x)=>A.map(r=>dot(r,x)),mm=(A,B)=>A.map(r=>B[0].map((_,i)=>dot(r,B.map(x=>x[i]))));
const groups=Array.from({length:3},(_,d)=>{
  const m=new Map();
  for(let k=0;k<64;k++){
    const [p,f,c,a,b,o]=Array.from({length:6},(_,i)=>k>>i&1);
    const key=[p,f,...(d>=1?[c]:[]),...(d>=2?[o,o?b:a]:[])].join("/");
    if(!m.has(key))m.set(key,[]);m.get(key).push(k);
  }return [...m.values()];
});
// A leak after branch d has d digits then L; it must be included in prefix d.
function pref(id,d){const i=id.indexOf("L");return i>=0&&i<=d?id.slice(0,i+1):id.slice(0,d);}
function moments(joint,depth){
  const m=new Map();
  for(const x of joint){const key=pref(x.id,depth),a=m.get(key)||[0,0];a[0]+=x.p;a[1]+=x.p*x.score;m.set(key,a);}
  return m;
}
function conditional(m,key){const x=m.get(key);return x&&x[0]>1e-14?x[1]/x[0]:0;}
function checksGroupLaw(distribution){
  let max=0,checks=0;
  const ms=distribution.settings.map(s=>Array.from({length:3},(_,i)=>moments(s.joint,i+1)));
  for(let d=0;d<3;d++)for(const g of groups[d]){
    const a=ms[g[0]][d];
    for(const s of g.slice(1)){
      const b=ms[s][d];ck(a.size===b.size,"prefix alphabet");
      for(const [key,[p]] of a){ck(b.has(key),"prefix key");const e=Math.abs(p-b.get(key)[0]);max=Math.max(max,e);ck(e<1e-10,"causal prefix marginal");checks++;}
    }
  }return {checks,max};
}
export function controls(pilot,ns){
  const ms=pilot.settings.map(s=>Array.from({length:4},(_,d)=>moments(s.joint,d)));
  const out=Array.from({length:64},()=>Array.from({length:3},()=>Object.create(null)));
  let cancellations=0;
  for(let d=0;d<3;d++)for(const g of groups[d]){
    const mass=sum(g.map(k=>ns[k])),anchor=g.slice().sort((a,b)=>ns[b]-ns[a]||a-b)[0],keys=[...ms[g[0]][d+1].keys()].sort();
    for(const key of keys){
      const par=pref(key,d),v=g.map(k=>conditional(ms[k][d+1],key)-conditional(ms[k][d],par)),total=sum(v);
      let s=0;
      for(let j=0;j<g.length;j++){const k=g[j];if(k===anchor)continue;const h=Math.round(SCALE*(v[j]-ns[k]*total/mass));out[k][d][key]=h;s+=h;}
      out[anchor][d][key]=-s;ck(sum(g.map(k=>out[k][d][key]))===0,"exact prefix cancellation");cancellations++;
    }
  }return {out,cancellations};
}
export function adjusted(D,control){
  let witness=0;
  const settings=D.settings.map((s,k)=>{
    const joint=s.joint.map(x=>{
      const h=sum(control[k].map((m,d)=>{const key=pref(x.id,d+1);ck(Object.hasOwn(m,key),"control alphabet");return m[key];}));
      const scoreInt=Math.round(x.score*SCALE)-h;ck(Number.isSafeInteger(scoreInt),"dyadic score");
      return {...x,scoreInt,score:scoreInt/SCALE};
    });
    const bins=new Map();for(const x of joint){const key=x.scoreInt,b=bins.get(key)||{score:x.score,scoreInt:key,p:0,ids:[]};b.p+=x.p;b.ids.push(x.id);bins.set(key,b);}
    const b=[...bins.values()].sort((a,b)=>a.scoreInt-b.scoreInt),mean=sum(b.map(x=>x.p*x.score)),variance=sum(b.map(x=>x.p*x.score*x.score))-mean*mean,range=b.at(-1).score-b[0].score;
    witness+=mean;return {joint,bins:b,mean,variance,range};
  });return {settings,witness};
}
function varAt(D,ns){return sum(D.settings.map((x,i)=>Math.max(0,x.variance)/ns[i]));}
function neyman(D){return sum(D.settings.map(x=>Math.sqrt(Math.max(0,x.variance))))**2;}
function choose(pilot,budget,baseNs){
  // All iterations operate on the pilot only. Fixed design before any oracle evaluation.
  let ns=baseNs.slice(),best=null;
  for(let i=0;i<5;i++){
    const c=controls(pilot,ns),D=adjusted(pilot,c.out);
    const candidates=[0,.0005,.002,.01,.02].map(reg=>{const n=allocate(D.settings,budget,reg);return {ns:n,reg,radius:projected(D.settings,n)};}).sort((a,b)=>a.radius-b.radius||a.reg-b.reg);
    const n=candidates[0].ns,C=controls(pilot,n),A=adjusted(pilot,C.out),radius=projected(A.settings,n);
    if(!best||radius<best.radius)best={ns:n,reg:candidates[0].reg,radius,control:C.out,cancellations:C.cancellations,D:A};
    ns=n;
  }return best;
}
function scaledBudget(ns,budget){
  const n=ns.map(x=>Math.max(FLOOR,2*Math.floor(x*budget/sum(ns)/2))),left=budget-sum(n);
  // distribute difference evenly by largest remainder; only used with budget >= 64*floor.
  if(left>=0){const add=2*Math.floor(left/128);for(let i=0;i<64;i++)n[i]+=add;for(let i=0;i<(left-add*64)/2;i++)n[i]+=2;}
  else {let todo=-left;for(let i=0;todo>0;i=(i+1)%64){const d=Math.min(todo,n[i]-FLOOR);n[i]-=d;todo-=d;}}
  ck(sum(n)===budget&&n.every(x=>x>=FLOOR&&x%2===0),"scaled allocation");return n;
}
function budgetSearch(pilot,old,cal,mode){
  const start=old.sampling.draws;let lo=2,hi=Math.ceil(start/UNIT)*2;
  function at(k){
    const budget=k*UNIT,ns=scaledBudget(old.allocations,budget);
    if(mode==="raw"){const b=[0,.0005,.002,.01,.02].map(reg=>{const n=allocate(pilot.settings,budget,reg);return {budget,ns:n,reg,radius:projected(pilot.settings,n)};}).sort((a,b)=>a.radius-b.radius||a.reg-b.reg)[0];return b;}
    const c=choose(pilot,budget,ns);return {budget,...c};
  }
  const cache=new Map();function test(k){if(!cache.has(k))cache.set(k,at(k));return cache.get(k);}
  while(test(hi).radius+cal>PLAN_TARGET&&hi<4096)hi*=2;
  if(test(hi).radius+cal>PLAN_TARGET)throw Error("budget cap");
  while(lo<hi){const m=(lo+hi)>>1;if(test(m).radius+cal<=PLAN_TARGET)hi=m;else lo=m+1;}
  return test(lo);
}
// Exact sampling inference on integer scores in units 1/SCALE. The two
// designs use a conservative .025 sampling alpha over 48 arms and two events each.
// exp(10)>7680 follows from the finite integer Taylor sum.
function logAudit(){let n=1n,p=1n,f=1n;for(let i=1n;i<=20n;i++){p*=10n;f*=i;n=n*i+p;}ck(n>7680n*f,"log 10 confidence bound");}
logAudit();
function sampleExact(D,ns,seed){
  const r=rng(seed),rows=[];let mean=q(0),V=q(0),H=q(0),b=q(0);
  for(let k=0;k<64;k++){
    const s=D.settings[k],n=ns[k],bins=s.bins,m=bins.length,labels=bins.map(x=>x.scoreInt),p=bins.map(x=>x.p),R=labels.at(-1)-labels[0];
    const pairs=multinomial(n/2,p.flatMap(x=>p.map(y=>x*y)),r),counts=Array(m).fill(0);
    let diff=0n;
    for(let i=0;i<m;i++)for(let j=0;j<m;j++){
      const c=pairs[i*m+j];counts[i]+=c;counts[j]+=c;diff+=BigInt(c)*BigInt(labels[i]-labels[j])**2n;
    }
    ck(sum(counts)===n,"pair marginals");
    // Restore complete path marginals conditioned on the adjusted-score counts.
    const paths=Object.create(null),byId=new Map(s.joint.map(x=>[x.id,x]));
    for(let i=0;i<m;i++){
      const ids=bins[i].ids,pp=ids.map(id=>Math.max(0,byId.get(id).p));
      let c=Array(ids.length).fill(0);if(counts[i]){const norm=sum(pp);ck(norm>0,"positive score mass");c=multinomial(counts[i],pp.map(x=>x/norm),r);}
      for(let j=0;j<ids.length;j++)paths[ids[j]]=c[j];
    }
    ck(sum(Object.values(paths))===n,"full path marginal");
    const N=BigInt(n),D=BigInt(SCALE),rr=BigInt(R);
    mean=qa(mean,q(labels.reduce((a,x,i)=>a+BigInt(x)*BigInt(counts[i]),0n),D*N));
    V=qa(V,q(diff,D*D*N*N));
    H=qa(H,q(rr**4n,2n*D**4n*N**3n));
    const bi=q(rr,D*N);if(le(b,bi))b=bi;
    rows.push({setting:k,shots:n,labels,counts,pairs,paths});
  }
  const U=qa(V,sqrtUp(qm(H,q(5)))),rad=ceilDyadic(qa(sqrtUp(qm(U,q(20))),qm(b,q(20,3))));
  const hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
  return {draws:sum(ns),mean:num(hi),mean_interval:[num(lo),num(hi)],radius:num(rad),radius_exact:rad.map(String),mean_exact:mean.map(String),rows};
}
function rawControls(D){return adjusted(D,Array.from({length:64},(_,k)=>Array.from({length:3},(_,d)=>Object.fromEntries([...moments(D.settings[k].joint,d+1).keys()].map(key=>[key,0])))));}
function sampleSummary(D,ns,seed,cal,oracle){
  const a=sampleExact(D,ns,seed),rows=a.rows;delete a.rows;
  const halfwidth=combined({radius:cal},a);return {...a,halfwidth,precision_pass:halfwidth<=THRESHOLD,coverage:Math.abs(a.mean-oracle)<=a.radius,rows};
}
function phaseMap(d,e){
  const a=(d*d+e*e)/2,b=(d*d-e*e)/2;
  return [[a,0,0,b],[0,d*e,0,0],[0,0,d*e,0],[b,0,0,a]];
}
export function direct(L,R,model){
  const geo=L.geometry(L.ar),[A,B,C]=R.params.map(geo.frame),out=[];
  const read=C.map(geo.tr);
  let witness=0;
  for(const prep of [0,1])for(const order of [0,1]){
    const x=geo.pr(B[prep?2:0]),sign=(prep?-1:1)*(order?-1:1),bins=[0,0,0];
    for(const [g,u,w,d,e,sgn] of [[1,A[0],A[1],1,.5,1],[0,A[1],A[2],.5,1,-1]]){
      const f=geo.face(u,w);let y=mv(f.F,mv(model.maps[g],mv(phaseMap(d,e),mv(f.E,x))));
      for(const [F,h] of [[C,2],...(order?[[B,4],[A,5]]:[[A,3],[B,6]])]){
        const f=geo.face(F[0],F[2]);y=mv(f.F,mv(model.maps[h+(h>=3?4:0)],mv(phaseMap(1,-1),mv(f.E,y))));
      }
      const p=read.map(r=>dot(r,y));
      for(let j=0;j<3;j++){const v=sum(p.map((x,l)=>x*model.read[l][j])),score=sgn*sign*(1-j);bins[1-score]+=v;}
    }
    const missing=1-sum(bins);ck(missing>=-1e-10,"direct loss");bins[1]+=missing;
    ck(bins.every(x=>x>=-1e-10),"direct probabilities");const mean=bins[0]-bins[2],variance=bins[0]+bins[2]-mean*mean;
    witness+=mean;out.push({mean,variance,range:2,bins});
  }return {witness,settings:out};
}
function identityAudit(){
  let checks=0;const a=[1n,0n,-1n],kp=[2n,1n,0n],km=[0n,1n,2n],p=a.map(x=>x===1n?1n:0n),m=a.map(x=>x===-1n?1n:0n);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const first=2n*(p[i]*p[j]-(1n-p[i])*(1n-p[j])-m[i]*m[j]+(1n-m[i])*(1n-m[j]));
    ck(first===kp[i]*kp[j]-km[i]*km[j]&&first===2n*(a[i]+a[j]),"exact signed first Schur identity");checks++;
    const later=2n*(p[i]*p[j]+m[i]*m[j])-(p[i]+m[i])*(p[j]+m[j]);ck(later===a[i]*a[j],"exact sandwich Schur identity");checks++;
    if(i===j){ck(kp[i]**2n+km[i]**2n+2n*(1n-p[i]-m[i])===4n,"exact CP completeness first");checks++;ck(a[i]**2n+1n-p[i]-m[i]===1n,"exact CP completeness later");checks++;}
  }return checks;
}
function mismatchExample(){
  // In a two-dimensional retained face, full resolution is ideal D.
  // Ordinary T=survival*s I, so 2D-T differs from T Z by 2(1-s)D.
  const s=q(9,10),old=q(11,10),direct=s;ck(sub(old,direct)[0]===1n&&sub(old,direct)[1]===5n,"exact survival counterexample");
  return {survival:"9/10",original_diagonal:"11/10",direct_diagonal:"9/10",difference:"1/5"};
}
export function run(L,parent,prior,archive,scenario,selectedRoot=null){
  const S=L.scenarios.find(x=>x.name===scenario),a=archive.find(x=>x.scenario===scenario),ctx=prior.conditional_counts.find(x=>x.scenario===scenario);
  const ratios=L.ratios(a.data,a.read),context=L.ratios([...a.data.filter(x=>x.g<3),...ctx.counts],a.read);
  const p=L.fitRat(ratios,(n,d)=>n/d),h=L.fitRat(context,(n,d)=>n/d),pilot={maps:[...p.maps,...h.maps.slice(3)],read:p.read};
  const R=roots(L),truth=trueModel(S),rows=[],raw=[],identity=identityAudit(),counterexample=mismatchExample();
  const ideal={maps:Array.from({length:11},()=>L.eye(4)),read:L.eye(3)};
  const dephase={maps:Array.from({length:11},(_,g)=>{const t=1-[.025,.06,.48,.60,.52,.77,.71][g<7?g:g-4];return [[1,0,0,0],[0,t,0,0],[0,0,t,0],[0,0,0,1]];}),read:L.eye(3)};
  for(const [i,r] of R.entries()){
    if(selectedRoot!==null&&selectedRoot!==r.seed)continue;
    const old=parent.rows.find(x=>x.root===r.seed),pred=dist(r,pilot),budget=old.sampling.draws;
    const frozen=choose(pred,budget,old.allocations),tenthBudget=Math.max(2*UNIT,Math.floor(budget/(10*UNIT))*UNIT),tenth=choose(pred,tenthBudget,scaledBudget(old.allocations,tenthBudget));
    // Budget planning uses the parent projected calibration radius (frozen
    // pilot design), never fresh truth or measured witness outcomes.
    const projectedCal=parent.plans[0].selected.arms.find(x=>x.root===r.seed).calibration;
    const basePlan=budgetSearch(pred,old,projectedCal,"raw"),newPlan=budgetSearch(pred,old,projectedCal,"adjusted");
    const actual=dist(r,truth),law=checksGroupLaw(actual),A=adjusted(actual,frozen.control),T=adjusted(actual,tenth.control),N=adjusted(actual,newPlan.control);
    for(const d of [A,T,N])ck(Math.abs(d.witness-actual.witness)<1e-10,"original witness parity");
    // Reproduce causal prefix law under a longer-memory mutation that is
    // outside the admitted binary-flag instrument family.
    const longer=distLonger(r,truth),longAdjusted=adjusted(longer,frozen.control),longLaw=checksGroupLaw(longer);
    ck(Math.abs(longer.witness-longAdjusted.witness)<1e-10,"long-memory witness parity");
    const id0=dist(r,ideal),id1=direct(L,r,ideal),dp0=dist(r,dephase),dp1=direct(L,r,dephase),coherent=direct(L,r,truth);
    ck(Math.abs(id0.witness-id1.witness)<1e-10&&Math.abs(dp0.witness-dp1.witness)<1e-10,"ideal and diagonal-preserving parity");
    const cal=old.calibration_certificate.radius;
    // The 1/10 budget and selected projected budget are sampled on the four
    // fresh OCT-06 geometries only, for 24 sampled arms total.
    let sampled=null;
    if(i>=4){
      const aa=sampleSummary(T,tenth.ns,(r.seed^S.seed^0x71000001)>>>0,cal,actual.witness);
      const bb=sampleSummary(N,newPlan.ns,(r.seed^S.seed^0x71000002)>>>0,cal,actual.witness);
      raw.push({root:r.seed,tenth:{control:tenth.control,settings:aa.rows},planned:{control:newPlan.control,settings:bb.rows}});delete aa.rows;delete bb.rows;sampled={tenth:aa,planned:bb};
    }
    const rawV=varAt(actual,old.allocations),newV=varAt(A,frozen.ns),oracleFloor=neyman(actual)/budget;
    rows.push({root:r.seed,split:i<4?"replay":"fresh",params:r.params,old_budget:budget,tenth_budget:tenthBudget,base_planned:basePlan.budget,prefix_planned:newPlan.budget,calibration_radius:cal,projected_calibration:projectedCal,raw_variance:rawV,prefix_variance:newV,oracle_raw_lower_bound:oracleFloor,matched_ratio:newV/rawV,raw_neyman_ratio:oracleFloor/rawV,tenth_projected_halfwidth:projected(T.settings,tenth.ns)+cal,prefix_projected_halfwidth:projected(N.settings,newPlan.ns)+cal,expected_original:actual.witness,expected_adjusted:A.witness,longer_original:longer.witness,longer_adjusted:longAdjusted.witness,longer_shift:longer.witness-actual.witness,prefix_checks:law.checks+longLaw.checks,max_prefix_error:Math.max(law.max,longLaw.max),integer_cancellations:frozen.cancellations+tenth.cancellations+newPlan.cancellations,direct:{settings:4,ideal_difference:id1.witness-id0.witness,dephasing_difference:dp1.witness-dp0.witness,original:actual.witness,compressed:coherent.witness,bias:coherent.witness-actual.witness,oracle_neyman_shot_ratio:neyman(coherent)/neyman(actual)},sampled,allocation:frozen.ns,control:frozen.control});
  }
  const sampled=rows.filter(x=>x.sampled),totalBase=sum(rows.map(x=>x.base_planned)),totalPrefix=sum(rows.map(x=>x.prefix_planned));
  return {schema:"oct07-measurement-compression/v1",scenario,scope:"Synthetic causal full-path prefix controls; ideal Schur identities and alternative ordinary coherent instrument. No hardware or evidence for exceptional algebra.",scale:SCALE,prefix_groups:groups.map(g=>g.length),identity_checks:identity,survival_counterexample:counterexample,rows,raw,summary:{base_planned:totalBase,prefix_planned:totalPrefix,planning_reduction:totalBase/totalPrefix,matched_variance_ratio:avg(rows.map(x=>x.matched_ratio)),raw_neyman_ratio:avg(rows.map(x=>x.raw_neyman_ratio)),tenth_passes:sampled.filter(x=>x.sampled.tenth.precision_pass).length,planned_passes:sampled.filter(x=>x.sampled.planned.precision_pass).length,sampled_coverage:sampled.reduce((s,x)=>s+ +x.sampled.tenth.coverage+ +x.sampled.planned.coverage,0),tenth_represented:sum(sampled.map(x=>x.sampled.tenth.draws)),planned_represented:sum(sampled.map(x=>x.sampled.planned.draws)),direct_mean_abs_bias:avg(rows.map(x=>Math.abs(x.direct.bias))),direct_max_abs_bias:Math.max(...rows.map(x=>Math.abs(x.direct.bias))),direct_oracle_ratio:avg(rows.map(x=>x.direct.oracle_neyman_shot_ratio)),max_longer_shift:Math.max(...rows.map(x=>Math.abs(x.longer_shift))),prefix_checks:sum(rows.map(x=>x.prefix_checks)),integer_cancellations:sum(rows.map(x=>x.integer_cancellations)),max_prefix_error:Math.max(...rows.map(x=>x.max_prefix_error)),qpu_seconds:0}};
}
// Ordinary longer-memory mutation. Apply extra Y rotation on a surviving
// late face if at least two earlier retained faces occurred. It depends on
// past outcomes, never on a future choice.
function distLonger(R,model){
  let witness=0;
  const settings=R.settings.map(S=>{
    const joint=[];
    function visit(x,w,i,path,faces){
      if(i===4){const p=S.read.map(r=>dot(r,x));for(let j=0;j<3;j++)joint.push({id:path+j,p:sum(p.map((q,l)=>q*model.read[l][j])),score:w*(1-j),leak:false});return;}
      for(let j=0;j<S.stages[i].length;j++){
        const f=S.stages[i][j];let y;
        if(f.g<0)y=mv(f.M,x);
        else{
          const v=mv(f.E,x);let u=mv(model.maps[f.g+(faces>0&&f.g>=3?4:0)],v);
          if(f.g>=3&&faces>=2){const t=f.g%2?.27:-.21,c=(1-t*t)/(1+t*t),s=2*t/(1+t*t);u=mv([[1,0,0,0],[0,c,0,s],[0,0,1,0],[0,-s,0,c]],u);}
          y=mv(f.F,u);joint.push({id:path+j+"L",p:v[0]-u[0],score:0,leak:true});
        }visit(y,w*f.w,i+1,path+j,faces+ +(f.g>=0));
      }
    }
    visit(S.prep,S.sign,0,"",0);ck(Math.abs(sum(joint.map(x=>x.p))-1)<1e-10,"long memory normalization");
    const mean=sum(joint.map(x=>x.p*x.score));witness+=mean;return {joint,mean};
  });return {witness,settings};
}
