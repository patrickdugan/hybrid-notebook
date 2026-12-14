# Replay both gates

Use the commit-pinned FULL_BUNDLE.json and FULL_BUNDLE.sha256. The JSON archive contains exact source, reports, and receipts with individual SHA-256 checksums. No dependencies beyond Node.js 18+ and the system's sha256sum command.

```sh
sha256sum -c FULL_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),b=JSON.parse(fs.readFileSync("FULL_BUNDLE.json","utf8"));fs.mkdirSync("canonical-benes-replay");for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||c.createHash("sha256").update(f.content,"utf8").digest("hex")!==f.sha256)throw Error(f.name);fs.writeFileSync("canonical-benes-replay/"+f.name,f.content,{flag:"wx"});}'
cd canonical-benes-replay
node preflight.js > replay.json
diff -u PREFLIGHT.json replay.json
node trivalent_preflight.js > replay-trivalent.json
diff -u TRIVALENT_RECEIPT.json replay-trivalent.json
```

Both scripts were executed in V8 and replayed from GitHub connector downloads, with byte-exact receipts. Node CLI replay in the separate container was blocked by DNS failure resolving raw.githubusercontent.com; Lean and Lake were also absent from that runtime. No Lean certification is claimed. Larger graph counts are calibrated composite models, not literal full RAM circuits. The old word-level bundle remains untouched.
