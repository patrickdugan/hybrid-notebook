# CBS-20: wider finite cache on cap4-full

**One coupled/direct replay passed with the larger finite cache.** Both arms check every scheduled Bellman action, the externally frozen claims and the requested concrete policies. The run uses the existing bounded factory with the frozen `packed-cap4-full.json` artifact. Its receipt is [wide-cap4-full.json](wide-cap4-full.json); [wide-cache.js](wide-cache.js) records the probe.

**The completed plain matrix comparison passes for both arms.** The probe initially recorded a pending comparison while that matrix was running. Its saved replay digests, verification counters and checked setup now match the completed plain results exactly. The exported `compareWithPlainMatrix` helper checked the saved results without repeating the probe; the original timing and memory observations remain unchanged.

## Capacity and exact work

The configuration uses `maxValues = 16384`, `maxNodes = 65536` and `maxObjects = 131072`. Each packed table dictionary contains 13,750 distinct rational strings; the two dictionaries have the same union of 13,750 strings. The expectation cache interns the subset encountered during its own evaluations.

| Check or counter | Coupled | Direct |
|---|---:|---:|
| Bellman action visits | 754,368 | 4,961,280 |
| Verified table entries | 48,930 | 164,850 |
| Concrete materialized policy nodes | 8,571 | 8,571 |
| Expectation calls | 849,776 | 5,362,913 |
| Naive weighted terms for that call schedule | 2,984,683 | 16,350,603 |
| Evaluated weighted terms | 112,619 | 120,343 |
| Saved weighted terms | 96.23% | 99.26% |
| Memo nodes | 24,953 | 27,679 |
| Interned rational values | 8,467 | 8,647 |
| Object-cache insertions | 66,717 | 131,072 |
| Value-cap fallbacks | 0 | 0 |
| Evaluations left uncached by the node cap | 0 | 0 |

The direct arm reaches the object-insertion cap. Further object identities can still resolve through the canonical rational dictionary, and all capacity and call-accounting checks pass. These limits count entries; graph storage, temporary maps and rational bit lengths remain outside them.

The weighted-term reductions describe exact arithmetic work. Constructing keys, formatting rationals, decoding, checking graph context and evaluating concrete policies also consume time.

## Single-run diagnostics

The probe ran once in one Node process alongside the qualification sweep. Each arm opens a fresh verification session. The packed artifact is decoded once before both replays.

| Measured phase | Wall seconds | Process CPU seconds |
|---|---:|---:|
| Coupled replay | 15.735 | 20.432 |
| Direct replay | 80.578 | 83.655 |
| Complete probe | 101.635 | 114.192 |

Per-arm replay measurements include checked setup, all Bellman suffixes, claims and concrete policies. External frozen-result comparisons, capacity checks and digest computation follow each measured replay. The complete-probe measurement also includes dependency/model preparation, file reading, JSON parsing, decoding and all validation. Process startup is excluded.

The process reached **446,836 KiB peak RSS**, about **436.36 MiB**. Per-arm RSS fields in the receipt are cumulative process peaks. Heap fields sample the state after an arm completes. The measurements provide one concurrent observation; there is no median or isolated speedup estimate.

## Exact digests for the matrix comparison

The digests cover the complete replay result with expectation diagnostics omitted, including the checked rows and concrete witness summaries. They use the same canonicalization as the qualification matrix.

| Arm | SHA-256 |
|---|---|
| Coupled | `111f35634644571a1e50d21b8d8bd852099b5c4eb5f3593123da8304fdfb747c` |
| Direct | `3b76243311f8835025f672c54b385b483ce5e8f7a6d1a929c0ea0646dfd11187` |

The coupled arm also matches the existing full CBS-18 replay. For the direct arm, the existing baseline supplies frozen CBS-17 endpoints and action-visit counts; this run independently evaluates its concrete policies. The matrix helper checks both arms against the completed plain configuration in `qualification-cap4-full.json`.

## Reproduction

From this directory:

```sh
node --max-old-space-size=1024 wide-cache.js > /tmp/cbs20-wide.json
```

This command performs the fixed coupled/direct probe. When a valid completed qualification matrix is available, it also checks both replay digests, every verification counter and the full checked setup. An absent, incomplete or invalid matrix leaves an explicit pending status with a reason. A disagreement with a valid matrix fails the comparison.

The caps, artifact identity, replay digests, exact counters and checked setup are deterministic for the frozen inputs. Wall time, process CPU time, peak RSS and sampled heap describe one execution. They vary with the runtime and concurrent work, so a reproduction compares the deterministic fields separately. The recorded concurrency field describes the original qualification run.

The lightweight helper controls perform no graph replay:

```sh
node wide-cache.js compare-controls
```

They accept a matching synthetic receipt and reject a changed digest, counter or setup in either arm, along with a reference for the wrong case.

To refresh only the comparison metadata from a completed matrix:

```js
const fs = require("node:fs");
const {compareWithPlainMatrix} = require("./wide-cache.js");
const wide = JSON.parse(fs.readFileSync("wide-cap4-full.json", "utf8"));
const matrix = JSON.parse(fs.readFileSync("qualification-cap4-full.json", "utf8"));
wide.comparisonWithPlainMatrix = compareWithPlainMatrix(wide.arms, matrix);
fs.writeFileSync("wide-cap4-full.json", JSON.stringify(wide) + "\n");
```

`reference` is the complete qualification matrix object. The helper selects its single plain configuration and checks the case and encoding before comparing results. Updating this metadata preserves the original timing and memory sample.
