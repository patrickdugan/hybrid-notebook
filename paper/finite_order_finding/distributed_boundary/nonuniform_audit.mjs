// Generic fixed-diagonal coherence diagnostic. Node.js; no dependencies.
function run(){
 const ck=(c,m)=>{if(!c)throw Error(m)};
 const sum=a=>a.reduce((s,x)=>s+x,0);
 const phase=[[1,0],[0,1],[-1,0],[0,-1]];
 const M=4,rows=[];
 let entries=0,diagonals=0,fidelityChecks=0,certificateChecks=0,symmetryChecks=0,modelChecks=0;
 for(const R of [2,4,8,16,32,64]){
  const profiles={flat:Array(R).fill(1),ramp:Array.from({length:R},(_,i)=>i+1),concentrated:Array.from({length:R},(_,i)=>i===0?R*R:1)};
  const z=Array(R).fill(0),split=z.map((_,i)=>i<R/2?0:2),ramp=z.map((_,i)=>i%4),tail=z.map((_,i)=>i===R-1?2:0);
  const models={
   ideal:[[4,z]],dephase25:[[3,z],[1,null]],dephase50:[[2,z],[2,null]],dephase100:[[4,null]],
   split_flip:[[4,split]],split_mixture:[[2,z],[2,split]],tail_flip:[[4,tail]],quadrature_ramp:[[4,ramp]],
   mixed_phase:[[1,z],[1,split],[1,ramp],[1,null]]
  };
  for(const [profile,w] of Object.entries(profiles)){
   const W=sum(w),Q=sum(w.map(x=>x*x)),den=M*W*W;
   for(const [model,arms] of Object.entries(models)){
    ck(sum(arms.map(a=>a[0]))===M,"mixture");
    const C=Array.from({length:R},()=>Array(R).fill(0)),I=Array.from({length:R},()=>Array(R).fill(0));
    let weighted=0;
    for(let i=0;i<R;i++)for(let j=0;j<R;j++){
      for(const [a,v] of arms){
       if(v===null){if(i===j)C[i][j]+=a;}
       else{const [re,im]=phase[(v[i]-v[j]+4)%4];C[i][j]+=a*re;I[i][j]+=a*im;}
      }
      ck(C[i][j]**2+I[i][j]**2<=M*M,"coherence magnitude");
      entries++;
      if(i===j){ck(C[i][j]===M&&I[i][j]===0,"diagonal");diagonals++}
      weighted+=w[i]*w[j]*C[i][j];
    }
    for(let i=0;i<R;i++)for(let j=0;j<R;j++){ck(C[i][j]===C[j][i]&&I[i][j]===-I[j][i],"Hermiticity");symmetryChecks++}
    let direct=0;
    for(const [a,v] of arms){
     if(v===null){direct+=a*Q;continue}
     let re=0,im=0;
     for(let i=0;i<R;i++){re+=w[i]*phase[v[i]][0];im+=w[i]*phase[v[i]][1]}
     direct+=a*(re*re+im*im);
    }
    ck(direct===weighted&&weighted>=0&&weighted<=den,"fidelity");fidelityChecks++;
    const E=den-weighted;
    const star=sum(w.map((v,i)=>v*(M-C[0][i])));
    const lower=2*w[0]*star,upper=Math.min(den,2*W*star);
    ck(lower<=E&&E<=upper,"star certificate");
    const firstLower=2*w[0]*w[1]*(M-C[0][1]);
    ck(firstLower<=E,"first pair lower");certificateChecks+=2;
    if(model.startsWith("dephase")){
      const lambda=Number(model.slice(7))/100;
      ck(E===M*lambda*(W*W-Q),"uniform dephasing law");modelChecks++;
    }
    if(model==="ideal"){ck(E===0&&upper===0,"identity");modelChecks++}
    if(profile==="flat"&&R>=4&&model==="split_flip"){ck(E===den&&C[0][1]===M,"single pair false pass");modelChecks++}
    rows.push({R,profile,model,weights_sum:W,denominator:den,fidelity_numerator:weighted,infidelity_numerator:E,first_pair_loss_numerator:M-C[0][1],star_lower_numerator:lower,star_upper_numerator:upper,star_pairs:R-1,fidelity:weighted/den,infidelity:E/den,star_lower:lower/den,star_upper:upper/den});
   }
  }
 }
 const traps=rows.filter(r=>r.model!=="ideal"&&r.first_pair_loss_numerator===0&&r.infidelity_numerator>0);
 const starFalsePasses=rows.filter(r=>r.star_upper_numerator===0&&r.infidelity_numerator>0);
 ck(starFalsePasses.length===0,"star zero error");
 return {scope:"Generic maximally correlated bipartite state diagnostics; exact integer arithmetic; no cryptographic operations, register optimization, hardware, or network execution",cases:rows.length,coherence_entry_checks:entries,diagonal_checks:diagonals,hermiticity_checks:symmetryChecks,fidelity_checks:fidelityChecks,certificate_checks:certificateChecks,model_checks:modelChecks,first_pair_false_passes:traps.length,star_zero_false_passes:starFalsePasses.length,rows};
}
process.stdout.write(JSON.stringify(run(),null,2)+'\n');
