import {readFileSync} from "node:fs";
const a=JSON.parse(readFileSync(new URL("./receipt.json",import.meta.url))),b=JSON.parse(readFileSync(process.argv[2],"utf8"));
const exact=new Set(["counts","seed","root","params","input","sign","measure","g","factor","checks","exact_centers","exact_box_corners"]);
function ck(a,b,key="",strict=false){if(typeof a==="number"){if(typeof b!=="number"||!Number.isFinite(b)||(strict?a!==b:Math.abs(a-b)>1e-10*Math.max(1,Math.abs(a))))throw Error(key);}else if(a!==null&&typeof a==="object"){if(b===null||typeof b!=="object"||Object.keys(a).join()!==Object.keys(b).join())throw Error(key);for(const k of Object.keys(a))ck(a[k],b[k],key+"."+k,strict||exact.has(k));}else if(a!==b)throw Error(key);}
ck(a,b);if(b.rows.length!==12||b.rows.some(x=>x.precision_pass)||b.conditional_physical_fits!==12||b.box_probes!==144||b.history.length!==24||b.qpu_seconds!==0)throw Error("gate");console.log("OCT-05 replay matched");
