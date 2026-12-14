# Telescoping normalization replay

This is a delta bundle. It pins BATCH_CONNECTIVITY_BUNDLE.json at 74d0fceb948b7d24f497fec09d876ed35dd5d9ad, SHA-256 9f9489b6bc7975b6b37aa7a346e589e03cbb47782b280df394eab149382611a7. That archive pins CROSS_LEVEL_BUNDLE.json at 853c1980a687cd93aa6d80f15731757a335ad875, SHA-256 d856c2f3e330dc5debf0e92457cf59c3a3d018cb3679083b163b5e72e4103c5b. Retrieve all three bundle JSON files and their SHA-256 files from the specified commits. The final archive holds seven new payload files.

```sh
sha256sum -c CROSS_LEVEL_BUNDLE.sha256
sha256sum -c BATCH_CONNECTIVITY_BUNDLE.sha256
sha256sum -c TELESCOPING_BUNDLE.sha256
node -e 'const fs=require("fs"),c=require("crypto"),h=x=>c.createHash("sha256").update(x).digest("hex");let a=fs.readFileSync("CROSS_LEVEL_BUNDLE.json"),b=fs.readFileSync("BATCH_CONNECTIVITY_BUNDLE.json"),d=fs.readFileSync("TELESCOPING_BUNDLE.json");const A=JSON.parse(a),B=JSON.parse(b),D=JSON.parse(d);if(h(a)!==B.parent.sha256||h(b)!==D.parent.sha256)throw Error("parent hash");fs.mkdirSync("telescoping-replay");for(const f of [...A.files,...B.files,...D.files]){if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||h(f.content)!==f.sha256)throw Error(f.name);fs.writeFileSync("telescoping-replay/"+f.name,f.content,{flag:"wx"});}'
cd telescoping-replay
node telescoping_normalizer.js > replay-telescope.json
diff -u TELESCOPING_RECEIPT.json replay-telescope.json
node telescoping_state_audit.js > replay-state.json
diff -u TELESCOPING_STATE_RECEIPT.json replay-state.json
```

Node.js 18+; standard library only. The older receipts have their replay instructions in the two parent archives. New code ran in V8. Gate counts are exact local trivalent graph compositions with the inherited common G7 RAM term at large sizes, not measured whole-RAM builds or timings. The signed arm preserves contraction value, not literal witness uniqueness. See TELESCOPING_REPORT.md for the model restrictions and absolute mass ledger.
