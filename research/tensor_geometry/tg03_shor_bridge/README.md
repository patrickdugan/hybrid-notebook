# TGB-03: tensor compression applied to Shor tasks

This CPU study applies the TGB-02 codecs to integer order finding and
elliptic-curve discrete-log recovery. It also compiles tiny public phase
oracles and records their exponential classical preparation cost.

The study identifies a useful target: compute a clean phase or hash of the
group function while bounding the full reversible workspace. Its exact
Fourier-task formulas explain which information a hybrid boundary must
preserve. The prototype reports smaller output registers and boundary
storage; a new polynomial-scale peak-qubit reduction remains unestablished.

## Results and scope

- Seven public toy elliptic-curve groups, with every nonzero key checked.
- Four factoring instances using ordinary power-of-two Fourier precision and
  continued-fraction recovery with public verification.
- Exact formulas for actual-outcome budgets and task survival.
- Three reversible phase-oracle truth tables, with every padded binary input
  verified and all preprocessing charged.

For an odd prime-order subgroup of size q, a fixed public hash from affine
y parity has a clean phase-oracle recovery probability `1-1/q^2` in the ideal
Z_q Fourier model. For q=19 the simulator gives `360/361`. Its value-output
version gives `180/361`. A uniform public linear phase-hash family reproduces
the complete ordinary Fourier distribution in expectation, including the
finite power-of-two factoring simulations.

The phase compiler uses `2 ceil(log2 q)` input qubits and zero extra output
ancillas at the abstract controlled-phase-gate level. Its per-public-key
truth table has `4^ceil(log2 q)` entries. The full point enumeration also
exposes a classical solution lookup. Gate decomposition and arithmetic
workspace require separate synthesis before making a scalable width claim.

## Read the study

| Material | Contents |
|---|---|
| [RESULTS.md](RESULTS.md) | Findings and their implications for qubit counts |
| [PROOFS.md](PROOFS.md) | Source bounds, exact task observable, hash identities and continuation obstruction |
| [PERIOD_RESULTS.md](PERIOD_RESULTS.md) | Factoring data and registered recovery rule |
| [COMPILER_NOTES.md](COMPILER_NOTES.md) | Exact phase compiler with charged truth-table setup |
| [RESOURCE_NOTES.md](RESOURCE_NOTES.md) | Current primary-source logical-resource comparisons |
| [results/summary.json](results/summary.json) | Machine-readable scope and counts |

The baseline is TGB-02 at
`f47641c28bd9d7b591f8bb12f8bd7cc34c48f904`. The selected fusion-frame
certificates are copied as data with an explicit source hash in
[frame_witnesses.json](frame_witnesses.json). Each certificate is rechecked
in rational arithmetic. [SOURCE_PINS.json](SOURCE_PINS.json) records the
other baseline files and literature versions. QPU usage is zero seconds.

## CPU reproduction

From the Git checkout or extracted archive root:

```sh
python -m pip install -r research/tensor_geometry/tg03_shor_bridge/requirements.txt
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m unittest discover -s research/tensor_geometry/tg03_shor_bridge -p 'test_*.py' -v
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/tensor_geometry/tg03_shor_bridge/run.py --verify research/tensor_geometry/tg03_shor_bridge/results
```

The [archive](tgb03_cpu_repro.tar.gz) has an outer
[BUNDLE_MANIFEST.json](BUNDLE_MANIFEST.json) and an internal payload manifest.
In a checkout, run `package_bundle.py --verify` using its path in this folder.
After extraction, use `package_bundle.py --verify-payload` instead. Recorded
unit-test, portability and isolated archive status appear in
[results/verification.json](results/verification.json).

`run.py --out DIRECTORY` writes fresh receipts. Every oracle fixture is a
public tiny group or composite. Compiler functions accept public parameters;
the fixture scalars are used only to construct public test keys and to audit
results. Recovery verifies candidate keys against the public point.
