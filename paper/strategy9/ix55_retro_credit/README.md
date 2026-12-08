# IX-55: Retrospective tightening of accumulated acquisition credit

Continuation of IX-54 at 1c46685017f41ea2337f187c1ea369bb375e53a8. Generic synthetic buy-once resource admission. No new runtime measurements, cryptographic workload or QPU use.

## Model and causal controller

Use IX-50/53's simultaneous valid price boxes, fixed build interval, certified Lipschitz feature/time metric, per-epoch resets, actual nonnegative costs and charged fresh/read transactions. A historical waiting batch i has retained valid service box b_i. A later batch t has a valid current box b_t, obtained from its coarse quote, a charged nearest-anchor read and/or a charged fresh measurement. By the symmetric metric bound, lift b_t back to feature/time i and intersect with b_i. This is a new certificate about the same historical counterfactual costs, not a new service event. Replace the historical ledger contribution by the interval deltas. In particular, add new lower rent minus old lower rent, never the whole new rent. Upper ledgers decrease; lower ledgers increase. Expired/evicted history is frozen in the aggregates. A conflict aborts the epoch; prior outputs cannot be repaired by a later conflict. No historical action, charge or issued receipt is modified.

The irreversible arm implements IX-54 margin-only exactly: current read/fresh probe only when the optimistic guard could act and lower guard is forward. After current refinement, if prebuy optimistic still allows acquisition but lower guard is forward, retrospective arms try historical reads. Only ambiguous historical waiting entries are retained. Selection is nearest feature/time first (ties oldest); metadata is free in this abstract model. Charge each historical inspection before accessing its interval, using the current quote plus already certified ledgers for both information reserves. The fee is retroMultiplier times the quoted current read fee. All charges are retained even for non-narrowing reads. The new certificate cannot be used to fund its own inspection. retro-all scans all retained candidates while eligible; retro-4 scans at most four and stops once the lower guard can buy; retro-same restricts to equal features (time drift still applies) and scans while eligible. Current anchor retention and historical retention use separate bounded FIFO stores with optional expiry. No new anchor is created by a history revision. History is cleared at purchase; this implementation never revises a cached action or a postbuy waiting entry. If a fresh probe was unaffordable before historical recovery, it is not retried in that batch. This is a deliberate single-pass policy. Metadata scans, insertion, storage, arithmetic and controller execution remain unpriced; cost fixtures supply the charged read/probe prices from structural truth, not a deployable estimator.

The controller keeps two ledgers: live L,U,R,V based on latest intervals for each past batch and immutable issuedR,issuedV based on boxes actually available at each original decision. Both sum each batch once. The lower guard remains IX-50's r>0, R+r>=b_hi and b_hi<=r+(rho-eta)(L+f_lo), with R,L before current batch and r current lower rent. Optimistic uses the upper analogues. All revision charges share H. A retired record's contribution remains in both ledgers, so dropping history does not remove credit.

## Theorem 1: valid revisions preserve safety

The metric contract is symmetric. A true past price lies in the lifted current box and in its previous valid box, hence in their intersection. Every historical replacement increases lower forward/rent and decreases upper forward/rent; the cumulative true forward/rent stays enclosed. Each charged inspection first satisfies both information caps using the previously valid lower ledgers plus current lower quote. Subsequent revisions maintain feasibility by monotonicity. No previous purchase or service cost changes. The cumulative true paid-minus-forward cost is at most H+I*b_hi-S, where S is certified savings on actual buy/cache actions and I indicates ownership. S is unchanged by revising waiting batches. The lower acquisition guard enforces H<=eta*Lminus and I*b_hi-S<=(rho-eta)*Lminus at each completed prefix; after buy they persist as lower forward and savings grow. Thus A<=(1+rho)Ltrue, and actual information cost P<=gamma*min(B,Rtrue)=gamma*O. This is a completed-batch statement, assuming valid deterministic intervals and all modeled information costs charged.

## Theorem 2: exact excess decomposition and immutable history

Let M be true sum of positive rent on batches actually served forward, including any postbuy forward actions. Cache is chosen only on positive lower rent, so actual cache cost equals the common cheaper service there. The true excess E=A-C over the common min-service baseline is exactly

    E = I*B + M + P.

Track Mlo,Mhi by summing current lower/upper rent for precisely the actual forward actions. Before buy all previous actions are forward, so a historical revision changes these missed-rent bounds by the same deltas as R,V; at buy freeze previous bounds, then add rent only on later forward actions. This gives observable E<=I*b_hi+Mhi+H and O>=min(b_lo,Rminus). The upper excess certificate can tighten retrospectively; earlier paid cost remains fixed. It gives a ratio certificate whenever the lower O is positive.

A subtle distinction: after retroactive tightening, the live cumulative lower rent can cross the old acquisition threshold even on a zero-rent batch. The proof of IX-54's stopping bound therefore uses the immutable issued ledger. Let alpha=max(1,1/(rho-eta)) and T=alpha*b_hi. Every completed waiting prefix has issued lower rent <T for b_hi>0: at a first crossing in the issued ledger the current lower rent is positive and the live lower ledgers are at least as large, forcing buy. If b_hi=0 issued lower rent remains zero while waiting. Let D be the maximum issued rent gap on waiting prefixes and J the sum of issued upper rent on postbuy forward actions. Then

    E <= (1+alpha)*O + alpha*(b_hi-B) + D + J + P.

The same proof yields the IX-50 bound with cumulative **issued** widths Wissued instead of D+J. If issued boxes satisfy the relative-width conditions, the inherited multiplicative bound also holds. The live width V-R cannot simply replace Wissued, since delayed actual acquisition is irreversible. Both the direct observable bound and the immutable stopping bound are available simultaneously; no claim that either is sharp across arbitrary streams.

Explicit witness: 16 batches F=8,G=0 with coarse [0,8] x [0,0], no probe offers, then a 17th batch with a free exact probe. B=10, zero metric slope, free unbounded-enough history reads. The controller buys only on batch 17, paid excess 138, live width zero, issued width 128. Plugging live width into IX-50 would incorrectly give 63.333... . The true prefix cap still holds. The direct missed-rent bound is exact here (128 missed rent). This is a negative result for simply replacing an earlier uncertainty penalty with the newest posterior width.

## Theorem 3: stationary one-class recovery

Suppose a fixed epoch has exactly one stationary feature class (zero time coefficient; identical feature), valid boxes, free exact fresh offers on every batch, free reads, and no anchor/history expiration or eviction. retro-all or retro-same buys at the first buy index of the exact-price guard using b_hi and rho-eta, and uses at most one fresh measurement across the epoch. Proof: a lower buy implies exact guard buy. If exact guard can buy, optimistic is true; if lower guard still waits, current point is available via exact coarse, free retained exact anchor, or one free fresh measurement. If lower still waits, all ambiguous retained waiting boxes intersect with the exact same price point and become exact; already unambiguous/retired contributions are exact by the retention assumptions. Thus revised prior lower ledgers equal truth and the exact guard is reached. The same-class rule has access to all retained waiting records in this setting. If lower already buys after current refinement, no revision is needed for timing. Once a fresh point anchor exists, a future gate can use it for free to resolve the current box. With an exact current box no fresh is needed. After buy, sign-ambiguous service is resolved by the same anchor or one exact probe. Hence at most one fresh call in total. The theorem does not bound the number of history inspections. It does not generalize to distinct prices merely near one another, paid reads, capacity limits or missing/inexact offers.

Three-batch regression from IX-54: F=8,G=0, B=10, free exact offers, coarse [0,8] x [0,0]. Irreversible margin buys at batch 3, retro-all buys at batch 2 with a single historical read and 8 recovered rent. History capacity zero reproduces the delay. No hindsight decisions or uncharged historical probe are permitted.

## Executed audit

12,640 policy streams, 83,872 prefixes, 2,171,108 counted checks: 2,122,841 actual cost/metric/ledger assertions, 12,640 truncated-stream tests, 34,760 IX-54 per-stream field comparisons, 864 stationary exact timing/call-bound checks, 3 explicit witnesses. 34,076 relative-bound checks are included in the first count. The independent scorer reconstructs every historical interval from emitted revisions, tests source index and distance, enforces unique replacement within each batch, recomputes the entire live and issued ledger at each prefix, and validates true missed rent, exact excess decomposition and prefix cap. Exhaustive four-batch schedules, stationary exact streams, seeded time-drift/partial/failed probes and bounded retention. No Lean formalization.

## Matched synthetic replays

Reuse IX-54's variable-support structural generator (21 cases, 182 epochs, 600 batches) and latent bounded-slope curves (32 roots, 2048 batches). Primary arms: 25/50% manufactured coarse uncertainty, 1% fresh charge, 0.1% per-read fee, exact reveals, history capacity 64, retro multiplier 1. Fee 0 and 0.5% sensitivity; structural stress uses half/failed reveals, capacity 4/16 and history fee multiplier 5/10. 60 structural and 60 latent aggregate fields match IX-54 irreversible margin exactly. 60 structural and 24 latent arms; full case/root receipts. Recovered rent is the sum of positive replacement deltas on previous waiting entries, not actual saved service. Miss-bound slack is final certified missed-rent upper bound minus true missed rent summed across epochs. All units are modeled prices, with no wall-clock interpretation. Metadata selection and memory management remain unpriced.

### Structural (primary)

| Width | Policy | Paid | Buys | Fresh | Current reads | History reads | History charge | Recovered rent | Miss-bound slack |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 25% | irreversible | 206796464 | 154 | 167 | 28 | 0 | 0 | 0 | 1094438 |
| 25% | retro-all | 206881410 | 155 | 164 | 21 | 179 | 14465 | 664347 | 466177 |
| 25% | retro-4 | 206936579 | 155 | 165 | 22 | 53 | 3742 | 655767 | 437661 |
| 25% | retro-same | 206835403 | 155 | 165 | 22 | 33 | 2660 | 667824 | 426614 |
| 50% | irreversible | 311579190 | 91 | 220 | 69 | 0 | 0 | 0 | 2323196 |
| 50% | retro-all | 311312925 | 91 | 214 | 56 | 197 | 15579 | 1409862 | 1073680 |
| 50% | retro-4 | 311302285 | 91 | 215 | 56 | 59 | 3986 | 1196410 | 1158176 |
| 50% | retro-same | 311361438 | 91 | 218 | 63 | 36 | 2357 | 1173234 | 1159834 |

### Latent (primary)

| Width | Policy | Paid | Buys | Fresh | Current reads | History reads | History charge | Recovered rent | Miss-bound slack |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 25% | irreversible | 495166 | 15 | 267 | 261 | 0 | 0 | 0 | 112366 |
| 25% | retro-all | 482184 | 17 | 142 | 148 | 2525 | 2525 | 41229 | 73662 |
| 25% | retro-4 | 480806 | 17 | 189 | 174 | 575 | 575 | 35686 | 76652 |
| 25% | retro-same | 491544 | 16 | 244 | 236 | 127 | 127 | 10317 | 102049 |
| 50% | irreversible | 530942 | 12 | 437 | 447 | 0 | 0 | 0 | 223092 |
| 50% | retro-all | 518036 | 15 | 149 | 224 | 2584 | 2584 | 93487 | 157168 |
| 50% | retro-4 | 503494 | 15 | 262 | 300 | 704 | 704 | 67273 | 156613 |
| 50% | retro-same | 520027 | 15 | 369 | 373 | 229 | 229 | 36773 | 186319 |

## Reproduction

    node paper/strategy9/ix55_retro_credit/retro.js > /tmp/ix55-audit.json
    cmp /tmp/ix55-audit.json paper/strategy9/ix55_retro_credit/audit.json
    node paper/strategy9/ix55_retro_credit/retro.js structural > /tmp/ix55-structural.json
    cmp /tmp/ix55-structural.json paper/strategy9/ix55_retro_credit/structural.json
    node paper/strategy9/ix55_retro_credit/retro.js latent > /tmp/ix55-latent.json
    cmp /tmp/ix55-latent.json paper/strategy9/ix55_retro_credit/latent.json

Executed in JS tool runtime; hosted replay requested. No measured runtime, interval coverage, memory footprint, or confidence intervals. Keep forward default pending measured validation.
