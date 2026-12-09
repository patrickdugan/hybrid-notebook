# Manuscript addendum: first physical parity-sector pilot

Source: [frozen uniform-448 results](https://github.com/patrickdugan/hybrid-notebook/blob/ebd39732b7a7f5dca4d64fd760919ba80f154dc3/paper/finite_order_finding/application_benchmarks/nine_second_pilot/UNIFORM_448.md), commit `ebd39732b7a7f5dca4d64fd760919ba80f154dc3`. [Exact-head push CI 48247901184](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48247901184) completed successfully (quantum-offline and integrity jobs). PR63's original planning head is separate from the execution branch. This addendum supersedes the earlier review's statement that the four-wire candidate is entirely unmeasured. It does not alter the original manuscript or registered recycling failure.

## Proposed results text

We performed an additional exploratory hardware pilot of the four uncorrected full-register/sector and coherent/recycled designs on IBM Fez on 9 December 2026. The original mixed-shot roster was amended before acquisition to 448 shots for each of sixteen PUBs, preserving circuit bytes, physical mapping, ordering, controls and the ideal distribution. The job used 7,168 shots (1,792 algorithm shots and 5,376 control shots), completed in one chunk and incurred four finalized billed QPU seconds. All sixteen scheduler traces and provider parameter fingerprints are archived. The provider offered no dry-run charge estimate; the account holder explicitly accepted the remaining billing uncertainty and authorized one submission at an eight-second requested runtime limit. Realized billing does not establish a prospective guarantee. Five seconds remained after this job.

| Design | Active physical wires | CZ | Accepted / 448 | Raw recovery | Simultaneous 95% interval | TV to ideal |
|---|---:|---:|---:|---:|---:|---:|
| Full coherent |7|169|107|23.88%|15.39–32.38%|0.5154|
| Sector coherent |6|129|125|27.90%|19.41–36.39%|0.4682|
| Full block-two |5|140|158|35.27%|26.78–43.76%|0.3457|
| Sector block-two |4|103|167|37.28%|28.78–45.77%|0.3530|

The four-wire design physically executed the finite public order-finding instance with 42.86% fewer active wires and 39.05% fewer CZ operations than the matched seven-wire comparator. Its lower raw acceptance bound exceeds the uniform 25% reference, as does the five-wire lower bound. The registered interval family assumes independent bounded shots. Four-minus-seven recovery is +13.39 percentage points with simultaneous rectangle interval [-3.59, +30.38] points. All six pairwise intervals include zero; the four-wire arm has the highest point recovery and five-wire the smallest TV. This provides a physical feasibility result and motivates replication. It does not establish comparative superiority, confirmed noninferiority, noisy-channel equivalence, a causal effect of either optimization, general factoring, or per-arm runtime savings.

All 12 deterministic/mixed-prefix controls have point agreement above 90% (419–445/448); only one has a simultaneous lower bound above 90%. The controls probe mapped measurement/reset/conditional operands, with the work-register dynamics absent. Actual algorithm layouts, routing and schedule differ between designs. The old four-site one-count-wire recycle1 and the present two-work/two-count-wire circuit are distinct.

## Independent readback and descriptive decomposition

This turn independently recomputed every one of the 256 archived count bins, all sixteen success rates and interval endpoints, all six contrast intervals and all four TVs, using an independently generated 16-bin period-three Fourier distribution. All checks agree within 1e-12. Ideal acceptance .5767677536661794 and simultaneous halfwidth .08492031569802315. The script and complete arithmetic receipt accompany this note; the script verifies the five original Git blob hashes before reading files from the pinned execution checkout. The script's audit function was exercised in the connector JS runtime on the fetched JSON; the standalone Node file wrapper has not been separately executed. This is independent count arithmetic, not a new SDK replay or device query.

Descriptive 2x2 contrasts (percentage points):
- Encoding among coherent designs: +4.02.
- Encoding among recycled designs: +2.01.
- Recycling among full-register designs: +11.38.
- Recycling among encoded designs: +9.38.
- Difference-of-differences: -2.01.

The observed recovery difference is mostly associated with the block-two design in this one job. The comparison cannot isolate its mechanism because layout, routing and operations differ, and the individual contrasts remain unresolved under the frozen analysis. Keep these descriptive contrasts separate from a prospective factorial inference.

If included in the selected original five-study accounting, the new pilot adds one study, one job, 7,168 shots and four seconds: **six hardware studies, eight jobs, 72,704 shots and 36 billed QPU seconds**. Retain the original evidence tables with their original accounting and add a distinct exploratory pilot table and updated aggregate scope. The earlier registered failed recycling result remains unchanged.

## Next decision

Preserve the five remaining reported seconds pending the next rolling allocation. This result already justifies a manuscript update and a prospectively registered multi-window replication, with current scheduling and authorization. Do not change the gate after observing this pilot. Future confirmatory sample planning can use these point rates as a sensitivity scenario, alongside adverse rates and the prior failed pilot. No new QPU use in this review.

## Replay

Check out the execution commit in a separate local worktree. Run `node pilot_addendum_audit.mjs <execution-worktree>/paper/finite_order_finding/application_benchmarks/nine_second_pilot > /tmp/pilot-addendum.json` from the review directory and compare with `pilot_addendum_receipt.json` (allow 1e-12 for floating point; exact discrete values). The original execution branch retains all provider artifacts and the independent hosted SDK replay. No applicable AGENTS.md at checked review ancestors. Review-only manuscript addendum, not an amendment of the frozen acquisition.
