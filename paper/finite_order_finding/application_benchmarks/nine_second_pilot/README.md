# HYBRID-SHOR-PILOT-01: finite invariant-sector hardware pilot

**HOLD_DEVICE.** Offline preparation of one exploratory job for the public N=7, a=2, Q16 fixture. Parent PR60 `ef5ae81246fa8d69861e42e2b51aac2a07bc1d6a`, all four exact-head workflows passed (48227634178, 48227634147, 48227634152, 48227634156). Original measured recycling gate remains failed. The four-wire candidate is the fixed odd-parity two-work/two-counting design, distinct from the older one-counting-wire four-site experiment. It has no measured physical recovery yet. No new QPU work here.

## Frozen acquisition proposal

The [read-only Fez admission result](ADMISSION_RESULTS.md) records the CPU and native checks and both reasons the frozen packet stayed on hold.

The [uniform-shot revision](UNIFORM_448.md) records the 448-shot packet, the Runtime round trip, and the current complete-charge review.

One job, 16 ordered PUBs, 7,168 shots: four algorithm arms with 1,024 shots each (7, 6, 5, 4 active compiled wires; 169, 129, 140, 103 CZ in the historical offline target); eight basic controls at 256 shots each; four mixed-prefix operand diagnostics at 256 shots each. See `plan.json` for exact IDs, ordering, shots, original selected seeds, and output labels. All circuits uncorrected; no synthetic phase intervention. Do not select a subset, retry, change an arm, optimize after observing shots, or change shot counts without registering and approving a distinct protocol.

Basic coherent endpoints prepare 0000 and 1111; recycled basic controls copy prefix 00 and 11. The two additional controls per recycled design use prefix 01 and 10, the selected algorithm's actual reset sites and native conditional RZ bit/site/angle sequence. Undo the nominal phase for the known command after each conditional, with independent work targets initialized in |+>. They measure target(s) in X after nominal cancellation; the fourth output for the single-target encoded case tests the unused reset site. Expected word is the two-bit prefix with zero high bits. Deliberately swapped broadcast variants are offline negative controls only. The additional diagnostics change terminal mappings from the basic controls when needed. They cover native conditional operands and replay their sequence, but omit controlled multiplication and actual interleaved work dynamics. Merely exercising reset sites does not prove reset fidelity. Actual provider scheduling and calibration must be inspected. No channel identification from these tests.

User reports nine seconds remaining. Proposed single complete charge cap 8 seconds, minimum post-job allocation reserve 1 second. This is a **proposal**, not approval to replace earlier reserves or spend. Recheck current usage and obtain explicit cap/reserve authorization. At 250 us repetition delay, serial within-PUB delay-only arithmetic gives (7168-16)*.00025 = 1.788 s; this is not a billed-time estimate. No provider scheduler or current conservative billing bound available here. If the pinned installed API cannot serialize heterogeneous PUB shot counts as one job, stop. No silent uniform-shot substitution, split job, or second job. Do not infer that max_execution_time is an enforced billed-usage cap from a local field alone.

## Reproduce

From this directory on the repository checkout:

```
python pilot.py selftest --out /tmp/pilot-selftest.json
python pilot.py plan --out /tmp/pilot-plan.json
python pilot.py prepare --out /tmp/pilot-packet
python live_screen.py embed --packet /tmp/pilot-packet --backend-width 156 --out /tmp/pilot-physical
```

The prepare step requires Qiskit 2.6.2 and parent NumPy/SciPy pins 2.3.5/1.17.0. It builds the archived selected algorithms, checks the ideal distributions independently, verifies the selected maps and gate counts, prepares 12 controls, checks all native distributions, and saves local QPY plus a manifest. Physical embedding checks recursive op/operand/condition/parameter and global-phase equality and QPY roundtrip. 156 is only the historical width for offline embedding; replace with the actual read-only backend width for the live preflight. These steps do not validate live hardware. Local environment lacks Qiskit and IBM Runtime. Only CPU planner, input arithmetic, analyzer and malformed-input tests executed locally. The hosted workflow is the native/embedding test; check its exact head and do not claim success before it passes. If native compilation fails preserve failure and repair explicitly, with unchanged frozen roster and expected ledger.

On the configured-account machine only, `python live_screen.py live --out /tmp/pilot-live.json` queries the current usage and backend read-only. It never submits a job and always reports HOLD_DEVICE. `python pilot.py screen --remaining 9 --delay .00025 --out /tmp/pilot-screen.json` is input arithmetic only, use actual observed inputs for planning. Do not expose tokens, instance IDs or saved account configuration. Use earlier audited Runtime envelope and single-submission guard patterns, and the detailed continuation instructions in PROMPT.md, to prepare and independently validate the actual live job. There is deliberately no job launcher in this packet.

## Results contract

After authorized execution, collect all provider result data and verified PUB-order/shot-count mappings. Convert to `counts.json`: object keyed by all 16 exact IDs from `plan.json`; each value is a mapping from four-bit binary strings (c3 c2 c1 c0, with leading zeroes retained) to nonnegative integer counts, including all shots. No correction, filtering, postselection or dropping failed controls. Example for a single row (illustrative only): `"a7":{"0101":300,"0000":724}`. The analyzer requires the complete roster, exact shot count per row, valid labels and no duplicate JSON keys. Run `python pilot.py analyze --counts counts.json --out analysis.json`. It outputs raw accepted fractions, TV to independently summed ideal distribution, family-16 Bonferroni Hoeffding intervals, all six descriptive pairwise difference intervals from those rectangles, and control quality flags below 90%. Intervals assume independent bounded shots; single-window drift and layout differences remain confounders. No confirmatory advancement or noninferiority claim. Four-wire acceptance must be reported even if poor; original hardware gate unchanged. Archive actual native layout, schedules, PUB roster and all-shot counts, QPY/fingerprints, finalized billing, and any failure. Do not put secrets or protected account details in Git.
