import {readFileSync} from "node:fs";
import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {physicalRatios} from "../oct05_cancellation_tomography/physical.mjs";
import {historyCertifier} from "./history_certificate.mjs";
import {run} from "./oct06.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const r=run(library(),read("../oct05_cancellation_tomography/receipt.json"),read("../oct04_instrument_tomography/calibration.json"),historyCertifier,physicalRatios);
console.log(JSON.stringify(r));
