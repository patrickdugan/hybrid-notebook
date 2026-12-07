// Finite synthetic period-distribution pilot, CPU only.
function run(){
 const cfg={periods:Array.from({length:30},(_,i)=>i+2),coarse_m:4,full_m:6,coarse_shots:16,refinement_shots:48,full_shots:64,posterior_threshold:.99,decoder_uniform_mix:.20,actual_uniform_mix:[.20,.40],trials_per_period:128,seed:431230};
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)};
 function rng(seed){let t=seed>>>0;return()=>{t=(t+0x6D2B79F5)>>>0;let x=Math.imul(t^(t>>>15),1|t);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296}}
 // Integer cosine coefficients after folding d with Q-d. Divide by Q^2.
 function coefficients(r,Q){
   const c=Array(Q/2+1).fill(0);c[0]=Q;
   for(let d=r;d<Q;d+=r)c[Math.min(d,Q-d)]+=2*(Q-d);
   return c;
 }
 function cosineProb(c,Q){
   return Array.from({length:Q},(_,y)=>c.reduce((s,w,k)=>s+w*Math.cos(2*Math.PI*k*y/Q),0)/(Q*Q));
 }
 function direct(r,Q){
   const groups=Array.from({length:r},()=>[]);
   for(let x=0;x<Q;x++)groups[x%r].push(x);
   return Array.from({length:Q},(_,y)=>groups.reduce((s,xs)=>{let re=0,im=0;for(const x of xs){re+=Math.cos(2*Math.PI*x*y/Q);im+=Math.sin(2*Math.PI*x*y/Q)}return s+re*re+im*im},0)/(Q*Q));
 }
 function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t}return a}
 function exactRank(A){
   const a=A.map(row=>row.map(BigInt));let rank=0;
   for(let j=0;j<a[0].length&&rank<a.length;j++){
     let k=rank;while(k<a.length&&a[k][j]===0n)k++;if(k===a.length)continue;
     [a[rank],a[k]]=[a[k],a[rank]];
     for(let i=rank+1;i<a.length;i++){
       if(a[i][j]===0n)continue;
       const u=a[rank][j],v=a[i][j];for(let l=j;l<a[i].length;l++)a[i][l]=u*a[i][l]-v*a[rank][l];
       const d=a[i].reduce(gcd,0n);if(d>1n)for(let l=j;l<a[i].length;l++)a[i][l]/=d;
     }rank++;
   }return rank;
 }
 function mixed(p,e){return p.map(x=>(1-e)*Math.max(0,x)+e/p.length)}
 function cdf(p){let s=0;const v=p.map(x=>s+=x);ck(Math.abs(s-1)<1e-9,"cdf normalization");v[v.length-1]=1;return v}
 function draw(c,rand){const u=rand();let l=0,h=c.length-1;while(l<h){const m=(l+h)>>1;if(u<c[m])h=m;else l=m+1}return l}
 const R=cfg.periods,Q1=1<<cfg.coarse_m,Q2=1<<cfg.full_m;
 const ranks={},dictionary={};let maxerr=0,checks=0;
 for(const Q of [Q1,Q2]){
   const C=R.map(r=>coefficients(r,Q)),P=C.map(c=>cosineProb(c,Q));
   for(let i=0;i<R.length;i++){const ref=direct(R[i],Q);ck(Math.abs(P[i].reduce((s,x)=>s+x,0)-1)<1e-10,"normalization");for(let y=0;y<Q;y++){maxerr=Math.max(maxerr,Math.abs(P[i][y]-ref[y]));ck(Math.abs(P[i][y]-ref[y])<1e-10,"DFT identity");checks++}}
   const uniformRows=R.filter((_,i)=>C[i].slice(1).every(x=>x===0));
   ck(JSON.stringify(uniformRows)===JSON.stringify(R.filter(r=>r>=Q)),"coarse alias class");
   ranks[Q]={rows:R.length,columns:Q,folded_columns:Q/2+1,exact_rational_rank:exactRank(C),uniform_periods:uniformRows};
   dictionary[Q]=P;
 }
 const log1=dictionary[Q1].map(p=>mixed(p,cfg.decoder_uniform_mix).map(Math.log)),log2=dictionary[Q2].map(p=>mixed(p,cfg.decoder_uniform_mix).map(Math.log));
 function score(hist,L){return L.map(row=>row.reduce((s,x,i)=>s+hist[i]*x,0))}
 function winner(log){let k=0;for(let i=1;i<log.length;i++)if(log[i]>log[k])k=i;const mass=1/log.reduce((s,x)=>s+Math.exp(x-log[k]),0);return {period:R[k],posterior:mass,accepted:mass>=cfg.posterior_threshold}}
 const rand=rng(cfg.seed),all={};
 for(const noise of cfg.actual_uniform_mix){
   const groups={all:{},short:{},aliased:{}};
   const empty=()=>({trials:0,correct:0,wrong:0,abstain:0,top1:0,shots:0,counting_qubit_shots:0,control_work_qubit_shots:0,windows:0,early_stops:0});
   const update=(group,arm,w,truth,s1,s2,early)=>{const a=groups[group][arm]??(groups[group][arm]=empty());a.trials++;a.top1+=+(w.period===truth);if(!w.accepted)a.abstain++;else if(w.period===truth)a.correct++;else a.wrong++;a.shots+=s1+s2;a.counting_qubit_shots+=cfg.coarse_m*s1+cfg.full_m*s2;a.control_work_qubit_shots+=(cfg.coarse_m+6)*s1+(cfg.full_m+6)*s2;a.windows+=+(s1>0)+ +(s2>0);a.early_stops+=+early};
   for(let i=0;i<R.length;i++){
     const truth=R[i],cdf1=cdf(mixed(dictionary[Q1][i],noise)),cdf2=cdf(mixed(dictionary[Q2][i],noise));
     for(let rep=0;rep<cfg.trials_per_period;rep++){
       const a=Array(Q1).fill(0),b=Array(Q2).fill(0),full=Array(Q2).fill(0);
       for(let j=0;j<cfg.coarse_shots;j++)a[draw(cdf1,rand)]++;
       for(let j=0;j<cfg.full_shots;j++){const y=draw(cdf2,rand);full[y]++;if(j<cfg.refinement_shots)b[y]++}
       const s1=score(a,log1),s2=score(b,log2),combined=s1.map((x,k)=>x+s2[k]),first=winner(s1),fixed=winner(combined),long=winner(score(full,log2)),short=winner(s2);
       const stratum=truth<Q1?"short":"aliased";
       for(const g of ["all",stratum]){
         update(g,"full64",long,truth,0,64,false);
         update(g,"full48",short,truth,0,48,false);
         update(g,"fixed16_48",fixed,truth,16,48,false);
         if(first.accepted)update(g,"adaptive16_48",first,truth,16,0,true);
         else update(g,"adaptive16_48",fixed,truth,16,48,false);
       }
     }
   }
   for(const group of Object.values(groups))for(const a of Object.values(group)){ck(a.correct+a.wrong+a.abstain===a.trials,"outcome accounting");a.accepted_correct_rate=a.correct/a.trials;a.accepted_wrong_rate=a.wrong/a.trials;a.top1_rate=a.top1/a.trials;a.mean_shots=a.shots/a.trials;a.mean_counting_qubit_shots=a.counting_qubit_shots/a.trials;a.mean_control_work_qubit_shots=a.control_work_qubit_shots/a.trials;a.mean_windows=a.windows/a.trials;a.early_stop_rate=a.early_stops/a.trials}
   all[noise.toFixed(2)]=groups;
 }
 return {scope:"finite synthetic hidden-period Fourier samples, no modular factoring or hardware data; rank and sampling proxy only",config:cfg,exact_cosine_interface:ranks,direct_DFT_checks:checks,max_abs_error:maxerr,results:all,hardware:false,tpu_measured:false};
}
console.log(JSON.stringify(run(),null,2));
