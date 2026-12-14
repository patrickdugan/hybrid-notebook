# Mixed-level raw-mass and cut-fault replay

This delta contains nine new payload files. Download the six JSON archives and matching checksum manifests from the same commit-pinned repository directory. Parent archives:

| Archive | Commit | SHA-256 |
|---|---|---|
| MODULE_GROUPING_BUNDLE.json | fdbbcf7dad35a48f09260db12a3f81edd2e438e0 | 8f9c550616840ce6a9d99c17d904c506aba24b35610157a49f5389e354f4e234 |
| RAM_INTEGRATION_BUNDLE.json | d6e08c764124ec667bf402aa53d10bff9eaac9ea | 837fa8e43713ec2ac62669b71a96ca9f59283fc02c4b9e993dbd8fc751f528b3 |
| TELESCOPING_BUNDLE.json | 9b96d9e1763bb4743b6e19a129874823514f0055 | d3bc9e177110dabc9b39bbb271d6bb47b866f58b7b85f28bf3eaa3fd4dcd1366 |
| BATCH_CONNECTIVITY_BUNDLE.json | 74d0fceb948b7d24f497fec09d876ed35dd5d9ad | 9f9489b6bc7975b6b37aa7a346e589e03cbb47782b280df394eab149382611a7 |
| CROSS_LEVEL_BUNDLE.json | 853c1980a687cd93aa6d80f15731757a335ad875 | d856c2f3e330dc5debf0e92457cf59c3a3d018cb3679083b163b5e72e4103c5b |

With all six archives in the working directory:

```sh
sha256sum -c CROSS_LEVEL_BUNDLE.sha256
sha256sum -c BATCH_CONNECTIVITY_BUNDLE.sha256
sha256sum -c TELESCOPING_BUNDLE.sha256
sha256sum -c RAM_INTEGRATION_BUNDLE.sha256
sha256sum -c MODULE_GROUPING_BUNDLE.sha256
sha256sum -c MIXED_LEVEL_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),h=x=>c.createHash("sha256").update(x).digest("hex");const names=["CROSS_LEVEL_BUNDLE.json","BATCH_CONNECTIVITY_BUNDLE.json","TELESCOPING_BUNDLE.json","RAM_INTEGRATION_BUNDLE.json","MODULE_GROUPING_BUNDLE.json","MIXED_LEVEL_BUNDLE.json"],bytes=names.map(n=>fs.readFileSync(n)),bundles=bytes.map(x=>JSON.parse(x));for(let i=1;i<bundles.length;i++){if(bundles[i].parent.name!==names[i-1]||bundles[i].parent.sha256!==h(bytes[i-1]))throw Error("parent hash");}fs.mkdirSync("mixed-level-replay");for(const b of bundles)for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||h(f.content)!==f.sha256)throw Error(f.name);fs.writeFileSync("mixed-level-replay/"+f.name,f.content,{flag:"wx"});}'
cd mixed-level-replay
node mixed_level_tag.js > replay-mixed.json
diff -u MIXED_LEVEL_RECEIPT.json replay-mixed.json
node modular_level_cut.js > replay-modular-cut.json
diff -u MODULAR_LEVEL_CUT_RECEIPT.json replay-modular-cut.json
node equal_budget_pareto.js > replay-pareto.json
diff -u EQUAL_BUDGET_RECEIPT.json replay-pareto.json
```

Node 18+, standard library only. All new suites ran in V8 via the repository connector. Local Node CLI retrieval is blocked by DNS; Lean/Lake absent. These are literal small physical tensors and composed large gate models. The structured cut theorem requires the independently lowered topology, and the structural raw-mass bounds are conditional on the actual internal-cut budgets. No full manuscript geometry or uniform placement result is claimed. See MIXED_LEVEL_REPORT.md for proofs and limitations.
