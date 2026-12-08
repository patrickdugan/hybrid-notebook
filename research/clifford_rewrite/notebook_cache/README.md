# CLIFFORD-CERTIFIED-NOTEBOOK-CACHE-01

CPU-only proof-gated ideal prefix record reuse. Parent [SIGNED-CLIFFORD-01](https://github.com/patrickdugan/hybrid-notebook/tree/958baf7825230f85814d8441eafb3c7db8ccbfdc/research/clifford_rewrite). Motivation: [IX-59 immutable prefix identity and scaled numerators](https://github.com/patrickdugan/hybrid-notebook/blob/3de04162ae5552fb4085084226aee025bbda0294/paper/strategy9/ix59_shared_prefix/README.md), and [IX-72b atomic identity binding](https://github.com/patrickdugan/hybrid-notebook/blob/3de04162ae5552fb4085084226aee025bbda0294/paper/strategy9/ix72b_integrated_phase/README.md). This separate reference adapter tests the proposed boundary contract without altering either production journal.

The signed Clifford checker verifies full generator pullbacks and exact unitary equivalence up to global phase. For a fixed ideal input state, such a certificate justifies sharing normalized expectation values of any Hermitian Pauli at that boundary. The adapter builds a direct alias book from concrete circuit pairs, invoking Lean on the full generated declarations before publishing any alias. Exact syntax and ordered wires bind the proof. The cache key includes input positive Pauli eigenstates, ordered physical-site labels, immutable epoch, representation kind, canonical circuit and Pauli observable. Hardware or noisy records are refused. No transitive alias inference, mutable circuit identity, or trust in a historical Boolean.

The prefix stores the normalized integer expectation (-1,0,1 for the supported input and circuits). The caller can request a numerator at its own declared positive integer scale. Reuse of raw Gaussian-integer matrix numerators or IX-59's representation-dependent denominator would be unsafe without rebasing. The small exact rational contraction interface combines caller-provided Pauli terms; this is not a new outer Heisenberg engine. The first study reuses the 19 checker fixtures and adds two small generic Clifford pairs; it uses no arithmetic target and no hardware schedules. Every queried expectation is compared with an independent exact Gaussian-integer statevector/matrix oracle. Cold fresh, syntax and certificate-gated caches receive identical requests. Cross-spelling, identical spelling, changed epoch, bounded FIFO and rejected-pair traces test the accounting and isolation. Timing includes query validation, alias lookup and cache overhead; the setup ledger separately includes the Lean kernel. Single-host exploratory measurements, no hardware or general CPU speedup claim. No QPU access.

Run from this folder with Python 3.12 and Lean 4.35.0:
```sh
python verify_archive.py
python study.py --out /tmp/notebook-cache-01 --replay
```

## Completed result

[Exact results and negative CPU timing](RESULTS.md) · [Receipt](receipt.json) · [Lean declarations](admission.lean) · [Original timings](timing.json) · [CI provenance](ci-receipt.json). All four members match the independently verified source artifact. Eleven direct equivalence aliases and 20,304 independent exact workload comparisons passed. The favorable access trace halves evaluations, but certified warm-cache timing loses to the strongest ordinary evaluator on all five traces. Keep this reference adapter opt-in.
