// Reproduce archived finite application interface and conditional power preflight.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const specs={
  "synth": {
    "path": "research/shor_toy_efficiency/shor01/results/counts.json",
    "blob": "115d4536f47da59062b0a6bf3d384e9a39323cb6"
  },
  "recycle": {
    "path": "research/shor_toy_efficiency/tensor_stage04/hardware_execution/counts.json",
    "blob": "aa5dc7b443af8ea4e5eb73f2a41f5b675e312797"
  },
  "ramsey": {
    "path": "research/shor_toy_efficiency/tensor_stage08/hardware_execution/counts.json",
    "blob": "955a891931eb13baee3a17a1b1b092775abc89ea"
  },
  "synthReceipt": {
    "path": "research/shor_toy_efficiency/shor01/results/analysis-receipt.json",
    "blob": "0be59713208b487f9654b5e4ccecf312ddc9c6f8"
  },
  "recycleReceipt": {
    "path": "research/shor_toy_efficiency/tensor_stage04/hardware_execution/analysis-receipt.json",
    "blob": "c8f4fccef07f757ddcc02d2e7fdfec5c9d3d6246"
  },
  "ramseyReceipt": {
    "path": "research/shor_toy_efficiency/tensor_stage08/hardware_execution/analysis-receipt.json",
    "blob": "354e28a86a62cdc433585886e5f857417faa6204"
  },
  "modelReceipt": {
    "path": "research/shor_toy_efficiency/ramsey_response_models/receipt.json",
    "blob": "6ea00b7dc7134cadfa352402b07ae786c11bf6a9"
  }
};
function compute(input){
 const ok=(v,m)=>{if(!v)throw Error(m);};
 const Q=16, acceptance=[5,6,10,11],sum=a=>a.reduce((s,x)=>s+x,0),vec=f=>Array.from({length:Q},(_,i)=>+f(i)),ones=vec(()=>true),accept=vec(i=>acceptance.includes(i));
 const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t;}return a;};
 function frac(a,b=1n){a=BigInt(a);b=BigInt(b);ok(b!==0n,"fraction denominator");if(b<0n){a=-a;b=-b;}const g=gcd(a,b);return [a/g,b/g];}
 const add=(a,b)=>frac(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),neg=a=>[-a[0],a[1]],sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>frac(a[0]*b[0],a[1]*b[1]),div=(a,b)=>frac(a[0]*b[1],a[1]*b[0]),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],zero=()=>frac(0);
 const dot=(r,v)=>sum(r.map((x,i)=>x*v[i]));
 const bins=Array.from({length:Q},(_,j)=>({name:"bin"+j,h:vec(i=>i===j)}));
 const pairs=Array.from({length:9},(_,j)=>({name:"mirror"+j,h:vec(i=>i===j||i===(Q-j)%Q)}));
 const summary=[{name:"total",h:ones},{name:"accepted",h:accept},...Array.from({length:4},(_,b)=>({name:"bit"+b,h:vec(i=>(i>>b)&1)})),...Array.from({length:4},(_,b)=>({name:"msb2_"+b,h:vec(i=>(i>>2)===b)}))];
 const sets={acceptance_only:[summary[1]],acceptance_total:summary.slice(0,2),paper_linear_summary:summary,mirror_interface:pairs.concat(summary.slice(0,2)),all_bins_and_summary:bins.concat(summary)};
 function histogram(counts){const v=Array(Q).fill(0);for(const [k,n] of Object.entries(counts)){ok(/^[01]{4}$/.test(k)&&Number.isSafeInteger(n)&&n>=0,"count");v[parseInt(k,2)]+=n;}ok(sum(v)===1024,"PUB shots");return v;}
 const allPubs=[],aggregate={};for(const [study,counts] of [["synthesis",input.synth],["recycling",input.recycle]])for(const [name,c] of Object.entries(counts)){let v=histogram(c);allPubs.push({study,name,v});let arm=name.replace(/^j[12]_/,"");if(arm.includes("readout")||arm.includes("feedback"))continue;let key=study+"/"+arm;if(!aggregate[key])aggregate[key]=Array(Q).fill(0);for(let i=0;i<Q;i++)aggregate[key][i]+=v[i];}
 ok(allPubs.length===20,"PUB count");ok(Object.keys(aggregate).length===6,"algorithm arms");
 let coordinateChecks=0,countChecks=0;
 function compile(rows){
  let basis=[],pivots=[],decoders=[];
  for(let j=0;j<rows.length;j++){
   let v=rows[j].h.map(x=>frac(x)),coeff=Array.from({length:Q},zero);
   for(const p of pivots){const a=v[p.col];for(let k=0;k<Q;k++){v[k]=sub(v[k],mul(a,p.v[k]));coeff[k]=add(coeff[k],mul(a,p.coef[k]));}}
   const col=v.findIndex(x=>x[0]!==0n);
   if(col>=0){const idx=basis.length;basis.push(j);let z=v[col],co=coeff.map(x=>div(neg(x),z));co[idx]=div(frac(1),z);pivots.push({col,v:v.map(x=>div(x,z)),coef:co});coeff=Array.from({length:Q},zero);coeff[idx]=frac(1);}
   decoders.push(coeff);
  }
  for(let j=0;j<rows.length;j++)for(let k=0;k<Q;k++){let x=zero();for(let i=0;i<basis.length;i++)x=add(x,mul(decoders[j][i],frac(rows[basis[i]].h[k])));ok(eq(x,frac(rows[j].h[k])),"row reconstruction");coordinateChecks++;}
  const hists=allPubs.map(x=>x.v).concat(Object.values(aggregate));for(const h of hists){let stored=basis.map(i=>dot(rows[i].h,h));for(let j=0;j<rows.length;j++){let x=zero();for(let i=0;i<basis.length;i++)x=add(x,mul(decoders[j][i],frac(stored[i])));ok(eq(x,frac(dot(rows[j].h,h))),"histogram reconstruction");countChecks++;}}
  return {requests:rows.length,rank:basis.length,basis:basis.map(i=>rows[i].name),decoders:decoders.map((x,j)=>({name:rows[j].name,weights:x.slice(0,basis.length).map(([n,d])=>n.toString()+"/"+d.toString())}))};
 }
 const profiles=Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,compile(v)]));
 ok(profiles.acceptance_only.rank===1&&profiles.acceptance_total.rank===2&&profiles.mirror_interface.rank===9&&profiles.all_bins_and_summary.rank===16,"rank assertions");
 let labels=[],a=1;for(let x=0;x<Q;x++){labels.push(a);a=a*2%7;}
 const ideal=Array.from({length:Q},(_,y)=>{let z=0;for(let x=0;x<Q;x++)for(let t=0;t<Q;t++)if(labels[x]===labels[t])z+=Math.cos(2*Math.PI*(x-t)*y/Q);return z/(Q*Q);});
 const origIdeal=input.synthReceipt.secondary.ideal_distribution;let idealError=Math.max(...ideal.map((x,i)=>Math.abs(x-origIdeal[i])));ok(idealError<1e-12,"ideal distribution");ok(Math.abs(sum(ideal)-1)<1e-12,"ideal sum");
 const symIdeal=ideal.map((x,i)=>(x+ideal[(Q-i)%Q])/2),fold=v=>pairs.map(r=>dot(r.h,v)),TV=(a,b)=>.5*sum(a.map((x,i)=>Math.abs(x-b[i])));
 let foldChecks=0;const rows=[];
 for(const [name,v] of Object.entries(aggregate)){
  const [study,arm]=name.split("/"),n=sum(v),p=v.map(x=>x/n),fp=fold(p),fq=fold(symIdeal),foldedTV=TV(fp,fq),fullTV=TV(p,symIdeal),reflect=p.map((_,i)=>p[(Q-i)%Q]),sym=p.map((x,i)=>(x+reflect[i])/2);
  let upper=.5*(Math.abs(p[0]-symIdeal[0])+Math.abs(p[8]-symIdeal[8]));for(let i=1;i<8;i++)upper+=.5*(symIdeal[i]+Math.abs(fp[i]-symIdeal[i]));
  const hits=dot(accept,v),f=fold(v);ok(hits===f[5]+f[6]&&n===sum(f),"fold exact acceptance");ok(foldedTV<=fullTV+1e-12&&fullTV<=upper+1e-12&&Math.abs(TV(sym,symIdeal)-foldedTV)<1e-12,"TV bounds");let rec=study==="synthesis"?input.synthReceipt.registered.success[arm]:input.recycleReceipt.registered.success[arm];ok(Math.abs(rec.estimate-hits/n)<1e-12,"archived recovery");const expected=study==="synthesis"?input.synthReceipt.secondary.distributions[arm].tv_from_ideal:input.recycleReceipt.descriptive.per_arm[arm].tv_from_ideal;ok(Math.abs(fullTV-expected)<1e-12,"archived full TV");foldChecks+=6;
  rows.push({study,arm,shots:n,accepted:hits,recovery:hits/n,fullTV,foldedTV,upperTV:upper,symmetrizationTV:TV(p,sym),mirrorTV:TV(p,reflect)});
 }
 // Actual raw TG08 count means: first character is witness sign per pinned analyzer.
 let cells=[],shots=0,rawChecks=0;for(let mode of ["static","dynamic"])for(let command of [0,3]){
  let z={mode,command};for(let time of ["late","early"]){let v=[];for(let axis of ["X","Y"]){let name=mode+"_"+time+"_p"+command+"_"+axis,c=input.ramsey[name],n=sum(Object.values(c));ok(n===256,"Ramsey shots");shots+=n;let mu=sum(Object.entries(c).map(([k,n])=>(k[0]==="0"?1:-1)*n))/n;ok(Math.abs(mu-input.ramseyReceipt.registered.per_pub[name].witness_sign_mean)<1e-12,"Ramsey mean");rawChecks++;v.push(mu);}z[time]=v;}cells.push(z);
 }
 ok(shots===4096,"Ramsey total");let xx=0,yy=0,den=0;for(const c of cells){const [a,b]=c.late,[x,y]=c.early;xx+=x*a+y*b;yy+=y*a-x*b;den+=a*a+b*b;}let real=xx/den,imag=yy/den,r=Math.hypot(real,imag),theta=Math.atan2(imag,real);ok(Math.abs(r-input.modelReceipt.full_fit.pooled.modulus)<1e-12,"pooled modulus");ok(Math.abs(theta*180/Math.PI-input.modelReceipt.full_fit.pooled.phase_deg)<1e-12,"pooled phase");
 const laws=["exponential","gaussian","two_frequency"];
 function model(name,s){const a=name==="exponential"?r**s:name==="gaussian"?r**(s*s):Math.cos(s*Math.acos(r));return [a*Math.cos(theta*s),a*Math.sin(theta*s),a];}
 const times=[0,.5,1,1.5,2].map(s=>({s,us:4.096*s,models:Object.fromEntries(laws.map(n=>{const [x,y,a]=model(n,s);return [n,{x,y,envelope:a}];}))}));
 let separations=[];for(let i=0;i<laws.length;i++)for(let j=i+1;j<laws.length;j++){let a=model(laws[i],2),b=model(laws[j],2),best=0,which=null;for(let c of cells){let [x,y]=c.late,dx=(a[0]-b[0])*x-(a[1]-b[1])*y,dy=(a[0]-b[0])*y+(a[1]-b[1])*x;for(let [axis,v] of [["X",dx],["Y",dy]])if(Math.abs(v)>best){best=Math.abs(v);which={mode:c.mode,command:c.command,axis};}}separations.push({pair:[laws[i],laws[j]],bestComponentGap:best,cell:which});}
 const gap=Math.min(...separations.map(x=>x.bestComponentGap)),alpha=.05,K=96,planN=Math.floor(8*Math.log(2*K/alpha)/(gap*gap))+1;
 // Independent Bernoulli shot planning, preserving the original seven-contrast family.
 function binomial(n,p){const m=Math.floor((n+1)*p),v=Array(n+1).fill(0);v[m]=1;for(let k=m;k>0;k--)v[k-1]=v[k]*k/(n-k+1)*(1-p)/p;for(let k=m;k<n;k++)v[k+1]=v[k]*(n-k)/(k+1)*p/(1-p);const s=sum(v);return v.map(x=>x/s);}
 const p0=input.recycleReceipt.registered.success.coherent4.estimate,p1=input.recycleReceipt.registered.success.block2.estimate,margin=.075,uniform=.25,log=Math.log(14/alpha);
 function power(n,p){let e=Math.sqrt(log/(2*n)),ed=Math.sqrt(log/n),pA=binomial(n,p0),pB=binomial(n,p),tail=Array(n+2).fill(0);for(let k=n;k>=0;k--)tail[k]=tail[k+1]+pB[k];let probability=0;for(let i=0;i<=n;i++){if(i/n-e<=uniform)continue;let j=Math.max(0,Math.floor(n*(uniform+e))+1,Math.ceil(i+n*(ed-margin)-1e-10));if(j<=n)probability+=pA[i]*tail[j];}return {n,probability,halfwidthRate:e,halfwidthDifference:ed};}
 let threshold=Math.max(Math.floor(log/(2*(p0-uniform)**2))+1,Math.floor(log/(2*(p1-uniform)**2))+1,Math.floor(log/(margin+p1-p0)**2)+1);
 return {schema:"tg-shor-application-cpu-v1",scope:"archived public toy order-finding histograms and illustrative fixed-model shot planning; no hardware run or transfer claim",pubs:allPubs.length,algorithmArms:rows.length,profiles,coordinateChecks,countChecks,foldChecks,idealMaxAbsError:idealError,idealAccepted:dot(accept,ideal),histograms:rows,ramsey:{shots,rawChecks,pooled:{real,imag,modulus:r,phaseDegrees:theta*180/Math.PI},times,separations,family:K,alpha,fixedMeanSeparationShotsPerCell:planN,illustrativeAllCellShots:planN*K},recycling:{family:7,alpha,p0,p1,uniform,margin,expectedPointBoundsThreshold:threshold,power:[2048,4096,8192,16384].map(n=>({observedPointRates:power(n,p1),hypotheticalCandidate33pct:power(n,.33)}))}};
}
const input={};
for(const [k,v] of Object.entries(specs)){
 const bytes=fs.readFileSync(new URL('../../../'+v.path,import.meta.url));
 const hash=createHash('sha1').update('blob '+bytes.length+'\\0'.replace('\\0','\0')).update(bytes).digest('hex');
 if(hash!==v.blob)throw Error('input blob mismatch '+k);
 input[k]=JSON.parse(bytes.toString());
}
console.log(JSON.stringify(compute(input),null,2));
