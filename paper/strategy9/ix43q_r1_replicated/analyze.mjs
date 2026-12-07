import {readFileSync,writeFileSync} from "node:fs";
function rng(seed){let t=seed>>>0;return ()=>{t=(t+0x6D2B79F5)>>>0;let x=Math.imul(t^(t>>>15),1|t);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296}}
function analyze(m,counts){
 const fail=(ok,msg)=>{if(!ok)throw Error(msg)};
 const names=m.order.map(o=>o.name),N=m.shots_per_pub;
 fail(Object.keys(counts).length===names.length&&names.every(k=>Object.hasOwn(counts,k)),"circuit set mismatch");
 const means={};for(const k of names){const c=counts[k];fail(c&&typeof c==="object"&&!Array.isArray(c)&&Object.keys(c).every(x=>x==="0"||x==="1")&&Object.values(c).every(v=>Number.isInteger(v)&&v>=0),"invalid counts "+k);const a=c["0"]??0,b=c["1"]??0;fail(a+b===N,"shot count "+k);means[k]=(a-b)/N}
 const anchors=[1,2].map(r=>[0,1,2].map(k=>{const v=axis=>(means[`r${r}_depth${k}_p0_${axis}`]-means[`r${r}_depth${k}_p4_${axis}`])/2;return {x:v("X"),y:v("Y")}}));
 const a=anchors[0].map((p,k)=>({x:(p.x+anchors[1][k].x)/2,y:(p.y+anchors[1][k].y)/2}));
 const dx=a[2].x-a[1].x,dy=a[2].y-a[1].y,alpha=m.alpha,r=Math.sqrt(Math.log(16/alpha)/(2*N)),rd=Math.SQRT2*r;
 const box=(x,h)=>[x-h,x+h],b=a.map(p=>({x:box(p.x,r),y:box(p.y,r)})),d={x:box(dx,rd),y:box(dy,rd)};
 const maxsq=x=>Math.max(x[0]**2,x[1]**2);
 const minrad=p=>Math.hypot(...["x","y"].map(j=>p[j][0]>0?p[j][0]:p[j][1]<0?-p[j][1]:0));
 const maxrad=p=>Math.sqrt(maxsq(p.x)+maxsq(p.y));
 const deg=(x,y)=>Math.atan2(y,x)*180/Math.PI;
 const point=p=>({x:p.x,y:p.y,visibility:Math.hypot(p.x,p.y),angle_deg:deg(p.x,p.y)});
 const angles=b.map(p=>{if(p.x[0]<=0)return null;const v=p.x.flatMap(x=>p.y.map(y=>deg(x,y)));return [Math.min(...v),Math.max(...v)]});
 let vis=[minrad(b[2])-maxrad(b[1]),maxrad(b[2])-minrad(b[1])];
 if(b[1].x[0]>0&&b[2].x[0]>0){vis=[Math.max(vis[0],d.x[0]-maxsq(b[1].y)/(2*b[1].x[0])),Math.min(vis[1],d.x[1]+maxsq(b[2].y)/(2*b[2].x[0]))]}
 const mul=(u,v)=>{const z=u.flatMap(x=>v.map(y=>x*y));return [Math.min(...z),Math.max(...z)]};
 const sub=(u,v)=>[u[0]-v[1],u[1]-v[0]];
 const cross=sub(mul(b[1].x,d.y),mul(b[1].y,d.x));
 const delta=(i,j)=>angles[i]&&angles[j]?[angles[j][0]-angles[i][1],angles[j][1]-angles[i][0]]:null;
 let phase12=delta(1,2);if(phase12){if(cross[1]<0)phase12[1]=Math.min(phase12[1],0);if(cross[0]>0)phase12[0]=Math.max(phase12[0],0)}
 const readout=[1,2].map(r=>({offset:(means[`r${r}_readout_z0`]+means[`r${r}_readout_z1`])/2,gain:(means[`r${r}_readout_z0`]-means[`r${r}_readout_z1`])/2}));
 return {scope:"Fixed eight-contrast Hoeffding family for equally weighted replicate-average circuit means, independent bounded shots; no temporal or pulse-level attribution. Per-replicate estimates descriptive.",total_shots:names.length*N,alpha,primary_linear_family:8,halfwidth:r,difference_halfwidth:rd,anchors:a.map(point),per_replicate:anchors.map(z=>z.map(point)),readout,coordinate_bounds:b,difference_bounds:d,visibility_12:{estimate:point(a[2]).visibility-point(a[1]).visibility,interval:vis,decrease:vis[1]<0},phase_01:{estimate:angles[0]&&angles[1]?point(a[1]).angle_deg-point(a[0]).angle_deg:null,interval:delta(0,1)},phase_12:{estimate:angles[1]&&angles[2]?point(a[2]).angle_deg-point(a[1]).angle_deg:null,interval:phase12,cross_interval:cross,clockwise:!!phase12&&cross[1]<0,counterclockwise:!!phase12&&cross[0]>0}};
}
function makeCounts(m,models,random=null){
 const N=m.shots_per_pub,t=Object.fromEntries(m.templates.map(s=>[s.name,s]));
 const binom=(n,p)=>{if(p===0)return 0;if(p===1)return n;if(p>.5)return n-binom(n,1-p);let mass=(1-p)**n,u=random(),j=0;while(u>mass&&j<n){u-=mass;j++;mass*=((n-j+1)/j)*(p/(1-p))}return j};
 return Object.fromEntries(m.order.map(o=>{const s=t[o.template],z=s.axis==="Z"?s.ideal:(s.p===0?1:-1)*models[o.replicate-1][s.k][s.axis.toLowerCase()];if(!Number.isFinite(z)||Math.abs(z)>1+1e-12)throw Error("invalid scenario");const p=Math.min(1,Math.max(0,(1+z)/2));const n=random?binom(N,p):Math.round(N*p);return [o.name,{"0":n,"1":N-n}]}));
}
function test(m){
 const assert=(x,msg)=>{if(!x)throw Error(msg)};
 const model=(v,deg)=>({x:v*Math.cos(deg*Math.PI/180),y:v*Math.sin(deg*Math.PI/180)});
 const ideal=[model(1,0),model(1,0),model(1,0)],hist=[model(.986328,0),model(.783020,-15.2262),model(.62163,-30.4524)],recent=[model(.998,0),{x:.8515625,y:.072265625},{x:.681640625,y:.037109375}],strong=[model(.99,0),model(.88,10),model(.50,-45)],invalid=[model(1,0),model(0,0),model(0,0)];
 const cases={ideal,historical_repeated:hist,recent_attenuation:recent,strong_effect:strong,near_zero:invalid};const results={};
 for(const [k,v] of Object.entries(cases)){results[k]=analyze(m,makeCounts(m,[v,v]));}
 assert(!results.ideal.visibility_12.decrease&&!results.ideal.phase_12.clockwise,"ideal false positive");
 assert(results.strong_effect.visibility_12.decrease&&results.strong_effect.phase_12.clockwise,"strong signal");
 assert(results.near_zero.phase_12.interval===null&&!results.near_zero.phase_12.clockwise,"near-zero phase guard");
 let bad=makeCounts(m,[ideal,ideal]);bad[m.order[0].name]={"0":255};let rejected=false;try{analyze(m,bad)}catch{rejected=true}assert(rejected,"malformed counts");
 bad=makeCounts(m,[ideal,ideal]);delete bad[m.order[0].name];rejected=false;try{analyze(m,bad)}catch{rejected=true}assert(rejected,"missing circuit");
 return {assertions:5,scenarios:results};
}
function power(m){
 const trials=2500,rand=rng(431208),v=(r,d)=>({x:r*Math.cos(d*Math.PI/180),y:r*Math.sin(d*Math.PI/180)});
 const cases={ideal:[v(1,0),v(1,0),v(1,0)],historical_repeated:[v(.986328,0),v(.783020,-15.2262),v(.62163,-30.4524)],recent_attenuation:[v(.998,0),{x:.8515625,y:.072265625},{x:.681640625,y:.037109375}],strong_effect:[v(.99,0),v(.88,10),v(.50,-45)]};
 return Object.fromEntries(Object.entries(cases).map(([name,model])=>{let attenuation=0,cw=0,ccw=0;for(let i=0;i<trials;i++){const a=analyze(m,makeCounts(m,[model,model],rand));attenuation+=+a.visibility_12.decrease;cw+=+a.phase_12.clockwise;ccw+=+a.phase_12.counterclockwise}return [name,{trials,visibility_decrease:attenuation/trials,clockwise:cw/trials,counterclockwise:ccw/trials}]}));
}
const m=JSON.parse(readFileSync(new URL("./manifest.json",import.meta.url),"utf8"));
const [mode,input,out]=process.argv.slice(2);
let result;if(mode==="selftest")result=test(m);else if(mode==="power")result=power(m);else if(mode==="analyze"&&input&&out)result=analyze(m,JSON.parse(readFileSync(input,"utf8")));else throw Error("usage: node analyze.mjs selftest|power|analyze COUNTS OUT");
const s=JSON.stringify(result,null,2)+"\n";if(mode==="analyze")writeFileSync(out,s,{flag:"wx"});console.log(s);
