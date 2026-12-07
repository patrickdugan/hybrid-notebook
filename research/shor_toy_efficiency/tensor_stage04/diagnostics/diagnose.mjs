import {readFileSync} from "node:fs";
function diagnostics(counts,reg,registered){
 const ck=(x,msg)=>{if(!x)throw Error(msg)},I=reg.reference_distribution,good=new Set(reg.success_bins),arms=["coherent4","block3","block2","recycle1"],sum=x=>x.reduce((a,b)=>a+b,0),key=y=>y.toString(2).padStart(4,"0"),tv=(a,b)=>sum(a.map((x,i)=>Math.abs(x-b[i])))/2,close=(a,b,e=1e-12)=>Math.abs(a-b)<e;
 const ce=(a,b)=>-sum(a.map((x,i)=>x===0?0:x*Math.log(Math.max(1e-15,b[i]))));
 const dist=(j,a)=>Array.from({length:16},(_,y)=>(counts[`j${j}_${a}`][key(y)]??0)/1024),pooled=a=>dist(1,a).map((x,i)=>(x+dist(2,a)[i])/2),succ=p=>sum(p.filter((_,i)=>good.has(i)));
 ck(reg.id==="TG-SHOR-04"&&reg.shots_per_pub===1024&&good.size===4&&[5,6,10,11].every(x=>good.has(x)),"frozen contract");
 ck(Object.keys(counts).length===12&&reg.groups.flatMap(g=>g.order).every(n=>Object.hasOwn(counts,n)),"roster");
 for(const c of Object.values(counts))ck(Object.entries(c).every(([k,n])=>/^[01]{4}$/.test(k)&&Number.isInteger(n)&&n>=0)&&sum(Object.values(c))===1024,"count schema");
 for(const a of arms)ck(close(succ(pooled(a)),registered.success[a].estimate),"registered success");
 function prefix(p){return Array.from({length:4},(_,u)=>{const mass=sum(p.filter((_,i)=>i%4===u)),s=sum(p.filter((_,i)=>i%4===u&&good.has(i)));return {u,mass,success_mass:s,conditional:mass?s/mass:0}})}
 function decomp(a,b){const x=prefix(a),y=prefix(b);const rows=x.map((u,i)=>({prefix:i,base:u,candidate:y[i],mass_effect:(y[i].mass-u.mass)*(y[i].conditional+u.conditional)/2,conditional_effect:(y[i].conditional-u.conditional)*(y[i].mass+u.mass)/2}));const mass=sum(rows.map(x=>x.mass_effect)),conditional=sum(rows.map(x=>x.conditional_effect)),total=succ(b)-succ(a);ck(close(mass+conditional,total),"decomposition identity");return {rows,mass_effect:mass,conditional_effect:conditional,total}}
 const A=pooled("coherent4"),B=pooled("block2");
 const bins=B.map((v,i)=>({y:i,bit:key(i),ideal:I[i],coherent:A[i],block2:v,delta:v-A[i],accepted:good.has(i),count_delta:Math.round((v-A[i])*2048)}));
 const controls=[];
 for(const j of [1,2])for(const bit of [0,1]){
  const c=counts[`j${j}_feedback${bit}`],expected=bit?15:0;
  let err=0,suffix=0;const hamming=[0,0,0,0,0],first=[0,0,0,0],flipCounts=[0,0,0,0],transition=[[0,0],[0,0]];
  for(const [k,n] of Object.entries(c)){
   const y=parseInt(k,2),bits=Array.from({length:4},(_,i)=>(y>>i)&1),mask=y^expected,d=bits.filter(x=>x!==bit).length;
   hamming[d]+=n;
   if(mask){err+=n;if([8,12,14,15].includes(mask))suffix+=n;let t=0;while(((mask>>t)&1)===0)t++;first[t]+=n}
   for(let i=0;i<4;i++){if(bits[i]!==bit)flipCounts[i]+=n;if(i)transition[bits[i-1]][bits[i]]+=n}
  }
  ck(sum(hamming)===1024&&sum(first)===err&&sum(transition.flat())===3072,"control accounting");
  controls.push({job:j,bit,errors:err,suffix,first_error:first,bit_errors:flipCounts,hamming,transition});
 }
 function fitMarkov(j){
  const c=controls.filter(x=>x.job===j),init=c.map(x=>x.first_error[0]/1024),t=[[0,0],[0,0]];
  for(const x of c)for(let a=0;a<2;a++)for(let b=0;b<2;b++)t[a][b]+=x.transition[a][b];
  return {initial_error:init,transition:t.map(x=>x.map(n=>n/sum(x)))};
 }
 function controlInd(j,bit){const c=controls.find(x=>x.job===j&&x.bit===bit);return Array.from({length:16},(_,y)=>{let p=1;for(let i=0;i<4;i++){let e=c.bit_errors[i]/1024;p*=((y>>i)&1)===bit?1-e:e}return p})}
 function controlMarkov(j,bit){const m=fitMarkov(j);return Array.from({length:16},(_,y)=>{let bits=Array.from({length:4},(_,i)=>(y>>i)&1);let p=bits[0]===bit?1-m.initial_error[bit]:m.initial_error[bit];for(let i=1;i<4;i++)p*=m.transition[bits[i-1]][bits[i]];return p})}
 const ctrlPred=[];for(const [tr,te] of [[1,2],[2,1]])for(const bit of [0,1]){const obs=dist(te,`feedback${bit}`),a=controlInd(tr,bit),b=controlMarkov(tr,bit);ck(close(sum(a),1)&&close(sum(b),1),"control models normalized");ctrlPred.push({train:tr,test:te,bit,tv_independent:tv(obs,a),tv_markov:tv(obs,b),cross_entropy_independent:ce(obs,a),cross_entropy_markov:ce(obs,b)})}
 function applyFlip(p,j){const c=controls.filter(x=>x.job===j);return Array.from({length:16},(_,y)=>sum(p.map((px,x)=>{let v=px;for(let i=0;i<4;i++){const a=(x>>i)&1,b=(y>>i)&1,e=c[a].bit_errors[i]/1024;v*=a===b?1-e:e}return v})))}
 const readoutOnly=[1,2].map(j=>{const pred=applyFlip(I,3-j);ck(close(sum(pred),1),"flip normalization");return{train_controls:3-j,test_job:j,predicted_success:succ(pred),tv_pred_ideal:tv(pred,I),tv_pred_actual:Object.fromEntries(arms.map(a=>[a,tv(pred,dist(j,a))]))}});
 const channelBounds=[1,2].map(j=>{const a=dist(j,"feedback0"),b=dist(j,"feedback1");const lo=I[0]*succ(a)+I[15]*succ(b);return {job:j,known_columns:[0,15],conditional_hypothetical_bound:[lo,lo+1-I[0]-I[15]]}});
 // Synthetic phase-refresh control: retain one common eigenphase or
 // refresh the hidden label independently after each low-bit block.
 function kernel(theta,i,b,y){
  const B=2**b,angle=2*Math.PI*(2**(4-i-b)*theta-(y%2**(i+b))/2**(i+b));
  let re=0,im=0;for(let x=0;x<B;x++){re+=Math.cos(x*angle);im+=Math.sin(x*angle)}return (re*re+im*im)/(B*B)
 }
 function periodic(width,refresh){return Array.from({length:16},(_,y)=>{
   if(refresh){let v=1;for(let i=0;i<4;i+=width){const b=Math.min(width,4-i);v*=sum([0,1,2].map(j=>kernel(j/3,i,b,y)))/3}return v}
   return sum([0,1,2].map(j=>{let v=1;for(let i=0;i<4;i+=width)v*=kernel(j/3,i,Math.min(width,4-i),y);return v}))/3
 })}
 const R=periodic(2,true),C=periodic(2,false),U=Array(16).fill(1/16);ck(close(sum(R),1)&&tv(I,C)<1e-12,"synthetic phase law");
 ck(prefix(R).every((v,i)=>close(v.mass,prefix(I)[i].mass)),"refresh preserves first block marginal");
 const blend=(u,v)=>I.map((p,i)=>(1-u-v)*p+u*U[i]+v*R[i]);
 function fit(obs,withRefresh){let best={ce:Infinity};for(let u=0;u<=100;u++)for(let v=0;v<=(withRefresh?100-u:0);v++){const p=blend(u/100,v/100),loss=ce(obs,p);if(loss<best.ce)best={uniform:u/100,refresh:v/100,retained:1-(u+v)/100,ce:loss,prediction:p}}return best}
 const mixtureFits=[];for(const [tr,te] of [[1,2],[2,1]]){const train=dist(tr,"block2"),test=dist(te,"block2");for(const flag of [false,true]){const f=fit(train,flag);mixtureFits.push({train:tr,test:te,model:flag?"ideal_uniform_refresh":"ideal_uniform",weights:{retained:f.retained,uniform:f.uniform,refresh:f.refresh},train_cross_entropy:f.ce,test_cross_entropy:ce(test,f.prediction),test_tv:tv(test,f.prediction),predicted_success:succ(f.prediction),prefix:prefix(f.prediction),prediction:f.prediction})}}
 const answer={scope:"retrospective descriptive diagnostics for finite public toy order-finding and feedback controls; no new confirmatory gate or device mechanism identified",bins,coherent_to_block2:decomp(A,B),ideal_to_block2:decomp(I,B),ideal_to_coherent:decomp(I,A),per_job_prefix:[1,2].map(j=>({job:j,...decomp(dist(j,"coherent4"),dist(j,"block2"))})),controls,control_predictions:ctrlPred,control_markov_models:[1,2].map(j=>fitMarkov(j)),feedback_totals:{wrong:sum(controls.map(x=>x.errors)),suffix_run_wrong:sum(controls.map(x=>x.suffix)),bit_error_counts_by_expected:[0,1].map(b=>Array.from({length:4},(_,i)=>sum(controls.filter(x=>x.bit===b).map(x=>x.bit_errors[i])))),mean_test_tv_independent:sum(ctrlPred.map(x=>x.tv_independent))/4,mean_test_tv_markov:sum(ctrlPred.map(x=>x.tv_markov))/4},readout_only_transfer:readoutOnly,hypothetical_channel_identifiability:channelBounds,synthetic_mixture_control:{refresh_distribution:R,refresh_tv_from_ideal:tv(R,I),refresh_recovery:succ(R),full_phase_preserved_error:tv(I,C),fits:mixtureFits},arm_descriptive:Object.fromEntries(arms.map(a=>[a,{prefix:prefix(pooled(a)),between_job_tv:tv(dist(1,a),dist(2,a)),tv_from_ideal:tv(pooled(a),I),zero:pooled(a)[0],fifteen:pooled(a)[15]}])),checks:{registered_arm_rates:4,valid_pubs:12,normalized_control_models:8,normalized_readout_predictions:2,decomposition_identities:5,synthetic_phase_law:true,refresh_prefix_invariance:true},additional_qpu_seconds:0};
 return answer;
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
console.log(JSON.stringify(diagnostics(read("../hardware_execution/counts.json"),read("../hosted-summary.json"),read("../hardware_execution/registered-analysis.json")),null,2));
