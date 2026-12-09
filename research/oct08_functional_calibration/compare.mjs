import {readFileSync} from "node:fs";
import {join} from "node:path";
const family=process.argv[2],actual=process.argv[3]||"actual",roots=[208929793,208929794,208929795,208929796,209061377,209061378,209061379,209061380];
const exact=new Set(["counts","pilot_counts","pairs","paths","control","labels","ints","score","ns","shots","root","params","mean_exact","radius_exact","linear_exact","remainder_exact","exact","fitRat","pilotRat"]);
function ck(a,b,key="",strict=false){if(typeof a==="number"){if(typeof b!=="number"||!Number.isFinite(b)||(strict?a!==b:Math.abs(a-b)>1e-10*Math.max(1,Math.abs(a))))throw Error(key);}else if(a!==null&&typeof a==="object"){if(b===null||typeof b!=="object"||Object.keys(a).join()!==Object.keys(b).join())throw Error(key);for(const k of Object.keys(a))ck(a[k],b[k],key+"."+k,strict||exact.has(k));}else if(a!==b)throw Error(key);}
const read=p=>JSON.parse(readFileSync(p,"utf8")),files=["design_"+family+".json","confirmation_"+family+".json","sample_"+family+".json",...roots.map(r=>"raw_"+family+"_"+r+".json")];
if(family==="hidden_branch_memory")files.push("stress_"+family+".json",...roots.slice(4).map(r=>"raw_stress_"+family+"_"+r+".json"));
for(const n of files)ck(read(n),read(join(actual,n)),n);
const s=read(join(actual,"sample_"+family+".json")),c=read(join(actual,"confirmation_"+family+".json"));if(s.rows.length!==8||s.rows.some(r=>!r.precision_pass||!r.coverage||r.zero_excluded||r.diagnostics.event.excluded||r.diagnostics.prefix.excluded)||c.physical.length!==11||c.physical.some(x=>!x.strict_cp||!x.trace_nonincreasing)||!c.pilot_coverage)throw Error("matched gate");
if(family==="hidden_branch_memory"){const t=read(join(actual,"stress_"+family+".json"));if(t.rows.length!==4||t.rows.filter(x=>x.zero_excluded).length!==1||t.rows.some(x=>!x.diagnostics.event.excluded||x.diagnostics.prefix.excluded||!x.suffix.excluded))throw Error("stress gate");}
console.log("OCT-08 replay matched: "+family);
