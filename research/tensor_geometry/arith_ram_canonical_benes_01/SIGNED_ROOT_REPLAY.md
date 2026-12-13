# Signed projection replay

The signed root-only construction is documented in SIGNED_ROOT_REPORT.md. Its claim is exact signed weight, not literal uniqueness. The previous root/rank study remains intact and its own FULL_BUNDLE files remain unchanged. The cap on root indices is valid only under the stated coverage promise; the unrestricted algorithm uses the full root width.

Verify SIGNED_ROOT_BUNDLE.json against SIGNED_ROOT_BUNDLE.sha256, then extract and verify every contained file:

```sh
sha256sum -c SIGNED_ROOT_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),b=JSON.parse(fs.readFileSync("SIGNED_ROOT_BUNDLE.json","utf8"));fs.mkdirSync("signed-root-replay");for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||c.createHash("sha256").update(f.content,"utf8").digest("hex")!==f.sha256)throw Error(f.name);fs.writeFileSync("signed-root-replay/"+f.name,f.content,{flag:"wx"});}'
cd signed-root-replay
node preflight.js > replay-word.json
diff -u PREFLIGHT.json replay-word.json
node trivalent_preflight.js > replay-trivalent.json
diff -u TRIVALENT_RECEIPT.json replay-trivalent.json
node signed_root_projection.js > replay-signed.json
diff -u SIGNED_ROOT_RECEIPT.json replay-signed.json
node root_coverage.js > replay-coverage.json
diff -u ROOT_COVERAGE_RECEIPT.json replay-coverage.json
```

Node.js 18+ is sufficient. The receipts were generated and replayed in V8. Separate Node CLI execution is blocked because the container cannot resolve github.com (git ls-remote: Could not resolve host: github.com). Lean/Lake are absent from that runtime. No actual garbled circuit, algebraic proof, or whole-RAM timing is claimed; the large gate counts are validated composite models. The G7 address-only profile is diagnostic; it is not a full parent Python replay.
