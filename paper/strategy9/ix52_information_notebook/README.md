# IX-52: Persistent information notebook with bounded transfer

Continuation of IX-51 at 5ac00266d8f47e24c0d837ca232a6c4ef19518da. Generic online buy-once resource problem with synthetic integer costs. No cryptographic workloads, new timing measurements, learned calibration, or QPU use.

## Contract

The IX-50/51 cost model remains unchanged. Each stable operator epoch has a fixed build interval and an independent information notebook. Each arriving service quote supplies a workload-class key, coarse simultaneous valid interval box, and class-specific nonnegative drift constants d_F,d_G. The key must cover every condition necessary for the transfer certificate (operator identity, workload feature class, execution configuration, and any applicable environmental regime). For any consecutive observations at indices s<t in the same class within the same epoch, the true counterfactual service prices must satisfy |F_t-F_s|<=d_F*(t-s) and |G_t-G_s|<=d_G*(t-s). By triangle inequality the contract also covers nonconsecutive observations. Exact stationary classes have both constants zero. A key is metadata supplied by the caller; it is not inferred from hidden prices. Changing a transfer contract requires invalidation/new key; no cross-epoch records.

A fresh probe has an upper charged cost m and yields a valid nested box, possibly identical to coarse. The probe price includes abstract storage/update costs when enabled. A retained record contains the final valid intersection from a fresh measurement, its original index, and drift constants. On a later matching class, expand each coordinate interval by its drift bound times the elapsed batch count, clip lower endpoints at zero, and intersect with the current coarse box. This is a certified transfer if both inputs and the drift contract are valid. Empty intersection or changed drift/expired age discards the record. A nonempty intersection cannot detect all violations of the transfer contract. LRU capacity is bounded, and reuse refreshes recency but never measurement age. New fresh measurement can reset age. All state is discarded on exact operator invalidation.

A transfer has a known nonnegative charged cost fee, including the abstract cost of accessing/applying the stored certificate. Before applying it, test the same IX-50 measurement budgets on the coarse quote. Only strictly narrowing intersections are applied. A subsequent fresh probe, if any, is charged separately and budgeted against the tightened box. Both charges share the same H ledger. Initial descriptor formation, checking the directory, quote arithmetic, and controller execution are free in this model; these costs must be charged or bounded separately before applying the result to actual runtime. In the replay the quote oracle supplies both the measurement and transfer charge, derived from structural truth for sensitivity only; no practical estimator is established.

## Policies

- ix51: original service-gated fresh measurement, including redundant point probes.
- fresh: same gate, omit fresh probes if the current service box is already a point.
- remember: apply narrower eligible transfer on service-gated batches; then use fresh policy on the retained box; store accepted fresh certificates.
- remember-all: apply narrower eligible transfers even on already-decided batches; fresh gate unchanged.

The gate tests coarse forward acquisition before buy, and possible immediate sign change after buy, exactly as IX-51. The decision logic and spending reserves remain IX-50's. In particular, for total charged information upper bound H, cumulative lower forward Lminus and cumulative lower rent Rminus, every accepted information transaction satisfies H<=eta*Lminus and H<=gamma*min(b_lo,Rminus). These are tested against the box available immediately before the transaction. Fees are paid even when no action changes. No truth, future stopping time or future refinement is passed to the controller.

## Theorem 1: Valid transfer preserves all prefix guarantees

For a record measured at s, the drift contract puts the true F_t,G_t within its expanded interval at t. Intersection with the valid current coarse box therefore contains truth. A fresh nested probe also contains truth. Each information transaction only tightens the current box, increasing or preserving the certified lower forward price and rent. Thus the IX-50 budget inequalities survive tightening, and the final service/acquisition guard is identical to IX-50. Charging every transaction to H proves the same prefix cap A<=(1+rho)L for true total paid cost. With P=actual cumulative measurement plus transfer charges and W=cumulative final interval rent width, IX-50's excess bounds hold:

    E <= (1+alpha)*O + alpha*(b_hi-B) + W + P,
    P <= gamma*O,
    alpha=max(1,1/(rho-eta)).

The relative version likewise holds whenever the final retained boxes satisfy its hypotheses. Repeated intersections never double-count actual rent: only the current batch's final l enters the ledger. Capacity eviction and expiry merely remove a source of refinement. They cannot violate safety with valid remaining bounds.

## Theorem 2: Amortized measurements in stationary exact classes

Suppose every fresh probe is exact, classes are stationary, transfer is free, and no record expires or is evicted (capacity at least the number K of observed classes; age limit at least epoch length). Once a class has been freshly measured, its record is a valid point for every later observation in that class. Whenever the fresh gate would accept on a later coarse box, the remember policy's transfer gate also accepts (remember-all is even less restrictive). The free transfer is affordable because preceding H already satisfies both reserves and current certified increments are nonnegative. The result is a point; the fresh policy skips a second probe. If coarse is already a point or fresh gate rejects, no fresh probe is made. Therefore each class incurs at most one fresh probe; total fresh calls <=K, with total fresh charge at most the sum of its first accepted probe quotes. This is an information-call bound, not an end-to-end complexity or timing result. Paid transfer, partial/failed probes, drift, expiry and eviction can invalidate the count bound.

Under the same assumptions and a coupled fixed sequence of boxes/offers, remember and remember-all acquire no later than IX-51 whenever IX-51 acquires. Before either purchases, induct on cumulative lower forward/rent (not smaller for persistent) and H (not larger). A fresh IX-51 probe can be matched whenever no exact record or point is present, because its affordability is monotone in the ledgers; otherwise exact truth is already available for free. If the persistent gate rejects prebuy because its coarse action is buy, acquisition has already been certified. Both guards are monotone in the available lower prices and ledgers. If they buy at the same index (or neither buys), the induction extends after purchase: when IX-51 serves cache, either the persistent box certifies cache or a matched affordable exact probe/transfer certifies it. On any extra cached service the actual saving is positive. Hence paid prefix expenditure is weakly lower for persistent on equal-buy streams. Earlier acquisition may increase short-horizon expenditure; there is no unconditional paid dominance claim. This comparison requires a fixed coupled input stream and exact fresh outcomes.

## Stale-record boundary

A wrong zero-drift declaration can produce a nonempty intersection that excludes truth. The explicit two-batch negative fixture records [100,100] x [0,0], then changes true prices to F=0,G=100 while presenting [0,100] x [0,100] and the same key. The stale intersection is [100,100,0,0], conflict flag false; the independent truth audit rejects the false contract. The stale transfer triggers acquisition on batch two, charging actual paid cost 320 against true forward expenditure 100 and cap 125. A disjoint coarse box instead triggers record invalidation and safe forward service. The controller only detects the latter conflict. The controller cannot test unseen counterfactual truth. Invalidate using a real version/certificate, or use a valid drift bound. Do not infer safety merely from interval overlap or empirical stationarity.

## Executed verification

17,280 policy streams, 107,520 prefixes, 1,650,535 counted assertions: 1,318,367 truth/ledger/contract assertions, 268,800 parent-field matches, 7,680 fresh-count bounds, 7,680 acquisition ordering tests, 30,720 equal-buy dominance prefixes, 17,280 truncated-stream tests, 8 targeted checks. Relative bounds checked 25,129 times (included in policy assertions). Exhaustive stationary two-class schedules and seeded varying bounded-drift classes, random finite capacities and age limits, exact/partial/failed fresh reveals, reset, eviction, expiry and stale class witness. Independent scoring validates actual costs and true containment, and records only real fresh callback invocations. No Lean proof.

The stationary 32-batch witness now exercises an affordable first measurement: IX-51 makes 12 fresh calls and pays 506, while remember makes 1 fresh call, 11 free transfers, and pays 495, with identical acquisition index 11 (zero-based). The independent reset fixture uses a changed price pair with the same class label and confirms no retained record.

## IX-48 structural replay

Same pinned generator as IX-51, 21 cases, 182 epochs, 600 batches. Within each exact stable epoch, the IX-48 generator keeps operator support and each query's support size fixed (one-batch churn resets every batch; other families preserve their support-count class). Batch class is shape plus query count; the notebook is reset every epoch. The replay verifies equality of F/G structural quotes within each declared class for all 600 batches; class keys never use F/G. This contract is specific to this generator. Manufactured outward-rounded cost boxes at widths 10/25/50/100%, 1% fresh measurement charge, transfer charge 0%, 0.1%, or 0.5% of structural forward truth rounded up. Additional half-width and failed fresh reveals at 25/50% widths. All arms use rho=1/4, eta=1/16, gamma=1/4. Every probe and accepted transfer is charged. 32 aggregate comparisons exactly match IX-51 service-gated. Full per-case results retained for all 48 arms.

| Width | Policy | Transfer fee (per mille) | Fresh reveal | Paid | Builds | Fresh calls | Transfers | Fresh cost | Transfer cost |
|---:|---|---:|---|---:|---:|---:|---:|---:|---:|
| 10% | ix51 | 0 | exact | 191233698 | 123 | 149 | 0 | 570290 | 0 |
| 10% | fresh | 0 | exact | 191233698 | 123 | 149 | 0 | 570290 | 0 |
| 10% | remember | 0 | exact | 190932533 | 123 | 62 | 87 | 269125 | 0 |
| 10% | remember | 1 | exact | 190962696 | 123 | 62 | 87 | 269125 | 30163 |
| 10% | remember | 5 | exact | 191083153 | 123 | 62 | 87 | 269125 | 150620 |
| 10% | remember-all | 0 | exact | 190932533 | 123 | 62 | 166 | 269125 | 0 |
| 10% | remember-all | 1 | exact | 190966347 | 123 | 62 | 166 | 269125 | 33814 |
| 10% | remember-all | 5 | exact | 191101300 | 123 | 62 | 166 | 269125 | 168767 |
| 25% | ix51 | 0 | exact | 193763654 | 123 | 279 | 0 | 2468598 | 0 |
| 25% | fresh | 0 | exact | 193763654 | 123 | 279 | 0 | 2468598 | 0 |
| 25% | remember | 0 | exact | 193454750 | 123 | 182 | 97 | 2159694 | 0 |
| 25% | remember | 1 | exact | 193485690 | 123 | 182 | 97 | 2159694 | 30940 |
| 25% | remember | 5 | exact | 193609243 | 123 | 182 | 97 | 2159694 | 154493 |
| 25% | remember-all | 0 | exact | 193454750 | 123 | 182 | 418 | 2159694 | 0 |
| 25% | remember-all | 1 | exact | 193911400 | 123 | 182 | 418 | 2159694 | 456650 |
| 25% | remember-all | 5 | exact | 195317881 | 123 | 182 | 367 | 2159694 | 1863131 |
| 50% | ix51 | 0 | exact | 300902213 | 45 | 333 | 0 | 3144693 | 0 |
| 50% | fresh | 0 | exact | 300902213 | 45 | 333 | 0 | 3144693 | 0 |
| 50% | remember | 0 | exact | 299917214 | 45 | 182 | 151 | 2159694 | 0 |
| 50% | remember | 1 | exact | 300015784 | 45 | 182 | 151 | 2159694 | 98570 |
| 50% | remember | 5 | exact | 300409773 | 45 | 182 | 151 | 2159694 | 492559 |
| 50% | remember-all | 0 | exact | 299917214 | 45 | 182 | 418 | 2159694 | 0 |
| 50% | remember-all | 1 | exact | 300373864 | 45 | 182 | 418 | 2159694 | 456650 |
| 50% | remember-all | 5 | exact | 301564953 | 45 | 182 | 342 | 2159694 | 1647739 |
| 100% | ix51 | 0 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | fresh | 0 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | remember | 0 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | remember | 1 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | remember | 5 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | remember-all | 0 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | remember-all | 1 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | remember-all | 5 | exact | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 25% | ix51 | 0 | half | 194407380 | 123 | 288 | 0 | 2475108 | 0 |
| 25% | ix51 | 0 | none | 300999297 | 45 | 298 | 0 | 2484017 | 0 |
| 25% | fresh | 0 | half | 194407380 | 123 | 288 | 0 | 2475108 | 0 |
| 25% | fresh | 0 | none | 300999297 | 45 | 298 | 0 | 2484017 | 0 |
| 25% | remember | 1 | half | 194437194 | 123 | 285 | 106 | 2473328 | 31594 |
| 25% | remember | 1 | none | 300999297 | 45 | 298 | 0 | 2484017 | 0 |
| 25% | remember-all | 1 | half | 194862250 | 123 | 285 | 418 | 2473328 | 456650 |
| 25% | remember-all | 1 | none | 300999297 | 45 | 298 | 0 | 2484017 | 0 |
| 50% | ix51 | 0 | half | 301572090 | 44 | 352 | 0 | 3156298 | 0 |
| 50% | ix51 | 0 | none | 440237729 | 17 | 434 | 0 | 4141489 | 0 |
| 50% | fresh | 0 | half | 301572090 | 44 | 352 | 0 | 3156298 | 0 |
| 50% | fresh | 0 | none | 440237729 | 17 | 434 | 0 | 4141489 | 0 |
| 50% | remember | 1 | half | 301004642 | 44 | 308 | 170 | 2489112 | 99738 |
| 50% | remember | 1 | none | 440237729 | 17 | 434 | 0 | 4141489 | 0 |
| 50% | remember-all | 1 | half | 301361554 | 44 | 308 | 418 | 2489112 | 456650 |
| 50% | remember-all | 1 | none | 440237729 | 17 | 434 | 0 | 4141489 | 0 |

Forward 672429568; offline 171272800. All figures are structural units. Exact transfer is available only because this fixture has an exact structural class contract, not because wall time is stationary. One-batch epochs provide no reuse. The oracle's partial and failed measurements are deliberate controls. No host speedup, memory advantage, or statistical coverage claim. Actual notebook entry count is recorded, but no bytes/RSS inferred from it.

## Next pilot

Freeze a measured price-estimation protocol with a real class descriptor, independent held-out roots, CPU timing controls, measured lookup/store/invalidation cost and coverage diagnostics. If wall-clock drift cannot be bounded deterministically, present empirical intervals as empirical and retain the structural theorem only for certified cost models. Compare forward, IX-51, fresh-only and persistent against independent runtime data, including dense churn and variable batch sizes. Use sign-certified postbuy paths to avoid unnecessary information work; keep forward as runtime default pending validation.

## Reproduction

    node paper/strategy9/ix52_information_notebook/notebook.js > /tmp/ix52-audit.json
    cmp /tmp/ix52-audit.json paper/strategy9/ix52_information_notebook/audit.json
    node paper/strategy9/ix52_information_notebook/notebook.js replay > /tmp/ix52-replay.json
    cmp /tmp/ix52-replay.json paper/strategy9/ix52_information_notebook/replay.json

Executed in the JS tool runtime before publication; hosted Node workflow requested separately.
