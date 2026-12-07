import {readFileSync} from "node:fs";
function run(reg,c4,prior,c5,analysis){
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)},sum=a=>a.reduce((s,v)=>s+v,0),avg=a=>sum(a)/a.length,key=y=>y.toString(2).padStart(4,"0");
 const tv=(a,b)=>sum(a.map((x,i)=>Math.abs(x-b[i])))/2;
 const ce=(a,b)=>-sum(a.map((x,i)=>x===0?0:x*Math.log(Math.max(1e-15,b[i]))));
 const good=new Set(reg.success_bins),success=p=>sum(p.filter((_,i)=>good.has(i)));
 const I=reg.reference_distribution,U=Array(16).fill(1/16);
 const pref=p=>Array.from({length:4},(_,u)=>sum(p.filter((_,y)=>y%4===u)));
 const normalize=p=>{ck(p.every(x=>Number.isFinite(x)&&x>=-1e-12)&&Math.abs(sum(p)-1)<1e-11,"probability");return p.map(x=>Math.max(0,x))};
 const dist=j=>Array.from({length:16},(_,y)=>(c4[`j${j}_block2`][key(y)]??0)/1024);
 ck(reg.id==="TG-SHOR-04"&&reg.modulus===7&&reg.phase_bits===4&&reg.shots_per_pub===1024,"public toy contract");
 ck(analysis.protocol.actual_authorized_shots_per_pub===2048&&analysis.execution.total_shots===32768,"calibration contract");
 for(const [n,c] of Object.entries(c5))ck(/^((static)|(dynamic))_p[0-3]_[XY]$/.test(n)&&Object.entries(c).every(([b,v])=>/^0[01]{3}$/.test(b)&&Number.isInteger(v)&&v>=0)&&sum(Object.values(c))===2048,"calibration counts");
 ck(Object.keys(c5).length===16,"calibration roster");
 for(const j of [1,2])normalize(dist(j));
 const modes=["static","dynamic"];
 function confusion(mode){return Array.from({length:4},(_,u)=>{
    const c=[0,0,0,0];for(const m of mode==="both"?modes:[mode])for(const a of ["X","Y"])for(const [b,n] of Object.entries(c5[`${m}_p${u}_${a}`]))c[parseInt(b,2)&3]+=n;
    return normalize(c.map(x=>x/sum(c)));
 })}
 function phasor(mode){return Array.from({length:4},(_,u)=>{
    const vals=["X","Y"].map(a=>{let s=0,n=0;for(const [b,v] of Object.entries(c5[`${mode}_p${u}_${a}`])){const y=parseInt(b,2);if((y&3)===u){s+=v*(1-2*(y>>2));n+=v}}return {mean:s/n,n}});
    const [x,y]=vals.map(v=>v.mean),mag=Math.hypot(x,y);ck(mag<=1+1e-12,"phasor outside unit disk");
    return {x,y,magnitude:mag,nX:vals[0].n,nY:vals[1].n};
 })}
 const C=confusion("both"),S=phasor("static"),D=phasor("dynamic"),J=Array.from({length:4},(_,u)=>Array.from({length:4},(_,v)=>+(u===v))),ones=Array.from({length:4},()=>({x:1,y:0}));
 // Explicit 4-point Fourier kernel with an assumed complex multiplier on
 // high-exponent-bit off-diagonal density-matrix entries.
 function kernel(theta,i,v,z,t){
    const alpha=2*Math.PI*(2**(4-i-2)*theta-(v+2**i*z)/2**(i+2));
    let a=0;for(let x=0;x<4;x++)for(let xx=0;xx<4;xx++){
       const d=(x>>1)-(xx>>1),ang=(x-xx)*alpha;
       a+=d===0?Math.cos(ang):t.x*Math.cos(ang)-d*t.y*Math.sin(ang);
    }return a/16;
 }
 function tensor(C,phasors,refresh){
    const A=Array.from({length:4},(_,v)=>Array.from({length:3},(_,j)=>sum(Array.from({length:4},(_,u)=>kernel(j/3,0,0,u,ones[0])*C[u][v]))/3));
    const prefix=A.map(sum);
    const second=Array.from({length:4},(_,v)=>Array.from({length:3},(_,j)=>normalize(Array.from({length:4},(_,z)=>kernel(j/3,2,v,z,phasors[v])))));
    const effective=refresh?prefix.map(v=>Array(3).fill(v/3)):A;
    const P=normalize(Array.from({length:16},(_,y)=>{
       const v=y%4,z=y>>2;return sum([0,1,2].map(j=>effective[v][j]*second[v][j][z]));
    }));
    ck(tv(pref(P),prefix)<1e-11,"prefix invariant");return {distribution:P,first_interface:effective,second_interface:second,prefix};
 }
 const ideal=tensor(J,ones,false),refreshIdeal=tensor(J,ones,true);
 ck(tv(I,ideal.distribution)<1e-12,"independent frozen ideal law");
 ck(tv(refreshIdeal.distribution,I)>0.1,"refresh distinct");
 const table={ideal,ideal_refresh:refreshIdeal,confusion_only:tensor(C,ones,false),static_response:tensor(C,S,false),dynamic_response:tensor(C,D,false),dynamic_refresh:tensor(C,D,true)};
 ck(tv(table.dynamic_response.prefix,table.dynamic_refresh.prefix)<1e-12,"later phase refresh prefix invariant");
 const calibration={confusion:Object.fromEntries(["static","dynamic","both"].map(m=>[m,confusion(m)])),phasors:{static:S,dynamic:D},prefix_predictions:{}};
 for(const [m,c] of Object.entries(calibration.confusion)){
    const q=tensor(c,ones,false).prefix;
    calibration.prefix_predictions[m]={distribution:q,per_window_tv:[1,2].map(j=>tv(pref(dist(j)),q)),per_window_prefix10_gap:[1,2].map(j=>pref(dist(j))[2]-q[2])};
 }
 const fixed=Object.entries(table).map(([name,t])=>({name,distribution:t.distribution,prefix:t.prefix,TV_ideal:tv(t.distribution,I),success:success(t.distribution),windows:[1,2].map(j=>({test:j,TV:tv(dist(j),t.distribution),CE:ce(dist(j),t.distribution),prefix_TV:tv(pref(dist(j)),t.prefix)}))}));
 const mix=(w,P)=>normalize(I.map((_,y)=>sum(w.map((x,i)=>x*P[i][y]))));
 function fit(obs,P){let best=null;for(let b=0;b<=100;b++)for(let c=0;c<=(P.length===3?100-b:0);c++){const w=P.length===2?[(100-b)/100,b/100]:[(100-b-c)/100,b/100,c/100];const q=mix(w,P),loss=ce(obs,q);if(!best||loss<best.loss-1e-15)best={weights:w,prediction:q,loss}}return best}
 function replacePrefix(p,pi){const m=pref(p);return normalize(p.map((x,y)=>pi[y%4]*x/m[y%4]))}
 const T=table.dynamic_response.distribution,R=table.dynamic_refresh.distribution,IR=refreshIdeal.distribution;
 const models={ideal_uniform:[I,U],ideal_uniform_refresh:[I,U,IR],calibrated_refresh:[T,R],calibrated_uniform:[T,U],calibrated_uniform_refresh:[T,U,R]};
 const rows=[];
 for(const [train,test] of [[1,2],[2,1]]){
    const a=dist(train),b=dist(test),pi=pref(a).map(x=>(1024*x+.5)/1026);
    for(const [name,P] of Object.entries(models)){
       const fit0=fit(a,P),p=fit0.prediction;
       rows.push({train,test,name,parameters:P.length-1,weights:fit0.weights,prediction:p,test_tv:tv(b,p),test_ce:ce(b,p),test_prefix_tv:tv(pref(b),pref(p)),predicted_success:success(p)});
    }
    // Test whether fitting prefix from training data fixes the conditional model.
    const P=[T,U,R].map(x=>replacePrefix(x,pi)),f=fit(a,P),p=f.prediction;
    rows.push({train,test,name:"empirical_prefix_calibrated_conditional",parameters:5,weights:f.weights,prediction:p,test_tv:tv(b,p),test_ce:ce(b,p),test_prefix_tv:tv(pref(b),pref(p)),predicted_success:success(p)});
    const e=normalize(a.map(x=>(1024*x+.5)/1032));rows.push({train,test,name:"empirical",parameters:15,prediction:e,test_tv:tv(b,e),test_ce:ce(b,e),test_prefix_tv:tv(pref(b),pref(e)),predicted_success:success(e)});
 }
 const aggregate=[...new Set(rows.map(r=>r.name))].map(name=>{const a=rows.filter(r=>r.name===name);return {name,parameters:a[0].parameters,mean_tv:avg(a.map(x=>x.test_tv)),mean_ce:avg(a.map(x=>x.test_ce)),mean_prefix_tv:avg(a.map(x=>x.test_prefix_tv)),mean_abs_success_error:avg(a.map(x=>Math.abs(x.predicted_success-success(dist(x.test)))))}})
 // Norm diagnostic: independent binomial 95% Bonferroni Hoeffding bound
 // for each of four calibration entries into prefix 10, and each two
 // algorithm prefix-10 rates, under the stated common-channel model.
 // One-sided? use two-sided with family6. Sum weighted calibration error.
 const alpha=.05,calRadius=Math.sqrt(Math.log(2*6/alpha)/(2*8192)),hwRadius=Math.sqrt(Math.log(2*6/alpha)/(2*1024));
 const p10=table.dynamic_response.prefix[2];
 const conditionalPrefix10=Array.from({length:2},(_,i)=>{const obs=pref(dist(i+1))[2],gap=obs-p10;return{job:i+1,observed:obs,predicted:p10,gap,conditional_bound:[gap-calRadius-hwRadius,gap+calRadius+hwRadius]}});
 return {scope:"retrospective synthetic 4-bit Fourier response transfer, explicit hypothetical prefix channel and second-block dephasing/rotation; no physical channel identification",calibration,tensor_interfaces:{retained:{first:table.dynamic_response.first_interface,second:table.dynamic_response.second_interface},refreshed:{first:table.dynamic_refresh.first_interface,second:table.dynamic_refresh.second_interface}},fixed,rows,aggregate,empirical_prefix_windows:[1,2].map(j=>({job:j,distribution:pref(dist(j)),recovery:success(dist(j))})),ideal_replay_tv:tv(I,ideal.distribution),conditional_prefix10_bounds:{alpha,calRadius,hwRadius,results:conditionalPrefix10},previous_empirical_tv:prior.aggregate.find(x=>x.mode==="empirical").mean_test_tv,previous_local_tensor_tv:prior.aggregate.find(x=>x.mode==="prefix_local3").mean_test_tv,additional_qpu_seconds:0};
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
console.log(JSON.stringify(run(read("../tensor_stage04/hosted-summary.json"),read("../tensor_stage04/hardware_execution/counts.json"),read("../tensor_stage04/conditional_model/receipt.json"),read("../tensor_stage05/hardware_execution/counts.json"),read("../tensor_stage05/hardware_execution/analysis-receipt.json")),null,2));
