// Read-only retrospective FEZ-SPIN05 diagnostic. Requires Node.js.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const pins={
  "protocol.json": "562264c7ebbd893a4a202b598f51b4383e3c3192",
  "artifacts/live/counts.json": "3fc2c14280d0b5e7c3d08df0c940c326f8857427",
  "artifacts/analysis.json": "3feca80ed9bd18caa796f0b599c88fd2ec4978e6",
  "artifacts/local-replay/summary.json": "a63a93d926f4741d2f9b2d7e30300ebd609e56d6",
  "artifacts/live/execution.json": "c99af206a7e012edcc2ece604ba4ba3c766b4af2"
};
function diagnose(p,c,a,s,e){
const check=(x,m)=>{if(!x)throw Error(m)};
const sum=x=>x.reduce((a,b)=>a+b,0),dot=(x,y)=>sum(x.map((v,i)=>v*y[i])),tv=(x,y)=>sum(x.map((v,i)=>Math.abs(v-y[i])))/2,eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const ideal=s.reference.histogram,peak=p.peakBins,u=1/16,N=p.shotsPerPub,un=Array(16).fill(u);
check(ideal.length===16&&ideal.every(v=>Number.isFinite(v)&&v>=0)&&Math.abs(sum(ideal)-1)<1e-12,"reference normalization");
check(N===1536&&eq(peak,[0,3,6,10,13])&&p.totalShots===12288,"frozen protocol");
check(eq(Object.keys(c).sort(),p.roster.slice().sort()),"roster");
for(const [name,d] of Object.entries(c)){check(Object.entries(d).every(([k,v])=>/^[01]{4}$/.test(k)&&Number.isInteger(v)&&v>=0),"invalid counts "+name);check(sum(Object.values(d))===N,"shot total "+name)}
check(e.job_id===a.job_id&&e.backend==="ibm_fez"&&e.status==="DONE"&&e.total_shots===12288&&e.shots_per_pub===N&&eq(e.pub_order,p.roster),"execution binding");
const x=ideal.map(v=>v-u),norm=dot(x,x);
function describe(h){const n=sum(h),f=h.map(v=>v/n),z=f.map(v=>v-u),beta=dot(z,x)/norm;return {shots:n,histogram:h,peakCount:sum(peak.map(i=>h[i])),peakExcess:peak.map(i=>h[i]-n*u),tvUniform:tv(f,un),tvIdeal:tv(f,ideal),idealDirectionProjection:beta,centeredCosine:dot(z,z)>0?dot(z,x)/Math.sqrt(norm*dot(z,z)):null}}
const arms={};
for(const arm of ["hybrid","coherent"]){
const hists=["a","b"].map(k=>Array.from({length:16},(_,i)=>c[arm+"_"+k][i.toString(2).padStart(4,"0")]||0));
const h=hists[0].map((v,i)=>v+hists[1][i]),pooled=describe(h),pubs=hists.map(describe);
check(eq(h,a.histograms[arm])&&Math.abs(pooled.peakCount/pooled.shots-a.peakRates[arm])<1e-12&&Math.abs(pooled.tvIdeal-a.tvToIdeal[arm])<1e-12,"stored analysis mismatch "+arm);
for(let i=0;i<2;i++)check(pubs[i].peakCount===a.perDataPub.find(z=>z.name===arm+"_"+["a","b"][i]).peakCount,"PUB peak mismatch");
const removed=peak.slice().sort((i,j)=>h[j]-h[i]||i-j).slice(0,arm==="hybrid"?1:2);
arms[arm]={pubs,pooled,removed,remainingExcess:hists.map(v=>sum(peak.filter(i=>!removed.includes(i)).map(i=>v[i]-N*u)))};
}
const controls={};for(const k of p.roster.filter(k=>!/_a$|_b$/.test(k))){controls[k]=c[k][k.endsWith("one")?"1111":"0000"]||0;check(controls[k]===a.controls[k].exact&&a.controls[k].shots===N,"control mismatch")}
check(e.actual_billed_qpu_seconds===6&&e.remaining_account_seconds===9,"billing");
return {schema:"fez-spin05-retrospective-spectrum-v1",peakBins:peak,idealHistogram:ideal,uniformTVToIdeal:tv(un,ideal),arms,controls,job:e.job_id,billedQpuSeconds:6,remainingQpuSeconds:9,scope:"Descriptive same-job PUB comparisons. Bin deletion is retrospective. Projection and centered cosine measure spectral alignment, not physical fidelity. Registered intervals unchanged."};
}
function tests(args){const out=diagnose(...args);let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++};check(out.arms.hybrid.pooled.peakCount===993&&out.arms.coherent.pooled.peakCount===1062,"peak totals");check(JSON.stringify(out.arms.hybrid.remainingExcess)==="[15,2]"&&JSON.stringify(out.arms.coherent.remainingExcess)==="[11,35]","residuals");check(out.arms.coherent.pooled.idealDirectionProjection>out.arms.hybrid.pooled.idealDirectionProjection,"projection");for(const key of ["hybrid_a","coherent_b"]){const b=JSON.parse(JSON.stringify(args[1]));b[key]["0000"]++;let rejected=false;try{diagnose(args[0],b,...args.slice(2))}catch{rejected=true}check(rejected,"invalid totals")}const b=JSON.parse(JSON.stringify(args[2]));b.histograms.hybrid[0]++;let rejected=false;try{diagnose(args[0],args[1],b,...args.slice(3))}catch{rejected=true}check(rejected,"changed analysis");return {...out,replayChecks:n}}
const inputs=Object.entries(pins).map(([path,sha])=>{
 const raw=readFileSync(new URL(path,import.meta.url));
 const actual=createHash("sha1").update("blob "+raw.length).update(Buffer.from([0])).update(raw).digest("hex");
 if(actual!==sha)throw Error("Source blob mismatch: "+path);
 return JSON.parse(raw.toString("utf8"));
});
console.log(JSON.stringify({...tests(inputs),sourceCommit:"90d502b0c4d0351fcf071ab88989ce0730daccdc",sourceBlobs:pins},null,2));
