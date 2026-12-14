# Batched connectivity replay

The parent CROSS_LEVEL_BUNDLE.json and its checksum remain unchanged at commit 853c1980a687cd93aa6d80f15731757a335ad875. Its SHA-256 is d856c2f3e330dc5debf0e92457cf59c3a3d018cb3679083b163b5e72e4103c5b. BATCH_CONNECTIVITY_BUNDLE.json contains the ten new payload files and explicitly pins the parent bundle; both archives are needed.

Download the commit-pinned parent and current bundle plus their checksum files. In the same directory:

```sh
sha256sum -c CROSS_LEVEL_BUNDLE.sha256
sha256sum -c BATCH_CONNECTIVITY_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),a=fs.readFileSync("CROSS_LEVEL_BUNDLE.json"),b=JSON.parse(fs.readFileSync("BATCH_CONNECTIVITY_BUNDLE.json","utf8")),h=x=>c.createHash("sha256").update(x).digest("hex");if(h(a)!==b.parent.sha256)throw Error("parent hash");fs.mkdirSync("batch-connectivity-replay");for(const f of [...JSON.parse(a).files,...b.files]){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||h(f.content)!==f.sha256)throw Error(f.name);fs.writeFileSync("batch-connectivity-replay/"+f.name,f.content,{flag:"wx"});}'
cd batch-connectivity-replay
node batch_cycle_checker.js > replay-batch.json
diff -u BATCH_CYCLE_RECEIPT.json replay-batch.json
node batch_cycle_scale.js > replay-scale.json
diff -u BATCH_CYCLE_SCALE_RECEIPT.json replay-scale.json
node masked_inverse_normalizer.js > replay-inverse.json
diff -u MASKED_INVERSE_RECEIPT.json replay-inverse.json
node masked_inverse_audit.js > replay-audit.json
diff -u MASKED_INVERSE_SCALE_RECEIPT.json replay-audit.json
```

Node.js 18+; standard library only. Parent replays are listed in CROSS_LEVEL_REPLAY.md. The new code ran in V8. Independent container retrieval of github.com is blocked by DNS; Lean is unavailable. All large RAM gate counts are calibrated composite estimates, not runtime, full RAM graph or proof-generation measurements. CPU only.
