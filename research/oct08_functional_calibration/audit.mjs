import {readFileSync} from "node:fs";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {auditFamily} from "./count_audit.mjs";
import {exactTaylorAudit} from "./exact_taylor.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8")),family=process.argv[2],roots=[208929793,208929794,208929795,208929796,209061377,209061378,209061379,209061380];
const L=library(),D=read("design_"+family+".json"),C=read("confirmation_"+family+".json"),S=read("sample_"+family+".json");
function same(a,b,n){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(n);console.log(n+": "+a.checks+" checks");}
same(auditFamily(L,D,C,S,roots.map(r=>read("raw_"+family+"_"+r+".json"))),read("audit_"+family+".json"),"matched count audit");
if(family==="matched_joint")same(exactTaylorAudit(L,D,208929793),read("exact_"+family+".json"),"exact Taylor");
if(family==="hidden_branch_memory"){
 const t=read("stress_"+family+".json");
 same(auditFamily(L,D,C,null,[],t,roots.slice(4).map(r=>read("raw_stress_"+family+"_"+r+".json")),true),read("audit_stress_"+family+".json"),"stress count audit");
 same(exactTaylorAudit(L,D,209061377),read("exact_"+family+".json"),"exact Taylor");
}
