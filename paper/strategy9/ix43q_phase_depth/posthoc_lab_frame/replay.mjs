import {readFileSync} from "node:fs";
function analyze(counts,alpha=0.05){
  if(!(alpha>0&&alpha<1))throw Error("invalid alpha");
  const mean=(name)=>{let c=counts[name];if(!c||Object.keys(c).some(k=>k!=="0"&&k!=="1"))throw Error("invalid counts "+name);const n0=c["0"]??0,n1=c["1"]??0;if(!Number.isInteger(n0)||!Number.isInteger(n1)||n0<0||n1<0||n0+n1!==512)throw Error("invalid counts "+name);return (n0-n1)/512};
  const anchor=(k,axis)=>(mean(`depth${k}_p0_${axis}`)-mean(`depth${k}_p4_${axis}`))/2;
  const x1=anchor(1,"X"),y1=anchor(1,"Y"),x2=anchor(2,"X"),y2=anchor(2,"Y"),dx=x2-x1;
  // Five simultaneous contrasts: x1, y1, x2, y2, dx.
  const r=Math.sqrt(Math.log(10/alpha)/512),rd=Math.SQRT2*r;
  const box=(v,h)=>[v-h,v+h];
  const a={x1:box(x1,r),y1:box(y1,r),x2:box(x2,r),y2:box(y2,r),dx:box(dx,rd)};
  if(a.x1[0]<=0||a.x2[0]<=0)throw Error("positive-x bound inapplicable");
  const maxsq=(v)=>Math.max(v[0]**2,v[1]**2);
  const diff=[a.dx[0]-maxsq(a.y1)/(2*a.x1[0]),a.dx[1]+maxsq(a.y2)/(2*a.x2[0])];
  const norm=(x,y)=>Math.hypot(x,y), deg=(x,y)=>Math.atan2(y,x)*180/Math.PI;
  const angleBox=(x,y)=>{let z=x.flatMap(xx=>y.map(yy=>deg(xx,yy)));return [Math.min(...z),Math.max(...z)]};
  const phi1=angleBox(a.x1,a.y1),phi2=angleBox(a.x2,a.y2);
  const g=(mean("readout_z0")-mean("readout_z1"))/2,b=(mean("readout_z0")+mean("readout_z1"))/2;
  if(g<=0)throw Error("nonpositive readout gain");
  const transfer=k=>{let x=(mean(`depth${k}_p3_X`)-b)/g,y=(mean(`depth${k}_p3_Y`)-b)/g;return {visibility:norm(x,y),residual_angle_deg:deg(x,y)-135}};
  const tr1=transfer(1),tr2=transfer(2);
  return {scope:"Exploratory post-selection; conditional independent shots/circuits; fixed five-contrast family only; not a registered confidence statement.",alpha,shots_per_circuit:512,anchor:{x1,y1,x2,y2},halfwidth:r,difference_halfwidth:rd,intervals:a,raw_visibility_diff:norm(x2,y2)-norm(x1,y1),raw_visibility_diff_bounds:diff,raw_phase_diff_deg:deg(x2,y2)-deg(x1,y1),phase_diff_bounds_deg:[phi2[0]-phi1[1],phi2[1]-phi1[0]],anchor_increment:{gain:norm(x2,y2)/norm(x1,y1),angle_deg:deg(x2,y2)-deg(x1,y1)},transfer_increment:{gain:tr2.visibility/tr1.visibility,angle_deg:tr2.residual_angle_deg-tr1.residual_angle_deg}};
}
function verify(counts,result){
const assert=(x,msg)=>{if(!x)throw Error(msg)};
assert(Math.abs(result.raw_visibility_diff+0.17197329762068125)<1e-12,"raw visibility replay");
assert(Math.abs(result.raw_phase_diff_deg+1.7344563741979653)<1e-12,"phase replay");
assert(result.raw_visibility_diff_bounds[1]<0,"exploratory upper bound");
assert(result.phase_diff_bounds_deg[0]<0&&result.phase_diff_bounds_deg[1]>0,"phase unresolved");
let trials=0;for(let i=0;i<=12;i++)for(let j=0;j<=12;j++)for(let k=0;k<=12;k++)for(let l=0;l<=12;l++){const a=result.intervals;const at=(v,t)=>v[0]+(v[1]-v[0])*t/12;const x1=at(a.x1,i),y1=at(a.y1,j),x2=at(a.x2,k),y2=at(a.y2,l);if(x2-x1<a.dx[0]-1e-12||x2-x1>a.dx[1]+1e-12)continue;const d=Math.hypot(x2,y2)-Math.hypot(x1,y1);assert(d>=result.raw_visibility_diff_bounds[0]-1e-12&&d<=result.raw_visibility_diff_bounds[1]+1e-12,"grid violation");trials++}
let rejected=false;try{analyze({...counts,readout_z0:{"0":511}})}catch{rejected=true}assert(rejected,"malformed counts rejected");
return {assertions:5,grid_feasible_points:trials,status:"passed"};
}
const counts=JSON.parse(readFileSync(new URL("../results/counts.json",import.meta.url),"utf8"));
const result=analyze(counts);
console.log(JSON.stringify({result,tests:verify(counts,result)},null,2));
