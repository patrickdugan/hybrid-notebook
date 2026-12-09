// Reassemble all checked-in shards and verify the aggregate receipt byte for byte.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const load=p=>readFileSync(new URL(p,import.meta.url));
const manifest=JSON.parse(load("manifest.json"));
const blobId=b=>createHash("sha1").update("blob "+b.length).update(Buffer.from([0])).update(b).digest("hex");
const receipt=load("receipt.json");assert.equal(blobId(receipt),manifest.receiptBlob);
const source=load("study.mjs");assert.equal(blobId(source),manifest.studyBlob);
const code=source.toString("utf8");
const aggregate=new Function("return ("+code.slice(code.indexOf("function aggregate("),code.indexOf("\nconst sources="))+");")();
const parts=manifest.parts.map(p=>{const b=load(p.path);assert.equal(blobId(b),p.blob);return JSON.parse(b);});
assert.equal(JSON.stringify(aggregate(parts))+"\n",receipt.toString("utf8"));
console.log("CBC10 aggregate, shard hashes, and study identity verified");
