# IX-36: Online admission for cached adjoint coordinates

Parent: IX-35 88bdc848f389c246f3799b030051643b6e834e96, whose hosted CPU and inherited sampling audits passed. This is an abstract online purchase model and synthetic trace-driven replay. It uses no QPU, native hardware costs, new recovery data, or measured runtime. A parallel IX-35 observable-adjoint PR #119 exists; this branch uses the independently verified PR #118 receipts rather than merging an unreviewed parallel experiment.

## The online model and competitive proof

For a fixed operator/observable epoch, each arriving query exposes its needed coordinate set J_i and nonnegative deterministic service quotes F_i (forward) and G_i (all requested coordinates cached). Individual coordinates may be permanently purchased for c_j>=0, or the entire cache for B>=0 independently of previous partial purchases. No capacity limit, eviction, discount, or changing operator within an epoch. Partial purchases may be made even when the current query subsequently rents forward. All purchases are charged.

Subtract the unavoidable baseline b_i=min(F_i,G_i). Use forward when F_i<=G_i. Otherwise set r_i=F_i-G_i. If all requested coordinates are owned, use cached service. If some are missing, distribute up to r_i units of credit over missing coordinates in deterministic order, capping each at its remaining purchase cost. Purchase the coordinate at saturation. Keep a global cumulative credit C including purchased coordinates, capped by B; purchase the whole cache at C=B and stop accumulation. If the query is still unsatisfied, rent forward, which requires exhaustion of its r_i budget. Credits are accounting quantities, not additional spending.

For any offline partial placement P, credit assigned to coordinates in P is at most sum_{j in P} c_j. Credit assigned outside P originates only in queries J_i not contained in P and sums to at most their positive r_i. Hence C is at most the offline partial placement's excess cost. Also C<=B. Paid rental excess is at most C, partial purchases cost at most C, and the full purchase occurs only at C=B. Total online excess is therefore at most 3C, at most three times the optimal offline excess over all fixed partial placements and a full purchase. Moving an offline policy's eventual irreversible purchases to time zero cannot raise its cost; this extends the bound to offline purchase timing in the fixed-price model. Adding back the common nonnegative baseline preserves the factor-three guarantee, at every prefix. Zero-cost coordinates/full purchases are handled immediately on needed requests. The proof excludes controller overhead and assumes that the stated quotes are the comparison's service costs.

Eager-only: rent until the next excess rent would make cumulative rent reach B, then buy before serving it. Paid excess <=2 min(B,sum r_i). This narrower factor-two comparator allows only forward or full purchase. It need not approximate the best partial cache.

## Replay design

Reconstruct IX-35's original seeded kernel/query supports, independently reconstruct its directed cosine midpoints, and verify every stored scalar center and lazy miss. The controller receives only the current support and cost quotes. Forward quote uses the exact sparse/Karatsuba dispatch recurrence from the parent and a conservative upper bound on nonzero output coefficients min(d,k*|J_i|). Cached quote uses worst-case multiply/add visits on requested coordinates and two uniform radius products. Full-build and per-coordinate costs reproduce the actual IX-35 receipts. The proof is against the conservative quote model; realized service can be cheaper, so its ratio against realized hindsight is a different empirical quantity.

Actual selected service counts are replayed from the archived exact forward/cached receipts; no elapsed-time claim is made. The common support-list charges and illustrative controller operation counts are included. This counts membership probes, credit arithmetic, branch checks and purchases, not all memory/allocation costs. Root-table construction is common and listed in IX-35; quote recurrence and epoch setup are fixed metadata. A deployment must also charge their construction and operator-change detection. Independent midpoint validation and proof assertions are audit work. Fixed hindsight arms may choose the cheaper realized service after charging purchases; tight-cache is included as an additional realized comparator. All source intervals already met the synthetic normalized radius 0.005. No new approximation or quantum flag needed.

54 frozen streams, 36 derived support-shift streams sharing a kernel (not independent samples), three wide-op weights. Early-stop prefixes are independently replayed without horizon information. Tiny abstract controls exhaust 607500 length-four sequences and check 2430000 prefixes (including repeated prefixes) against all eight partial placements and eager. The largest observed excess ratios are 2.875 (partial) and 1.8823529411764706 (eager). Exact general guarantees follow from the proof rather than finite enumeration.

The compact trace files retain every query's source, quotes, realized costs, mode, credit, purchase count and controller cost. Coordinate identity and all decisions can be regenerated by deterministic replay. JSON array columns are defined in results.json. All losing cases and derived shift streams are retained.

## Eight-query frozen comparison

| Wide-op weight | Partial wins vs forward | Partial aggregate / forward | Eager aggregate / forward |
|---|---:|---:|---:|
|1|47/54|0.402272|0.486554|
|4|42/54|0.943882|0.722158|
|16|23/54|1.797603|1.001201|

Under the modeled high wide-op price, the controller often purchases expensive coordinates too early; early stopping is costly even at unit weights. A bounded competitive ratio is not a guarantee of savings relative to forward service. See results.json for all prefixes, including one-query failures, and actual ratios against the stronger hindsight comparators. No online winner is declared universal. Next step is a cost-sensitive admission policy with a stricter regret/spend cap and real process-level timing; evaluate on separate frozen streams.

## Reproduce

    node paper/strategy9/ix36_online_adjoint/audit.js --check

No Lean work or device execution. No changes to previous research or manuscript.
