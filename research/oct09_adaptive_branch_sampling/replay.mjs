import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {design,runFamily,stressFamily,replayDiagnostic} from "./oct09.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8")),family=process.argv[2],out=process.argv[3]||"actual";
if(!["matched_joint","matched_phase_flip","hidden_branch_memory"].includes(family))throw Error("family required");
mkdirSync(out,{recursive:true});const write=(p,x)=>writeFileSync(join(out,p),JSON.stringify(x)+"\n");
const L=library(),P=read("../oct08_functional_calibration/design_"+family+".json"),C=read("../oct08_functional_calibration/confirmation_"+family+".json"),D=design(L,P),R=runFamily(L,P,C,D),T=replayDiagnostic(L,P,D);
write("design_"+family+".json",D);write("restart_"+family+".json",T);
for(const a of R.raw)write("raw_"+family+"_"+a.root+".json",a);delete R.raw;write("receipt_"+family+".json",R);
if(family==="hidden_branch_memory"){const S=stressFamily(L,P,C,D);for(const a of S.raw)write("raw_stress_"+family+"_"+a.root+".json",a);delete S.raw;write("stress_"+family+".json",S);}
console.log("OCT-09 CPU replay complete: "+family);
