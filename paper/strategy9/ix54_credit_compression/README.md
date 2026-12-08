# IX-54: Decision-sensitive credit compression

Continuation of IX-53 at 3c5be9741f7e4ea33ac0c286118c935ce1c7ab03. Generic synthetic buy-once resource admission, no cryptographic workload or new wall-clock measurements. Zero QPU use.

## Motivation and contract

A fixed metric packing radius reduces fresh calls but can delay a purchase. IX-51 already showed that purely local action sensitivity discards useful accumulated credit. This study tracks the lost credit explicitly. All IX-50/53 deterministic assumptions remain: exact operator epoch, valid simultaneous coarse and fresh boxes, fixed build interval [b_lo,b_hi], nonnegative costs, certified feature metric/slopes, charged fresh/record-read transactions, no future observations passed to controller. Cache service and forward are available after purchase. Use IX-50 reserve eta, total cap rho, and information excess cap gamma. A read selects the nearest retained anchor by metadata, pays before inspecting the certificate, intersects with coarse, and aborts on conflict. Only an actual fresh measurement creates a record; FIFO capacity and max age bound retention. All state resets each epoch. Directory scans, metadata, insertion, and controller execution still unpriced; no runtime guarantees without accounting for them.

Let final box at batch i be [f_lo,f_hi] x [g_lo,g_hi], l=max(0,f_lo-g_hi), u=max(0,f_hi-g_lo). Let Lminus,Lplus sum lower/upper forward bounds, Rminus,Rplus sum l/u. A true prefix lies between the corresponding ledgers. Before purchase the lower action is buy iff l>0, Rminus+l>=b_hi and b_hi<=l+(rho-eta)(Lminus+f_lo), using preceding ledgers. Its optimistic counterpart uses Rplus,Lplus,u,f_hi. After purchase the bounds use l>0 and u>0. The optimistic guard includes past uncertainty, not just the current box. By monotonicity, the exact-price guard at that prefix lies between the two decisions (assuming the same ownership state); when both agree the immediate guard outcome is certified. If they disagree, a fresh measurement can still leave historical uncertainty. There is no claim about the actual trajectory of an independently purchased shadow controller once ownership differs.

Define forward debt Lplus-Lminus and rent debt Rplus-Rminus. Both are nondecreasing before purchase; no retroactive refinement of historical ledgers. Choose delta=floor(theta*b_hi). On a waiting prebuy batch, calculate both prospective gaps. The credit arm accepts coarse if both <=delta; margin-credit requires both <=delta and optimistic guard still forward; margin only requires optimistic forward. If the selected gate accepts coarse, skip the read as well as fresh measurement. Otherwise attempt one eligible nearest-anchor read, then reevaluate. If still uncertain under the selected gate, call a budget-eligible fresh measurement unless the box is already a point. All three arms retain the lower acquisition and postbuy sign gate. After buy, try to resolve an ambiguous rent sign; prebuy credit tests no longer apply. All fees charged even for non-narrowing reads. Every actual waiting-prefix budget overflow is recorded, including unaffordable or ineffective refinement. These policies are heuristic under paid or inexact measurements; the quantitative debt theorem below requires stronger assumptions.

## Theorem 1: certified compression and exact-price decision preservation at zero debt

Assume valid intervals, free exact fresh measurements available on every batch, and free transfers. Consider credit or margin-credit. Induct over waiting prebuy prefixes. Before a waiting batch, both cumulative gaps are <=delta. If the final box is retained by the skip rule, both prospective gaps are <=delta. If the skip rule rejects, the lower gate is forward and a fresh exact probe is affordable because H=0. An already point box needs no probe. A fresh point adds zero gap. If the lower gate certifies buy, that prefix is not a waiting prefix. Thus at every waiting prefix both gaps stay <=delta. After purchase every ambiguous positive upper rent with zero lower rent is resolved exactly by an affordable free probe (or an already exact transfer), so no positive rent is missed after buy.

When delta=0, at every waiting prefix the two prior ledgers equal true cumulative forward and rent, since both gaps vanish. At the next batch, a lower-certified buy implies exact buy. A retained forward batch has zero resulting gap, so exact guard is forward; if a fresh point is needed it gives the exact decision. Inductively the first buy index is exactly that of the exact-price policy using the same b_hi and rho-eta. After purchase service matches minimum true price up to ties. This is a decision-preserving certificate, not a claim of fewer calls in every stream. For positive delta, acquisition can be delayed; measured overflow in the paid/inexact case invalidates the free-exact theorem, while the inherited safety still holds with valid bounds.

## Theorem 2: observable debt-specific excess bound

Let alpha=max(1,1/(rho-eta)), T=alpha*b_hi. Define D as maximum Rplus-Rminus over completed waiting prefixes (zero if none). Let J=sum u over postbuy forward batches, where l=0. Let P be actual total information expenditure. For b_hi>0, Rminus<T at every waiting prefix: a first crossing has positive l, Rminus>=b_hi and (rho-eta)Lminus>=b_hi, so the guard acquires. When b_hi=0 every waiting prefix has Rminus=0. Thus actual cumulative rent at a waiting prefix is at most T+D (strict for positive b_hi). Before purchase E=Rtrue+P; if Rtrue<B use O=Rtrue, otherwise O=B. After purchase O=B; service/build excess is B plus actual missed rents on earlier waiting prefixes and postbuy forward batches, bounded by B+T+D+J. Combining gives at every prefix

    E <= (1+alpha)*O + alpha*(b_hi-B) + D + J + P.

This is a separate valid upper bound, so take the minimum with IX-50's existing W-based bound. D and J are observable conservative quantities, not hidden truth. Under the free-exact assumptions of Theorem 1, D<=delta and J=P=0. If b_hi>0 the controller must buy by the first prefix with Rtrue>=T+delta (if such a prefix exists); otherwise it would be a waiting prefix violating the strict bound. For b_hi=0 this strict crossing claim is excluded; the first positive certified rent is sufficient, and the additive bound still holds. The extra excess term is at most delta, and for b_hi<=k_B*B this is at most theta*k_B*B. No sharp optimality claim. The certificate counts debt over waiting prefixes only; acquisition-batch ambiguity does not contribute missed rent. J counts only actual postbuy forward actions. The general cap and P<=gamma*O are inherited from IX-50 because all used boxes are valid and all information transactions satisfy the same reserves.

## Boundary witnesses

A three-batch stream with F=8,G=0, coarse [0,8] x [0,0], B=10, free exact probes and constant feature: margin-only skips the first measurement, then buys on batch 3. Exact reference and zero-debt margin-credit buy on batch 2. The earlier skipped credit cannot be recovered by measuring the next batch. With a paid unaffordable probe or a free but inexact probe, the zero-debt target can overflow even while true safety holds; both cases are audited. No retroactive revaluation or speculative accounting is used.

## Executed audit

24,192 policy streams, 119,808 prefixes and 2,249,458 counted assertions: 2,153,583 truth/ledger/callback checks, 61,440 free-exact debt checks, 10,240 zero-debt acquisition equivalence checks, 24,192 truncated-stream comparisons and 3 targeted witnesses. 81,142 relative-bound assertions included in truth/ledger count. Exhaustive small heterogeneous four-batch schedules, zero build/rent, free exact cases, seeded variable two-feature/time-drift streams, paid/inexact/failed probes, bounded retention and expiry. Independent scoring checks true costs, actual cap, both IX-50 and debt excess bounds, and all-pairs metric contract. This is a mathematical proof with finite executable audits, not Lean formalization.

## Matched replays

Recreate IX-53's 21 variable-support structural cases (182 epochs, 600 batches) and 32 latent bounded-slope roots (2048 batches), with identical price generators and charges. The exact parent fresh/same/nearest/packing arms match 288 structural and 288 latent fields. New arms credit and margin-credit use debt fractions 0,1/16,1/4; margin-only is a control. All retain rho=1/4,eta=1/16,gamma=1/4. Use 25/50% manufactured coarse boxes, 1% exact fresh charge, read fee 0/0.1/0.5% of forward quote truth (rounded up). Additional structural half/failed refinement stress. No new tuning on independent runtime data. Full per-case/per-root outcomes retained. The parent controls do not track debt/overflow and those fields are zero placeholders in their receipt; omit in tables. Debt and ambiguity counters from new arms are diagnostics, not violations of the actual cap. Below are primary exact arms at read fee 0.1%; full archives contain 86 structural and 66 latent arms.

### Structural

| Quote width | Policy | Debt/build | Paid | Buys | Fresh | Reads | Information paid | Overflow batches |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 25% | fresh | - | 206764074 | 155 | 233 | 0 | 2465374 | - |
| 25% | same | - | 206736145 | 155 | 189 | 44 | 2437445 | - |
| 25% | nearest | - | 206737465 | 155 | 189 | 70 | 2438765 | - |
| 25% | packing | - | 252053115 | 127 | 87 | 71 | 1487295 | - |
| 25% | credit | 0/16 | 206737465 | 155 | 189 | 70 | 2438765 | 0 |
| 25% | credit | 1/16 | 206737360 | 155 | 189 | 69 | 2438660 | 0 |
| 25% | credit | 4/16 | 206882427 | 155 | 189 | 65 | 2438495 | 0 |
| 25% | margin-credit | 0/16 | 206737465 | 155 | 189 | 70 | 2438765 | 0 |
| 25% | margin-credit | 1/16 | 206737360 | 155 | 189 | 69 | 2438660 | 0 |
| 25% | margin-credit | 4/16 | 206882427 | 155 | 189 | 65 | 2438495 | 0 |
| 25% | margin | - | 206796464 | 154 | 167 | 28 | 2424420 | 95 |
| 50% | fresh | - | 311290455 | 91 | 299 | 0 | 3635507 | - |
| 50% | same | - | 311256552 | 91 | 242 | 57 | 3601604 | - |
| 50% | nearest | - | 311316538 | 91 | 242 | 117 | 3661590 | - |
| 50% | packing | - | 354296959 | 86 | 207 | 138 | 3463595 | - |
| 50% | credit | 0/16 | 311316538 | 91 | 242 | 117 | 3661590 | 0 |
| 50% | credit | 1/16 | 311316538 | 91 | 242 | 117 | 3661590 | 0 |
| 50% | credit | 4/16 | 311316291 | 91 | 242 | 113 | 3661343 | 0 |
| 50% | margin-credit | 0/16 | 311316538 | 91 | 242 | 117 | 3661590 | 0 |
| 50% | margin-credit | 1/16 | 311316538 | 91 | 242 | 117 | 3661590 | 0 |
| 50% | margin-credit | 4/16 | 311316291 | 91 | 242 | 113 | 3661343 | 0 |
| 50% | margin | - | 311579190 | 91 | 220 | 69 | 3644382 | 114 |

### Latent

| Quote width | Policy | Debt/build | Paid | Buys | Fresh | Reads | Information paid | Overflow batches |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 25% | fresh | - | 480975 | 17 | 1564 | 0 | 5039 | - |
| 25% | same | - | 479664 | 17 | 980 | 584 | 3728 | - |
| 25% | nearest | - | 480587 | 17 | 972 | 1532 | 4651 | - |
| 25% | packing | - | 481310 | 17 | 296 | 1544 | 2495 | - |
| 25% | credit | 0/16 | 480587 | 17 | 972 | 1532 | 4651 | 0 |
| 25% | credit | 1/16 | 481976 | 17 | 954 | 1509 | 4572 | 0 |
| 25% | credit | 4/16 | 483922 | 17 | 941 | 1392 | 4412 | 0 |
| 25% | margin-credit | 0/16 | 480587 | 17 | 972 | 1532 | 4651 | 0 |
| 25% | margin-credit | 1/16 | 481976 | 17 | 954 | 1509 | 4572 | 0 |
| 25% | margin-credit | 4/16 | 483922 | 17 | 941 | 1392 | 4412 | 0 |
| 25% | margin | - | 495166 | 15 | 267 | 261 | 1114 | 1651 |
| 50% | fresh | - | 504378 | 15 | 1688 | 0 | 5431 | - |
| 50% | same | - | 502874 | 15 | 1014 | 674 | 3927 | - |
| 50% | nearest | - | 503840 | 15 | 1009 | 1656 | 4893 | - |
| 50% | packing | - | 503423 | 15 | 297 | 1664 | 2618 | - |
| 50% | credit | 0/16 | 503840 | 15 | 1009 | 1656 | 4893 | 0 |
| 50% | credit | 1/16 | 504279 | 15 | 994 | 1644 | 4833 | 0 |
| 50% | credit | 4/16 | 506696 | 15 | 990 | 1581 | 4758 | 0 |
| 50% | margin-credit | 0/16 | 503840 | 15 | 1009 | 1656 | 4893 | 0 |
| 50% | margin-credit | 1/16 | 504279 | 15 | 994 | 1644 | 4833 | 0 |
| 50% | margin-credit | 4/16 | 506696 | 15 | 990 | 1581 | 4758 | 0 |
| 50% | margin | - | 530942 | 12 | 437 | 447 | 1837 | 1835 |

These are modeled cost comparisons. Exact structural costs could be computed directly from features; the latent curves are artificial unknown prices. No measured lookup cost, runtime, memory footprint, interval coverage, or confidence intervals. No claim that lowering fresh counts reduces end-to-end time. Keep forward default pending independent measured validation.

## Reproduce

    node paper/strategy9/ix54_credit_compression/credit.js > /tmp/ix54-audit.json
    cmp /tmp/ix54-audit.json paper/strategy9/ix54_credit_compression/audit.json
    node paper/strategy9/ix54_credit_compression/credit.js structural > /tmp/ix54-structural.json
    cmp /tmp/ix54-structural.json paper/strategy9/ix54_credit_compression/structural.json
    node paper/strategy9/ix54_credit_compression/credit.js latent > /tmp/ix54-latent.json
    cmp /tmp/ix54-latent.json paper/strategy9/ix54_credit_compression/latent.json

Executed in JS tool runtime before publication; hosted replay requested separately.
