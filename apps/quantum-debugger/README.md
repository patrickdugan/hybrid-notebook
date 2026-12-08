# Quantum Experiment Debugger

A local Node application for fixed quantum circuits. Compute exact ideal Pauli expectations with the existing Hybrid Notebook journal and its reserved statevector fallback. Import measurement counts, identify deviations, inspect Hamiltonian energy and plan additional measurement bases. No account or QPU required.

## Run

Node 22, from the repository root:

```sh
node --expose-gc apps/quantum-debugger/cli.js demo --out-dir debugger-demo
```

Open `debugger-demo/report.html` in a browser. The demo generates a one-layer open-chain transverse-field Ising ansatz with Hamiltonian `H = -sum Z_i Z_(i+1) - 0.7 sum X_i`. It prepares |+> on each qubit, applies ZZ evolution followed by transverse X rotations and queries energy, magnetization and correlations. The synthetic counts intentionally apply a 25% classical readout bit flip to logical q0 in every basis. This is a fixed ansatz, not an optimized VQE ground state. The report labels the data as synthetic. `benchmark.json` compares exact state, fresh demand and orbit-cache engines using the same roster and batches, with setup included in timing. Auto uses fresh demand with reserved statevector fallback; choose `--engine orbit` to test cache retention. Output files at the chosen directory are overwritten on rerun.

## Use hardware results

```sh
node apps/quantum-debugger/cli.js plan --experiment my-experiment.json --out measurement-plan.json
node apps/quantum-debugger/cli.js analyze --experiment my-experiment.json --measurements my-counts.json --out-dir results
```

Copy the plan to my-counts.json, set source.kind to hardware and source.label to an identifying job label, and fill group counts with independent batches from the **same logical circuit**. Each group ID must be unique. Do not duplicate shots. Pauli strings, bases and bitstrings use Qiskit order, q0 on the right. Convert transpiled physical registers and readout results to logical ordering before import. Counts must be nonnegative integer shot frequencies, not quasi-probabilities. The exact logical circuit declaration is checked for equality; this cannot independently attest what ran on hardware. You can add measurement groups with unique IDs. The plan uses greedy qubitwise-commuting grouping, not optimal grouping.

Example files: [experiment](example/experiment.json), [measurement plan](example/measurement-plan.json), [synthetic counts](example/measurements.json), [report](example/report.html), [test receipt](example/test-receipt.json). The HTML file is self-contained; download or open it locally. Machine-readable exact expectation fractions appear in report.json.

## Qiskit bridge (optional)

```sh
python -m pip install qiskit==2.2.3
python apps/quantum-debugger/qiskit_bridge.py --plan debugger-demo/measurement-plan.json --reference debugger-demo/report.json --qasm-dir debugger-demo/qasm --counts-out debugger-demo/qiskit-counts.json
node apps/quantum-debugger/cli.js analyze --experiment debugger-demo/experiment.json --measurements debugger-demo/qiskit-counts.json --out-dir qiskit-check
```

The bridge reconstructs each gate as exp(-i theta P/2), theta=atan2(s,c), checks the exact reference expectations against Qiskit Statevector, exports measured OpenQASM 3 circuits, and can generate seeded ideal local shot counts. It never submits a job or accesses credentials. See IBM's [Statevector API](https://qiskit.qotlabs.org/docs/api/qiskit/qiskit.quantum_info.Statevector).

## Supported scope and inference

The JSON experiment declares a zero initial state, 1–15 logical qubits, 1–256 nonidentity Pauli rotations, each with integer c,s,d satisfying c²+s²=d², and at most 512 unique nonidentity observables. Denominator product must fit signed 63 bits and the reduced amplitude norm bound must fit the exact state engine. Arbitrary QASM inputs and general-angle gates are unsupported. The default 24M logical-unit cap reserves the whole exact fallback; increase with --max-work only if appropriate. The cache capacity counts retained typed buffers only, not total memory. Logical work is not calibrated wall time.

Per-term intervals use bounded-shot Hoeffding with Bonferroni alpha/m for the declared fixed roster, pooling compatible basis groups. Coverage assumes independent shots and a common expectation for pooled samples; correlations between observables from the same shots are allowed by the union bound. Drift, context dependence, reused shots, postselection and adaptive repeated testing can invalidate coverage. The interval is not time-uniform. Energy bounds sum sign-aware intervals and require all weighted terms measured. Flagged terms and their sites are descriptive clues, not causal physical localization. Suggestions are a heuristic fixed-look sample estimate, not an optimal experiment design.

## Tests

```sh
node apps/quantum-debugger/test.js
node --expose-gc apps/quantum-debugger/cli.js demo --out-dir /tmp/debugger-demo
```

Independent V8 execution passed 25 assertions on analytic asymmetric circuits, invalid inputs, budgets, exact three-engine Ising parity, readout counts and HTML escaping. The committed example uses the auto engine, 10 qubits, 2,048 shots per basis and seed 72123. Hosted CI verifies CLI operation, deterministic replay and independent Qiskit parity. No real hardware result was consumed.

On the example, all 46 exact expectations agree across the three engines. Fresh demand costs 151094 logical units versus 416004 statevector; orbit costs 154602 and has zero retained hits. Three synthetic discrepancies involve q0. The initial completion test incorrectly required the unused state preparation reserve to vanish even if all observables were answered via demand; it now checks the actual completed roster and budget invariant.

## Hosted application result

The [application workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47987979889) and offline regression both passed at executable commit 33d3c7d4f69a77f8ad38917a62d5c51c326bc338. The Node demo and test files replayed byte for byte; Qiskit 2.2.3 independently checked all 46 ideal expectations with maximum absolute error 9.99e-16, exported three measurement circuits and produced 6144 ideal simulated shots. The imported clean control had zero discrepancy flags. The injected readout-error demo had three.

Matched full-reference CPU medians (seven recorded repetitions after three warmups, GC before timing, Intel Xeon Platinum 8370C): state 29.072 ms, fresh 3.169 ms, orbit 7.512 ms. Fresh is 9.17x faster on this single small workload, with substantial timing dispersion. No cache-hit benefit was observed. This is not a comparison against Qiskit's floating-point runtime or a hardware demonstration.

The [hosted benchmark](example/benchmark-hosted.json) and [Qiskit receipt](example/qiskit-parity.json) preserve the original files from the verified [demo artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47987979889/artifacts/16134918134). Artifact ZIP SHA-256: 85243c96aadde9b54005e807621cd37737ade5ecef82b399a243d835f0563d53. The executable files and deterministic fixtures are unchanged by the archive commit.

## Archived hardware analysis

```sh
node apps/quantum-debugger/hardware.js archived-fez --out-dir fez-review
```

Open `fez-review/report.html`. The report independently re-scores the original IBM Fez counts from three archived jobs on December 7, 2026 and replays all 51 registered comparisons (24,064 shots, 47 circuits). It preserves each original family's confidence allocation and does not claim combined 95% coverage. Three example specifications and count bundles are exported to demonstrate the generic scored interface. All source files are pinned to 451f4b6971d76f2572f5d5ea3ae72dfcfc6616b5. The analyzer never loads a provider credential or submits a job.

For a new measurement experiment, define a JSON specification with schema `hybrid-debugger-scored-v1`, id, title, referenceSource, alpha, circuits and comparisons. Each circuit has a unique id, prespecified shots, measured bits (1–15) and either a parity score with a binary mask or a complete integer score table indexed by bitstring, divided by its positive integer denominator. Scores must lie in [-1,1]. The counts file has schema `hybrid-debugger-scored-counts-v1`, experimentId, source and counts mapping circuit IDs to raw bitstrings/frequencies. Each comparison has id, weights (a list of unique circuit/weight pairs), an externally supplied reference {lo,hi,kind} and optional deterministic allowance for scoring error. See the exported specifications for concrete examples.

```sh
node apps/quantum-debugger/hardware.js analyze --spec my-spec.json --counts my-counts.json --out-dir review
node apps/quantum-debugger/hardware-test.js
```

The independent bounded-shot contrast radius is sqrt(2 log(2m/alpha) sum(w_i²/N_i)) plus the registered deterministic allowance. This assumes independent circuit batches and draws, and treats supplied reference intervals or historical model predictions as fixed. Repeated weights for one circuit are rejected; combine them before declaring a comparison. No postselection. Counts are matched to the exact declared IDs and sizes, not independently attested to a provider or verified against a circuit binary. The external reference's mathematical validity is the user's responsibility; for the archived character case, exact certified bounds and quantization allowance are imported from its manifest. For phase-depth, the historical model prediction is explicitly distinct from an ideal quantum expectation. None of these arbitrary-angle circuits is represented as an exact rational-angle Pauli-journal circuit.

The 51 historical estimates, halfwidths, reference endpoints and flags match the prior Python analysis within 1e-12 (see the deterministic receipt). There are 15 disagreements across three separately registered families. The repeated full-circuit phase deviation is visible against the shallow control, but the proposed depth-dependent rotation fails its registered criterion. This application reports diagnostic evidence; it does not establish a physical fault mechanism or prove an advantage over a QPU. Zero new QPU seconds.

The Fez replay compares finite numeric values across runtimes at an absolute tolerance of 1e-12; integer counts, exact numerator/denominator strings, labels, structure and flags remain exact. Each HTML report must match its own JSON and the archived displayed fields, apart from the displayed floating-point audit residual. The first hosted application run stopped on a byte-level difference in the audit receipt; the numerical verifier addresses cross-runtime floating-point variation.
