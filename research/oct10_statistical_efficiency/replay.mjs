import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {runFamily} from "./oct10.mjs";
import {alternatives} from "./alternatives.mjs";
import {recheck,suffix} from "./diagnostic_recheck.mjs";
const family=process.argv[2],out=process.argv[3]||"actual";
if(!["matched_joint","matched_phase_flip","hidden_branch_memory"].includes(family))throw Error("family required");
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8")),write=(p,x)=>writeFileSync(join(out,p),JSON.stringify(x)+"\n");
mkdirSync(out,{recursive:true});
const L=library(),P=read("../oct08_functional_calibration/design_"+family+".json"),C=read("../oct08_functional_calibration/confirmation_"+family+".json");
function run(stress){
  const name=(stress?"stress_":"")+family,R=runFamily(L,P,C,stress),raw=R.raw;delete R.raw;
  write((stress?"stress_":"receipt_")+family+".json",R);
  for(const a of raw)write("raw_"+name+"_"+a.root+".json",a);
  write("diagnostics_"+name+".json",recheck(L,P,R,raw));
}
run(false);write("alternatives_"+family+".json",alternatives(L,family));
if(family==="hidden_branch_memory"){run(true);write("suffix_"+family+".json",suffix(L,P));}
console.log("OCT-10 replay complete: "+family);
