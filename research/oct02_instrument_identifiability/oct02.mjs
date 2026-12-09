import {writeFileSync,mkdirSync} from "node:fs";
function oct02(){
 const alphaCal=.025,alphaTest=.025,Ncal=262144,N=262144,roots=[0x0c720201,0x0c720202,0x0c720203,0x0c720204],target=1408/15625;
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
   return {P,X:sub(P[0],P[2]),ts};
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
 const scenarios=[{name:"stationary",theta:truth(false),calSeed:0x0c72ca01,shotSeed:0x0c725001},{name:"history_stress",theta:truth(true),calSeed:0x0c72ca02,shotSeed:0x0c725002}];
 const epsS=Math.sqrt(Math.log(2*40/alphaCal)/(2*Ncal)),epsB=2*epsS;
 function calibrate(scenario){
   const r=rng(scenario.calSeed),counts=[],fit=[];
   for(let i=0;i<10;i++){
      const s=scenario.theta[2*i],b=scenario.theta[2*i+1],leak=1-s,minus=b/2;
      let L=0,M=0;
      for(let j=0;j<Ncal;j++){const u=r();if(u<leak)L++;else if(u<leak+minus)M++;}
      const estS=1-L/Ncal,estB=2*M/Ncal;
      ck(0<=estB&&estB<=estS&&estS<=1,"calibration fit CP");
      fit.push(estS,estB);
      counts.push({group:keys[i%5],history:i>=5?"later":"fresh",shots:Ncal,leak:L,minus:M,plus:Ncal-L-M,truth_s:s,truth_b:b,fit_s:estS,fit_b:estB,fit_gamma:estB/estS});
   }
   return {fit,counts,covered:fit.every((v,i)=>Math.abs(v-scenario.theta[i])<=(i%2?epsB:epsS))};
 }
 // Construct complete physical measurement partitions and signed scores.
 function stages(root,setting){
    const [A,B,C]=root.frames,[prep,first,sc,sa,sb,ord]=Array.from({length:6},(_,i)=>setting>>i&1);
    const firstStage=first?[{P:[A.P[2]],w:-.5,g:-1},{P:[A.P[0],A.P[1]],w:.5,g:1}]:[{P:[A.P[0]],w:.5,g:-1},{P:[A.P[1],A.P[2]],w:-.5,g:0}];
    function f(F,k,g){return k?[{P:[F.P[1]],w:0,g:-1},{P:[F.P[0],F.P[2]],w:-1,g}]:[{P:[F.P[0]],w:2,g:-1},{P:[F.P[1]],w:0,g:-1},{P:[F.P[2]],w:2,g:-1}];}
    const a=f(A,sa,2),b=f(B,sb,3),c=f(C,sc,4);
    return {x:B.P[prep?2:0],sign:(prep?-1:1)*(ord?-1:1),stages:[firstStage,c,...(ord?[b,a]:[a,b])],C};
 }
 function coeffMap(f,x,h,theta,history){
    if(f.g<0)return {y:U(f.P[0],x),loss:0};
    const i=2*(f.g+(history&&h?5:0)),s=theta[i],b=theta[i+1],co=U(sum(f.P),x),fine=sum(f.P.map(p=>U(p,x)));
    return {y:add(scale(co,s),scale(sub(fine,co),b)),loss:(1-s)*tr(co)};
 }
 function exactDist(root,theta,history,retainPaths=false){
    const result=[];let witness=0,variance=0,loss=0,m2sum=0,rangeSq=0,sqRangeSq=0;
    for(let setting=0;setting<64;setting++){
      const s=stages(root,setting),bins=new Map(),joint=[];let leak=0;
      function inc(k,p){ck(p>=-2e-13&&p<=1+2e-13,"branch probability");bins.set(k,(bins.get(k)||0)+Math.max(0,p));}
      function visit(x,w,i,path){
         if(i===4){for(let j=0;j<3;j++){const score=w*(1-j),p=ip(s.C.P[j],x);inc(score,p);if(retainPaths)joint.push({id:path+j,score,p:Math.max(0,p),leak:false});}return;}
         let mass=0;
         for(let j=0;j<s.stages[i].length;j++){
           const f=s.stages[i][j],z=coeffMap(f,x,i!==0,theta,history);leak+=z.loss;mass+=tr(z.y)+z.loss;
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
 function tv(a,b){return a.settings.map((s,i)=>{const x=b.settings[i];ck(s.bins.length===x.bins.length,"common score support");return s.bins.reduce((v,p,j)=>{ck(p.score===x.bins[j].score&&p.leak===x.bins[j].leak,"score support");return v+Math.abs(p.p-x.bins[j].p);},0)/2;});}
 // Direct categorical draws, not a normal approximation. Score histograms
 // and leakage count retained. xorshift is a reproducible synthetic RNG,
 // not a physical random source.
 function shots(dist,seed){
    const r=rng(seed),records=[];let mean=0,m2=0,loss=0,maxRange=0;
    for(const s of dist.settings){
       const cumulative=[];let m=0;for(const b of s.bins){m+=b.p;cumulative.push(m);}
       near(m,1,2e-12,"sample mass");cumulative[cumulative.length-1]=1;
       const counts=Array(cumulative.length).fill(0);
       for(let j=0;j<N;j++){const u=r();let lo=0,hi=cumulative.length-1;while(lo<hi){let mid=(lo+hi)>>1;if(u<cumulative[mid])hi=mid;else lo=mid+1;}counts[lo]++;}
       ck(counts.reduce((s,x)=>s+x,0)===N,"shot conservation");
       const hist=s.bins.map((b,i)=>({score:b.score,leak:b.leak,count:counts[i]}));
       const first=hist.reduce((s,b)=>s+b.score*b.count,0)/N,second=hist.reduce((s,b)=>s+b.score*b.score*b.count,0)/N;
       mean+=first;m2+=second;loss+=hist.filter(b=>b.leak).reduce((s,b)=>s+b.count,0);maxRange=Math.max(maxRange,s.hi-s.lo);
       records.push({setting:s.setting,shots:N,counts:hist,mean:first,second_moment:second});
    }
    // Union over eight held-out arms. Upper confidence bound for sum of
    // E[score^2] using independent bounded second-moment samples, then
    // Bernstein for the signed stratified sum. Valid with ideal iid draws.
    const a=alphaTest/(2*scenarios.length*holdout.length);
    const vUpper=m2+Math.sqrt(dist.sqRangeSq*Math.log(1/a)/(2*N));
    const log=Math.log(2/a),radius=Math.sqrt(2*vUpper*log/N)+2*maxRange*log/(3*N);
    return {mean,m2,mean_leakage:loss/(64*N),vUpper,radius,covered:Math.abs(mean-dist.witness)<=radius,records};
 }
 // Direct reference at perfect instruments.
 const devIdeal=exactDist(dev,Array.from({length:10},()=>[1,0]).flat(),true);
 near(devIdeal.witness,0,1e-12,"OCT01 ideal");
 near(devIdeal.variance,91.57132213064676,1e-10,"OCT01 variance");
 const devNoise=exactDist(dev,Array.from({length:10},()=>[1,.1]).flat(),true);
 near(devNoise.witness,.023841119754864127,1e-12,"OCT01 noisy");
 const modelRows=[],raw=[],calibration=[],jointRaw=[],jointIndex=[];
 const NJoint=4096;
 function jointTV(actual,fit){
   return actual.settings.map((s,i)=>{
     const p=fit.settings[i].joint;
     ck(s.joint.length===p.length,"joint support length");
     return s.joint.reduce((v,x,j)=>{ck(x.id===p[j].id&&x.leak===p[j].leak&&x.score===p[j].score,"joint support parity");return v+Math.abs(x.p-p[j].p);},0)/2;
   });
 }
 function jointShots(actual,seed){
   const r=rng(seed),settings=[];let empiricalTV=0,paths=0,leak=0,mean=0;
   for(const s of actual.settings){
     const cdf=[];let acc=0;
     for(const p of s.joint){acc+=p.p;cdf.push(acc);}
     near(acc,1,2e-12,"joint sample mass");cdf[cdf.length-1]=1;
     const counts=Array(cdf.length).fill(0);
     for(let n=0;n<NJoint;n++){
       const u=r();let lo=0,hi=cdf.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(u<cdf[mid])hi=mid;else lo=mid+1;}counts[lo]++;
     }
     ck(counts.reduce((s,x)=>s+x,0)===NJoint,"joint shot conservation");
     const idx=s.joint.map(({id,score,leak})=>({id,score,leak}));
     if(jointIndex.length<=s.setting)jointIndex.push({setting:s.setting,paths:idx});
     else ck(JSON.stringify(jointIndex[s.setting].paths)===JSON.stringify(idx),"common joint path index");
     paths+=counts.length;
     empiricalTV+=s.joint.reduce((v,p,i)=>v+Math.abs(p.p-counts[i]/NJoint),0)/2;
     mean+=s.joint.reduce((v,p,i)=>v+p.score*counts[i]/NJoint,0);
     leak+=s.joint.reduce((v,p,i)=>v+(p.leak?counts[i]:0),0);
     settings.push({setting:s.setting,shots:NJoint,counts});
   }
   return {settings,paths,empirical_mean_tv:empiricalTV/64,observed_witness:mean,observed_leakage:leak/(64*NJoint)};
 }
 for(const scenario of scenarios){
    const cal=calibrate(scenario);calibration.push({scenario:scenario.name,covered:cal.covered,counts:cal.counts});
    for(let j=0;j<holdout.length;j++){
       const root=holdout[j],actual=exactDist(root,scenario.theta,true,true);
       const observed=shots(actual,(scenario.shotSeed^(root.root*2654435761))>>>0);
       const joint=jointShots(actual,(scenario.shotSeed^root.root^0x07c40001)>>>0);
       jointRaw.push({scenario:scenario.name,root:root.root,settings:joint.settings});
       const predictions={};
       for(const [name,hist] of [["fresh_only",false],["history_calibrated",true]]){
          const fit=exactDist(root,cal.fit,hist,true),poly=polynomial(root,cal.fit,hist);
          near(poly.center,fit.witness,2e-12,"centered polynomial");
          const delta=scenario.theta.map((v,i)=>v-cal.fit[i]),truthPred=poly.val(delta),independent=exactDist(root,scenario.theta,hist).witness;
          near(truthPred,independent,2e-12,"polynomial truth");
          const rand=rng((0x0c72fe01^root.root^(hist?0x10000000:0))>>>0);
          // Check polynomial on independent points in the local box; no
          // physical validity needed for the algebraic expansion.
          for(let z=0;z<8;z++){const d=cal.fit.map((_,i)=>(2*rand()-1)*(i%2?epsB:epsS));const pred=poly.val(d);
            ck(Math.abs(pred-poly.center)<=poly.radius,"local polynomial bound");
          }
          const d=tv(actual,fit),jd=jointTV(actual,fit);
          const residual=actual.witness-fit.witness,shotResidual=observed.mean-fit.witness;
          const combined=poly.radius+observed.radius;
          predictions[name]={predicted:fit.witness,predicted_leakage:fit.mean_leakage,
             truth_family_prediction:independent,calibration_radius:poly.radius,polynomial_terms:poly.terms,degree:poly.degree,
             expectation_residual:residual,observed_residual:shotResidual,
             residual_interval:[shotResidual-combined,shotResidual+combined],excludes_zero:Math.abs(shotResidual)>combined,
             expected_inside_calibration:Math.abs(residual)<=poly.radius,
             mean_score_distribution_tv:d.reduce((s,x)=>s+x,0)/64,max_score_distribution_tv:Math.max(...d),
             mean_joint_distribution_tv:jd.reduce((s,x)=>s+x,0)/64,max_joint_distribution_tv:Math.max(...jd)};
       }
       modelRows.push({scenario:scenario.name,root:root.root,params:root.params,oracle_witness:actual.witness,
           oracle_variance:actual.variance,oracle_leakage:actual.mean_leakage,
           observed_witness:observed.mean,observed_leakage:observed.mean_leakage,shot_radius:observed.radius,
           shot_interval_covers_oracle:observed.covered,second_moment_upper:observed.vUpper,
           joint_path_sample:{paths:joint.paths,shots_per_setting:NJoint,empirical_mean_tv:joint.empirical_mean_tv,observed_witness:joint.observed_witness,observed_leakage:joint.observed_leakage},predictions});
       raw.push({scenario:scenario.name,root:root.root,settings:observed.records});
    }
 }
 const summary=[];
 for(const {name} of scenarios)for(const model of ["fresh_only","history_calibrated"]){
   const rs=modelRows.filter(r=>r.scenario===name).map(r=>r.predictions[model]),mae=rs.reduce((s,x)=>s+Math.abs(x.expectation_residual),0)/rs.length;
   summary.push({scenario:name,model,holdouts:rs.length,mae,max_abs_residual:Math.max(...rs.map(x=>Math.abs(x.expectation_residual))),max_calibration_radius:Math.max(...rs.map(x=>x.calibration_radius)),expected_coverage:rs.filter(x=>x.expected_inside_calibration).length,zero_exclusions:rs.filter(x=>x.excludes_zero).length,mean_joint_tv:rs.reduce((s,x)=>s+x.mean_joint_distribution_tv,0)/rs.length,max_joint_tv:Math.max(...rs.map(x=>x.max_joint_distribution_tv))});
 }
 const report={schema:"hybrid-notebook-oct02/v1",checks,max_error:maxErr,source_oct01:"605da42bec1416580531fda4d39465488299040e",registered:{roots,settings:64,calibration_shots_per_cell:Ncal,shots_per_setting:N,calibration_cells:20,holdout_arms:8,calibration_shots:20*Ncal,holdout_shots:8*64*N,joint_shots:8*64*NJoint,joint_shots_per_setting:NJoint,alpha_calibration:alphaCal,alpha_test:alphaTest,eps_s:epsS,eps_b:epsB,target_witness:target},development:{ideal_witness:devIdeal.witness,ideal_variance:devIdeal.variance,noisy_witness:devNoise.witness},calibration_covered:calibration.every(c=>c.covered),summary,rows:modelRows,scope:"Synthetic real qutrit CP instruments with flagged absorbing leakage, ideal calibration and readout, fresh/later context. Numeric centered polynomial bounds (not directed-rounded). Conditional finite-sample concentration for independent draws; reproducible PRNG simulation only. No physical octonionic access or general quantum-instrument exclusion."};
 return {report,calibration,raw,joint:{index:jointIndex,arms:jointRaw}};
}
const r=oct02();if(process.argv[2]){mkdirSync(process.argv[2],{recursive:true});writeFileSync(process.argv[2]+"/calibration.json",JSON.stringify(r.calibration,null,2)+"\n");writeFileSync(process.argv[2]+"/shots.json",JSON.stringify(r.raw)+"\n");writeFileSync(process.argv[2]+"/joint_shots.json",JSON.stringify(r.joint)+"\n");}console.log(JSON.stringify(r.report,null,2));
