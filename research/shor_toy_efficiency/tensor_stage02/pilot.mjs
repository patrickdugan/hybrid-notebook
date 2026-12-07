// Synthetic coherent versus recycled/blockwise Fourier readout. CPU only.
function run(){
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)};
 function mag2(n,num,den){
   if(n===0)return 0;
   const a=((num%den)+den)%den;
   if(a===0)return n*n;
   const z=Math.sin(Math.PI*((n*a)%den)/den)/Math.sin(Math.PI*a/den);
   return z*z;
 }
 function coherent(r,m){
   const Q=2**m,n=Math.floor(Q/r),rem=Q%r;
   return Array.from({length:Q},(_,y)=>(rem*mag2(n+1,r*y,Q)+(r-rem)*mag2(n,r*y,Q))/(Q*Q));
 }
 function explicit(r,m){
   const Q=2**m,groups=Array.from({length:r},()=>[]);
   for(let x=0;x<Q;x++)groups[x%r].push(x);
   return Array.from({length:Q},(_,y)=>groups.reduce((s,g)=>{let re=0,im=0;for(const x of g){re+=Math.cos(2*Math.PI*x*y/Q);im+=Math.sin(2*Math.PI*x*y/Q)}return s+re*re+im*im},0)/(Q*Q));
 }
 function kernel(r,m,j,i,b,y){
   const B=2**b,den=r*2**(i+b),prefix=y%2**(i+b);
   return mag2(B,2**m*j-r*prefix,den)/(B*B);
 }
 function recycled(r,m,width,resetLabel=false){
   const Q=2**m,blocks=[];
   for(let i=0;i<m;i+=width)blocks.push([i,Math.min(width,m-i)]);
   return Array.from({length:Q},(_,y)=>{
     if(resetLabel){
       let p=1;
       for(const [i,b] of blocks){let v=0;for(let j=0;j<r;j++)v+=kernel(r,m,j,i,b,y);p*=v/r}
       return p;
     }
     let p=0;
     for(let j=0;j<r;j++){
       let v=1;for(const [i,b] of blocks)v*=kernel(r,m,j,i,b,y);p+=v;
     }
     return p/r;
   });
 }
 const tv=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/2;
 const maxdiff=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 function checkP(p){ck(p.every(x=>Number.isFinite(x)&&x>=-1e-13&&x<=1+1e-13),"probability domain");ck(Math.abs(p.reduce((s,x)=>s+x,0)-1)<2e-11,"normalization")}
 const cases=[],resetControls=[];let checks=0,maxAbs=0,maxTV=0,directChecks=0,maxDirect=0;
 for(const m of [4,6,8,11]){
   const periods=m<=6?Array.from({length:30},(_,i)=>i+2):[2,3,4,5,7,11,13,17,23,31];
   for(const r of periods){
     const c=coherent(r,m);checkP(c);
     if(m<=6){const p=explicit(r,m);checkP(p);maxDirect=Math.max(maxDirect,maxdiff(c,p));directChecks+=p.length;ck(maxdiff(c,p)<1e-11,"explicit DFT "+r+"/"+m)}
     for(const width of [...new Set([1,2,3,4,6,m].filter(x=>x<=m))]){
       const p=recycled(r,m,width);checkP(p);
       const err=maxdiff(c,p),d=tv(c,p);
       ck(err<1e-11&&d<1e-10,"coherent equivalence "+r+"/"+m+"/"+width);
       checks+=p.length;maxAbs=Math.max(maxAbs,err);maxTV=Math.max(maxTV,d);cases.push({m,r,width,checked_bins:p.length,max_abs_error:err,total_variation:d});
     }
   }
 }
 for(const [r,m] of [[3,6],[5,6],[7,8],[11,8],[13,11],[16,6]]){
   for(const b of [1,2,3]){
     const c=coherent(r,m),p=recycled(r,m,b,true);checkP(p);
     resetControls.push({r,m,width:b,tv_if_label_refreshed_per_block:tv(c,p)});
   }
 }
 ck(resetControls.find(x=>x.r===3&&x.m===6&&x.width===1).tv_if_label_refreshed_per_block>.1,"reset negative control");
 ck(resetControls.filter(x=>x.r===16).every(x=>x.tv_if_label_refreshed_per_block<1e-11),"dyadic control");
 const resources=[];
 for(const b of [1,2,3,4,6,11]){
   const blocks=[];for(let i=0;i<11;i+=b)blocks.push(Math.min(b,11-i));
   const rotations=blocks.reduce((s,n)=>s+n*(n-1)/2,0);
   resources.push({m:11,illustrative_work_wires:6,block_width:b,block_sizes:blocks,peak_logical_wires:6+b,controlled_power_invocations:11,internal_controlled_qft_rotations:rotations,cross_block_feedback_terms:55-rotations,conditional_phase_rotations_if_aggregated:11-blocks[0],recycled_wire_resets:11-blocks[0],midcircuit_block_readouts:blocks.length-1});
 }
 return {scope:"synthetic periodic Fourier samples, analytic probability equivalence and logical resource counts; no physical circuit, factoring workload or accelerator timing",case_count:cases.length,probability_checks:checks,explicit_dft_checks:directChecks,max_abs_error:maxAbs,max_total_variation:maxTV,max_explicit_dft_error:maxDirect,cases,reset_negative_controls:resetControls,resource_model:resources,hardware:false};
}
console.log(JSON.stringify(run(),null,2));
