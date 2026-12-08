# NATIVE03: historical topology and modeled retention sensitivity

CPU only. This is an offline diagnostic of the fixed seven-point synthetic group used by NATIVE02, with no external input, scalable arithmetic, live service client, or QPY export.

## Registered scope

Reuse the four-bit star-control winner, its six selected compilation seeds and exact native counts. Compile a corresponding work-reset sham with the same seed, graph, public tables and phase precision; report all native counts rather than assuming that the added resets leave routing unchanged. Test all six toy cases in every noise model. The decoder and coordinate encoding are unchanged.

Re-read the pinned December 8 Fez BackendProperties archive from the prior order-finding experiment. Build an undirected historical CZ property graph, excluding reported faulty sites and gates, and require finite X/SX, CZ and readout error data. Count distinct degree-three four-site stars (center and unordered triple). No physical site selection or live ISA inference. The archived graph is historical evidence of possible connectivity, not today's device availability. Pool calibration rates over sites and edges participating in any such star; use their medians as illustrative channel parameters rather than a fitted physical channel.

The exact four-wire density-matrix evaluator keeps a separate classical-record density matrix for each measurement outcome history. Conditional RZ gates use the recorded bits, which may be corrupted. The simulated average gate error e on k local dimensions is converted to a trace-and-replace depolarization weight e*k/(k-1); readout uses a symmetric record flip after the physical projection; reset uses a fixed illustrative preparation error. RZ is ideal. One extra sensitivity arm applies independent 1% spectator phase flips after each measurement/reset, deliberately not a calibrated wait-time model.

Four frozen models: ideal; optimistic (one-site .0001, CZ .0005, readout .0025, reset .0005); archived-median gate/readout rates (reset .001); same archived-median plus spectator phase flips. The model omits calibrated time-dependent T1/T2, crosstalk, coherent errors, drift, and correlated outcomes. Its results are sensitivity bounds in specified models only, not measured fidelity or forecasts.

The ideal replay must reproduce each retained/reset reference within TV 1e-9. Six independent channel controls check unitary ordering, reset, local depolarization, coherence, dephasing and entangled reset. For each noise model, report raw ideal-template recovery, uniform acceptance and the matched noisy reset gap. A model's illustrative retention screen passes only if every toy instance exceeds its uniform reference and reset sham by at least five percentage points. No such screen constitutes hardware admission.

```sh
python -m pip install qiskit==2.6.2 numpy==2.3.5
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/toy_ec_notebook/native03/study.py --out /tmp/toy-ec-native03
```

The receipts preserve every histogram, all 48 model/arm/instance comparisons and their native costs. Do not substitute an easier synthetic instance or treat the archive as live calibration. No new QPU use. The prior Shor manuscript is unchanged.
