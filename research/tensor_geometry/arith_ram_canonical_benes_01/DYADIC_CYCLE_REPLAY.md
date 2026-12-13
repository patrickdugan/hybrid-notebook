# Dyadic normalization replay

The new construction is a single signed integer graph multiplied by the explicit dyadic scalar 2^(-B). It preserves signed weight, not physical witness uniqueness. Read DYADIC_CYCLE_REPORT.md for the proof, homogeneous trace obstruction, outer-mask obstruction, exact denominator and absolute-mass bounds. The original root/rank and unscaled signed projection remain unchanged.

Verify DYADIC_CYCLE_BUNDLE.json against DYADIC_CYCLE_BUNDLE.sha256, then extract and verify every file.

```sh
sha256sum -c DYADIC_CYCLE_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),b=JSON.parse(fs.readFileSync("DYADIC_CYCLE_BUNDLE.json","utf8"));fs.mkdirSync("dyadic-cycle-replay");for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||c.createHash("sha256").update(f.content,"utf8").digest("hex")!==f.sha256)throw Error(f.name);fs.writeFileSync("dyadic-cycle-replay/"+f.name,f.content,{flag:"wx"});}'
cd dyadic-cycle-replay
node preflight.js > replay-word.json
diff -u PREFLIGHT.json replay-word.json
node trivalent_preflight.js > replay-trivalent.json
diff -u TRIVALENT_RECEIPT.json replay-trivalent.json
node signed_root_projection.js > replay-signed.json
diff -u SIGNED_ROOT_RECEIPT.json replay-signed.json
node root_coverage.js > replay-coverage.json
diff -u ROOT_COVERAGE_RECEIPT.json replay-coverage.json
node dyadic_cycle_interpolation.js > replay-dyadic.json
diff -u DYADIC_CYCLE_RECEIPT.json replay-dyadic.json
node cycle_normalization_obstruction.js > replay-obstruction.json
diff -u CYCLE_OBSTRUCTION_RECEIPT.json replay-obstruction.json
```

Node.js 18+ suffices. The tests enumerate many source assignments and switch configurations; receipts have no machine-dependent timing. All large RAM gate counts are composite models. No full RAM circuit integration, garbled proof timing, Lean kernel certification, or general constant-width impossibility is claimed. The separate container's Node CLI cannot fetch the repository because github.com does not resolve. Lean and Lake are absent. The remote bundle can be read and replayed via the GitHub connector and V8. CPU only.
