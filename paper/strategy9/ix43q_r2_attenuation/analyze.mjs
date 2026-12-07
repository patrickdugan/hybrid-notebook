import {readFileSync,writeFileSync} from "node:fs";
function analyzeAnchors(a,N,alpha=.05){
 const r=Math.sqrt(Math.log(16/alpha)/(2*N)),rd=Math.SQRT2*r,box=(z,h)=>[z-h,z+h],b=a.map(v=>({x:box(v.x,r),y:box(v.y,r)})),dx=box(a[2].x-a[1].x,rd),dy=box(a[2].y-a[1].y,rd);
 const maxsq=v=>Math.max(v[0]**2,v[1]**2),minsq=v=>v[0]<=0&&v[1]>=0?0:Math.min(v[0]**2,v[1]**2);
 const minlen=v=>Math.sqrt(minsq(v.x)+minsq(v.y)),maxlen=v=>Math.sqrt(maxsq(v.x)+maxsq(v.y));
 const angles=v=>{if(v.x[0]<=0)return null;const t=v.x.flatMap(x=>v.y.map(y=>Math.atan2(y,x)*180/Math.PI));return [Math.min(...t),Math.max(...t)]};
 let vis=[minlen(b[2])-maxlen(b[1]),maxlen(b[2])-minlen(b[1])];
 if(b[1].x[0]>0&&b[2].x[0]>0)vis=[Math.max(vis[0],dx[0]-maxsq(b[1].y)/(2*b[1].x[0])),Math.min(vis[1],dx[1]+maxsq(b[2].y)/(2*b[2].x[0]))];
 const mul=(u,v)=>{const z=u.flatMap(x=>v.map(y=>x*y));return [Math.min(...z),Math.max(...z)]};
 const u=mul(b[1].x,dy),v=mul(b[1].y,dx),cross=[u[0]-v[1],u[1]-v[0]];
 const a1=angles(b[1]),a2=angles(b[2]);let phase=a1&&a2?[a2[0]-a1[1],a2[1]-a1[0]]:null;
 if(phase){if(cross[1]<0)phase[1]=Math.min(phase[1],0);if(cross[0]>0)phase[0]=Math.max(phase[0],0)}
 const a0=angles(b[0]);const phase01=a0&&a1?[a1[0]-a0[1],a1[1]-a0[0]]:null;
 return {coordinate_bounds:b,difference_bounds:{x:dx,y:dy},cross_interval:cross,phase_01_interval:phase01,visibility_interval:vis,phase_interval:phase,attenuation:vis[1]<0,clockwise:!!phase&&cross[1]<0,counterclockwise:!!phase&&cross[0]>0,phase_equivalent_10deg:!!phase&&phase[0]>-10&&phase[1]<10,radius:r};
}
function anchors(m,counts){
 const n=m.shots_per_pub,ck=(ok,msg)=>{if(!ok)throw Error(msg)};
 ck(Object.keys(counts).length===m.order.length&&m.order.every(o=>Object.hasOwn(counts,o.name)),"roster");
 const mu=k=>{const c=counts[k];ck(c&&typeof c==="object"&&!Array.isArray(c)&&Object.keys(c).every(x=>x==="0"||x==="1")&&Object.values(c).every(v=>Number.isInteger(v)&&v>=0)&&(c["0"]??0)+(c["1"]??0)===n,"invalid count");return ((c["0"]??0)-(c["1"]??0))/n};
 for(const o of m.order)mu(o.name);
 const sets=[1,2].map(r=>[0,1,2].map(k=>{const q=a=>(mu(`r${r}_depth${k}_p0_${a}`)-mu(`r${r}_depth${k}_p4_${a}`))/2;return {x:q("X"),y:q("Y")}}));
 return {per:sets,pooled:sets[0].map((v,k)=>({x:(v.x+sets[1][k].x)/2,y:(v.y+sets[1][k].y)/2}))};
}
function rng(seed){let t=seed>>>0;return ()=>{t=(t+0x6D2B79F5)>>>0;let x=Math.imul(t^(t>>>15),1|t);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296}}
function power(N,a){
 const rand=rng(431209),trials=2500;
 const binom=(n,p)=>{if(p===0)return 0;if(p===1)return n;if(p>.5)return n-binom(n,1-p);let mass=(1-p)**n,u=rand(),j=0;while(u>mass&&j<n){u-=mass;j++;mass*=((n-j+1)/j)*(p/(1-p))}return j};
 const vec=(r,d)=>({x:r*Math.cos(d*Math.PI/180),y:r*Math.sin(d*Math.PI/180)});
 const v1=Math.hypot(a[1].x,a[1].y),phi2=Math.atan2(a[2].y,a[2].x)*180/Math.PI;
 const cases={r1:a,ix43q:[vec(.998,0),{x:.8515625,y:.072265625},{x:.681640625,y:.037109375}],historical_rotation:[vec(.986328,0),vec(.783020,-15.2262),vec(.62163,-30.4524)],weak_attenuation:[a[0],a[1],vec(v1-.10,phi2)],null_increment:[a[0],a[1],a[1]]};
 const results={};
 for(const [name,model] of Object.entries(cases)){
  let att=0,cw=0,ccw=0,eq=0;
  for(let i=0;i<trials;i++){
   // two jobs, each with independent antipodal Bernoulli draws.
   // For an anchor coordinate z, its estimate is (n0_positive - n0_negative)/N.
   const obs=model.map(v=>Object.fromEntries(["x","y"].map(axis=>{const p=(1+v[axis])/2;let d=0;for(let j=0;j<2;j++)d+=binom(N,p)-binom(N,1-p);return [axis,d/(2*N)]})));
   const r=analyzeAnchors(obs,N);att+=+r.attenuation;cw+=+r.clockwise;ccw+=+r.counterclockwise;eq+=+r.phase_equivalent_10deg;
  }
  results[name]={trials,attenuation:att/trials,clockwise:cw/trials,counterclockwise:ccw/trials,descriptive_phase_interval_within_10deg:eq/trials};
 }
 return results;
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const m=read("./manifest.json"),prior=read("../ix43q_r1_replicated/manifest.json"),expected=read("../ix43q_r1_replicated/results/analysis.json"),old=read("../ix43q_r1_replicated/results/counts.json");
const [mode,input,out]=process.argv.slice(2);
const ck=(ok,msg)=>{if(!ok)throw Error(msg)},close=(a,b)=>Math.abs(a-b)<1e-12;
let result;
if(mode==="preflight"){
 const a=anchors(prior,old),r=analyzeAnchors(a.pooled,prior.shots_per_pub);
 ck(a.pooled.every((v,k)=>v.x===expected.anchors[k].x&&v.y===expected.anchors[k].y),"R1 quadrature replay");
 ck(r.visibility_interval.every((v,k)=>close(v,expected.visibility_12.interval[k]))&&r.phase_interval.every((v,k)=>close(v,expected.phase_12.interval[k])),"R1 interval replay");
 const p=power(m.shots_per_pub,a.pooled);ck(JSON.stringify(p)===JSON.stringify(read("./cpu-receipt.json").power),"power replay");
 let rejected=false;try{anchors(prior,{...old,r1_readout_z0:{"0":1}})}catch{rejected=true}ck(rejected,"malformed counts accepted");
 result={r1_replay:true,malformed_counts_rejected:true,power:p};
}else if(mode==="analyze"&&input&&out){
 const observed=JSON.parse(readFileSync(input,"utf8")),a=anchors(m,observed),r=analyzeAnchors(a.pooled,m.shots_per_pub),point=v=>({...v,visibility:Math.hypot(v.x,v.y),angle_deg:Math.atan2(v.y,v.x)*180/Math.PI});
 const p=a.pooled.map(point);
 const readout=[1,2].map(j=>{const mu=k=>((observed[k]["0"]??0)-(observed[k]["1"]??0))/m.shots_per_pub,z0=mu("r"+j+"_readout_z0"),z1=mu("r"+j+"_readout_z1");return {offset:(z0+z1)/2,gain:(z0-z1)/2};});
 result={scope:"eight-contrast simultaneous bounds conditional on independent bounded shots; two job mean estimand",total_shots:m.total_shots,alpha:m.alpha,primary_linear_family:8,pooled:p,per_job:a.per.map(row=>row.map(point)),readout,visibility_change:p[2].visibility-p[1].visibility,phase_01_estimate_deg:p[1].angle_deg-p[0].angle_deg,phase_change_deg:p[2].angle_deg-p[1].angle_deg,...r};
 // The ±10° tally is a planning diagnostic only, not an equivalence claim.
 delete result.phase_equivalent_10deg;
 writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
}else throw Error("preflight or analyze COUNTS OUT");
console.log(JSON.stringify(result,null,2));
