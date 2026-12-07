import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
function pilot(parent,run,w,ledger,candidate,compiled){
const rows=[],target=.005;
const ok=(x,m)=>{if(!x)throw Error(m)};
function mid(a){return (Number(a[0])+Number(a[1]))/2}
function intersect(a,b){const c=[Math.max(a[0],b[0]),Math.min(a[1],b[1])];ok(c[0]<=c[1]+1e-10,"empty interval");return c}
function mass(C,M,cells){let v=0,cost=0,pairs=0;for(const [h,u] of cells){const P=new Map();for(const A of M.values()){const B=w.project(C,A,h,BigInt(u));cost++;if(B)w.add(P,B)}pairs+=P.size*(P.size+1)/2;v+=w.gramNorm(C,P)**2}return {v,cost,pairs}}
function normBox(a,b,ep,eq){return [Math.max(0,a-ep)**2,Math.min(1,(a+ep)**2)] .map((v,i)=>i===0?Math.max(v,1-(b+eq)**2):Math.min(v,1-Math.max(0,b-eq)**2))}
for(const c of run.cases18()){
 const C=w.ctx(c.p,c.n),x=c.kind==="prior"?ledger.roots15(C,c):compiled.extraRoots(C,c);
 const sol=run.solve18(c,"hybrid"), ref=parent.runs.find(r=>r.case===c.id&&r.mode==="hybrid");
 if(!sol.admitted)continue;
 const split=candidate.stableSplit(C,x,c.switchCap),y=new Map();for(const A of split.terms)w.add(y,A);
 const d=new Map(x);for(const A of y.values())w.add(d,{...A,re:-A.re,im:-A.im});
 const xr=w.gramNorm(C,x),yr=w.gramNorm(C,y),dr=w.gramNorm(C,d);
 const dBound=Number(ref.split_upper),normal=Number(ref.input_normalization_upper),eps=Number(ref.endpoint_bridge_upper)+ref.layer_ledger.reduce((s,l)=>s+Number(l.mask_error),0);
 ok(Math.abs(dr-dBound)<1e-8,"split differs");
 ok(Math.abs(w.gramNorm(C,sol.M)**2-mid(ref.r2))<1e-10,"endpoint differs");
 const layers=Array.from({length:c.T},(_,t)=>ledger.schedule15(C,c,t));
 const masks=layers.flatMap(l=>l.pos);
 for(const e of ref.events.filter(e=>e.domain==="freq"&&e.structural_probability===null)){
  const f=e.cells.reduce((s,[h])=>s+c.p**(-h),0),K=Math.min(1,masks.reduce((s,[h,u,t])=>s+Math.abs(t)*(h===c.n?Math.sqrt(f*(1-f)):.5),0));
  const mx=mass(C,x,e.cells),my=mass(C,y,e.cells),md=mass(C,d,e.cells),mend=mid(e.mass),r2=mid(ref.r2);
  const corr=mx.v/(xr*xr)-my.v,drift=K*(dBound+normal)*(1+yr)+(yr+Math.sqrt(r2))*eps;
  const old=e.bounds.angular.box.map(Number),signed=intersect(old,[Math.max(0,mend+corr-drift),Math.min(1,mend+corr+drift)]);
  const ep=Math.min(dBound,Math.sqrt(Math.max(0,md.v))+K*dBound)+normal+eps,eq=Math.min(dBound,Math.sqrt(Math.max(0,dBound*dBound-md.v))+K*dBound)+normal+eps;
  const projected=intersect(old,normBox(Math.sqrt(Math.max(0,mend)),Math.sqrt(Math.max(0,r2-mend)),ep,eq));
  const both=intersect(signed,projected),radius=b=>(b[1]-b[0])/2;
  rows.push({case:c.id,event:e.id,intermediate:e.intermediate,old_radius:radius(old),signed_radius:radius(signed),projected_radius:radius(projected),combined_radius:radius(both),signed_box:signed,projected_box:projected,combined_box:both,initial_correction:corr,commutator_budget:K,split_norm:dr,ideal_split_to_endpoint_error:eps,projected_split_norm:Math.sqrt(Math.max(0,md.v)),additional_projection_calls:mx.cost+my.cost+md.cost,additional_gram_diagonal_pairs:mx.pairs+my.pairs+md.pairs});
 }
}
const count=k=>rows.filter(r=>r[k]<=target).length,midcount=k=>rows.filter(r=>r.intermediate&&r[k]<=target).length;
return {scope:"BINARY64_EXPLORATORY_PINNED_INPUT_RECONSTRUCTION",parent:"2939ef3c3392ba5db078f71aa1833b4d3dad0b28",upstream:"14e902728a77fe5fdb6a8292664e415a1d042151",qpu_seconds:0,events:rows.length,intermediate:rows.filter(r=>r.intermediate).length,passes:Object.fromEntries(["old_radius","signed_radius","projected_radius","combined_radius"].map(k=>[k,count(k)])),intermediate_passes:Object.fromEntries(["old_radius","signed_radius","projected_radius","combined_radius"].map(k=>[k,midcount(k)])),all_frozen_inherited_combined_passes:parent.passes.angular-count("old_radius")+count("combined_radius"),all_frozen_inherited_intermediate_passes:parent.intermediate_passes.angular-midcount("old_radius")+midcount("combined_radius"),rows};
}
const root=resolve(process.argv[2]||'.');
if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!=='14e902728a77fe5fdb6a8292664e415a1d042151')throw Error('upstream pin mismatch');
const load=p=>import(pathToFileURL(resolve(root,'experiments/hadamard_qft',p)).href);
const parent=JSON.parse(readFileSync(new URL('../ix28_certified_hadamard/receipts/certificate.json',import.meta.url),'utf8'));
console.log(JSON.stringify(pilot(parent,await load('qft18/runner.mjs'),await load('qft07/weyl_cells.mjs'),await load('qft15/ledger.mjs'),await load('qft15/candidate.mjs'),await load('qft17/compiled.mjs')),null,2));
