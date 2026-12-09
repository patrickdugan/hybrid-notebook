// Generic projected-state fidelity diagnostic. Node.js; no dependencies.
function run(){
 const ck=(x,m)=>{if(!x)throw Error(m)},sum=a=>a.reduce((s,v)=>s+v,0),phase=[[1,0],[0,1],[-1,0],[0,-1]];
 const counts={cases:0,projection_entry_checks:0,trace_checks:0,fidelity_equalities:0,ceiling_checks:0,interval_checks:0,naive_applicable:0,naive_false_lower:0,naive_false_upper:0,naive_zero_loss_false_pass:0,zero_survival_cases:0,missing_label_cases:0,corrected_violations:0};
 const groups={}, examples=[];
 for(const R of [2,8,32,64]){
  const z=Array(R).fill(0),split=z.map((_,i)=>i<R/2?0:2),ramp=z.map((_,i)=>i%4);
  const models={ideal:[[4,z]],dephase25:[[3,z],[1,null]],dephase100:[[4,null]],split_flip:[[4,split]],quadrature:[[4,ramp]],mixed:[[1,z],[1,split],[1,ramp],[1,null]]};
  for(const [profile,a] of Object.entries({flat:Array(R).fill(1),ramp:z.map((_,i)=>i+1),concentrated:z.map((_,i)=>i===0?R:1)})){
   const A=sum(a.map(x=>x*x));
   const pops={matched:a.slice(),reversed:a.slice().reverse(),shifted:a.map((x,i)=>x+(i<R/2?2:0)),drop_anchor:a.map((x,i)=>i===0?0:x),single_tail:a.map((_,i)=>i===R-1?1:0)};
   for(const [pop,b] of Object.entries(pops)){
    const B=sum(b.map(x=>x*x)),w=a.map((x,i)=>x*b[i]),W=sum(w),anchor=b.findIndex(x=>x>0);
    ck(A>0&&B>0&&W>0&&anchor>=0,"nonempty support");
    const missing=b.some(x=>x===0);
    for(const [model,arms] of Object.entries(models)){
     let contract=0,direct=0,trace=0,star=0,oldstar=0;
     for(let i=0;i<R;i++)for(let j=0;j<R;j++){
      let re=0,im=0;
      for(const [t,v] of arms){
       if(v===null){if(i===j)re+=t}
       else{const u=phase[(v[i]-v[j]+4)%4];re+=t*u[0];im+=t*u[1]}
      }
      const reRho=b[i]*b[j]*re,imRho=b[i]*b[j]*im;
      ck(reRho*reRho+imRho*imRho<=16*b[i]*b[i]*b[j]*b[j],"projected Cauchy-Schwarz");
      counts.projection_entry_checks++;
      contract+=a[i]*a[j]*reRho;
      if(i===j)trace+=reRho;
      if(i===anchor)star+=w[j]*(4-re);
      if(i===0)oldstar+=a[j]*a[j]*(4-re);
     }
     for(const [t,v] of arms){
      if(v===null){direct+=t*sum(w.map(x=>x*x));continue}
      let re=0,im=0;
      for(let j=0;j<R;j++){re+=w[j]*phase[v[j]][0];im+=w[j]*phase[v[j]][1]}
      direct+=t*(re*re+im*im);
     }
     ck(trace===4*B&&contract===direct,"projected trace or direct overlap");
     for(const k of [4,3,2,0]){
      const den=16*A*B,actual=k*direct,ceiling=4*k*W*W;
      const lower=Math.max(0,ceiling-2*k*W*star),upper=ceiling-2*k*w[anchor]*star;
      ck([den,actual,ceiling,lower,upper].every(Number.isSafeInteger),"safe integer");
      ck(k*trace+(4-k)*4*B===16*B,"unconditional trace");counts.trace_checks++;
      ck(actual===k*contract,"fidelity equality");counts.fidelity_equalities++;
      ck(0<=actual&&actual<=ceiling&&ceiling<=den,"population ceiling");counts.ceiling_checks++;
      ck(0<=lower&&lower<=actual&&actual<=upper&&upper<=ceiling,"corrected interval");counts.interval_checks++;
      counts.cases++;
      if(k===0)counts.zero_survival_cases++;
      if(missing)counts.missing_label_cases++;
      const oldden=4*A,oldlower=Math.max(0,oldden-2*oldstar);
      // Old upper bound 1-2*p0*S, with denominator 4*A^2.
      const oldUpperDen=4*A*A,oldupper=oldUpperDen-2*a[0]*a[0]*oldstar;
      let naiveLow=false,naiveHigh=false,naiveZero=false;
      if(!missing&&k>0){
       counts.naive_applicable++;
       naiveLow=BigInt(oldlower)*BigInt(den)>BigInt(actual)*BigInt(oldden);
       naiveHigh=BigInt(oldupper)*BigInt(den)<BigInt(actual)*BigInt(oldUpperDen);
       naiveZero=oldstar===0&&actual<den;
       counts.naive_false_lower+=+naiveLow;counts.naive_false_upper+=+naiveHigh;counts.naive_zero_loss_false_pass+=+naiveZero;
      }
      const g=groups[pop]??={cases:0,naive_applicable:0,naive_false_lower:0,naive_false_upper:0,naive_zero_loss_false_pass:0};
      g.cases++;g.naive_applicable+=+(!missing&&k>0);g.naive_false_lower+=+naiveLow;g.naive_false_upper+=+naiveHigh;g.naive_zero_loss_false_pass+=+naiveZero;
      if(R===64&&model==="ideal"&&((profile==="flat"&&pop==="matched"&&k===3)||(profile==="ramp"&&pop==="reversed"&&k===4)||(profile==="flat"&&pop==="single_tail"&&k===4)||(profile==="flat"&&pop==="drop_anchor"&&k===4)||(profile==="ramp"&&pop==="matched"&&k===0))||R===64&&profile==="concentrated"&&pop==="matched"&&model==="dephase100"&&k===3){
       examples.push({R,profile,pop,model,survival:k/4,anchor:k?anchor:null,fidelity:actual/den,population_ceiling:ceiling/den,lower:lower/den,upper:upper/den,naive_lower:!missing&&k>0?oldlower/oldden:null,naive_upper:!missing&&k>0?oldupper/oldUpperDen:null});
      }
     }
    }
   }
  }
 }
 ck(counts.naive_zero_loss_false_pass>0,"negative control required");
 return {scope:"Generic density-state fidelity diagnostics only; stipulated populations, correlated-support projection, synthetic phase mixtures and leakage into an orthogonal level. No network, device, cryptographic computation or resource estimates.",counts,groups,examples};
}
process.stdout.write(JSON.stringify(run(),null,2)+'\n');
