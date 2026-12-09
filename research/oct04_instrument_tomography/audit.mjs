import {readFileSync} from "node:fs";
import {join} from "node:path";
function audit(report,cal,raw){
 let checks=0;function ck(v,msg){if(!v)throw Error(msg);checks++}
 const near=(x,y,m)=>ck(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=1e-10*Math.max(1,Math.abs(x),Math.abs(y)),m);
 const d=report.design,N=d.calibration_shots_per_probe,K=d.cells.length,common=BigInt(18*N);
 ck(K===7&&cal.length===3&&raw.length===12&&report.rows.length===12,"shape");
 const abs=x=>x<0n?-x:x;
 function determinant(A){
   const B=A.map(r=>r.slice()),n=B.length;let last=1n,sign=1n;
   for(let k=0;k<n-1;k++){
     let p=k;while(p<n&&B[p][k]===0n)p++;
     if(p===n)return 0n;
     if(p!==k){[B[p],B[k]]=[B[k],B[p]];sign=-sign}
     const pivot=B[k][k];
     for(let i=k+1;i<n;i++)for(let j=k+1;j<n;j++){
       const x=pivot*B[i][j]-B[i][k]*B[k][j];ck(x%last===0n,"Bareiss exact division");B[i][j]=x/last;
     }
     for(let i=k+1;i<n;i++)B[i][k]=0n;last=pivot;
   }
   return sign*B[n-1][n-1];
 }
 // Integer Pauli matrices, Choi matrix 2*(18N)*J.
 const P=[
   [[[1n,0n],[0n,0n]],[[0n,0n],[1n,0n]]],
   [[[0n,0n],[1n,0n]],[[1n,0n],[0n,0n]]],
   [[[0n,0n],[0n,-1n]],[[0n,1n],[0n,0n]]],
   [[[1n,0n],[0n,0n]],[[0n,0n],[-1n,0n]]]
 ];
 function physical(T){
   const re=Array.from({length:4},()=>Array(4).fill(0n)),im=Array.from({length:4},()=>Array(4).fill(0n));
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)for(let e=0;e<2;e++){
     const [x,y]=P[j][a][b],[u,v]=P[i][c][e],s=T[i][j]*(j===2?-1n:1n),r=2*a+c,h=2*b+e;re[r][h]+=s*(x*u-y*v);im[r][h]+=s*(x*v+y*u);
   }
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)ck(re[i][j]===re[j][i]&&im[i][j]===-im[j][i],"Hermitian Choi");
   const A=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>i<4&&j>=4?-im[i][j-4]:i>=4&&j<4?im[i-4][j]:re[i%4][j%4]));
   const minors=Array.from({length:8},(_,i)=>determinant(A.slice(0,i+1).map(r=>r.slice(0,i+1))));
   const slack=common-T[0][0],sum=T[0].slice(1).reduce((s,x)=>s+x*x,0n),tni=slack>=0n&&slack*slack>=sum;
   return {strict_cp:minors.every(x=>x>0n),trace_nonincreasing:tni,choi_leading_minor_signs:minors.map(x=>x>0n?1:x<0n?-1:0),trace_effect_slack_numerator:String(slack),trace_effect_squared_margin_numerator:String(slack*slack-sum)};
 }
 const physicalFits=[];let calShots=0,sampled=0,coverage=0,precision=0,exclusions=0;
 for(const C of cal){
   ck(C.data.length===126&&C.read.length===3,"probes");
   const key=new Set();
   for(const p of C.data){
     const k=[p.g,p.input,p.sign,p.measure].join("/");
     ck(!key.has(k)&&p.g>=0&&p.g<K&&[1,2,3].includes(p.input)&&[1,2,3].includes(p.measure)&&[-1,1].includes(p.sign),"probe key");key.add(k);
     ck(p.counts.length===3&&p.counts.every(x=>Number.isSafeInteger(x)&&x>=0)&&p.counts.reduce((a,b)=>a+b,0)===N,"calibration counts");calShots+=N;
   }
   for(let j=0;j<3;j++){const p=C.read[j];ck(p.input===j&&p.counts.length===3&&p.counts.every(x=>Number.isSafeInteger(x)&&x>=0)&&p.counts.reduce((a,b)=>a+b,0)===N,"readout counts");for(let k=0;k<3;k++)near(p.counts[k]/N,C.fit.read[j][k],"readout fit");calShots+=N;}
   let maxRatio=0,covered=true;
   for(let g=0;g<K;g++){
     const T=Array.from({length:4},()=>Array(4).fill(0n)),rows=C.data.filter(x=>x.g===g);
     function obs(row,i,sign){return rows.filter(p=>p.input===i&&p.sign===sign&&(row===0||p.measure===row)).reduce((s,p)=>s+BigInt(row===0?p.counts[0]+p.counts[1]:p.counts[0]-p.counts[1]),0n)}
     for(let j=0;j<4;j++){
       let acc=0n;const scale=j===0?3n:9n;
       for(let i=1;i<4;i++){const p=obs(j,i,1),m=obs(j,i,-1);T[j][i]=(p-m)*scale;acc+=p+m}
       T[j][0]=acc*(j===0?1n:3n);
       for(let i=0;i<4;i++){near(Number(T[j][i])/Number(common),C.fit.maps[g][j][i],"exact linear fit");const v=Math.abs(C.fit.maps[g][j][i]-C.truth.maps[g][j][i])/d.entry_radii[j][i];maxRatio=Math.max(maxRatio,v);covered=covered&&v<=1;}
     }
     physicalFits.push({scenario:C.scenario,cell:d.cells[g],...physical(T)});
   }
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){const v=Math.abs(C.fit.read[i][j]-C.truth.read[i][j])/d.readout_radius;maxRatio=Math.max(maxRatio,v);covered=covered&&v<=1}
   ck(covered===C.covered,"calibration coverage");near(maxRatio,C.max_error_radius_ratio,"max error ratio");
 }
 const details=[],seen=new Set();
 for(const a of raw){
   const key=a.scenario+"/"+a.root;ck(!seen.has(key),"unique arm");seen.add(key);
   const r=report.rows.find(r=>r.scenario===a.scenario&&r.root===a.root);ck(!!r&&a.settings.length===64,"row");
   let mean=0,V=0,H=0,b=0,n=0,leaks=0;
   for(let i=0;i<64;i++){
     const s=a.settings[i],k=s.labels.length,m=s.shots;
     ck(s.setting===i&&m===r.allocations[i]&&Number.isSafeInteger(m)&&m%2===0&&m>=d.min_per_setting,"allocation");
     ck(s.counts.length===k&&s.pairs.length===k*k&&s.labels.filter(x=>x.leak).length===1,"count shape");
     ck(s.counts.every(x=>Number.isSafeInteger(x)&&x>=0)&&s.pairs.every(x=>Number.isSafeInteger(x)&&x>=0),"count domain");
     ck(s.counts.reduce((a,b)=>a+b,0)===m&&s.pairs.reduce((a,b)=>a+b,0)===m/2,"count conservation");
     const marg=Array(k).fill(0);let v=0;
     for(let p=0;p<k;p++)for(let q=0;q<k;q++){const c=s.pairs[p*k+q];marg[p]+=c;marg[q]+=c;v+=c*(s.labels[p].score-s.labels[q].score)**2/2}
     ck(marg.every((x,j)=>x===s.counts[j]),"pair marginals");mean+=s.counts.reduce((z,x,j)=>z+x*s.labels[j].score,0)/m;V+=v/(m/2)/m;
     const scores=s.labels.map(x=>x.score),R=Math.max(...scores)-Math.min(...scores);H+=(R*R/(2*m))**2/(m/2);b=Math.max(b,R/m);
     leaks+=s.counts.reduce((z,x,j)=>z+(s.labels[j].leak?x:0),0);n+=m;
   }
   ck(n===d.witness_shots_per_arm,"shot budget");sampled+=n;
   const upper=V+Math.sqrt(H*Math.log(1/d.per_sampling_event_alpha)/2),log=Math.log(2/d.per_sampling_event_alpha),rad=Math.sqrt(2*upper*log)+2*b*log/3,c=r.calibration_certificate;
   near(mean,r.observed,"mean");near(V,r.sampling_variance_estimate,"pair variance");near(upper,r.sampling_variance_upper,"variance upper");near(rad,r.sampling_radius,"sampling radius");
   ck(c.gradient_entries===121&&c.rounded_operations>0&&c.higher_order===Math.min(c.entrywise_higher_order,c.orthogonal_block_higher_order),"certificate shape");
   ck(c.radius>=c.first_order+c.higher_order+c.center_rounding-1e-15,"enclosure budget");
   ck(r.expanded.prediction>=c.center_interval[0]-1e-12&&r.expanded.prediction<=c.center_interval[1]+1e-12,"center");
   const w=rad+c.radius,center=mean-r.expanded.prediction;
   near(w,r.halfwidth,"halfwidth");near(center-w,r.residual_interval[0],"lower");near(center+w,r.residual_interval[1],"upper");
   ck(r.precision_pass===(w<=d.half_target)&&r.zero_excluded===(Math.abs(center)>w)&&r.sampling_covers_oracle===(Math.abs(mean-r.oracle)<=rad),"decisions");
   coverage+=+r.sampling_covers_oracle;precision+=+r.precision_pass;exclusions+=+r.zero_excluded;
   details.push({scenario:a.scenario,root:a.root,shots:n,leakage:leaks,halfwidth:w});
 }
 ck(calShots===d.calibration_shots&&sampled===d.witness_shots,"totals");
 return {schema:"oct04-independent-audit/v1",checks,calibration_shots:calShots,witness_shots:sampled,total_synthetic_shots:calShots+sampled,strict_cp_fits:physicalFits.filter(x=>x.strict_cp).length,tni_fits:physicalFits.filter(x=>x.trace_nonincreasing).length,fit_count:physicalFits.length,physical_fits:physicalFits,sampling_coverage:coverage,precision_passes:precision,zero_exclusions:exclusions,arms:raw.length,details,scope:"Independent exact integer Choi/Sylvester and trace-effect checks, fit and count audit; no physical experiment."}
}
const root=process.argv[2]||".";const read=n=>JSON.parse(readFileSync(join(root,n),"utf8"));const r=read("receipt.json");console.log(JSON.stringify(audit(r,read("calibration.json"),r.summary.flatMap(s=>read("paired_counts_"+s.scenario+".json"))),null,2));
