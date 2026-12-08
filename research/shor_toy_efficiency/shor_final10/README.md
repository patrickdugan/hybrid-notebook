# SHOR-FINAL10: final ten-wire finite benchmark

This is a public prime toy order-finding fixture, N=31, a=2, five counting and five work wires. It extends the N=7 seven-wire hardware experiment. No composite factorization, arbitrary-modulus arithmetic advantage, end-to-end Shor speedup, or asymptotic claim.

## Frozen CPU experiment

Reuse the exact source-pinned SHOR-01 constructor. The complete reversible multiplication table is verified, including unused encodings. Controlled powers come from repeated squaring; the order is evaluator-only. Compare the direct classical Fourier marginal with the ideal logical circuit and all nine path-compiled trials. Use identical native basis and optimizer level, three fixed layouts and three fixed seeds. The baseline is the first layout/seed. The resource-aware policy chooses the lowest CZ count (then depth, layout index and seed), subject to the existing 500-CZ ceiling and a 2500-depth cap. The paired gate requires both arms within ceilings, at least 10% fewer CZ and no depth increase. When it fails, an eligible selected circuit becomes a single-arm feasibility candidate with **no** paired improvement claim. When none is eligible, stop. This tests a prespecified compiler selection policy, not a new quantum algorithm; the comparator receives one compiler trial while selection receives nine, so retain all compilation costs.

Evaluator order 5, accepted bins 6,7,13,19,25,26 out of 32. Independent ideal reference 0.6849552150719301; uniform 0.1875. This is a fixed public toy reference only. The exact structured path is the same for both arms. Qiskit 2.6.2, CPU only.

```sh
python -m pip install qiskit==2.6.2
python build.py --out /tmp/shor-final10
python analyze.py --selftest
```

The output includes all trials, ideal marginal, raw ordered native registry, compact QPY hash, and selected mode. The compact graph is an abstract bidirectional ten-site path; it is **not** a live physical Fez layout. No QPU use or authorization.

## One final conditional hardware job

1024 shots per PUB. Paired: baseline, selected, selected-mapped all-zero and all-one readout controls (4096 total). Single feasibility: selected and both controls (3072 total). One job only; no extra calibration, automatic retry, mitigation, twirling or dynamical decoupling. Preserve order, raw counts and bit order. The controls are descriptive; no readout correction or postselection. One-job inference assumes independent shots and does not characterize drift. The analysis uses a two-sided Hoeffding family of three for paired recovery and difference, one for single feasibility. Selected recovery lower bound must exceed uniform. Paired improvement additionally requires positive lower difference bound. If a gate fails, archive the negative result and finish the campaign.

**Budget blocker:** last archived balance 66 QPU seconds, reserve 64. Proposed final job cap 6 seconds requires live remaining >=70 seconds. The last recorded allocation does not admit the job. Do not lower the reserve without separate authorization. At the historical 350us floor, one-subjob nominal proxy with contingency is 3.9336 seconds for 4096 shots (3.5752 seconds for 3072 shots), but deeper circuit durations and provider splitting may increase actual cost. No live timing quote is available here.

## Read-only physical preparation

Choose a connected ten-site path from live Fez calibration before seeing outcomes; record the selection criteria and alternatives. Both arms use the identical path. No remapping of the compact native sequences after this step. Run locally with the account's already configured credentials:

```sh
python -m pip install qiskit==2.6.2 qiskit-ibm-runtime==0.52.0
python prepare_live.py --bundle /tmp/shor-final10 --out /tmp/shor-final10-live --path SITE0,SITE1,SITE2,SITE3,SITE4,SITE5,SITE6,SITE7,SITE8,SITE9
```

The script reads live usage and target only, stops on insufficient allocation, validates operands/fault status and computes a one-subjob serial-duration model. It may export a physical QPY candidate for human review, but never submits and always marks hardwareReady=false. A conservative provider execution bound and explicit authorization remain required. The separate execution agent must independently verify CPU artifact hashes, target support, measurement mapping, actual outgoing Runtime options and provider-stored inputs. Preserve exact compiled sequences, default initialization and repetition delay, one guarded POST with no retries/redirects. Stop if timing or budget cannot be justified. Record raw count dictionaries, job identity, calibration, actual schedule, billing and remaining allocation. Do not expose credentials.

```sh
python analyze.py --receipt /tmp/shor-final10/receipt.json --counts counts.json --out analysis.json
```

## Publication boundary

The earlier Lean checker certifies only small Clifford preparation and basis-change fragments; its certificate does not cover this controlled arithmetic or inverse QFT. This larger fixture relies on the finite complete table and CPU distribution checks. The paper should retain whichever result actually occurs and report this additional job separately from the existing seven-job campaign. No unsupported generalized improvement claim.
