# IX-41q: Fez generic character observable validation

The registered experiment completed in one Fez job. See the
[measured results and IX-42q recommendation](RESULTS.md) and
[archived raw counts and hardware receipts](results/).

Parent: IX-40a Stage C at 26124ef2fb7c9f1476b3cc4344e0d0e99c8df3b1. Both jobs of hosted run 47752401376 passed. That success establishes the programmed correctness checks, not the numerical performance gate; inspect the parent confirmation artifact before claiming acceleration.

## Question and finite design

On six coordinate qubits plus a Hadamard-test ancilla, compare the ideal normalized real diagonal character observable against independent computational-basis sampling and controlled-phase Hadamard tests. Terms are (M,a,b,w)=(8,1,1,3),(8,3,3,2),(4,2,1,2),(2,1,1,1), with total weight 8. The first two share a normalized slope, the third switches chart, the fourth exercises the M=2 sign. These are generic arithmetic observables, no recovery predicate or cryptographic instance.

The three fixed state preparations are a four-point product state, a four-point correlated state, and a deterministic single-point phase control. Expected weighted values are 0.15625, 0.125 and -0.28661165235168157. Each state has one basis circuit and four independent character circuits. In the character circuit the ancilla controls the phase exp(2*pi*i*(a*x+b*y)/M), and its X expectation is the real character mean. The basis arm scores every raw sample with the fixed quantized fused spatial field; the measured bit strings encode x+8*y. Neither arm uses postselection. The root interval uses integer square-root brackets at scale 2^96, the quantization scale is 1024. Maximum certificate radius is 0.00007553118655, with all 64 spatial cells checked against direct summation in the preparation runtime.

The classical field is a diagonal observable, so this experiment cannot distinguish every coherent preparation error from an incoherent mixture with the same basis distribution. It checks the phase implementation and hardware agreement for these observables. It is not a quantum speedup experiment or proof of an asymptotic result.

## CPU-only preparation and pre-submission gates

From repository root:
```sh
p=paper/strategy9/ix41q_fez_observable
python "$p/run.py" preflight
python "$p/run.py" build --out /tmp/ix41q-logical
```
The latter requires Qiskit core; it writes logical QPY and ordered circuit names only after checking all 15 noiseless statevector expectations. No IBM credentials are loaded by either command. Verify logical bit order against the backend's transpiled classical mapping. Verify noiseless transpiled behavior on the actual active physical subgraph (strip inactive qubits or simulate a compact remap if needed; do not attempt a full 156-qubit statevector). Freeze manifest and compiled circuit hashes, seed, calibration snapshot, and layout before hardware submission.

## Agent hardware policy

Backend ibm_fez if available. Use current installed Qiskit Runtime client and IBM account documentation, not guessed API arguments. One job of 15 circuits with 512 shots each, total 7,680 shots. Proposed usage allowance 6 QPU seconds. Query the live account balance and available backend estimate first. Submit only if this budget is authorized, available, and the conservative live estimate fits; actual billed use may differ. If estimate is unavailable, hardware unavailable, balance insufficient, or any gate fails, stop with CPU-only receipts and request the necessary approval. No fallback backend, extra pilot hardware job, automatic retry, or error-mitigation/resilience change. No credentials in commits or logs.

Use one matched connected physical subgraph for all circuits. Choose it by predeclared calibration/compile criteria (entangling count, worst link error, readout, stable physical layout); do not tune against measured outcomes. Compile all circuits using the same target and transpiler optimization settings, record operations, depth, two-qubit links, duration estimates, calibration timestamp, and software versions. Keep original circuit index mapping, even if deterministic order permutation is used. Check CPU ideal behavior before the single SamplerV2 submission. If the installed API is incompatible or cannot report an estimate, stop rather than guessing. Archive job id and the exact raw count dictionary for each circuit with names from circuits.json. No postselection, retries or optional extra shots. Record actual QPU usage and account balance afterward.

## Analysis

Write counts.json as one object mapping each frozen logical circuit name to its bitstring/count map. A basis key must be exactly 6 bits in logical classical order, a character key exactly 1 bit. Each circuit must contain exactly 512 shots.

```sh
python "$p/run.py" analyze --counts counts.json --out report.json
```

Registered family: 3 basis means, 12 per-character means, 3 weighted Hadamard means, 3 basis-minus-Hadamard differences = 21 comparisons. Simultaneous 95% Hoeffding union bound under independent draws, weighted using squared term weights for independent character circuits. The basis quantization error is included where applicable. The output reports intersections with ideal intervals and zero inclusion for estimator differences. Device bias, readout errors and drift are not covered by the sampling bound. Report every result, including disagreement. No changes to the ideal target or selective reporting after measurement. Record native classical certificate separately from statistical hardware intervals.

Preparation executed: 64/64 field cells, 3 state support checks, 3 fused certificates. The pinned manifest contains exact integer endpoints and 12 character references. Python replay and Qiskit statevector verification are required before hardware use. No actual QPU job has been submitted by this preparation.
