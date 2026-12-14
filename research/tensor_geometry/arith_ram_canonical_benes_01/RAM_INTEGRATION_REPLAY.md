# Full signed RAM integration replay

This archive is a delta with 10 new payload files. Download the four JSON archives and their checksum files. The three parent archives are commit-pinned below (same repository directory).

| Archive | Commit | SHA-256 |
|---|---|---|
| TELESCOPING_BUNDLE.json | 9b96d9e1763bb4743b6e19a129874823514f0055 | d3bc9e177110dabc9b39bbb271d6bb47b866f58b7b85f28bf3eaa3fd4dcd1366 |
| BATCH_CONNECTIVITY_BUNDLE.json | 74d0fceb948b7d24f497fec09d876ed35dd5d9ad | 9f9489b6bc7975b6b37aa7a346e589e03cbb47782b280df394eab149382611a7 |
| CROSS_LEVEL_BUNDLE.json | 853c1980a687cd93aa6d80f15731757a335ad875 | d856c2f3e330dc5debf0e92457cf59c3a3d018cb3679083b163b5e72e4103c5b |

After downloading RAM_INTEGRATION_BUNDLE.json and RAM_INTEGRATION_BUNDLE.sha256 from the current pinned commit, run:

```sh
sha256sum -c CROSS_LEVEL_BUNDLE.sha256
sha256sum -c BATCH_CONNECTIVITY_BUNDLE.sha256
sha256sum -c TELESCOPING_BUNDLE.sha256
sha256sum -c RAM_INTEGRATION_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),h=x=>c.createHash("sha256").update(x).digest("hex");const names=["CROSS_LEVEL_BUNDLE.json","BATCH_CONNECTIVITY_BUNDLE.json","TELESCOPING_BUNDLE.json","RAM_INTEGRATION_BUNDLE.json"],bytes=names.map(n=>fs.readFileSync(n)),bundles=bytes.map(x=>JSON.parse(x));for(let i=1;i<bundles.length;i++){if(bundles[i].parent.name!==names[i-1]||bundles[i].parent.sha256!==h(bytes[i-1]))throw Error("parent hash");}fs.mkdirSync("ram-integration-replay");for(const b of bundles)for(const f of b.files){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||h(f.content)!==f.sha256)throw Error(f.name);fs.writeFileSync("ram-integration-replay/"+f.name,f.content,{flag:"wx"});}'
cd ram-integration-replay
node full_signed_ram.js > replay-full.json
diff -u FULL_RAM_RECEIPT.json replay-full.json
node ram_fiber_audit.js > replay-fiber.json
diff -u RAM_FIBER_RECEIPT.json replay-fiber.json
node cut_precision_audit.js > replay-cut.json
diff -u CUT_PRECISION_RECEIPT.json replay-cut.json
```

Node.js 18+, standard library only. The new tests ran in V8; independent local GitHub retrieval was blocked by DNS. The Python parent code was not modified or re-executed. The original G2 specifications and exact receipts are pinned in RAM_G2_FIXTURE.json. The full signed RAM port reproduces all parent gate/wire/histogram counts. Exact cap-one contractions enumerate all nonzero-capable source assignments after proven support restrictions; the two-step result is a factorized exact contraction, with physical support samples. The arbitrary-cut path bound and precision example are scoped to the stated graph and finite budget assumptions. Large G7 figures remain modeled; no proof timing, general Lean verification, or asymptotic geometry improvement is claimed. See RAM_INTEGRATION_REPORT.md for details.
