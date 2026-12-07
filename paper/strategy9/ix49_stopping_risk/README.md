# IX-49: Sharp stopping-risk frontier for persistent acquisition

This continues the generic synthetic signed-shift notebook research in hybrid-notebook, from the IX-48 source at patrickdugan/semaev-index-calculus commit 3fa18b527618cbf9bd88812c889b34d181a5850e. The exact IX-35–48 directories have been imported into this repository. Both original IX-48 hosted audits passed. IX-49 concerns a general online buy-once resource problem with nonnegative abstract prices. No hardware work, cryptographic workload, new numerical timing claim, or paid inference.

## Model

At each batch of a stable epoch, observe F_i>=0 (uncached service), G_i>=0 (cached service), and a fixed acquisition cost B>=0. Service costs are given before the decision. Before purchase only F_i is available; after purchase min(F_i,G_i) is available. Purchase is permanent for that epoch; operator changes reset all state, without salvage. Neither future prices nor the stopping time are supplied. The model excludes partial acquisitions, representation changes and unpriced overhead. These prices are structural scores in the notebook replay, not measured time estimates or certified bounds on wall time.

Define common baseline C_n=sum min(F_i,G_i), forward spend L_n=sum F_i, positive rents r_i=max(0,F_i-G_i), and R_n=sum r_i=L_n-C_n. Offline optimal cost without a spending cap is C_n+min(B,R_n): buying at the first batch dominates later purchases when the entire prefix is known. Excess means total cost minus C_n. A prefix safety allowance rho requires A_n<=(1+rho)L_n at every completed batch, including a batch on which acquisition occurs. The benchmark does not impose a within-batch or continuous-time cap.

## Theorem: sharp deterministic joint guarantee

For rho>0, the best possible worst-case competitive factor on excess, among deterministic online algorithms obeying the forward prefix cap for every sequence and stop, is max(2,1+1/rho). For rho=0 there is no finite general factor. The statement is a uniform supremum over arbitrary nonnegative prices and build costs (or unbounded integer build costs with unit service increments). The same lower bound applies to algorithms requiring a pathwise factor guarantee; this is not a theorem about expected randomized competitive ratios.

Policy: rent forward until an arriving batch has r_i>0, R_i>=B and the purchase is within the cap; buy immediately before that batch and subsequently take cheaper service. Before purchase the paid ledger is exactly L_(i-1), so cap feasibility is equivalent to

    B <= r_i + rho L_i.

For B=0, acquire at the first positive rent, giving zero excess thereafter; before that point excess is zero. For B>0 set T=B*max(1,1/rho). At the first crossing of T by R, the increment is positive, R_i>=B and rho L_i>=rho R_i>=B. Purchase must occur no later than that crossing. At any prefix without purchase, R_i<T, and E_i=R_i <= max(1,1/rho)*min(B,R_i). At the purchase batch R_i>=B, with R_(i-1)<T. Excess thereafter is B+R_(i-1)<B+T, and the unconstrained offline excess is B. This proves the bound. The cap is preserved by induction: forward adds the same F_i to both ledgers; acquisition is explicitly guarded; cached service is at most F_i. The argument applies to every stable-epoch prefix and sums across independent epochs.

Lower bound: choose F_i=1, G_i=0 and positive integer B. If a deterministic controller never buys on the infinite unit-rent stream, arbitrarily late finite prefixes give unbounded ratio. Otherwise stop immediately at its first purchase n. Without loss the purchase batch uses cached service; prior spend is at least n-1, so paid excess is at least B+n-1 and optimal excess is min(B,n). The ratio is at least 2-1/B for any n. Prefix safety further requires B-1<=rho n. For 0<rho<1 and sufficiently large B this forces n>=B, giving ratio at least 1+(1/rho)-(1+1/rho)/B. Taking B to infinity establishes the claimed supremum. At rho=0 and B>1, no purchase can ever satisfy the cap on this stream. No finite guarantee follows for compulsory minimum tenure: a single sufficiently expensive batch reproduces IX-48's counterexample.

## Offline oracle with the same cap

The exact replay also computes a distinct, cap-constrained retrospective optimum. At each prefix keep the cheapest feasible state with acquisition already paid, plus the forward-only state (cost L). For a new batch the bought candidate is min(previous_bought + min(F,G), previous_L+B+min(F,G)). Reject it if it violates the current cap. Taking the cheaper feasible state at each prefix yields the optimal cap-compliant hindsight cost because lower spent cost dominates higher spent cost in a fixed acquisition state and all future costs are identical. This is an offline oracle, not an online policy or a prediction.

## Executed audit

frontier.js exhausts six build prices, all four-batch sequences over seven service-price pairs, and eight rational caps (zero, 1/16, 1/10, 1/4, 1/2, 1, 2, 4). It additionally checks 512 seeded heterogeneous 32-batch streams at each cap and unit-rent lower-bound witnesses for four increasing build costs. Exact small integer arithmetic; multiplication bounds are within Number's exact safe-integer range for these fixtures. This audit is not a formal Lean proof. Independent DP checks offline ordering, ledger accounting, the cap and the excess factor at each prefix, including zero-cost cases. No elapsed times inferred from the audit.

119,344 price/cap sequences, 592,064 prefixes, and 3,793,352 checks passed. The archived unit-rent B=1024 cases reach excess ratios 4.9951171875 at rho=1/4, 2.9970703125 at rho=1/2, and 1.9990234375 at rho=1. The zero-cap finite witness stops at 8192 with ratio 8; increasing its stopping time makes the ratio arbitrarily large.

## Retrospective replay of IX-48

replay.js regenerates the quoted F,G,B stream using the pinned IX-48 synthetic generator and original rent path, independent of any elapsed-time fields. It applies the new threshold for each cap, and compares with both offline optima. The 21 original cases have 182 stable epochs and 600 batches. All eight cap arms share the same forward total 672,429,568 structural units, common service baseline 7,777,920 and unconstrained offline total 171,272,800. These are retrospective model costs, not a new measured timing experiment.

| rho | Online paid | Capped offline | Builds | One-batch epoch builds |
|---:|---:|---:|---:|---:|
|0|193492288|193492288|120|78|
|1/16|193161840|193161840|122|78|
|1/10|192866448|192510416|123|78|
|1/4|190257088|189145584|126|78|
|1/2|185124528|180685248|138|78|
|1|184777232|173412848|141|78|
|2|184777232|171441312|141|78|
|4|184777232|171272800|141|78|

Zero slack has no worst-case guarantee despite favorable results on this finite roster. It purchases whenever a single batch's modeled immediate rent covers the build. All caps buy in the same 78 one-batch epochs because those batches satisfy the immediate structural break-even condition. The replay thus preserves the central IX-48 lesson: the structural quote can overstate immediate runtime savings. A mathematical prefix guarantee cannot repair a badly priced kernel.

## Workload contract and next boundary

If a caller can certify a fixed operator and supply a commitment to a future block with cumulative positive rent at least B, eager acquisition recovers the modeled build by the end of the committed block. To claim a prefix cap as well, still enforce the per-batch acquisition inequality. With unknown future demands the theorem supplies an explicit stopping-risk tradeoff; rho=1/4 is a five-competitive excess model, rather than a universal runtime safety claim. The default for unvalidated runtime quotes remains forward. Use actual calibrated upper/lower bounds or explicit workload commitments before claiming time savings. No further empirical lifetime fitting is justified by the present evidence.

## Reproduction

From repository root:

    node paper/strategy9/ix49_stopping_risk/frontier.js > /tmp/ix49-audit.json
    cmp /tmp/ix49-audit.json paper/strategy9/ix49_stopping_risk/audit.json
    node paper/strategy9/ix49_stopping_risk/replay.js > /tmp/ix49-replay.json
    cmp /tmp/ix49-replay.json paper/strategy9/ix49_stopping_risk/replay.json

The exact audit and replay were executed in a JavaScript runtime before publication; the hosted workflow performs fresh Node replay. No benchmark time, QPU use, or quantum advantage result in this study.
