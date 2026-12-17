'use strict';
// Exploratory post-ATD-07 cluster diagnostic, not certified eigenvalue counting.
function clusterMain(p){
 const lo=10,hi=45,gap=.05,weightFloor=.0002,matchRadius=.03,countTol=.2;
 let checks=0;
 const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const h=r=>(Math.sin(r/8)/(r/8))**4;
 const W=(r,label)=>h(r)*(label==='B'?2*Math.cosh(1/8)-2*Math.cos(r/4):1);
 // Deweight reflected-pair weights individually; skip weakly visible modes.
 function analyze(r){
  const atoms=r.atoms.filter(a=>a.freq>=lo&&a.freq<=hi&&h(a.freq)>=weightFloor).map(a=>({...a,countMass:a.weight/(2*W(a.freq,r.label))}));
  const out=[];
  for(const a of atoms){
   const c=out.at(-1);
   if(c&&a.freq-c.max<=gap){
    c.freq=(c.freq*c.mass+a.freq*a.countMass)/(c.mass+a.countMass);c.mass+=a.countMass;c.max=a.freq;c.nodes++;
   }else out.push({freq:a.freq,mass:a.countMass,min:a.freq,max:a.freq,nodes:1});
  }
  return {label:r.label,N:r.N,step:r.step,T:r.horizon,clusters:out,accepted:out.filter(c=>Math.abs(c.mass-1)<=countTol)};
 }
 const rows=p.arithmetic.map(analyze);
 // Require all FOUR sections at common horizon 2 or 4, both filters, two meshes.
 // Fix frequency/count gates before attaching reference ordinates.
 const consensus=[];
 for(const T of [2,4]){
  const group=rows.filter(r=>r.T===T&&((T===2&&[1/16,1/32,1/64].includes(r.step))||(T===4&&[1/16,1/32].includes(r.step))));
  ck(group.length===(T===2?6:4),'matched horizon group');
  const base=group[0],found=[];
  for(const a of base.accepted){
   const members=group.map(r=>r.accepted.filter(c=>Math.abs(c.freq-a.freq)<=matchRadius));
   if(members.every(x=>x.length===1)){
    const m=members.map(x=>x[0]),freq=m.reduce((s,x)=>s+x.freq,0)/m.length;
    const spread=Math.max(...m.map(x=>x.freq))-Math.min(...m.map(x=>x.freq));
    if(spread>matchRadius)continue;
    found.push({freq,spread,mass_min:Math.min(...m.map(x=>x.mass)),mass_max:Math.max(...m.map(x=>x.mass)),members:m.length});
   }
  }
  consensus.push({T,sections:group.length,found});
 }
 // Known ordinates only at this reporting stage.
 const zs=[14.134725141734695,21.022039638771556,25.01085758014569,30.424876125859512,32.93506158773919,37.586178158825675,40.9187190121475,43.327073280915];
 for(const c of consensus)for(const v of c.found){v.reference=zs.reduce((u,z)=>Math.abs(z-v.freq)<Math.abs(u-v.freq)?z:u,zs[0]);v.error=Math.abs(v.reference-v.freq);}
 // Determinant of just the accepted consensus modes, on the imaginary axis.
 // Comparison to matched reference factors ONLY, not the full Riemann Xi.
 for(const c of consensus)c.partial_log_product=[5,10,20].map(y=>{
  let est=c.found.reduce((s,v)=>s+Math.log1p(y*y/(v.freq*v.freq)),0),ref=c.found.reduce((s,v)=>s+Math.log1p(y*y/(v.reference*v.reference)),0);
  return {y,estimated:est,matched_reference:ref,difference:est-ref};
 });
 return {schema:'ATD-08-clusters/v1',checks,lo,hi,gap,weightFloor,matchRadius,countTol,rows,consensus,scope:'Exploratory post-ATD07 diagnostic using its binary64 atom data. No certified nodes/counts, no full Xi product, no training on reference ordinates.'};
}
function serialize(x){return JSON.stringify(x,null,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');process.stdout.write(serialize(clusterMain(JSON.parse(fs.readFileSync(process.argv[2]||__dirname+'/../arith_tensor_dynamics_07/receipt.json','utf8')))));}
