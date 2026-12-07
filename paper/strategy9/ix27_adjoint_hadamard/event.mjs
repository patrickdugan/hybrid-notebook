import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
function eventAudit(run,w){
  const ok=(a,m)=>{if(!a)throw Error(m)};
  function interval(a,r,d){
    ok(Number.isFinite(a)&&Number.isFinite(r)&&Number.isFinite(d)&&a>=0&&r>=0&&d>=0&&a<=r+1e-9,"norms");
    ok(Math.abs(1-r)<=d+1e-9,"inconsistent norm certificate");
    if(!r)return [0,1];
    const q=Math.max(0,Math.min(1,a*a/(r*r))),x=(d*d-(r-1)**2)/(4*r);
    const alpha=2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,x)))),beta=Math.asin(Math.sqrt(q));
    return [Math.sin(Math.max(0,beta-alpha))**2,Math.sin(Math.min(Math.PI/2,beta+alpha))**2];
  }
  let controls=0,seed=270419;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<4096;i++){const b=(Math.PI/2)*rand(),t=(Math.PI/2)*rand(),r=.2+1.6*rand(),p=Math.sin(t)**2,d=Math.hypot(Math.sin(t)-r*Math.sin(b),Math.cos(t)-r*Math.cos(b)),I=interval(r*Math.sin(b),r,d);ok(p>=I[0]-1e-12&&p<=I[1]+1e-12,"geometry control");controls++}
  const rows=[];
  for(const c of run.cases18()){
    const C=w.ctx(c.p,c.n);
    for(const mode of ["sweep","hybrid"]){
      const z=run.solve18(c,mode),r=w.gramNorm(C,z.M),events=[];
      for(const domain of ["freq","pos"]){
        const M=domain==="freq"?z.M:w.fft(C,z.M,-1);
        for(const l of [1,2,3,4,8,16,64,C.n].filter((x,i,a)=>x<=C.n&&a.indexOf(x)===i))for(const a of [0n,1n]){
          const P=new Map();
          for(const A of M.values()){const B=w.project(C,A,l,a);if(B)w.add(P,B)}
          const n=w.gramNorm(C,P),I=interval(n,r,z.errorBound),radius=(I[1]-I[0])/2;
          events.push({domain,l,a:String(a),proxyP:n*n,normalizedProxyP:Math.max(0,Math.min(1,n*n/(r*r))),lo:I[0],hi:I[1],midpoint:(I[1]+I[0])/2,radius,passes005:radius<=.005,projection_atom_calls:M.size,projected_atoms:P.size,gram_pairs:P.size*(P.size+1)/2});
        }
      }
      rows.push({id:c.id,group:c.group,p:c.p,n:c.n,mode,admitted:z.admitted,delta:z.errorBound,norm:r,atoms:z.M.size,endpoint_gram_pairs:z.M.size*(z.M.size+1)/2,old_universal_probability_error_bound:z.errorBound*(2+z.errorBound),cert005:events.filter(e=>e.passes005).length,nontrivial005:events.filter(e=>e.passes005&&e.proxyP>=.01&&e.proxyP<=.99).length,events});
    }
  }
  return {scope:"PINNED_HAD_QFT18_EVENT_INTERVALS_EXACT_ARITHMETIC_MODEL_BINARY64_EVALUATION",upstream_pin:"14e902728a77fe5fdb6a8292664e415a1d042151",geometry_controls:controls,workloads:rows.length,events:rows.reduce((s,r)=>s+r.events.length,0),cert005:rows.reduce((s,r)=>s+r.cert005,0),nontrivial005:rows.reduce((s,r)=>s+r.nontrivial005,0),rows};
}
const root=resolve(process.argv[2]||'.');
if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!=='14e902728a77fe5fdb6a8292664e415a1d042151') throw Error('Upstream pin mismatch');
const run=await import(pathToFileURL(resolve(root,'experiments/hadamard_qft/qft18/runner.mjs')).href);
const w=await import(pathToFileURL(resolve(root,'experiments/hadamard_qft/qft07/weyl_cells.mjs')).href);
console.log(JSON.stringify(eventAudit(run,w),null,2));
