# Intact-module and late Tag replay

The delta contains eight new payload files. Download the five JSON archives with their matching .sha256 manifests from the pinned repository directory. Parent archives:

| Archive | Commit | SHA-256 |
|---|---|---|
| RAM_INTEGRATION_BUNDLE.json | d6e08c764124ec667bf402aa53d10bff9eaac9ea | 837fa8e43713ec2ac62669b71a96ca9f59283fc02c4b9e993dbd8fc751f528b3 |
| TELESCOPING_BUNDLE.json | 9b96d9e1763bb4743b6e19a129874823514f0055 | d3bc9e177110dabc9b39bbb271d6bb47b866f58b7b85f28bf3eaa3fd4dcd1366 |
| BATCH_CONNECTIVITY_BUNDLE.json | 74d0fceb948b7d24f497fec09d876ed35dd5d9ad | 9f9489b6bc7975b6b37aa7a346e589e03cbb47782b280df394eab149382611a7 |
| CROSS_LEVEL_BUNDLE.json | 853c1980a687cd93aa6d80f15731757a335ad875 | d856c2f3e330dc5debf0e92457cf59c3a3d018cb3679083b163b5e72e4103c5b |

The current archive and manifest are MODULE_GROUPING_BUNDLE.json and MODULE_GROUPING_BUNDLE.sha256. With all five in a local directory:

```sh
sha256sum -c CROSS_LEVEL_BUNDLE.sha256
sha256sum -c BATCH_CONNECTIVITY_BUNDLE.sha256
sha256sum -c TELESCOPING_BUNDLE.sha256
sha256sum -c RAM_INTEGRATION_BUNDLE.sha256
sha256sum -c MODULE_GROUPING_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),h=x=>c.createHash("sha256").update(x).digest("hex");const names=["CROSS_LEVEL_BUNDLE.json","BATCH_CONNECTIVITY_BUNDLE.json","TELESCOPING_BUNDLE.json","RAM_INTEGRATION_BUNDLE.json","MODULE_GROUPING_BUNDLE.json"],bytes=names.map(n=>fs.readFileSync(n)),bundles=bytes.map(x=>JSON.parse(x));for(let i=1;i<bundles.length;i++){if(bundles[i].parent.name!==names[i-1]||bundles[i].parent.sha256!==h(bytes[i-1]))throw Error("parent hash");}fs.mkdirSync("module-grouping-replay");for(const b of bundles)for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||h(f.content)!==f.sha256)throw Error(f.name);fs.writeFileSync("module-grouping-replay/"+f.name,f.content,{flag:"wx"});}'
cd module-grouping-replay
node grouped_sorter.js > replay-grouped.json
diff -u GROUPED_SORT_RECEIPT.json replay-grouped.json
node intact_module_cut.js > replay-cut.json
diff -u INTACT_MODULE_CUT_RECEIPT.json replay-cut.json
node motif_budget.js > replay-budget.json
diff -u MOTIF_BUDGET_RECEIPT.json replay-budget.json
```

Node 18+, standard library only. These new suites ran in V8. Local GitHub retrieval was blocked by DNS on this turn; Lean/Lake absent. The raw/grouped bounds have distinct scopes; the late exact Tag expansion does not prove that the earlier geometric substitution preserves arbitrary tile interiors. Large gate counts are composed models and the finite source caps are illustrative. See MODULE_GROUPING_REPORT.md for mathematical proofs and source locators. CPU only.
