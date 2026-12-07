"use strict";
// Exact combinatorial audit of immediate predecessor symmetry at a branching Pauli rotation.
function assert(x,m){if(!x)throw Error(m)}
function anti(g,p,n){let parity=0;for(let i=0;i<n;i++){const a=(g>>>(2*i))&3,b=(p>>>(2*i))&3;parity^=+(a!==0&&b!==0&&a!==b)}return parity===1}
function audit(maxN=4){
 const rows=[];
 for(let n=1;n<=maxN;n++){
  const L=4**n;let generators=0,pairs=0,subsetChecks=0;
  for(let g=1;g<L;g++){
   generators++;const pred=Array.from({length:L},()=>[]);
   for(let p=0;p<L;p++){pred[p].push(p);if(anti(g,p,n))pred[p^g].push(p)}
   for(let p=0;p<L;p++)if(anti(g,p,n)&&p<(p^g)){
    const r=p^g,A=pred[p],B=pred[r];pairs++;
    assert(anti(g,r,n)&&A.length===2&&B.length===2&&A.every((x,i)=>x===B[i])&&A[0]===p&&A[1]===r,"paired predecessors");
    for(let mask=0;mask<4;mask++){
     const count=xs=>xs.reduce((s,x)=>s+((mask>>(x===p?0:1))&1),0);
     assert(count(A)===count(B),"partial expansion symmetry");subsetChecks++
    }
   }
  }
  rows.push({n,generators,pairs,subsetChecks})
 }
 return {schema:"ix61-fanout-symmetry-v1",rows,pairs:rows.reduce((s,r)=>s+r.pairs,0),subsetChecks:rows.reduce((s,r)=>s+r.subsetChecks,0)}
}
module.exports={audit};
if(require.main===module)console.log(JSON.stringify(audit()));
