import {readFileSync} from "node:fs";
import {join} from "node:path";
const family=process.argv[2],actual=process.argv[3]||"actual",roots=[209061377,209061378,209061379,209061380];
const exact=new Set(["counts","pairs","paths","control","labels","allocation","shots","root","params","mean_exact","radius_exact"]);
function ck(a,b,key="",strict=false){if(typeof a==="number"){if(typeof b!=="number"||!Number.isFinite(b)||(strict?a!==b:Math.abs(a-b)>1e-10*Math.max(1,Math.abs(a))))throw Error(key);}else if(a!==null&&typeof a==="object"){if(b===null||typeof b!=="object"||Object.keys(a).join()!==Object.keys(b).join())throw Error(key);for(const k of Object.keys(a))ck(a[k],b[k],key+"."+k,strict||exact.has(k));}else if(a!==b)throw Error(key);}
const read=p=>JSON.parse(readFileSync(p,"utf8"));
for(const n of ["receipt_"+family+".json",...roots.map(r=>"raw_"+family+"_"+r+".json")])ck(read(n),read(join(actual,n)),n);
const r=read(join(actual,"receipt_"+family+".json"));if(r.rows.length!==8||r.identity_checks!==24||r.summary.tenth_passes!==0||r.summary.planned_passes!==4||r.summary.sampled_coverage!==8||r.summary.qpu_seconds!==0)throw Error("registered gate");
console.log("OCT-07 replay matched: "+family);
