# TGB-04: compile and verify peak live qubits

This study turns TGB-03's public projective phase into complete reversible
arithmetic circuits. Every temporary wire is counted through cleanup.
The base commit is
[`36109d082663b62e12a63efdafcb481ace6b8cde`](https://github.com/patrickdugan/hybrid-notebook/commit/36109d082663b62e12a63efdafcb481ace6b8cde).

The CPU experiment covers full prime-order elliptic curves of orders
11, 13, 17 and 29. It compiles from public curve parameters and public points
P,Q. Compilation uses public doubling chains; point enumeration belongs to
fixture validation and correctness checking. QPU seconds: zero.

## Read the result

- [RESULTS.md](RESULTS.md): measured peak, gate costs, controls and scope.
- [SCHEDULING_PROOFS.md](SCHEDULING_PROOFS.md): exact peak objective and the
  polynomial schedule.
- [PHASE_PROOFS.md](PHASE_PROOFS.md): projective sign, infinity and finite
  Fourier width.
- [RESOURCE_DESIGN.md](RESOURCE_DESIGN.md): primary sources, reversible
  addition, literature corrections and comparison limits.
- [ARITHMETIC_NOTES.md](ARITHMETIC_NOTES.md): native field arithmetic contract.
- [results/summary.json](results/summary.json): machine-readable totals.

## Reproduce

```bash
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python -m unittest discover -s research/tensor_geometry/tg04_qpeak -p 'test_*.py' -v
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/tensor_geometry/tg04_qpeak/run.py --verify research/tensor_geometry/tg04_qpeak/results
python research/tensor_geometry/tg04_qpeak/package_bundle.py --verify
```

`run.py --out DIRECTORY` regenerates the receipts. The bundle contains its
own payload manifest; after extraction, use `package_bundle.py
--verify-payload` before running the tests and receipt replay.

## Resource contract

The arithmetic gate set is X, CX, CCX, Z and CZ with all-to-all logical
connectivity. Toffoli counts describe emitted gates. Scratch registers can
be reused only after their bits return to zero, checked on every native
replay column. The allocator's maximum live count agrees with the weighted
path scheduler's predicted peak.

The finite toy Fourier stages have a separate ancilla-free U(2)+CX width
certificate. Dense synthesis of these stages is exponential in the scalar
bit length; their native rotation gate counts remain uncompiled. The report
distinguishes this finite complete-width result from the polynomial
arithmetic-oracle implementation and its polynomial checkpoint fallback.

The exact finite optimizer searches 2^(2 n_s) configurations. Its optimum is
restricted to the declared clean point-update graph and readout choices.
`scheduler.polynomial_schedule` and the checkpointed Euler implementation
provide an explicit polynomial alternative, with O(n log n) arithmetic
workspace when n_s=O(n). Existing O(n) cryptographic-size constructions form
a separate comparison target.

## Files by role

| File | Role |
|---|---|
| arithmetic.py | Polynomial field oracles lowered to X/CX/CCX |
| circuit.py | Native bit-sliced execution and reusable-wire allocator |
| projective_phase.py | Complete RCB formulas, public DAGs, phase proof checks |
| rcb_reversible.py | Reversible CFS point schedule and partial final output |
| scheduler.py | Exact weighted peak/Toffoli frontier and Bennett fallback |
| path_pebble_audit.py | Independent small-state scheduling oracle |
| readout_checkpoint.py | Polynomial checkpointed Euler exponentiation |
| pipeline.py | Whole arithmetic-oracle compilation and native replay |
| run.py | Exhaustive toy keys, receipts and deterministic replay |
| plot_results.py | Figure generation from saved receipts |
| package_bundle.py | Deterministic archive and payload verification |

The field primitives, RCB/CFS addition and reversible checkpointing use
established constructions. This contribution integrates them under the
notebook's charged peak and recovery contract, verifies the emitted native
gates, and compares task-specific output choices.
