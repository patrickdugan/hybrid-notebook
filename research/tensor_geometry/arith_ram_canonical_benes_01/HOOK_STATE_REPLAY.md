# Hook-state threshold replay

The sharp bound applies to independent-node boundary-state transport, including arbitrary vertex/orientation-specific local matrices and permutation-independent global weights. The positive hook population construction uses dyadic scaling and its explicit table is built only through h=16. Fully charged bottom-subtree hybrids lose to the previous dyadic compiler. See HOOK_STATE_REPORT.md for proofs, assumptions, cost and absolute-mass ledger.

Verify HOOK_STATE_BUNDLE.json and all constituent SHA-256 checksums:

```sh
sha256sum -c HOOK_STATE_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),b=JSON.parse(fs.readFileSync("HOOK_STATE_BUNDLE.json","utf8"));fs.mkdirSync("hook-state-replay");for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||c.createHash("sha256").update(f.content,"utf8").digest("hex")!==f.sha256)throw Error(f.name);fs.writeFileSync("hook-state-replay/"+f.name,f.content,{flag:"wx"});}'
cd hook-state-replay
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
```

Node 18+; no dependencies beyond standard library. Exact deterministic receipts; no benchmark timings. The new scripts ran in V8. The independent container's Node CLI is blocked from fetching GitHub by DNS; Lean/Lake absent. All large gate counts are calibrated composite estimates. The unrestricted hook routing-only subtotal excludes the unimplemented large population circuit and is not a complete alternative compiler.
