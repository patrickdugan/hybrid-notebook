import {writeFileSync,mkdirSync} from "node:fs";
function oct03(){
 const alphaCal=.025,alphaTest=.025,Ncal=262144,roots=[0x0c730301,0x0c730302,0x0c730303,0x0c730304],target=1408/15625;
 let checks=0,maxErr=0;
 function ck(c,msg){if(!c)throw Error(msg);checks++;}
 function near(a,b,t,msg){const e=Math.abs(a-b);maxErr=Math.max(maxErr,e);ck(Number.isFinite(e)&&e<=t,`${msg}: ${e}`);}
 function rng(seed){let x=seed>>>0;ck(x!==0,"nonzero seed");return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
 const zero=()=>Array(9).fill(0),I=[1,0,0,0,1,0,0,0,1],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(a,s)=>a.map(x=>x*s),sum=xs=>xs.reduce(add,zero()),tr=a=>a[0]+a[4]+a[8],T=a=>Array.from({length:9},(_,i)=>a[3*(i%3)+(i/3|0)]);
 function mm(a,b){const c=zero();for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)c[3*i+j]+=a[3*i+k]*b[3*k+j];return c;}
 const U=(a,x)=>mm(mm(a,x),a),ip=(a,b)=>tr(mm(a,b)),J=(a,b)=>scale(add(mm(a,b),mm(b,a)),.5);
 function G(i,j,t){const a=I.slice(),c=(1-t*t)/(1+t*t),s=2*t/(1+t*t);a[3*i+i]=a[3*j+j]=c;a[3*i+j]=-s;a[3*j+i]=s;return a;}
 function frame(ts){
   const a=mm(mm(G(0,1,ts[0]),G(1,2,ts[1])),G(0,2,ts[2]));
   near(Math.max(...sub(mm(T(a),a),I).map(Math.abs)),0,1e-13,"orthogonal frame");
   const P=Array.from({length:3},(_,j)=>Array.from({length:9},(_,i)=>a[3*(i/3|0)+j]*a[3*(i%3)+j]));
   for(let i=0;i<3;i++){near(tr(P[i]),1,1e-13,"rank");for(let j=0;j<3;j++)near(ip(P[i],P[j]),+(i===j),1e-13,"orthogonality");}
   return {P,X:sub(P[0],P[2]),ts,basis:a};
 }
 function makeRoot(root){const r=rng(root),params=Array.from({length:3},()=>Array.from({length:3},()=>((r()*19|0)-9)/10));return {root,frames:params.map(frame),params};}
 const dev={root:"oct01",params:[[1/3,2/5,-1/4],[-2/3,1/2,1/5],[3/4,-1/3,2/7]]};dev.frames=dev.params.map(frame);
 // These roots are fixed by the script before any instrument outcomes.
 const holdout=roots.map(makeRoot);
 const keys=["A_not_plus","A_not_minus","A_plus_minus","B_plus_minus","C_plus_minus"];
 // Parameter p = (s,b), s survival probability, b = s*gamma. Index
 // 2*(5*h+g)+k. h=0 fresh, h=1 after any previous successful filter.
 const freshGamma=[.025,.06,.04,.08,.055],freshLeak=[.004,.006,.003,.008,.005];
 const memoryGamma=[.45,.38,.60,.52,.48],memoryLeak=[.02,.015,.03,.025,.035];
 function truth(memory){return Array.from({length:10},(_,i)=>{const g=i%5,h=i>=5,s=1-(memory&&h?memoryLeak[g]:freshLeak[g]),gamma=memory&&h?memoryGamma[g]:freshGamma[g];return [s,s*gamma];}).flat();}

 // Fixed design; all target-distribution results are calculated only after
 // calibration and allocation. Match one history model and stress it with
 // three explicit, otherwise ordinary quantum-instrument laws.
 const BUDGET=8388608,MIN=8192,devRoots=[0x0c730201,0x0c730202];
 const scenarios=[
  {name:"matched_history",kind:"matched",theta:truth(true),seed:0x0c73ca01},
  {name:"coherent_rotation",kind:"coherent",theta:truth(true),seed:0x0c73ca02},
  {name:"readout_confusion",kind:"readout",theta:truth(true),seed:0x0c73ca03},
  {name:"long_memory",kind:"memory",theta:truth(true),seed:0x0c73ca04}
 ];
 const rotations=[.035,-.045,.06,-.04,.055],lateGamma=[.78,.64,.85,.72,.80],lateLeak=[.04,.035,.05,.04,.055];
 const readout=[[.96,.015,.025],[.012,.976,.012],[.008,.032,.96]]; // actual row, recorded column
 const epsS=Math.sqrt(Math.log(2*80/alphaCal)/(2*Ncal)),epsB=2*epsS;
 const calibrationTheta=(s)=>{
   const a=s.theta.slice();
   if(s.kind==="coherent")for(let i=0;i<10;i++){
      const t=rotations[i%5],cos=(1-t*t)/(1+t*t),sin=2*t/(1+t*t);
      a[2*i+1]=a[2*i]-(a[2*i]-a[2*i+1])*(cos*cos-sin*sin);
   }
   return a;
 };
 function calibrate(scenario){
   const r=rng(scenario.seed),counts=[],fit=[],pseudo=calibrationTheta(scenario);
   for(let i=0;i<10;i++){
      const s=pseudo[2*i],b=pseudo[2*i+1],leak=1-s,minus=b/2;
      let L=0,M=0;
      for(let j=0;j<Ncal;j++){const u=r();if(u<leak)L++;else if(u<leak+minus)M++;}
      const estS=1-L/Ncal,estB=2*M/Ncal;
      ck(0<=estB&&estB<=estS&&estS<=1,"calibration fit CP");
      fit.push(estS,estB);
      counts.push({group:keys[i%5],history:i>=5?"later":"fresh",shots:Ncal,leak:L,minus:M,plus:Ncal-L-M,calibration_s:s,calibration_b:b,fit_s:estS,fit_b:estB});
   }
   // Auxiliary calibration diagnostics are expectation-level only, separate
   // from the fit. They show what additional probes would be informative.
   const diagnostics={
     coherent_plus_to_z:scenario.kind==="coherent"?Array.from({length:10},(_,i)=>{
        const t=rotations[i%5],c=(1-t*t)/(1+t*t),sn=2*t/(1+t*t);return -2*c*sn*(scenario.theta[2*i]-scenario.theta[2*i+1]);
     }):Array(10).fill(0),
     final_readout_matrix:scenario.kind==="readout"?readout:[[1,0,0],[0,1,0],[0,0,1]],
     late_gamma:scenario.kind==="memory"?lateGamma:memoryGamma,
     late_leakage:scenario.kind==="memory"?lateLeak:memoryLeak
   };
   return {fit,counts,covered:fit.every((v,i)=>Math.abs(v-pseudo[i])<=(i%2?epsB:epsS)),diagnostics};
 }
 // Construct complete physical measurement partitions and signed scores.
 function stages(root,setting){
    const [A,B,C]=root.frames,[prep,first,sc,sa,sb,ord]=Array.from({length:6},(_,i)=>setting>>i&1);
    const firstStage=first?[{P:[A.P[2]],w:-.5,g:-1},{P:[A.P[0],A.P[1]],w:.5,g:1,F:A,ids:[0,1]}]:[{P:[A.P[0]],w:.5,g:-1},{P:[A.P[1],A.P[2]],w:-.5,g:0,F:A,ids:[1,2]}];
    function f(F,k,g){return k?[{P:[F.P[1]],w:0,g:-1},{P:[F.P[0],F.P[2]],w:-1,g,F,ids:[0,2]}]:[{P:[F.P[0]],w:2,g:-1},{P:[F.P[1]],w:0,g:-1},{P:[F.P[2]],w:2,g:-1}];}
    const a=f(A,sa,2),b=f(B,sb,3),c=f(C,sc,4);
    return {x:B.P[prep?2:0],sign:(prep?-1:1)*(ord?-1:1),stages:[firstStage,c,...(ord?[b,a]:[a,b])],C};
 }
 function coeffMap(f,x,h,theta,history){
    if(f.g<0)return {y:U(f.P[0],x),loss:0};
    const i=2*(f.g+(history&&h?5:0)),s=theta[i],b=theta[i+1],co=U(sum(f.P),x),fine=sum(f.P.map(p=>U(p,x)));
    return {y:add(scale(co,s),scale(sub(fine,co),b)),loss:(1-s)*tr(co)};
 }

 function actualMap(f,x,i,scenario){
   if(f.g<0)return {y:U(f.P[0],x),loss:0};
   const k=2*(f.g+(i!==0?5:0));
   const s=scenario.kind==="memory"&&i>=2?1-lateLeak[f.g]:scenario.theta[k];
   const b=scenario.kind==="memory"&&i>=2?s*lateGamma[f.g]:scenario.theta[k+1];
   const co=U(sum(f.P),x),fine=sum(f.P.map(p=>U(p,x)));
   let y=add(scale(co,s),scale(sub(fine,co),b));
   if(scenario.kind==="coherent"){
      const [a,b]=f.ids,R=mm(mm(f.F.basis,G(a,b,rotations[f.g])),T(f.F.basis));
      y=mm(mm(R,y),T(R));
   }
   return {y,loss:(1-s)*tr(co)};
 }
 function exactDist(root,theta,history,retainPaths=false,scenario=null){
    const result=[];let witness=0,variance=0,loss=0,m2sum=0,rangeSq=0,sqRangeSq=0;
    for(let setting=0;setting<64;setting++){
      const s=stages(root,setting),bins=new Map(),joint=[];let leak=0;
      function inc(k,p){ck(p>=-2e-13&&p<=1+2e-13,"branch probability");bins.set(k,(bins.get(k)||0)+Math.max(0,p));}
      function visit(x,w,i,path){
         if(i===4){for(let j=0;j<3;j++){const score=w*(1-j),p=scenario&&scenario.kind==="readout"?s.C.P.reduce((v,P,k)=>v+ip(P,x)*readout[k][j],0):ip(s.C.P[j],x);inc(score,p);if(retainPaths)joint.push({id:path+j,score,p:Math.max(0,p),leak:false});}return;}
         let mass=0;
         for(let j=0;j<s.stages[i].length;j++){
           const f=s.stages[i][j],z=scenario?actualMap(f,x,i,scenario):coeffMap(f,x,i!==0,theta,history);leak+=z.loss;mass+=tr(z.y)+z.loss;
           if(retainPaths&&f.g>=0){ck(z.loss>=-2e-13,"nonnegative leak path");joint.push({id:path+j+"L",score:0,p:Math.max(0,z.loss),leak:true});}
           visit(z.y,w*f.w,i+1,path+j);
         }
         near(mass,tr(x),1e-12,"CP instrument trace with leakage");
      }
      visit(s.x,s.sign,0,"");
      ck(leak>=-1e-13&&leak<=1+1e-13,"leakage mass");
      const ordered=[...bins].sort((a,b)=>a[0]-b[0]).map(([score,p])=>({score,p,leak:false}));
      ordered.push({score:0,p:Math.max(0,leak),leak:true});
      near(ordered.reduce((s,x)=>s+x.p,0),1,2e-12,"full setting mass");
      const m=ordered.reduce((s,x)=>s+x.score*x.p,0),m2=ordered.reduce((s,x)=>s+x.score*x.score*x.p,0);
      const lo=Math.min(...ordered.map(x=>x.score)),hi=Math.max(...ordered.map(x=>x.score)),maxAbs=Math.max(-lo,hi);
      witness+=m;variance+=m2-m*m;m2sum+=m2;loss+=leak;rangeSq+=(hi-lo)**2;sqRangeSq+=maxAbs**4;
      if(retainPaths){
        near(joint.reduce((s,p)=>s+p.p,0),1,2e-12,"joint normalization");
        near(joint.reduce((s,p)=>s+p.score*p.p,0),m,2e-12,"joint score moment");
        near(joint.filter(p=>p.leak).reduce((s,p)=>s+p.p,0),leak,2e-12,"joint leakage");
        ck(new Set(joint.map(p=>p.id)).size===joint.length,"joint path IDs");
      }
      result.push({setting,bins:ordered,mean:m,m2,variance:m2-m*m,leakage:leak,lo,hi,...(retainPaths?{joint}:{})});
    }
    near(rangeSq,1000,0,"score range sum");
    return {witness,variance,m2sum,mean_leakage:loss/64,rangeSq,sqRangeSq,settings:result};
 }
 // Expand the witness as a centered multivariate polynomial in the
 // independent calibration errors. All maps are affine in s,b. There are
 // four successive maps; a repeated parameter yields a higher power.
 function polynomial(root,theta,history){
   const coefficients=new Map();
   for(let setting=0;setting<64;setting++){
     const s=stages(root,setting);
     function rec(x,mon,i){
       if(i===4){const k=mon.slice().sort((a,b)=>a-b).join(","),v=s.sign*ip(s.C.X,x);coefficients.set(k,(coefficients.get(k)||0)+v);return;}
       let c=zero();const d=new Map();
       function acc(k,y){d.set(k,add(d.get(k)||zero(),y));}
       for(const f of s.stages[i]){
         if(!f.w)continue;
         if(f.g<0)c=add(c,scale(U(f.P[0],x),f.w));
         else{
           const k=2*(f.g+(history&&i!==0?5:0)),co=scale(U(sum(f.P),x),f.w),fi=scale(sum(f.P.map(p=>U(p,x))),f.w),dif=sub(fi,co);
           c=add(c,add(scale(co,theta[k]),scale(dif,theta[k+1])));acc(k,co);acc(k+1,dif);
         }
       }
       rec(c,mon,i+1);
       for(const [k,y] of d)rec(y,mon.concat(k),i+1);
     }
     rec(s.x,[],0);
   }
   const terms=[...coefficients].map(([k,v])=>({ids:k===""?[]:k.split(",").map(Number),v}));
   function val(delta){return terms.reduce((a,t)=>a+t.v*t.ids.reduce((s,k)=>s*delta[k],1),0);}
   const center=val(Array(20).fill(0)),radius=terms.filter(t=>t.ids.length).reduce((a,t)=>a+Math.abs(t.v)*t.ids.reduce((s,k)=>s*(k%2?epsB:epsS),1),0)+1e-10;
   return {center,radius,val,terms:terms.length,degree:Math.max(...terms.map(t=>t.ids.length))};
 }

 // Independent calibration design: every registered setting remains live.
 // Integer even counts support disjoint shot pairs for variance estimation.
 function allocate(weights,total,min=MIN){
    ck(total%2===0&&min%2===0&&total>=64*min,"allocation budget");
    const n=weights.length;ck(n===64&&weights.every(w=>Number.isFinite(w)&&w>0),"allocation weights");
    const units=total/2,minUnits=min/2;
    let remaining=units-n*minUnits,active=Array.from({length:n},(_,i)=>i),counts=Array(n).fill(0);
    // Constrained Neyman water filling: solve max(min,lambda*w).
    let mass=weights.reduce((a,b)=>a+b,0),left=units;
    while(true){
      const low=active.filter(i=>left*weights[i]/mass<minUnits);
      if(!low.length)break;
      for(const i of low){counts[i]=minUnits;left-=minUnits;mass-=weights[i];}
      active=active.filter(i=>!low.includes(i));ck(active.length>0,"active allocation");
    }
    const ideals=active.map(i=>({i,x:left*weights[i]/mass}));
    for(const {i,x} of ideals)counts[i]=Math.floor(x);
    remaining=units-counts.reduce((a,b)=>a+b,0);
    ideals.sort((a,b)=>(b.x-Math.floor(b.x))-(a.x-Math.floor(a.x))||a.i-b.i);
    ck(remaining>=0&&remaining<=ideals.length,"rounding budget");
    for(let k=0;k<remaining;k++)counts[ideals[k].i]++;
    const out=counts.map(n=>2*n);ck(out.every(n=>n>=min&&n%2===0)&&out.reduce((a,b)=>a+b,0)===total,"exact allocation");
    return out;
 }
 function design(fit,budget,kind,min=MIN){
   const weights=fit.settings.map(s=>kind==="uniform"?1:kind==="neyman"?Math.sqrt(Math.max(s.variance,1e-12)):Math.sqrt(Math.max(s.variance,0)+.02*(s.hi-s.lo)**2));
   return allocate(weights,budget,min);
 }
 function proxy(dist,ns,a){
    let v=0,h=0,b=0;
    for(let i=0;i<64;i++){
       const s=dist.settings[i],n=ns[i],R=s.hi-s.lo;
       v+=s.variance/n;
       h+=(R*R/(2*n))**2/(n/2);
       b=Math.max(b,R/n);
    }
    const error=Math.sqrt(h*Math.log(1/a)/2),log=Math.log(2/a);
    // At the EXPECTED value of the independent-pair variance estimate.
    // Not a confidence statement until that estimate is observed.
    return {variance:v,variance_upper_at_expectation:v+error,expected_radius:Math.sqrt(2*(v+error)*log)+2*b*log/3,max_weighted_range:b};
 }
 function sample(dist,ns,seed,a){
   const r=rng(seed),records=[];let estimate=0,varHat=0,h=0,b=0;
   for(let i=0;i<64;i++){
      const s=dist.settings[i],n=ns[i],R=s.hi-s.lo,vals=s.bins.map(x=>x.score);
      const cdf=[];let accum=0;for(const v of s.bins){accum+=v.p;cdf.push(accum);}near(accum,1,2e-12,"sample mass");cdf[cdf.length-1]=1;
      const hist=Array(vals.length).fill(0),pairs=Array(vals.length*vals.length).fill(0);
      function draw(){const u=r();let lo=0,hi=cdf.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(u<cdf[mid])hi=mid;else lo=mid+1;}return lo;}
      let d2=0;
      for(let j=0;j<n/2;j++){const x=draw(),y=draw();hist[x]++;hist[y]++;pairs[x*vals.length+y]++;d2+=(vals[x]-vals[y])**2/2;}
      ck(hist.reduce((a,b)=>a+b,0)===n&&pairs.reduce((a,b)=>a+b,0)===n/2,"pair and sample mass");
      const m=hist.reduce((v,c,i)=>v+c*vals[i],0)/n,v=d2/(n/2);
      estimate+=m;varHat+=v/n;
      h+=(R*R/(2*n))**2/(n/2);b=Math.max(b,R/n);
      records.push({setting:i,shots:n,labels:s.bins.map(({score,leak})=>({score,leak})),counts:hist,ordered_pair_counts:pairs,mean:m,pair_variance:v});
   }
   const error=Math.sqrt(h*Math.log(1/a)/2),upper=varHat+error,log=Math.log(2/a);
   const radius=Math.sqrt(2*upper*log)+2*b*log/3;
   return {estimate,varHat,varUpper:upper,radius,records,oracle_covered:Math.abs(estimate-dist.witness)<=radius};
 }
 function jointTV(a,b){
    let tot=0,worst=0;for(let i=0;i<64;i++){
       const x=a.settings[i].joint,y=b.settings[i].joint;ck(x.length===y.length,"joint arity");let v=0;
       for(let j=0;j<x.length;j++){ck(x[j].id===y[j].id&&x[j].score===y[j].score,"joint support");v+=Math.abs(x[j].p-y[j].p)/2;}
       tot+=v;worst=Math.max(worst,v);
    }return {mean:tot/64,max:worst};
 }
 // Calibration and allocation development use separate frames; do not
 // tune the .02 regularizer or floors on the held-out results.
 const a=alphaTest/(2*scenarios.length*holdout.length*2);
 const calRows=[],rows=[],raw=[],development=[];
 for(const scenario of scenarios){
    const cal=calibrate(scenario);calRows.push({scenario:scenario.name,...cal});
    for(const root of devRoots.map(makeRoot)){
       const pred=exactDist(root,cal.fit,true),actual=exactDist(root,scenario.theta,true,false,scenario);
       for(const kind of ["uniform","neyman","robust"]){
          const ns=design(pred,BUDGET,kind);
          development.push({scenario:scenario.name,root:root.root,design:kind,predicted_variance:proxy(pred,ns,a).variance,oracle_variance:proxy(actual,ns,a).variance,expected_radius:proxy(actual,ns,a).expected_radius});
       }
    }
    for(const root of holdout){
       const pred=exactDist(root,cal.fit,true,true),poly=polynomial(root,cal.fit,true);
       near(poly.center,pred.witness,2e-12,"calibrated polynomial");
       // Allocate from predictions only, before exposing actual distributions.
       const plans=Object.fromEntries(["uniform","neyman","robust"].map(k=>[k,design(pred,BUDGET,k)]));
       const projectedPlans={};
       for(const k of Object.keys(plans))projectedPlans[k]=proxy(pred,plans[k],a);
       const actual=exactDist(root,scenario.theta,true,true,scenario),tv=jointTV(actual,pred);
       const result={scenario:scenario.name,root:root.root,params:root.params,model_witness:pred.witness,oracle_witness:actual.witness,
          oracle_residual:actual.witness-pred.witness,calibration_radius:poly.radius,mean_joint_tv:tv.mean,max_joint_tv:tv.max,
          designs:{}};
       for(const [i,k] of ["uniform","neyman","robust"].entries()){
          const ns=plans[k],p=proxy(actual,ns,a);
          const plan={allocations:ns,min_shots:Math.min(...ns),max_shots:Math.max(...ns),predicted_variance:projectedPlans[k].variance,oracle_variance:p.variance,oracle_radius_at_expected_pair_variance:p.expected_radius,projected_halfwidth:p.expected_radius+poly.radius};
          // Only uniform and the preregistered robust allocation get actual
          // draws. Neyman is an expectation-only allocation comparison.
          if(k!=="neyman"){
             const obs=sample(actual,ns,(scenario.seed^root.root^((i+1)*0x1f123bb5))>>>0,a);
             const center=obs.estimate-pred.witness,w=obs.radius+poly.radius;
             Object.assign(plan,{observed_witness:obs.estimate,paired_variance_estimate:obs.varHat,paired_variance_upper:obs.varUpper,shot_radius:obs.radius,oracle_covered:obs.oracle_covered,residual_interval:[center-w,center+w],zero_excluded:Math.abs(center)>w,precision_pass:w<=target/2,halfwidth:w});
             raw.push({scenario:scenario.name,root:root.root,design:k,settings:obs.records});
          }
          result.designs[k]=plan;
       }
       // Determine prospective budget required for half-target precision,
       // from calibrated expectation (not the observed outcome).
       for(const k of ["uniform","robust"]){
          let lo=MIN*64/2,hi=67108864/2;
          if(proxy(pred,design(pred,2*hi,k),a).expected_radius+poly.radius>target/2){result.designs[k].model_required_budget=null;continue;}
          while(lo<hi){let mid=Math.floor((lo+hi)/2);if(proxy(pred,design(pred,2*mid,k),a).expected_radius+poly.radius<=target/2)hi=mid;else lo=mid+1;}
          result.designs[k].model_required_budget=2*lo;
       }
       rows.push(result);
    }
 }
 const summary=scenarios.map(s=>{
    const g=rows.filter(r=>r.scenario===s.name);
    return {scenario:s.name,arms:g.length,mean_abs_residual:g.reduce((v,r)=>v+Math.abs(r.oracle_residual),0)/g.length,
       mean_joint_tv:g.reduce((v,r)=>v+r.mean_joint_tv,0)/g.length,
       mean_oracle_variance_ratios:{neyman:g.reduce((v,r)=>v+r.designs.neyman.oracle_variance/r.designs.uniform.oracle_variance,0)/g.length,robust:g.reduce((v,r)=>v+r.designs.robust.oracle_variance/r.designs.uniform.oracle_variance,0)/g.length},
       mean_observed_halfwidth:{uniform:g.reduce((v,r)=>v+r.designs.uniform.halfwidth,0)/g.length,robust:g.reduce((v,r)=>v+r.designs.robust.halfwidth,0)/g.length},
       precision_passes:{uniform:g.filter(r=>r.designs.uniform.precision_pass).length,robust:g.filter(r=>r.designs.robust.precision_pass).length},
       zero_exclusions:{uniform:g.filter(r=>r.designs.uniform.zero_excluded).length,robust:g.filter(r=>r.designs.robust.zero_excluded).length}};
 });
 return {report:{schema:"hybrid-notebook-oct03/v1",source_oct02:"ac3de8bf5c89b6450cb04f4496c05a69a9579627",checks,max_error:maxErr,
    design:{dev_roots:devRoots,holdout_roots:roots,settings:64,budget_per_sampled_arm:BUDGET,min_per_setting:MIN,calibration_cells:40,calibration_shots_per_cell:Ncal,calibration_shots:40*Ncal,measurement_shots:raw.length*BUDGET,alpha_cal:alphaCal,alpha_test:alphaTest,per_event_alpha:a,eps_s:epsS,eps_b:epsB,robust_weight_rule:"sqrt(predicted variance + .02 * score range^2)",half_target:target/2,rotations,lateGamma,lateLeak,readout},
    calibration_covered:calRows.every(c=>c.covered),development,summary,rows,
    scope:"Synthetic CP qutrit instrument models. Independent calibration and frozen shot counts. Pair-variance Hoeffding and Bernstein intervals assume independent draws; numeric polynomial radius is not directed-rounded. No hardware or universal instrument exclusion."},calibration:calRows,raw};
}

const r=oct03();if(process.argv[2]){mkdirSync(process.argv[2],{recursive:true});writeFileSync(process.argv[2]+"/calibration.json",JSON.stringify(r.calibration,null,2)+"\n");for(const sc of r.report.summary)writeFileSync(process.argv[2]+"/paired_counts_"+sc.scenario+".json",JSON.stringify(r.raw.filter(x=>x.scenario===sc.scenario))+"\n");}console.log(JSON.stringify(r.report,null,2));
