import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {run} from "./compression.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const family=process.argv[2],root=process.argv[3]||"actual";
const r=run(library(),read("../oct06_joint_precision/receipt_"+family+".json"),read("../oct05_cancellation_tomography/receipt.json"),read("../oct04_instrument_tomography/calibration.json"),family);
mkdirSync(root,{recursive:true});for(const a of r.raw)writeFileSync(join(root,"raw_"+family+"_"+a.root+".json"),JSON.stringify(a)+"\n");delete r.raw;writeFileSync(join(root,"receipt_"+family+".json"),JSON.stringify(r)+"\n");console.log(JSON.stringify(r.summary,null,2));
