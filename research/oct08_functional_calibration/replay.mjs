import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {design,confirm,sampleFamily,stressFamily} from "./oct08.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const family=process.argv[2],out=process.argv[3]||"actual",families=["matched_joint","matched_phase_flip","hidden_branch_memory"];
if(!families.includes(family))throw Error("family required");
mkdirSync(out,{recursive:true});
const write=(p,x)=>writeFileSync(join(out,p),JSON.stringify(x)+"\n");
const L=library(),D=design(L,read("../oct05_cancellation_tomography/receipt.json"),read("../oct04_instrument_tomography/calibration.json"),read("../oct07_measurement_compression/receipt_"+family+".json"),family),C=confirm(L,D,family),S=sampleFamily(L,D,C);
write("design_"+family+".json",D);write("confirmation_"+family+".json",C);
for(const a of S.raw)write("raw_"+family+"_"+a.root+".json",a);delete S.raw;write("sample_"+family+".json",S);
if(family==="hidden_branch_memory"){const T=stressFamily(L,D,C);for(const a of T.raw)write("raw_stress_"+family+"_"+a.root+".json",a);delete T.raw;write("stress_"+family+".json",T);}
console.log("OCT-08 CPU replay complete: "+family);
