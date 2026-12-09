# Reproduce NATIVE05

Use Python 3.12 with Qiskit 2.6.2, NumPy 2.3.5 and Qiskit Runtime 0.52.0. Figure rendering used Matplotlib 3.11.2. Run from this directory.

```sh
python -m pip install qiskit==2.6.2 numpy==2.3.5 qiskit-ibm-runtime==0.52.0 matplotlib==3.11.2
python ../native04/audit_archive.py ../native04/live_fez_gate/native04-original.zip
python analyze.py selftest
python replay_receipts.py --bundle artifacts
```

The replay verifies the archived SHA-256 manifest, exact physical QPY hash and all thirty ordered Runtime fingerprints in each envelope. It checks the provider-stored input and submitted parameters against each frozen envelope, decodes the archived provider results back into the original count dictionaries, and recreates the registered output. These checks run offline with no account access. The original NATIVE04 ZIP remains available in the preceding bundle.

To rerun the independent CPU checks and wider variant selection in a fresh directory:

```sh
build_root=$(mktemp -d)
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python build.py --out "$build_root/cpu"
```

The CPU build audits the prior compact circuits, runs all 108 wider trials, verifies 30 full distributions and checks QPY round trips. The CPU receipt records the full ordered signatures, ideal distribution deviations, selected candidates and all trials. The archived bytes, rather than a fresh reserialization, bind the hardware envelopes and the statistical replay.

To render the CPU resource figure, then the recovery and contrast figures when registered analysis is available:

```sh
figure_root=$(mktemp -d)
python plot_results.py --cpu artifacts/cpu/summary.json --out "$figure_root"
python plot_results.py --analysis artifacts/analysis.json --cpu artifacts/cpu/summary.json --out "$figure_root"
```

The live mapping was chosen by live calibration and support before observing any data. The mapper enumerates embeddings of the frozen tree, excluding faulty sites, unsupported recursive operands and uncalibrated required durations. Among valid extensions of the prior four-site star, it ranks by the sum of calibrated error times operation count across the 24 algorithm circuits, then worst used CZ error and lexicographic site order. Four- and seven-site circuits use the corresponding prefix. Calibration and timing receipts distinguish serial sums over all branch bodies from actual provider execution chunks. The timing grid includes the default repetition delay, calibrated reset and measurement durations, explicit padding for dynamic feedback and measurement, and a per-chunk overhead. IBM publishes the usage model as an estimate and warns that the service may miss the exact execution cutoff. [IBM workload usage](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) · [IBM maximum execution time](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/max-execution-time)

The campaign closure and per-window submission intents document the order of admission, sealed analysis and finalized accounting. Reproduction of the statistical result uses the archived receipts.
