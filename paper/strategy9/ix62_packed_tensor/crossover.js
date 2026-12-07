"use strict";
// Independent signed Pauli scatter oracle and packed traversal comparison.
// Logical operation counts, not elapsed time or accelerator throughput.
function assert(x,m){if(!x)throw Error(m)}
function oracle(gates,n){
 let v=new Map(),D=1n;
 for(let j=0;j<2**n;j++){let p=0;for(let k=0;k<n;k++)if(j&(1<<k))p|=3<<(2*k);v.set(p,1n)}
 // I,X,Y,Z site multiplication phase (power of i), independent table.
 const phase=[[0,0,0,0],[0,0,1,3],[0,3,0,1],[0,1,3,0]];
 let lanes=0,peak=v.size;const support=[v.size];
 for(const g of gates){
  const next=new Map(),d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s);D*=d;
  function add(k,x){if(x===0n)return;const y=(next.get(k)||0n)+x;if(y===0n)next.delete(k);else next.set(k,y)}
  for(const [p,x] of v){
   lanes++;let ph=0;for(let i=0;i<n;i++)ph+=phase[(g.p>>>(2*i))&3][(p>>>(2*i))&3];
   if(ph%2===0)add(p,d*x);
   else{add(p,c*x);add(p^g.p,ph%4===1?s*x:-s*x)}
  }
  v=next;peak=Math.max(peak,v.size);support.push(v.size);
 }
 return {value:p=>v.get(p)||0n,D,lanes,peak,support,size:v.size}
}
const thresholds=[0,.25,.5,.75,1];
function study(P,E){
 const rows=[];let exact=0,checks=0;
 for(const n of [4,6,8])for(const root of [0,1,2,3,4,5]){
  const gates=P.circuit(root,n).gates,cut=gates.length-1,truth=oracle(gates,n),L=4**n;
  const arms=[];
  for(const threshold of thresholds){
   const k=E.createPacked(gates,n,cut,{threshold,format:"f64"}),r=k.advance(1000000000,1),s=k.snapshot();
   assert(r.ready&&r.spent===s.visits+s.graphOps,"full ledger");checks++;
   assert(k.den(cut)===truth.D&&k.support().length===truth.size,"oracle denominator/support");checks++;
   for(let p=0;p<L;p++){assert(k.value(p)===truth.value(p),"independent scatter equality "+n+"/"+root+"/"+p);exact++}
   arms.push({threshold,work:r.spent,visits:s.visits,ops:s.graphOps,setup:s.packedSetup,dense:s.packedDense,sparse:s.packedSparse,support:s.packedSupport,peakSupport:s.packedPeakSupport,bytes:s.packedBytes});
  }
  rows.push({n,root,kind:root%3,depth:gates.length,den:String(truth.D),scatterLanes:truth.lanes,peakSupport:truth.peak,supportByLayer:truth.support,arms});
 }
 const exactFull=[];
 // Pay for every scalar publication, then compare to each independent full
 // backward certificate (six qubits). All terms are nonidentity.
 for(let root=36;root<60;root++){
  const f=P.circuit(root),roster=P.workload(),k=E.createPacked(f.gates,6,f.gates.length-1,{threshold:.75}),r=k.advance(1000000000,1);
  assert(r.ready,"full comparator");checks++;
  const D=k.den(f.gates.length-1),den=100n*D,unit=1n<<40n;
  const floor=(a,b)=>a<0n&&a%b!==0n?a/b-1n:a/b;
  for(const {p} of roster.terms){
   const a=k.value(p)*92n,lo=Number(floor(a*unit,den))/Number(unit),hi=Number(-floor(-a*unit,den))/Number(unit),c=P.certificate(f.gates,p,4096,8,8,6);
   assert(c.exactIdeal&&c.interval[0]===lo&&c.interval[1]===hi,"full observable publication");checks++;
  }
  const s=k.snapshot();
  exactFull.push({root,work:r.spent+roster.terms.length,preparation:r.spent,publication:roster.terms.length,visits:s.visits,ops:s.graphOps,setup:s.packedSetup,peakSupport:s.packedPeakSupport,bytes:s.packedBytes,terms:roster.terms.length});
 }
 const aggregates=[];
 for(const n of [4,6,8])for(const threshold of thresholds){
  const a=rows.filter(r=>r.n===n).map(r=>r.arms.find(x=>x.threshold===threshold));
  aggregates.push({n,threshold,work:a.reduce((s,x)=>s+x.work,0),visits:a.reduce((s,x)=>s+x.visits,0),ops:a.reduce((s,x)=>s+x.ops,0),setup:a.reduce((s,x)=>s+x.setup,0),dense:a.reduce((s,x)=>s+x.dense,0),sparse:a.reduce((s,x)=>s+x.sparse,0),bytes:Math.max(...a.map(x=>x.bytes))});
 }
 return {schema:"ix62-crossover-v1",exact,checks,aggregates,rows,exactFull};
}
module.exports={study};
if(require.main===module)console.log(JSON.stringify(study(require("../ix56_quantum_observable_notebook/quantum"),require("./engine"))));
