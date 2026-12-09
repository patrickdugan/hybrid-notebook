# NATIVE05 — direct width comparison and independent replication

The [experimental supplement](SUPPLEMENT.md), [evidence and claim ledger](CLAIMS.md) and [offline replay](REPRODUCE.md) accompany the archived campaign receipts.

This is the closing matched experiment for the fixed seven-point synthetic group, not a larger curve or external cryptographic challenge. NATIVE04 produced 635/4608 versus 441/4608 accepted outcomes, +4.21 pp with a simultaneous interval [1.13,7.29] pp. The registered +5-point advancement gate failed, while both original aggregate intervals excluded zero. The CPU-only width reduction requires a direct on-device comparison to support the main architectural claim.

At the identical four-bit precision, compare retained4 (one recycled control, three work wires), reset4 (the frozen invalid work-reset sham), sequential7 (four coherent controls reused with three work wires), coherent11 (two four-bit coherent registers and three work wires). All six public synthetic cases, same input encoding, same acceptance function. The original 14 four-wire circuits are copied byte-for-signature from the prior verified artifact, changing only their names. The two larger arms compare three exact synthesis policies and three seeds, with 108 independent native marginal checks. Select by CZ, conservative depth, seed, policy before any new outcomes. Both wider circuits use fixed nested graphs containing the same four-star; this holds the physical work/control initial placement constant, though routing, gate counts, timings and noise differ. Wider zero/one controls test nominal control measurement/reset paths, not every routed measurement location. They cannot identify in-circuit noise.

## Frozen two-window design

30 PUBs per job, 1024 shots each: six synthetic cases in all four arms and six width-specific controls. Alternate order by case as in protocol.json; reverse the complete roster in window 2 to balance time order. Exactly 30,720 shots/window, 61,440 total. Both windows use the same ordered 11-site mapping and compact payload, no recompilation after freeze, no outcome-selected cases and no historical pooling. Record separate windows and all raw counts.

Primary outcomes are the four pooled equal-case mean contrasts of retained4 against reset4, uniform, sequential7 and coherent11. Use two-sided Bonferroni/Hoeffding intervals, family four. At 12,288 fresh shots per arm, the difference halfwidth is 2.0323 pp and the known-uniform halfwidth is 1.4370 pp. Replication requires both reference lower endpoints above zero and all controls at least 820/1024 exact. No arbitrary five-point practical margin. For each wider comparator report the interval and the maximum recovery loss compatible with the interval. A positive lower endpoint establishes a recovery advantage over that implementation; an interval containing zero does not establish equivalence. All outcomes, including control failures, must be retained. If only one window completes, report descriptive outcomes without pooled inference. No optional interim decision. Under the NATIVE04 observed per-case rates, independent-binomial planning gives 95.36% probability of both reference lower endpoints above zero with one complete 1024-shot window (using the same four-contrast family), 99.9994% with two. Conditional on quality controls and stationarity; these are retrospective planning inputs, not device predictions. No power claim for the unmeasured width contrasts.

## CPU commands

```sh
cd research/toy_ec_notebook/native05
python -m pip install qiskit==2.6.2 numpy==2.3.5
python analyze.py selftest
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python build.py --out /tmp/native05-cpu
```

CPU output contains a compact QPY with the 30 selected circuits, recursive registry and all 108 wider trials. Historical feasibility checks count embeddings of the fixed 11-site nested tree in the archived property graph; this is not live ISA support.

## Hardware admission and budget (operator only)

Last documented balance 53 seconds. Propose two jobs of at most 25 seconds each and 3 seconds contingency. Check fresh allocation and provider admission before each; need >=53 before first and >=28 before second, with >=3 remaining after both maximum requests. Prior 350us floor gives 13.252/15.252/17.252s for one/two/three nominal chunks per window; larger circuits and dynamic latency can invalidate it. No conservative live bound supplied. On a credentialed machine, verify an ordered common 11-site mapping of the frozen tree using fresh operational target support, faults, full recursive native operand roster and calibrated durations. Prefer the prior [3,4,16,2] star if it admits the complete graph and all circuits; otherwise select a common mapping solely from calibration, before any fresh outcome. Rank remaining eligible extensions by aggregate calibrated error across all algorithm arms, tie by worst CZ then lexicographic mapping. The 4- and 7-wire circuits map to the first 4 and 7 sites. Record actual routed active sites, measurement/reset/conditional counts and schedule duration separately. Check QPY/recursive mapping and the actual Runtime wire decoder for both orders with exactly 1024 shots/PUB, default initialization/repetition delay, no twirling/DD/mitigation. Freeze both envelopes before first execution, report live timing scenario and get explicit approval of the plan and any timing override. If unavailable, stop and preserve admission failure. No probes, retries, opportunistic extra jobs or shot escalation. After first job check finalized billing and remaining balance only; do not inspect the primary outcome before deciding admission of window 2.

The analyzer requires independent fresh count and execution files, matching original compact QPY digest, ordered roster, count hash, job identity, provider verification booleans, common 11-site map and billed seconds. Operator must bind these fields to actual provider receipts, not self-attested substitute counts. Preserve both original transport envelopes, provider inputs/results, QPY, calibration, scheduler traces, billing and SHA256 manifests. Run:

```sh
python analyze.py analyze --bundle /tmp/native05-cpu \
  --counts window1/counts.json window2/counts.json \
  --execution window1/execution.json window2/execution.json \
  --out analysis.json
```

For a budget-blocked second window use only window 1 paths. The experiment is not an attack on practical keys or an optimized arithmetic benchmark. A positive result supports a finite width/retention claim on Fez. If wider recovery is better, report that tradeoff. Keep the original failed NATIVE04 practical gate and independent positive contrasts. Commit and push all outcomes and update draft PR #53. Publication should separate the old Shor paper from the new finite EC supplement until review; no public submission without author approval.
