// Exact generic bipartite-state boundary audit. No external dependencies.
function run(){
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const pop=x=>{let n=0;while(x){x&=x-1;n++}return n};
  const parityWeight=(out,y,mask)=>{const t=pop(y&mask);return t%2?1:((pop(out&mask)+t/2)%2?0:2)};
  const rows=[];let outcomeChecks=0,marginalChecks=0,normalizationChecks=0;
  for(let m=1;m<=6;m++){
    const L=1<<m,D=L*L,mask=L-1,all=D-1;
    const patterns=[0,all,Array.from({length:2*m},(_,i)=>i%2?1<<i:0).reduce((a,b)=>a|b,0),mask,1,1|(1<<m)];
    for(const family of ["local_ghz_product","shared_ghz","crossing_bell_product"]){
      const support=family==="local_ghz_product"?[0,mask,mask*L,all]:family==="shared_ghz"?[0,all]:Array.from({length:L},(_,i)=>i*L+i);
      const R=family==="local_ghz_product"?1:support.length,S=support.length;
      const label=i=>R===1?0:i;
      const supp=new Set(support);
      for(let side=0;side<2;side++){
        const red=new Int32Array(L*L),deph=new Int32Array(L*L);
        for(let i=0;i<S;i++)for(let j=0;j<S;j++){
          const a=side?support[i]%L:support[i]>>m,b=side?support[j]%L:support[j]>>m;
          const ea=side?support[i]>>m:support[i]%L,eb=side?support[j]>>m:support[j]%L;
          if(ea===eb){red[a*L+b]++;if(label(i)===label(j))deph[a*L+b]++}
        }
        for(let k=0;k<red.length;k++){check(red[k]===deph[k],"marginal");marginalChecks++}
      }
      let z0=0,z1=0;
      for(let o=0;o<D;o++){const a=supp.has(o)?1:0,b=support.filter(x=>x===o).length;check(a===b,"Z");z0+=a;z1+=b;outcomeChecks+=2}
      check(z0===S&&z1===S,"Z norm");normalizationChecks+=2;
      const resultPatterns=[];
      for(const y of patterns){
        let tvNum=0,sumIdeal=0,sumDeph=0;
        const re=new Int32Array(R),im=new Int32Array(R);
        for(let o=0;o<D;o++){
          re.fill(0);im.fill(0);
          for(let i=0;i<S;i++){
            const x=support[i],q=pop(y&x)%4,sign=pop(o&x)%2?-1:1,g=label(i);
            if(q===0)re[g]+=sign;else if(q===1)im[g]-=sign;else if(q===2)re[g]-=sign;else im[g]+=sign;
          }
          let a=0,b=0,c=0;for(let g=0;g<R;g++){a+=re[g];b+=im[g];c+=re[g]*re[g]+im[g]*im[g]}
          const ideal=a*a+b*b;
          let w=1;
          if(family==="local_ghz_product")w=parityWeight(o,y,mask)*parityWeight(o,y,mask<<m);
          else if(family==="shared_ghz")w=parityWeight(o,y,all);
          else for(let i=0;i<m;i++)w*=parityWeight(o,y,(1<<i)|(1<<(m+i)));
          check(ideal===S*w,"ideal distribution");check(c===S*(R===1?w:1),"dephased distribution");outcomeChecks+=2;
          sumIdeal+=ideal;sumDeph+=c;tvNum+=Math.abs(ideal-c);
        }
        check(sumIdeal===D*S&&sumDeph===D*S,"XY norm");normalizationChecks+=2;
        resultPatterns.push({y_mask:y,tv:tvNum/(2*D*S)});
      }
      check(resultPatterns[0].tv===1-1/R,"X TV equals trace distance");
      rows.push({family,total_qubits:2*m,sites_per_party:m,schmidt_rank:R,entropy_ebits:Math.log2(R),classicalized_fidelity:1/R,trace_distance:1-1/R,computational_basis_tv:0,xy_patterns:resultPatterns});
    }
  }
  return {scope:"generic bipartite stabilizer states; exact integer probability arithmetic; no cryptographic operations, distributed execution, or hardware forecasts",cases:rows.length,outcome_checks:outcomeChecks,reduced_matrix_entry_checks:marginalChecks,normalization_checks:normalizationChecks,rows};
}
process.stdout.write(JSON.stringify(run(),null,2)+'\n');
