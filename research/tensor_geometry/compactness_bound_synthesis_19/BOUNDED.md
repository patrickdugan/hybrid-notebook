# CBS-19 addendum: bounded exact expectation cache

Parent c4cf9746fa15e5343688f1b45ee206ed76769636. Existing hosted serial pilot and timing passed. This alternative factory bounds distinct rational IDs, memo nodes and WeakMap insertions. No ID reuse or eviction occurs. On a new value beyond capacity, compute the exact normalized transition sum directly; existing memo entries remain valid. Graph-derived blocks, temporary per-action maps and rational bit lengths remain outside these caps; this is not a global memory bound. Assumes checked immutable graph and canonical prior rational labels.

Both frozen packed serial arms at value caps 0, 64 and 512 match CBS-18 frozen output including concrete witnesses, excluding expectation diagnostics. Capacity and call accounting checks passed in connector V8. The zero-cap arm disables all caches, with singleton block simplification retained. No local Node or new hosted timing was run. Counts are weighted arithmetic terms, not runtime or memory measurements.

Reproduce with Node 22: `node bounded-audit.js > /tmp/cbs19-bounded.json && diff -u bounded-receipt.json /tmp/cbs19-bounded.json`.

Next qualify all five controllers, compare compression-only and memo-only arms, measure actual peak memory and cold/amortized wall and CPU time, and integrate the mutual-star quotient with checked policy lifting and newly verified relation/pruning stages. Preserve negative outcomes.
