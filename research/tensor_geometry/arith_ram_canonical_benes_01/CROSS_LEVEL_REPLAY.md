# Cross-level normalization replay

The three-permutation obstruction concerns a 1|1 root component alphabet with arbitrary joint linear population weights. The shared source-tag construction is an unscaled parsimonious graph with quadratic-log metadata transport. Its deterministic connectivity circuit has gate cost O(n^2 log n); the full compiler is not O(n log^2 n). The charged best dyadic bottom-subtree hybrid uses eight-wire direct subtrees; the charged best parsimonious hybrid uses sixteen-wire subtrees. See CROSS_LEVEL_REPORT.md for proofs, full gate/denominator accounting, and limits.

Verify CROSS_LEVEL_BUNDLE.json and each constituent SHA-256 checksum:

```sh
sha256sum -c CROSS_LEVEL_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),b=JSON.parse(fs.readFileSync("CROSS_LEVEL_BUNDLE.json","utf8"));fs.mkdirSync("cross-level-replay");for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||c.createHash("sha256").update(f.content,"utf8").digest("hex")!==f.sha256)throw Error(f.name);fs.writeFileSync("cross-level-replay/"+f.name,f.content,{flag:"wx"});}'
cd cross-level-replay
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
node hook_population.js > replay-hook.json
diff -u HOOK_POPULATION_RECEIPT.json replay-hook.json
node hook_circuit.js > replay-hook-circuit.json
diff -u HOOK_CIRCUIT_RECEIPT.json replay-hook-circuit.json
node joint_population_obstruction.js > replay-joint.json
diff -u JOINT_POPULATION_RECEIPT.json replay-joint.json
node shared_tag_normalizer.js > replay-shared.json
diff -u SHARED_TAG_RECEIPT.json replay-shared.json
node incremental_tag_normalizer.js > replay-incremental.json
diff -u INCREMENTAL_TAG_RECEIPT.json replay-incremental.json
```

Node 18+; standard library only. These are deterministic receipts, no timings. The new code was executed in V8. Independent Node CLI repository retrieval is blocked by DNS; Lean/Lake absent. The previous bundle's 26 constituent files are preserved byte-for-byte. Large G7 gate figures are calibrated composite models, not actual full RAM/garbled circuits.
