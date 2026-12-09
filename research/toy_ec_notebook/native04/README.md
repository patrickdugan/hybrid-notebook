# NATIVE04 — prospective matched retained-work test

The [Fez result and archived receipts](hardware_execution/README.md) record a failed primary gate and two passing feedback controls.

Fixed seven-point synthetic curve only. One proposed hardware test of state retention; no practical cryptography, external inputs or scalable arithmetic. The previous Shor manuscript and all historical failures remain unchanged. The retained and reset arms use the already verified four-wire, four-bit, star-control circuit family, with all six synthetic public cases. The two arms are standard semiclassical phase estimation and a deliberately invalid coherence-breaking sham. The sham cannot establish advantage over an optimized alternative.

## Frozen statistics and roster

Fourteen PUBs in one job, all at 768 shots: six paired retained/reset instances and two deterministic copy-chain controls. Alternate arm order by case; control zero first, control one last. The controls repeatedly reset, measure and conditionally copy the last classical bit across the four wires. They verify elementary dynamic feedback on the four sites, not the phase-estimation noise channel. All 10,752 raw shots remain archived; two unused classical bits must stay zero. No rerouting after freezing, outcome-selected cases, historical pooling or interim looks.

Use the frozen verified-outcome event for each synthetic case. Aggregate retained and reset counts over their separate 4,608 shots with equal case weight. Uniform acceptance averaged over the six instances is 0.11002604166666667. The two simultaneous 95% Hoeffding intervals are for retained-minus-uniform and retained-minus-reset, with family size two, radii sqrt(log(80)/(2*4608)) and sqrt(log(80)/4608). These require independent bounded shots but allow distinct case probabilities. A pass requires both lower endpoints >=0.05, equivalently retained count >=838 and retained-minus-reset count >=373; both copy controls must reach >=80% exact (615/768). Per-case results are descriptive. No gate change after fresh outcomes. No per-case significance or general hardware claim.

Power uses exact convolution of six independent binomial groups per arm, taking their probabilities from the frozen NATIVE03 sensitivity receipts. It gives the conditional probability of both primary count inequalities, excluding control failures. At the archived-plus-wait model, 256/512/768/1024 shots per PUB give about 16.75/64.23/91.61/98.72% modeled power. Select the smallest tested setting >=90% (768). These are hypothetical independent-shot predictions, not device forecasts; the underlying model omits important correlated and coherent errors.

## CPU preparation

```sh
cd research/toy_ec_notebook/native04
python -m pip install qiskit==2.6.2 numpy==2.3.5
python analyze.py selftest
python analyze.py power
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python build.py --out /tmp/toy-ec-native04
```

The CPU build retains all 14 native compact circuits on the abstract four-site star; independent ideal density replay, ordered recursive native signatures, classical condition bits and QPY round-trip checks are required. The original chosen retained resource counts must match. The artifact is for read-only review and has hardwareReady=false, executionAuthorized=false. No provider client or automatic execution code is included.

## Read-only admission handoff

The last documented Fez balance was 59 seconds after the previous paper's separate confirmation. Its one-job reserve waiver is not a standing authorization. This proposal suggests a new 50-second reserve and 9-second cap, requiring a live balance >=59 seconds. The previous 350-microsecond floor model yields 6.2632/8.2632 seconds for one/two subjobs including 0.5 s contingency; this is a historical proxy only. Dynamic feedforward, resets, long native circuits and provider splitting can invalidate it. Require a conservative live timing/cost assessment and explicit approval of this job, cap, reserve and any timing override. No live credentials or access here.

On the credentialed machine: verify the artifact and protocol hashes. Use Qiskit 2.6.2 and Runtime 0.52.0; inspect fresh Fez target and fault data for a common four-site degree-three star with all required native operations, reset, measurement and conditional support. Choose a common ordered mapping from calibration alone (e.g. rank using aggregate native operation counts across all 12 synthetic PUBs, times calibrated error, with ties by worst CZ error then site order). Freeze the mapping before any outcome. Verify every embedded circuit recursively against the compact signature under the mapping, including register order, phase, conditional bits, branch operands, reset locations, measurement maps. Verify QPY and the actual local Runtime serialization with exactly 14 PUBs at 768 shots, no twirling, mitigation or DD, default initialization and repetition delay. Archive the live target/calibration, mapping, timing model, wire digest and live balance. Stop after read-only preparation. If admission fails, preserve that result. No extra job, probe, retry, rerouting or shot escalation.

After separate explicit authorization, the hardware operator may execute the single reviewed job under the cap. Require provider-stored inputs and full shot identities. Preserve unmodified per-PUB 10-bit counts, timing, job identity and finalized billing. The analysis accepts an execution.json receipt with backend, status, job_id, compact_qpy_sha256, pub_order, shots_per_pub, total_shots, physical_sites, one_guarded_submission, provider_fingerprints_verified, provider_parameters_equal_submitted, counts_verified, counts_sha256. These are operator-verified fields, not independent provider attestation by the analyzer.

```sh
python analyze.py analyze --bundle /tmp/toy-ec-native04 --counts counts.json --execution execution.json --out analysis.json
```

Report the gate whether positive, negative or invalid. A positive result shows matched state-retention evidence on this deliberately trivial synthetic group; neither a new Shor algorithm nor recovery of practical cryptographic keys. No additional hardware work is authorized by this preparation.
