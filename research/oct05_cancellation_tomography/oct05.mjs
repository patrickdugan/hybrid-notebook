// OCT-05: conditional on the OCT-04 count-derived calibration box.
export function quadraticCertifier(L) {
  const dv=new DataView(new ArrayBuffer(8));
  let rounded=0;
  function up(x) {
    if(!Number.isFinite(x)) throw Error("nonfinite interval");
    rounded++;
    if(x===0) return Number.MIN_VALUE;
    dv.setFloat64(0,x,false);
    const b=dv.getBigUint64(0,false);
    dv.setBigUint64(0,x>0?b+1n:b-1n,false);
    const y=dv.getFloat64(0,false);
    if(!Number.isFinite(y)) throw Error("interval overflow");
    return y;
  }
  const dn=x=>-up(-x), z=[0,0], iv=x=>[x,x], zero=a=>a[0]===0&&a[1]===0;
  const ia=(a,b)=>zero(a)?b:zero(b)?a:[dn(a[0]+b[0]),up(a[1]+b[1])];
  const neg=a=>[-a[1],-a[0]];
  function im(a,b) {
    if(zero(a)||zero(b))return z;
    const p=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];
    return [dn(Math.min(...p)),up(Math.max(...p))];
  }
  const div=(a,b)=>{if(!(b[0]>0))throw Error("positive divisor");return im(a,[dn(1/b[1]),up(1/b[0])]);};
  const abs=a=>Math.max(Math.abs(a[0]),Math.abs(a[1]));
  const zv=n=>Array(n).fill(z), zm=(m,n)=>Array.from({length:m},()=>zv(n));
  const va=(a,b)=>a.map((x,i)=>ia(x,b[i])), vs=(a,b)=>a.map(x=>im(x,b));
  const dot=(a,b)=>a.reduce((s,x,i)=>ia(s,im(x,b[i])),z);
  const mv=(A,x)=>A.map(r=>dot(r,x)), mm=(A,B)=>A.map(r=>L.trans(B).map(c=>dot(r,c)));
  const ma=(A,B)=>A.map((r,i)=>va(r,B[i])), ms=(A,c)=>A.map(r=>vs(r,c));
  const ua=(a,b)=>a===0?b:b===0?a:up(a+b), um=(a,b)=>a===0||b===0?0:up(a*b);
  const plus=(a,b)=>a.map((x,i)=>ua(x,b[i])), udot=(a,b)=>a.reduce((s,x,i)=>ua(s,um(x,b[i])),0), uv=(A,x)=>A.map(r=>udot(r,x));
  const geo=L.geometry({v:iv,plus:ia,mul:im,div,neg});
  const n=L.K*16+9, rad=id=>id<L.K*16?L.er[(id%16)>>2][id%4]:L.rr;
  function certify(R,cal,old) {
    const start=rounded, fit=L.fitRat(L.ratios(cal.data,cal.read),(a,b)=>div(iv(a),iv(b)));
    const coefficients=new Map(),grad=zv(n);
    let local2=0,tail=0,center=z,terms=0;
    for(let k=0;k<64;k++){
      const S=geo.settings(R.params,k),M=[],D=[],ds=[];
      for(const stage of S.stages){
        let A=zm(9,9),B=L.mat(9,9),diff=[];
        for(const f of stage){
          if(!f.w)continue;
          if(f.g<0){A=ma(A,ms(f.M,iv(f.w)));continue;}
          A=ma(A,ms(mm(mm(f.F,fit.maps[f.g]),f.E),iv(f.w)));
          for(let i=0;i<4;i++)for(let j=0;j<4;j++){
            const id=f.g*16+4*i+j,col=f.F.map(r=>im(iv(f.w),r[i])),row=f.E[j];
            diff.push({id,col,row});
            for(let u=0;u<9;u++)for(let v=0;v<9;v++)B[u][v]=ua(B[u][v],um(rad(id),um(abs(col[u]),abs(row[v]))));
          }
        }
        M.push(A);D.push(B);ds.push(diff);
      }
      let r=zv(9),dr=L.vec(9);
      const rd=[];
      for(let j=0;j<3;j++){
        r=va(r,vs(S.read[j],ia(fit.read[j][0],neg(fit.read[j][2]))));
        rd.push({id:L.K*16+3*j,row:S.read[j]},{id:L.K*16+3*j+2,row:vs(S.read[j],iv(-1))});
        for(let i=0;i<9;i++)dr[i]=ua(dr[i],um(2*L.rr,abs(S.read[j][i])));
      }
      const fwd=[vs(S.prep,iv(S.sign))],back=Array(5);
      for(let i=0;i<4;i++)fwd.push(mv(M[i],fwd[i]));
      back[4]=r;
      for(let i=3;i>=0;i--)back[i]=mv(L.trans(M[i]),back[i+1]);
      center=ia(center,dot(r,fwd[4]));
      for(let i=0;i<4;i++)for(const d of ds[i])grad[d.id]=ia(grad[d.id],im(dot(back[i+1],d.col),dot(d.row,fwd[i])));
      for(const d of rd)grad[d.id]=ia(grad[d.id],dot(d.row,fwd[4]));
      function addPair(a,b,c){
        if(a===b)throw Error("repeated coordinate within setting");
        const key=Math.min(a,b)*n+Math.max(a,b);
        coefficients.set(key,ia(coefficients.get(key)||z,c));
        local2=ua(local2,um(um(rad(a),rad(b)),abs(c)));terms++;
      }
      for(let i=0;i<4;i++)for(const a of ds[i]){
        const left=dot(a.row,fwd[i]);
        let mid=vs(a.col,left);
        for(let j=i+1;j<4;j++){
          for(const b of ds[j])addPair(a.id,b.id,im(dot(back[j+1],b.col),dot(b.row,mid)));
          mid=mv(M[j],mid);
        }
        for(const b of rd)addPair(a.id,b.id,dot(b.row,mid));
      }
      // P,Q,H bound exactly degree one, exactly degree two, and all degrees >=3.
      let P=L.vec(9),Q=L.vec(9),H=L.vec(9);
      for(let i=0;i<4;i++){
        const A=M[i].map(r=>r.map(abs)),B=D[i];
        const h=plus(uv(A,H),uv(B,plus(Q,H)));
        const q=plus(uv(A,Q),uv(B,P));
        P=plus(uv(A,P),uv(B,fwd[i].map(abs)));Q=q;H=h;
      }
      tail=ua(tail,ua(udot(r.map(abs),H),udot(dr,plus(Q,H))));
    }
    let first=0,second=0;
    for(let i=0;i<n;i++)first=ua(first,um(rad(i),abs(grad[i])));
    for(const [key,c] of coefficients)second=ua(second,um(um(rad(Math.floor(key/n)),rad(key%n)),abs(c)));
    const centerRound=up(Math.max(Math.abs(old.expanded.prediction-center[0]),Math.abs(old.expanded.prediction-center[1])));
    const raw=ua(ua(ua(first,second),tail),centerRound);
    // The old independently valid certificate is an optional safe fallback.
    const radius=Math.min(raw,old.calibration_certificate.radius);
    if(!(second<=local2+1e-12&&Math.abs(first-old.calibration_certificate.first_order)<1e-9))throw Error("coefficient audit");
    return {center_interval:center,center_rounding:centerRound,first_order:first,quadratic:second,uncancelled_quadratic:local2,degree_ge_3:tail,raw_radius:raw,radius,old_radius:old.calibration_certificate.radius,quadratic_pairs:coefficients.size,setting_pair_terms:terms,rounded_operations:rounded-start};
  }
  return {certify};
}

const add=(a,b)=>a.map((x,i)=>x+b[i]),sc=(a,b)=>a.map(x=>x*b);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),mv=(A,x)=>A.map(r=>dot(r,x));
const mm=(A,B)=>A.map(r=>B[0].map((_,i)=>dot(r,B.map(x=>x[i]))));
function rng(seed){let x=seed>>>0;if(!x)throw Error("zero seed");return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function assert(v,m){if(!v)throw Error(m);}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
function modelWitness(L,params,model){
  const geo=L.geometry(L.ar);let total=0;
  for(let k=0;k<64;k++){
    const S=geo.settings(params,k);let x=sc(S.prep,S.sign);
    for(const stage of S.stages){
      let y=Array(9).fill(0);
      for(const f of stage){if(!f.w)continue;y=add(y,sc(f.g<0?mv(f.M,x):mv(f.F,mv(model.maps[f.g],mv(f.E,x))),f.w));}
      x=y;
    }
    for(let j=0;j<3;j++)total+=dot(S.read[j],x)*(model.read[j][0]-model.read[j][2]);
  }
  return total;
}
function boxTests(L,R,cal,cert,center,seed){
  const r=rng(seed);let max=0;
  for(let k=0;k<12;k++){
    const perturb=()=>k<6?(r()<.5?-1:1):2*r()-1;
    const model={maps:cal.fit.maps.map(M=>M.map((row,i)=>row.map((x,j)=>x+perturb()*L.er[i][j]))),read:cal.fit.read.map(row=>row.map(x=>x+perturb()*L.rr))};
    const d=Math.abs(modelWitness(L,R.params,model)-center);
    assert(d<=cert.radius,"floating box probe escaped");
    max=Math.max(max,d);
  }
  return max;
}
function conditionedTruth(S,g){
  const T=S.maps[g];if(!S.hidden)return T;
  const t=g%2?.18:-.16,c=(1-t*t)/(1+t*t),s=2*t/(1+t*t);
  return mm([[1,0,0,0],[0,c,0,s],[0,0,1,0],[0,-s,0,c]],T);
}
function conditionalCalibration(L,S,cal,seed){
  const r=rng(seed),data=[];
  for(let g=3;g<7;g++)for(let i=1;i<4;i++)for(const sign of [1,-1])for(let j=1;j<4;j++){
    const input=[1,0,0,0];input[i]=sign;
    const w=mv(conditionedTruth(S,g),input),p=(w[0]+w[j])/2,q=w[0];
    assert(p>=0&&q>=p&&q<=1,"conditional probabilities");
    const counts=[0,0,0];
    for(let n=0;n<L.N;n++){const u=r();counts[u<p?0:u<q?1:2]++;}
    data.push({g,input:i,sign,measure:j,counts});
  }
  const ratios=L.ratios([...cal.data.filter(x=>x.g<3),...data],cal.read);
  const fit=L.fitRat(ratios,(a,b)=>a/b);
  return {seed,data,ratios,fit};
}
// Independent path traversal with an explicit observable prior-face flag.
function historyDist(R,base,context){
  let witness=0,min=1;
  const settings=R.settings.map(S=>{
    const joint=[];
    function visit(x,w,i,path,prior){
      if(i===4){
        const p=S.read.map(r=>dot(r,x));
        for(let j=0;j<3;j++)joint.push({id:path+j,p:p.reduce((z,v,l)=>z+v*base.read[l][j],0),score:w*(1-j)});
        return;
      }
      for(let j=0;j<S.stages[i].length;j++){
        const f=S.stages[i][j];let y;
        if(f.g<0)y=mv(f.M,x);
        else{
          const v=mv(f.E,x),T=prior&&f.g>=3?context[f.g]:base.maps[f.g],u=mv(T,v);
          y=mv(f.F,u);joint.push({id:path+j+"L",p:v[0]-u[0],score:0});
        }
        visit(y,w*f.w,i+1,path+j,prior||f.g>=0);
      }
    }
    visit(S.prep,S.sign,0,"",false);
    assert(Math.abs(joint.reduce((s,x)=>s+x.p,0)-1)<1e-10,"path normalization");
    for(const x of joint){min=Math.min(min,x.p);witness+=x.p*x.score;}
    return {joint};
  });
  return {witness,settings,min};
}
function freshRoots(L){
  const geo=L.geometry(L.ar);
  return [0x0c750501,0x0c750502,0x0c750503,0x0c750504].map(seed=>{
    const r=rng(seed),params=Array.from({length:3},()=>Array.from({length:3},()=> (r()*19|0)-9));
    return {seed,params,settings:Array.from({length:64},(_,k)=>geo.settings(params,k))};
  });
}
function scaledSampling(row,alpha,m){
  const log=Math.log(2/alpha),v=row.sampling_variance_estimate,u=row.sampling_variance_upper;
  const linear=Math.max(0,row.sampling_radius-Math.sqrt(2*u*log));
  return Math.sqrt(2*log*(v/m+(u-v)/m**1.5))+linear/m;
}
export function run(L,report,calibration,physical){
  const C=quadraticCertifier(L),rows=[],history=[],conditionalCounts=[];
  for(const [s,S] of L.scenarios.entries()){
    const cal=calibration.find(x=>x.scenario===S.name);
    const ctx=conditionalCalibration(L,S,cal,(0x0c75ca01+s)>>>0);
    const audits=[];
    for(let g=3;g<7;g++){
      const check=physical(ctx.ratios.maps[g],L.N);
      assert(check.strict_cp&&check.trace_nonincreasing,"conditional fit physicality");
      audits.push({g,...check});
    }
    conditionalCounts.push({scenario:S.name,seed:ctx.seed,counts:ctx.data,fit:ctx.fit.maps.slice(3),physicality:audits});
    for(const old of report.rows.filter(x=>x.scenario===S.name)){
      const R=L.held.find(x=>x.seed===old.root);
      const cert=C.certify(R,cal,old),center=old.expanded.prediction;
      assert(Math.abs(modelWitness(L,R.params,cal.fit)-center)<1e-10,"independent center parity");
      assert(Math.abs(old.oracle_no_context-center)<=cert.radius,"oracle outside calibration box bound");
      const maxBox=boxTests(L,R,cal,cert,center,(old.root^ctx.seed)>>>0);
      const combined=old.sampling_radius+cert.radius;
      const plans=[1,2,4,8,16,32,64,128,256].map(m=>({factor:m,radius:scaledSampling(old,report.design.per_sampling_event_alpha,m),combined:scaledSampling(old,report.design.per_sampling_event_alpha,m)+cert.radius}));
      rows.push({scenario:S.name,root:R.seed,params:R.params,expanded:old.expanded,calibration_certificate:cert,max_floating_box_deviation:maxBox,sampling_radius:old.sampling_radius,halfwidth:combined,precision_pass:combined<=report.design.half_target,calibration_only_pass:cert.radius<=report.design.half_target,planning_factor:plans.find(x=>x.combined<=report.design.half_target)?.factor??null,plans});
    }
    for(const [split,roots] of [["replay",L.held],["fresh",freshRoots(L)]])for(const R of roots){
      const truth=historyDist(R,S,Array.from({length:7},(_,g)=>conditionedTruth(S,g)));
      const oracle=L.dist(R,S,S.hidden),baseline=L.dist(R,cal.fit),candidate=historyDist(R,cal.fit,ctx.fit.maps);
      assert(Math.abs(oracle.witness-truth.witness)<1e-10&&L.discrepancy(oracle,truth).max<1e-10,"independent branch oracle");
      assert(candidate.min>=-1e-10,"conditional predicted path positivity");
      history.push({scenario:S.name,split,root:R.seed,params:R.params,baseline_mae:Math.abs(baseline.witness-truth.witness),conditioned_mae:Math.abs(candidate.witness-truth.witness),baseline_joint_tv:L.discrepancy(truth,baseline).mean,conditioned_joint_tv:L.discrepancy(truth,candidate).mean});
    }
  }
  const summary=L.scenarios.map(S=>{
    const a=rows.filter(r=>r.scenario===S.name);
    return {scenario:S.name,old_radius:mean(a.map(r=>r.calibration_certificate.old_radius)),radius:mean(a.map(r=>r.calibration_certificate.radius)),first:mean(a.map(r=>r.calibration_certificate.first_order)),quadratic:mean(a.map(r=>r.calibration_certificate.quadratic)),uncancelled_quadratic:mean(a.map(r=>r.calibration_certificate.uncancelled_quadratic)),tail:mean(a.map(r=>r.calibration_certificate.degree_ge_3)),calibration_only_passes:a.filter(r=>r.calibration_only_pass).length,precision_passes:a.filter(r=>r.precision_pass).length};
  });
  const historySummary=L.scenarios.flatMap(S=>["replay","fresh"].map(split=>{
    const a=history.filter(r=>r.scenario===S.name&&r.split===split);
    return {scenario:S.name,split,baseline_mae:mean(a.map(r=>r.baseline_mae)),conditioned_mae:mean(a.map(r=>r.conditioned_mae)),baseline_joint_tv:mean(a.map(r=>r.baseline_joint_tv)),conditioned_joint_tv:mean(a.map(r=>r.conditioned_joint_tv))};
  }));
  for(const r of historySummary)if(r.split==="fresh"){
    assert(r.conditioned_joint_tv<.003,"conditional TV ceiling");
    if(r.scenario==="hidden_branch_memory")assert(r.baseline_joint_tv>10*r.conditioned_joint_tv,"hidden memory recovery gate");
  }
  return {schema:"oct05-cancellation/v1",design:report.design,rows,summary,history,history_summary:historySummary,conditional_counts:conditionalCounts,conditional_synthetic_draws:L.scenarios.length*72*L.N,box_probes:rows.length*12,conditional_physical_fits:conditionalCounts.reduce((s,c)=>s+c.physicality.length,0),qpu_seconds:0,scope:"Archived OCT-04 calibration and witness counts; independent synthetic prior-face-conditioned calibration. Algebraic calibration enclosure conditional on OCT-04 independent stage family; conditioned model evaluated descriptively with ideal SPAM and an observable prior-face flag. Sampling shot planning uses fixed archived variance estimates, not a new confidence guarantee."};
}
