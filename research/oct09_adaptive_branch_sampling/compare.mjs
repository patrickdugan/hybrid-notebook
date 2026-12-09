import {readFileSync} from "node:fs";
import {join} from "node:path";
const family=process.argv[2],actual=process.argv[3]||"actual",roots=[208929793,208929794,208929795,208929796,209061377,209061378,209061379,209061380];
const exact=new Set(["policy","units","m","centers","ns","paths","prefix_counts","fail_prefix_counts","diagnostic","shots","root","params","mean_exact","radius_exact","second_moment_exact","preparations","operations","work","accepted","rejected"]);
function ck(a,b,key="",strict=false){if(typeof a==="number"){if(typeof b!=="number"||!Number.isFinite(b)||(strict?a!==b:Math.abs(a-b)>1e-9*Math.max(1,Math.abs(a))))throw Error(key);}else if(a!==null&&typeof a==="object"){if(b===null||typeof b!=="object"||Object.keys(a).join()!==Object.keys(b).join())throw Error(key);for(const k of Object.keys(a))ck(a[k],b[k],key+"."+k,strict||exact.has(k));}else if(a!==b)throw Error(key);}
const read=p=>JSON.parse(readFileSync(p,"utf8")),files=["design_"+family+".json","receipt_"+family+".json","restart_"+family+".json",...roots.map(r=>"raw_"+family+"_"+r+".json")];
if(family==="hidden_branch_memory")files.push("stress_"+family+".json",...roots.slice(4).map(r=>"raw_stress_"+family+"_"+r+".json"));
for(const n of files)ck(read(n),read(join(actual,n)),n);
const d=read(join(actual,"design_"+family+".json")),r=read(join(actual,"receipt_"+family+".json")),t=read(join(actual,"restart_"+family+".json"));
if(d.rows.length!==8||d.rows.some(x=>x.selected.plan.shots<=x.parent_budget)||r.rows.length!==8||r.rows.some(x=>!x.certificate.precision_pass||!x.certificate.sampling_coverage||x.certificate.zero_excluded||x.diagnostic.tests.event.excluded||x.diagnostic.tests.prefix.excluded||x.oracle.same_budget_ratio<=1||Math.min(...x.oracle.restart_bounds.map(z=>z.restart_preparation_ratio))<=1)||t.aborted)throw Error("matched gate");
if(family==="hidden_branch_memory"){const s=read(join(actual,"stress_"+family+".json"));if(s.rows.length!==4||s.rows.filter(x=>x.certificate.zero_excluded).length!==1||s.rows.some(x=>!x.diagnostic.tests.event.excluded||x.diagnostic.tests.prefix.excluded||!x.suffix.excluded))throw Error("stress gate");}
console.log("OCT-09 replay matched: "+family);
