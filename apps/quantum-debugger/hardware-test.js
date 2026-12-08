"use strict";
const S=require("./scored"),A=require("./hardware-archive"),H=require("./hardware-report");
function run(inputs){
 let assertions=0;const ok=(x,m)=>{if(!x)throw Error(m);assertions++},reject=(f,m)=>{let threw=false;try{f()}catch(e){threw=true}ok(threw,m)};
 const spec={schema:S.SPEC,id:"toy",title:"<script>",referenceSource:"external certificate",alpha:.05,circuits:[{id:"a",bits:2,shots:100,score:{kind:"table",denominator:4,values:[-4,-1,1,4]}},{id:"b",bits:1,shots:100,score:{kind:"parity",mask:"1"}}],comparisons:[{id:"difference",weights:[{circuit:"a",weight:1},{circuit:"b",weight:-1}],reference:{lo:0,hi:0,kind:"agreement"},allowance:.01}]};
 const data={schema:S.COUNTS,experimentId:"toy",source:{kind:"synthetic",label:"<img onerror>"},counts:{a:{"00":25,"01":25,"10":25,"11":25},b:{"0":50,"1":50}}};
 const z=S.analyze(spec,data);
 ok(z.means.every(x=>x.mean===0)&&z.rows[0].estimate===0&&z.rows[0].intersects,"analytic score and contrast");
 ok(Math.abs(z.rows[0].halfwidth-(Math.sqrt(2*Math.log(40)*.02)+.01))<1e-12,"contrast radius");
 ok(!H.scored(z).includes("<script>")&&!H.scored(z).includes("<img onerror>"),"HTML escape");
 reject(()=>S.analyze(spec,{...data,experimentId:"wrong"}),"wrong identity");
 reject(()=>S.analyze(spec,{...data,counts:{...data.counts,c:{"0":100}}}),"extra circuit");
 reject(()=>S.analyze(spec,{...data,counts:{...data.counts,b:{"0":99}}}),"wrong shot count");
 reject(()=>S.analyze(spec,{...data,counts:{...data.counts,b:{"0":101,"1":-1}}}),"negative count");
 reject(()=>S.analyze(spec,{...data,counts:{...data.counts,a:{"0":100}}}),"wrong bit width");
 reject(()=>S.analyze({...spec,circuits:[{...spec.circuits[0],score:{kind:"table",denominator:4,values:[0,0,0,5]}},spec.circuits[1]]},data),"unbounded score");
 reject(()=>S.analyze({...spec,comparisons:[{...spec.comparisons[0],weights:[{circuit:"a",weight:1},{circuit:"a",weight:1}]}]},data),"duplicate within-contrast circuit");
 const r=A.replay(inputs);
 ok(r.summary.jobs===3&&r.summary.shots===24064&&r.summary.circuits===47,"archived roster");
 ok(r.summary.comparisons===51&&r.summary.disagreements===15,"registered outcomes");
 ok(r.jobs.map(x=>x.intersections).join()==="19,14,3","per-job outcomes");
 ok(r.diagnostics.depthGate===false,"historical gate");
 ok(r.audit.maxError<=1e-12,"historical numerical parity");
 return {assertions,summary:r.summary,audit:r.audit,perJob:r.jobs.map(x=>({id:x.id,comparisons:x.comparisonCount,intersections:x.intersections})),depthGate:r.diagnostics.depthGate};
}
module.exports={run};
if(require.main===module){const fs=require("node:fs"),p=require("node:path"),inputs=Object.fromEntries(A.dirs.map(d=>[d,Object.fromEntries(["manifest.json","results/counts.json","results/analysis.json","results/usage.json"].map(f=>[f,JSON.parse(fs.readFileSync(p.join(__dirname,"../../paper/strategy9",d,f),"utf8"))]))]));console.log(JSON.stringify(run(inputs),null,2))}
