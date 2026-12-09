import {readFileSync} from "node:fs";
import {join} from "node:path";
const family=process.argv[2],actual=process.argv[3]||"actual",roots=[208929793,208929794,208929795,208929796,209061377,209061378,209061379,209061380];
const exact=new Set(["out","ns","centers","cross_centers","paths","root","params","shots","draws","mean_exact","radius_exact","second_exact","precision","coverage","zero_excluded","testing_lower_shots"]);
function ck(a,b,key="",strict=false){if(typeof a==="number"){if(typeof b!=="number"||!Number.isFinite(b)||(strict?a!==b:Math.abs(a-b)>1e-9*Math.max(1,Math.abs(a))))throw Error(key);}else if(a!==null&&typeof a==="object"){if(b===null||typeof b!=="object"||Object.keys(a).join()!==Object.keys(b).join())throw Error(key);for(const k of Object.keys(a))ck(a[k],b[k],key+"."+k,strict||exact.has(k));}else if(a!==b)throw Error(key);}
const read=p=>JSON.parse(readFileSync(p,"utf8")),files=["receipt_"+family+".json","alternatives_"+family+".json","diagnostics_"+family+".json",...roots.map(r=>"raw_"+family+"_"+r+".json")];
if(family==="hidden_branch_memory")files.push("stress_"+family+".json","diagnostics_stress_"+family+".json","suffix_"+family+".json",...roots.slice(4).map(r=>"raw_stress_"+family+"_"+r+".json"));
for(const n of files)ck(read(n),read(join(actual,n)),n);
const R=read(join(actual,"receipt_"+family+".json")),A=read(join(actual,"alternatives_"+family+".json")),D=read(join(actual,"diagnostics_"+family+".json"));
if(R.rows.length!==8||R.rows.some(x=>!x.sample.fixed.precision||x.sample.cross.precision||!x.sample.fixed.coverage||!x.sample.cross.coverage||x.sample.fixed.zero_excluded||x.sample.cross.zero_excluded)||A.rows.length!==8||A.rows.some(x=>!x.fixed.testing_lower_shots||!x.adaptive.testing_lower_shots)||D.rows.some(x=>x.tests.event.excluded||x.tests.prefix.excluded))throw Error("matched gate");
if(family==="hidden_branch_memory"){
 const S=read(join(actual,"stress_"+family+".json")),D=read(join(actual,"diagnostics_stress_"+family+".json")),U=read(join(actual,"suffix_"+family+".json"));
 if(S.rows.length!==4||S.rows.some(x=>!x.sample.fixed.precision||x.sample.cross.precision||!x.sample.fixed.coverage||!x.sample.cross.coverage)||S.rows.filter(x=>x.sample.fixed.zero_excluded).length!==1||S.rows.filter(x=>x.sample.cross.zero_excluded).length!==1||D.rows.some(x=>!x.tests.event.excluded||x.tests.prefix.excluded)||U.rows.some(x=>!x.excluded))throw Error("stress gate");
}
console.log("OCT-10 replay matched: "+family);
