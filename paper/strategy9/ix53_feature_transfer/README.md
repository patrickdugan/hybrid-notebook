# IX-53: Feature-metric transfer, sharp envelopes and packing

Continuation of IX-52 at 495834057d9c8c0f7b08c691f693c29cb9c40c7e. Generic synthetic online resource admission. Zero QPU, no new wall-clock measurements or cryptographic workload.

## Contract

One exact operator/configuration epoch, fixed build interval, nonnegative true forward and cached service prices. All IX-50 bounds and budget accounting apply. Each batch supplies a nonnegative integer feature vector x of fixed dimension and a valid coarse service box. The caller provides certified nonnegative integer slopes L_F,L_G and time coefficient tau. For every pair of observations (x,s),(y,t) within that epoch,

    d((x,s),(y,t)) = ||x-y||_1 + tau*|s-t|,
    |F_s-F_t| <= L_F*d,
    |G_s-G_t| <= L_G*d.

When tau=0 this is a pseudometric on observation identities; equal feature vectors then have exactly equal true prices. Different feature vectors may have different prices. The bound is an assumption that must be justified from structure or another deterministic certificate. Empirical near-neighbor correlations do not establish it. Drift in an execution environment must be included in the contract or cause a new epoch.

A fresh probe returns a valid nested box for the current batch, with nonnegative actual charge at most its offered upper bound. Keep the final intersection as an anchor at the original measurement feature/time. For each earlier anchor, expand its F and G coordinates by their corresponding slope times distance and intersect with the current box. Any number of such intersections is valid if the contract holds. No transfer is allowed across epochs. Only a real fresh measurement creates an anchor. Use bounded FIFO retention (not IX-52's LRU), optional max-age, and deterministic nearest-first metadata ordering; ties prefer newer anchors. A read fee is charged before inspecting each chosen stored interval, even if the read gives no narrowing. The budgets are tested on the box before the transaction, then on the resulting tighter box for the next transaction. Probe charges and read charges share H. The directory scan, descriptor construction, distance computation, insertion and controller costs are unpriced in this abstract model; a real implementation must bound/charge them. Fee is supplied by an oracle in fixtures; not a runtime predictor.

An empty intersection is observable contract failure: discard records, revert this batch to coarse, retain charges. If a previous invalid narrowing permitted excessive information spend, abort instead of emitting a certificate. Nothing restores safety for previous prefixes after invalid input. A nonempty intersection does not prove validity.

## Controller arms

All use IX-51's service gate and IX-50's acquisition/serving rule. fresh makes fresh calls only, skipping a point box; same reads the nearest retained equal-feature anchor; nearest reads the nearest anchor of any feature; envelope reads up to fanout=4 nearest anchors; packing reads one nearest anchor, skips fresh if final coordinate widths are at most 2*L_F*r and 2*L_G*r (r is tolerance distance). Other modes skip fresh only for a point. All reads, including non-narrowing ones, are paid. Capacity or expiry can prevent reuse. Reading metadata and selecting candidates does not inspect interval contents; the ordering uses only distance and timestamps. Gate, charges and decision never see hidden price or future schedule.

## Theorem 1: sharp scalar envelope

For a scalar nonnegative L-Lipschitz cost function on a metric space with simultaneously feasible anchor intervals [a_i,b_i], define

    low(x)=max(0, max_i(a_i-L*d(x,x_i))),
    high(x)=min_i(b_i+L*d(x,x_i)).

The true function lies within these bounds. Each extremum is L-Lipschitz: the triangle inequality bounds each cone, and finite max/min preserves the Lipschitz constant. The nonnegative lower clamp preserves it too. At each anchor x_j, low(x_j)>=a_j and high(x_j)<=b_j by its own cone. Existence of a feasible nonnegative function f implies low<=f<=high everywhere, so low(x_j)<=b_j and high(x_j)>=a_j, and high is nonnegative. Thus both extremal functions are feasible and attain their respective endpoint at every query. The envelope is pointwise sharp given these anchor intervals and the Lipschitz contract alone. For an extra query-local coarse interval, incorporate it as another anchor at the query; the same argument applies assuming joint feasibility. This is scalar sharpness. F and G treated separately ignores possible additional joint relations. An envelope over only a subset of anchors is sharp for that subset, not necessarily for all stored anchors. The finite audit enumerates all integer 1-Lipschitz functions on four ordered points with values 0..4, checking extrema against independent exhaustive truth enumeration.

## Theorem 2: inherited prefix safety

Each valid transport intersection contains truth and is nested, so certified lower F and rent can only increase. Each charged transaction first satisfies H<=eta*Lminus and H<=gamma*min(b_lo,Rminus) using the current bounds. Tightening maintains the inequalities. IX-50's build and service reserve then proves A<=(1+rho)L at each completed batch and the same excess bounds

    E <= (1+alpha)*O + alpha*(b_hi-B) + W + P,
    P <= gamma*O,
    alpha=max(1,1/(rho-eta)),

where P includes all actual read and fresh charges, W uses only final retained rent widths, and O is optimal unconstrained excess. The relative bound survives under its original interval-width hypotheses. No new competitive factor or unconditional speedup follows. Reading several anchors can cost more than fresh measurement; width reduction can have no action value.

## Theorem 3: packing bound for fresh calls

Assume exact fresh measurements, free reads, unexpired non-evicted anchors, and packing policy with radius r. Every fresh call is at a point more than r from every prior fresh anchor in d. Otherwise the nearest anchor is within r. Its exact point box expands to widths <=2*L_F*r, 2*L_G*r, and intersection cannot increase widths. A free read is eligible whenever the gate is reached (the previous budget invariants plus nonnegative lower-price increments suffice); if no gate is reached no fresh probe is made. Thus the width test suppresses the fresh call. This argument also works when an already narrow coarse box suppresses fresh. Consequently the number of fresh calls is bounded by the maximum size of a strictly r-separated subset of the observed space-time points. For tau=0 on a finite feature space, this is a metric packing number independent of horizon; any cover by K sets of diameter <=r gives at most K fresh calls. A covering by balls of radius r/2 suffices by triangle inequality. Positive tau enlarges the space with time, so the bound may grow with horizon. Paid reads, inexact probes, expiry, eviction and a smaller inspected candidate set that omits the nearest anchor are outside the theorem. A large tolerance can delay acquisitions or leave ambiguous rents unresolved. This theorem limits fresh calls, not cost or regret.

The 32-point line witness uses r=3 and visits points 0..31 in order; fresh calls 32 times, packing calls 8 times at indices 0, 4, 8, 12, 16, 20, 24, 28. Both remain in forward service on this finite witness; free measurements do not imply runtime savings.

## False metric witness

Two different features have hidden price pairs (100,0) then (0,100) with a false zero slope. A prior point (100,0) overlaps the broad second coarse box and is incorrectly applied; controller buys, paying actual 320 against forward 100 and cap 125. The independent all-pairs contract audit rejects it. With the valid slope 100 the controller abstains; a disjoint second coarse quote detects conflict. This extends IX-52's stale same-class witness to false cross-class transfer. No safety guarantee under false slopes.

## Executed exact audit

59,200 policy streams, 268,800 prefixes, 4,813,848 counted assertions: 4,657,945 truth/contract/ledger checks, 1,474 pairwise separation checks, 59,200 truncated-stream checks, 93,440 parent fresh matches, 1,784 independently enumerated scalar endpoint checks, 5 targeted witnesses. 78,849 relative-bound checks are included in policy checks. Exhaustive small affine class schedules, seeded heterogeneous two-feature costs and time drift, exact/partial/failed measurements, random capacity and expiry, paid read controls. All-pairs true metric contract checked independently of controller, including current/future truth only in offline scoring. Finite audits, not Lean formalization.

## Replay A: variable-support structural quotes

Keep 21 IX-48 cases, 182 operator epochs, 600 batch positions and original build quotes. First replay the original stationary control in fresh mode at widths 25/50%, matching 16 IX-52 aggregate fields exactly. The new variant changes only query support count per batch using a deterministic nine-class sweep. It analytically computes F,G from IX-48's quote formula, not actual contraction timings or a new run of its kernels. For fixed dimension d, operator support k, batch count n, equal query support l,

    F(l)=n*(min(3*k*l+d,kscore(d)+3*d)+d+16*min(d,k*l)),
    G(l)=n*(9*l+8).

Each min of a nonnegative linear function and a constant is Lipschitz with the linear slope. Thus |F(l)-F(l')|<=19*k*n*|l-l'|, |G(l)-G(l')|<=9*n*|l-l'|. This conservative bound is analytical and independently checked for 10506 coordinate comparisons. Feature is l, not price. Fixed sparse k=d/16, others k=d. Support ranges stay valid. Existing IX-48 onebatch and other epoch lengths remain unchanged; original build quote is supplied even though service patterns change. The tolerance radius in the table is in sweep-step units; actual radius is radius*step, with step=max(1,floor(maxL/16)). Manufactured quote widths, 1% fresh cost, per-read charge 0/0.1/0.5% of F rounded up, half/failed reveal stress and radius sweep. 56 arms. Forward 832279232, offline 196544832. Exact structural prices could be computed directly from l, so this is a sensitivity/control fixture for transfer under uncertain quotes rather than evidence that structural formula estimation is needed.

| Width | Policy | Read fee (per mille) | Radius | Reveal | Paid | Builds | Fresh | Reads | Cross narrowings | Fresh charge | Read charge |
|---:|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 294702280% | fresh | 0 | 0 | exact | 206764074 | 155 | 233 | 0 | 0 | 2465374 | 0 |
| 294702280% | same | 0 | 0 | exact | 206733011 | 155 | 189 | 44 | 0 | 2434311 | 0 |
| 294702280% | nearest | 0 | 0 | exact | 206733011 | 155 | 189 | 70 | 26 | 2434311 | 0 |
| 294702280% | envelope | 0 | 0 | exact | 206732306 | 155 | 184 | 252 | 45 | 2433606 | 0 |
| 343512290% | packing | 0 | 2 | exact | 252048321 | 127 | 87 | 71 | 62 | 1482501 | 0 |
| 294702280% | fresh | 1 | 0 | exact | 206764074 | 155 | 233 | 0 | 0 | 2465374 | 0 |
| 294702280% | same | 1 | 0 | exact | 206736145 | 155 | 189 | 44 | 0 | 2434311 | 3134 |
| 294702280% | nearest | 1 | 0 | exact | 206737465 | 155 | 189 | 70 | 26 | 2434311 | 4454 |
| 294702280% | envelope | 1 | 0 | exact | 206748704 | 155 | 184 | 252 | 45 | 2433606 | 16398 |
| 343512290% | packing | 1 | 2 | exact | 252053115 | 127 | 87 | 71 | 62 | 1482501 | 4794 |
| 294702280% | fresh | 5 | 0 | exact | 206764074 | 155 | 233 | 0 | 0 | 2465374 | 0 |
| 294702280% | same | 5 | 0 | exact | 206748554 | 155 | 189 | 44 | 0 | 2434311 | 15543 |
| 294702280% | nearest | 5 | 0 | exact | 206755091 | 155 | 189 | 70 | 26 | 2434311 | 22080 |
| 294702280% | envelope | 5 | 0 | exact | 206813612 | 155 | 184 | 252 | 45 | 2433606 | 81306 |
| 343512290% | packing | 5 | 2 | exact | 252072096 | 127 | 87 | 71 | 62 | 1482501 | 23775 |
| 471662220% | fresh | 0 | 0 | exact | 311290455 | 91 | 299 | 0 | 0 | 3635507 | 0 |
| 471662220% | same | 0 | 0 | exact | 311252747 | 91 | 242 | 57 | 0 | 3597799 | 0 |
| 471662220% | nearest | 0 | 0 | exact | 311252747 | 91 | 242 | 117 | 60 | 3597799 | 0 |
| 471662220% | envelope | 0 | 0 | exact | 311252042 | 91 | 237 | 341 | 85 | 3597094 | 0 |
| 495118584% | packing | 0 | 2 | exact | 354204671 | 86 | 207 | 138 | 122 | 3371307 | 0 |
| 471662220% | fresh | 1 | 0 | exact | 311290455 | 91 | 299 | 0 | 0 | 3635507 | 0 |
| 471662220% | same | 1 | 0 | exact | 311256552 | 91 | 242 | 57 | 0 | 3597799 | 3805 |
| 471662220% | nearest | 1 | 0 | exact | 311316538 | 91 | 242 | 117 | 60 | 3597799 | 63791 |
| 471662220% | envelope | 1 | 0 | exact | 311330161 | 91 | 237 | 341 | 85 | 3597094 | 78119 |
| 495118584% | packing | 1 | 2 | exact | 354296959 | 86 | 207 | 138 | 122 | 3371307 | 92288 |
| 471662220% | fresh | 5 | 0 | exact | 311290455 | 91 | 299 | 0 | 0 | 3635507 | 0 |
| 471662220% | same | 5 | 0 | exact | 311271616 | 91 | 242 | 57 | 0 | 3597799 | 18869 |
| 471662220% | nearest | 5 | 0 | exact | 311571429 | 91 | 242 | 117 | 60 | 3597799 | 318682 |
| 472171348% | envelope | 5 | 0 | exact | 311894656 | 91 | 237 | 310 | 82 | 3597094 | 378582 |
| 495118584% | packing | 5 | 2 | exact | 354665802 | 86 | 207 | 138 | 122 | 3371307 | 461131 |
| 356591954% | fresh | 1 | 0 | half | 221205902 | 140 | 243 | 0 | 0 | 2471434 | 0 |
| 356591954% | same | 1 | 0 | half | 221209576 | 140 | 243 | 53 | 0 | 2471434 | 3674 |
| 356581791% | nearest | 1 | 0 | half | 221210967 | 140 | 243 | 80 | 26 | 2471434 | 5065 |
| 356571762% | envelope | 1 | 0 | half | 221224537 | 140 | 243 | 290 | 53 | 2471434 | 18635 |
| 380925116% | packing | 1 | 2 | half | 252354839 | 126 | 92 | 75 | 47 | 1486021 | 4942 |
| 418788520% | fresh | 1 | 0 | none | 324747498 | 65 | 255 | 0 | 0 | 2483234 | 0 |
| 418788520% | same | 1 | 0 | none | 324751355 | 65 | 255 | 62 | 0 | 2483234 | 3857 |
| 418764628% | nearest | 1 | 0 | none | 324753749 | 65 | 255 | 92 | 20 | 2483234 | 6251 |
| 418736592% | envelope | 1 | 0 | none | 324767868 | 65 | 255 | 329 | 34 | 2483234 | 20370 |
| 418787262% | packing | 1 | 2 | none | 323780793 | 65 | 124 | 86 | 7 | 1510446 | 6083 |
| 646658276% | fresh | 1 | 0 | half | 336122781 | 57 | 342 | 0 | 0 | 3793133 | 0 |
| 646658276% | same | 1 | 0 | half | 336126461 | 57 | 340 | 75 | 0 | 3792620 | 4193 |
| 646590451% | nearest | 1 | 0 | half | 336201840 | 57 | 340 | 160 | 84 | 3792620 | 79572 |
| 646549845% | envelope | 1 | 0 | half | 336226051 | 57 | 340 | 458 | 124 | 3792620 | 103783 |
| 647146036% | packing | 1 | 2 | half | 336163828 | 57 | 285 | 160 | 90 | 3754608 | 79572 |
| 837577040% | fresh | 1 | 0 | none | 522805859 | 29 | 433 | 0 | 0 | 4763379 | 0 |
| 837577040% | same | 1 | 0 | none | 522810138 | 29 | 429 | 93 | 0 | 4763257 | 4401 |
| 837358312% | nearest | 1 | 0 | none | 520919225 | 30 | 425 | 252 | 119 | 4741715 | 176550 |
| 837215184% | envelope | 1 | 0 | none | 521122767 | 30 | 413 | 695 | 145 | 4739500 | 382307 |
| 837364430% | packing | 1 | 2 | none | 520919210 | 30 | 418 | 254 | 117 | 4741692 | 176558 |
| 295541574% | packing | 1 | 1 | exact | 207222365 | 155 | 169 | 76 | 55 | 2425307 | 4918 |
| 472692764% | packing | 1 | 1 | exact | 311983248 | 91 | 226 | 127 | 99 | 3589721 | 64375 |
| 418788520% | packing | 1 | 4 | exact | 322264264 | 65 | 0 | 0 | 0 | 0 | 0 |
| 611481916% | packing | 1 | 4 | exact | 385115986 | 80 | 126 | 132 | 123 | 2223321 | 68801 |
| 418788520% | packing | 1 | 8 | exact | 322264264 | 65 | 0 | 0 | 0 | 0 | 0 |
| 837577040% | packing | 1 | 8 | exact | 518042480 | 29 | 0 | 0 | 0 | 0 | 0 |

## Replay B: latent bounded-slope price curves

32 independently seeded roots, 64 batches each (2048 total), 32 possible support-like feature values revisited in permuted order. Hidden integer F/G curves use independently generated nonnegative increments at most 4/2 respectively; base costs and fixed build prices vary. The controller sees only manufactured coarse bounds, feature and certified slopes, plus offered oracle charges. This avoids making the exact price a known formula in the feature, but remains an artificial workload. All slopes validated on each stream. 30 arms, 25/50% widths, 1% exact fresh cost, 0/0.1/0.5% read fee; packing radius 2 absolute units. No learning or parameter fitting. Forward 561202, offline 184979. Every read charged regardless of information gain.

| Width | Policy | Read fee (per mille) | Radius | Reveal | Paid | Builds | Fresh | Reads | Cross narrowings | Fresh charge | Read charge |
|---:|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 77640% | fresh | 0 | 0 | exact | 480975 | 17 | 1564 | 0 | 0 | 5039 | 0 |
| 77640% | same | 0 | 0 | exact | 479080 | 17 | 980 | 584 | 0 | 3144 | 0 |
| 77736% | nearest | 0 | 0 | exact | 479055 | 17 | 972 | 1532 | 948 | 3119 | 0 |
| 77686% | envelope | 0 | 0 | exact | 479052 | 17 | 971 | 5936 | 1651 | 3116 | 0 |
| 91541% | packing | 0 | 2 | exact | 479766 | 17 | 296 | 1544 | 1339 | 951 | 0 |
| 77640% | fresh | 1 | 0 | exact | 480975 | 17 | 1564 | 0 | 0 | 5039 | 0 |
| 77640% | same | 1 | 0 | exact | 479664 | 17 | 980 | 584 | 0 | 3144 | 584 |
| 77736% | nearest | 1 | 0 | exact | 480587 | 17 | 972 | 1532 | 948 | 3119 | 1532 |
| 77686% | envelope | 1 | 0 | exact | 484988 | 17 | 971 | 5936 | 1651 | 3116 | 5936 |
| 91541% | packing | 1 | 2 | exact | 481310 | 17 | 296 | 1544 | 1339 | 951 | 1544 |
| 77640% | fresh | 5 | 0 | exact | 480975 | 17 | 1564 | 0 | 0 | 5039 | 0 |
| 77640% | same | 5 | 0 | exact | 480247 | 17 | 980 | 584 | 0 | 3144 | 1167 |
| 77736% | nearest | 5 | 0 | exact | 482116 | 17 | 972 | 1532 | 948 | 3119 | 3061 |
| 92422% | envelope | 5 | 0 | exact | 501138 | 16 | 927 | 5544 | 1566 | 2981 | 11076 |
| 91541% | packing | 5 | 2 | exact | 482851 | 17 | 296 | 1544 | 1339 | 951 | 3085 |
| 114916% | fresh | 0 | 0 | exact | 504378 | 15 | 1688 | 0 | 0 | 5431 | 0 |
| 114916% | same | 0 | 0 | exact | 502200 | 15 | 1014 | 674 | 0 | 3253 | 0 |
| 114976% | nearest | 0 | 0 | exact | 502184 | 15 | 1009 | 1656 | 982 | 3237 | 0 |
| 114956% | envelope | 0 | 0 | exact | 502181 | 15 | 1008 | 6432 | 1720 | 3234 | 0 |
| 129380% | packing | 0 | 2 | exact | 501759 | 15 | 297 | 1664 | 1425 | 954 | 0 |
| 114916% | fresh | 1 | 0 | exact | 504378 | 15 | 1688 | 0 | 0 | 5431 | 0 |
| 114916% | same | 1 | 0 | exact | 502874 | 15 | 1014 | 674 | 0 | 3253 | 674 |
| 114976% | nearest | 1 | 0 | exact | 503840 | 15 | 1009 | 1656 | 982 | 3237 | 1656 |
| 173327% | envelope | 1 | 0 | exact | 549772 | 10 | 935 | 5669 | 1580 | 3005 | 5669 |
| 129380% | packing | 1 | 2 | exact | 503423 | 15 | 297 | 1664 | 1425 | 954 | 1664 |
| 114916% | fresh | 5 | 0 | exact | 504378 | 15 | 1688 | 0 | 0 | 5431 | 0 |
| 114916% | same | 5 | 0 | exact | 503547 | 15 | 1014 | 674 | 0 | 3253 | 1347 |
| 120532% | nearest | 5 | 0 | exact | 516807 | 15 | 1002 | 1637 | 974 | 3216 | 3270 |
| 286087% | envelope | 5 | 0 | exact | 562046 | 7 | 808 | 4237 | 1352 | 2602 | 8466 |
| 129380% | packing | 5 | 2 | exact | 505084 | 15 | 297 | 1664 | 1425 | 954 | 3325 |

Both replays retain full per-case/per-root results. No measured runtime, memory footprint, or confidence interval. Directory search overhead remains excluded; all modeled record reads are charged. Keep forward as deployment default pending independent real calibration. Cross-feature transfer needs a defensible deterministic certificate; fitted wall-clock correlations alone are insufficient.

## Reproduction

    node paper/strategy9/ix53_feature_transfer/feature.js > /tmp/ix53-audit.json
    cmp /tmp/ix53-audit.json paper/strategy9/ix53_feature_transfer/audit.json
    node paper/strategy9/ix53_feature_transfer/feature.js structural > /tmp/ix53-structural.json
    cmp /tmp/ix53-structural.json paper/strategy9/ix53_feature_transfer/structural.json
    node paper/strategy9/ix53_feature_transfer/feature.js latent > /tmp/ix53-latent.json
    cmp /tmp/ix53-latent.json paper/strategy9/ix53_feature_transfer/latent.json

Executed in the JS tool runtime; hosted replay requested.
