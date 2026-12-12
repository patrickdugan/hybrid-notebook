# HYBRID-SCALING-01

CPU scaling audit of Hybrid Notebook's arithmetic compiler, with conditional
fault-tolerant runtime scenarios for secp256k1.

The source recurrence projects **12,290 logical qubits** and
**5,856,119,165,040 CCX gates** for the current 256-bit arithmetic phase
oracle. Its polynomial schedule gives O(n log n) space and
O(n^(2 + log2 3)) arithmetic gates. The large ledger includes arithmetic
scratch and reverse cleanup. Fourier synthesis and a combined distributed
protocol remain separate implementation tasks.

The external resource model keeps Google's fast arithmetic and Luo's
September space-optimized arithmetic as distinct inputs. The report gives
online wall time, aggregate active QPU seconds and counted setup work under
explicit assumptions.

- [REPORT.md](REPORT.md): findings, numerical scenarios, limitations and next gate.
- [SCALING_PROOFS.md](SCALING_PROOFS.md): source-level recurrence and width derivations.
- [sources.json](sources.json): version-pinned primary inputs and local provenance.
- [results/validation.json](results/validation.json): verification receipt.
- [hybrid_scaling_01_repro.tar.gz](hybrid_scaling_01_repro.tar.gz): self-contained code and evidence.
- [BUNDLE_MANIFEST.json](BUNDLE_MANIFEST.json): archive and payload hashes.

## Reproduce

From the repository root, with Python 3.12 or compatible later Python:

```bash
python -m pip install -r research/hybrid_scaling_01/requirements.txt
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m unittest discover -s research/hybrid_scaling_01 -p 'test_*.py' -v
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m unittest discover -s research/tensor_geometry/tg04_qpeak -p 'test_*.py' -v
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/hybrid_scaling_01/run.py --verify research/hybrid_scaling_01/results
python research/hybrid_scaling_01/package_bundle.py --verify
```

The archive preserves the same relative paths. After extracting into an
empty directory, the two unit-test commands and the receipt replay work
from that directory. The outer archive manifest accompanies the download;
its internal payload manifest independently identifies every archived file.

To regenerate results after a source change, use `run.py --out` with a new
results directory and compare its JSON before updating committed evidence.
`plot_results.py` reads the committed results. `package_bundle.py` creates
a deterministic archive; `--verify` checks it against the current tree.

## Scope of validation

Fifteen gym unit tests and 67 upstream tests pass. The new native sweep
checks 44 arithmetic resource profiles and 1,354 basis inputs across eleven
widths from 2 to 64 bits. Twelve point/readout comparisons match analytical
composition to emitted source macros. Complete large-field phase depth is
left unset. Every run uses CPU; QPU seconds consumed are zero.

The study starts at upstream commit
`ec2013c1d8e8026cc686412d3e676856b0e8e820` on
`research/tensor-qpeak-20261211`. It changes only the new study directory
and its CPU workflow.
