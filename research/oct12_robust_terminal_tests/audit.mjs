import {readFileSync} from "node:fs";
const a=JSON.parse(readFileSync(process.argv[2]||"actual.json","utf8")),e=JSON.parse(readFileSync(new URL("./summary.json",import.meta.url),"utf8"));
let n=0;const ck=(b,m)=>{if(!b)throw Error(m);n++},sum=a=>a.reduce((s,x)=>s+x,0);
function compare(x,y,p){if(typeof x==="number"){ck(typeof y==="number"&&Math.abs(x-y)<=1e-8*Math.max(1,Math.abs(x)),p);return}if(x!==null&&typeof x==="object"){ck(y!==null&&typeof y==="object"&&Object.keys(x).length===Object.keys(y).length,p+" shape");for(const k of Object.keys(x))compare(x[k],y[k],p+"."+k);return}ck(x===y,p)}
compare(e,a.summary,"summary");
for(const r of a.families.flatMap(f=>f.rows)){
 ck(r.arms.length===8,"eight arms");
 ck(Math.abs(sum(r.full.map(x=>x[2]))-1)<1e-9,"full mass");
 for(const arm of r.arms){
  ck(arm.counts.length===r.full.length&&arm.counts.every(c=>Number.isSafeInteger(c)&&c>=0)&&sum(arm.counts)===r.N,"count conservation");
  ck(sum(arm.coarse)+arm.outside===r.N,"coarse count conservation");
  ck(Math.abs(arm.W-arm.identity)<1e-9,"witness identity");
  ck(arm.direct.covers===(arm.direct.lo<=arm.W+1e-10&&arm.W<=arm.direct.hi+1e-10),"coverage flag");
  ck(arm.direct.precision===(arm.direct.half<=1408/31250),"precision flag");
  ck(arm.direct.lambda*(arm.direct.range[1]-arm.direct.range[0])<1,"bet positivity");
  const mean=r.pilot_center+sum(r.full.map((x,i)=>x[3]*arm.counts[i]))/r.N;
  ck(Math.abs(mean-arm.direct.mean)<1e-8,"direct estimate");
 }
}
console.log("OCT-12 replay audit assertions:",n);
