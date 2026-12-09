import {readFileSync} from "node:fs";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {auditFamily,rationalMiniature} from "./count_audit.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8")),family=process.argv[2],roots=[208929793,208929794,208929795,208929796,209061377,209061378,209061379,209061380];
const L=library(),P=read("../oct08_functional_calibration/design_"+family+".json"),C=read("../oct08_functional_calibration/confirmation_"+family+".json");
function same(a,b,n){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(n);console.log(n+": "+a.checks+" checks");}
same(auditFamily(L,P,C,read("receipt_"+family+".json"),roots.map(r=>read("raw_"+family+"_"+r+".json"))),read("audit_"+family+".json"),"matched audit");
if(family==="matched_joint")same(rationalMiniature(),read("rational_miniature.json"),"exact rational miniature");
if(family==="hidden_branch_memory")same(auditFamily(L,P,C,read("stress_"+family+".json"),roots.slice(4).map(r=>read("raw_stress_"+family+"_"+r+".json"))),read("audit_stress_"+family+".json"),"stress audit");
