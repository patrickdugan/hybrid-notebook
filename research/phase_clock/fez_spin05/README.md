# FEZ-SPIN05: final public spin-clock phase-estimation experiment

A standalone noncryptographic Fourier phase-estimation benchmark with sixteen active work spins. The public unitary is the product of local diagonal phases `diag(1, exp(2πi w_j/5))`, where the frozen weights alternate 1 and 2. Every work spin begins in the plus state. Changing a single work basis bit changes the phase residue. The known order is five. This is an intentionally known-period spectral fixture, not factoring, discrete logarithms, an unknown-order oracle, or a cryptographic recovery experiment. No external key or curve inputs.

The two arms use four bits of phase precision. Hybrid uses 16 work + 1 recycled control = 17 active wires. Coherent uses 16 work + 4 controls = 20 active wires. Both use fixed nested path graphs, the same stock transpiler options and seed. The coherent arm retains the four phase controls, and the hybrid arm measures four times using classical phase corrections and three resets. This is standard semiclassical phase estimation, with no novelty claim for that algorithm. The comparison concerns finite implementations and device behavior. Both arms must touch every wire with actual entangling gates in the compiled data circuits.

The analytical ideal distribution is a mixture of five Fourier kernels with weights given by the work-spin residue distribution. Independently enumerate all 65,536 work basis labels to check the residue DP. The five nearest Fourier bins are [0,3,6,10,13], ideal mass 79.4669937%, known uniform mass 31.25%. All 16 bins and nonzero peak mass are reported. Exact native trajectory replay checks all physical compact wires; a static terminal marginal avoids branch inflation for the coherent circuit. The two unique compiled circuits are replayed before and after serialization. Four deterministic controls use the data circuits' exact measured compact sites: hybrid uses a conditional copy chain, coherent uses direct readout. Controls are elementary diagnostics, not an algorithm-specific noise calibration.

## Final allocation

One proposed job, eight ordered PUBs, 1536 shots each (12,288 total, 3,072 per data arm). Both data circuits are repeated within the job, with the second pair in reversed order. The four controls bookend the data. The three predeclared contrasts are hybrid-minus-uniform, coherent-minus-uniform and hybrid-minus-coherent. Report simultaneous 95% Bonferroni/Hoeffding intervals (about 2.79 pp for known-reference and 3.95 pp for measured-arm contrasts) conditional on independent bounded shots. Report all control exact rates and the whole histogram. No threshold-based suppression, no claims of equivalence from an unresolved difference, no pooling with earlier EC results.

## CPU gate

```sh
cd research/phase_clock/fez_spin05
python -m pip install qiskit==2.6.2 numpy==2.3.5
python analyze.py selftest
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python build.py --out /tmp/fez-spin05
```

CPU outputs: original compact QPY, complete recursive signatures, ideal distribution and exact replay receipts, native resources and historical path existence check. The CPU artifact contains only the frozen public spin fixture. Historical calibration is not live compatibility.

## Operator-only live review

Last documented balance: 15 seconds. Proposed maximum request: 15 seconds, one job, zero protected reserve; the user asked to spend the remaining allocation. The actual charge can be lower; do not use extra jobs to exhaust it. Require current balance >=15 seconds before submission. Find a common ordered live twenty-site path supporting every frozen native operand, reset, measurement and classical conditional. The hybrid occupies the first 17 positions. Verify active sites, faulty flags, fresh target durations and the exact recursive embedding of all eight circuits. Select the mapping from calibration only. Use the pinned SDK and verify the local mock Runtime serialization and decoder, fixed PUB order, 1536 shots each, default initialization and repetition delay, no twirling, DD or mitigation. Archive the reviewed payload, mapping, live calibration and timing. No recompilation after freeze. No alternate backend or fallback roster.

The historical 350us per-shot floor and nominal 2s per chunk plus .5s contingency yield 6.8008/8.8008/10.8008 seconds for one/two/three chunks before any additional timing costs. These are hypothetical, not a provider bound. Calculate the fresh serial native durations and include resets, measurements, repetition delay and conditional latency. If a conservative live timing bound cannot be established, report the uncertainty and obtain explicit approval of any timing override. Stop if the frozen experiment cannot be admitted within the balance. No probe, retry or automatic submission path is supplied.

Once admitted and authorized, the credentialed operator may execute the one frozen public-spin job. Preserve all raw counts, provider-stored inputs, exact circuit identities, scheduler traces and finalized billing. The analyzer requires execution.json with backend, status, job_id, physical_sites (ordered 20-site path), compact_qpy_sha256, counts_sha256, pub_order, shots_per_pub, total_shots, actual_billed_qpu_seconds, provider_fingerprints_verified, provider_parameters_equal_submitted, counts_verified, one_guarded_submission. Operator must bind these fields to actual provider receipts.

```sh
python analyze.py analyze --bundle /tmp/fez-spin05 --counts counts.json --execution execution.json --out analysis.json
```

Preserve the earlier NATIVE04, NATIVE05 and FEZ-COPY01 registered results unchanged. Publish this larger-width fixture separately and describe the known-period limitation. Commit and push all receipts and any negative results. Do not claim a larger cryptographic Shor computation. No QPU use in CPU preparation.

## Archived replay

Use Python 3.12 and the pinned SDK versions to verify the archived payload and reproduce the registered analysis offline when hardware results are present.

```sh
python -m pip install qiskit==2.6.2 numpy==2.3.5 qiskit-ibm-runtime==0.52.0
python analyze.py selftest
python replay_receipts.py --bundle artifacts
```

The [publication supplement](SUPPLEMENT.md) documents the exact CPU reference, live preparation and campaign evidence. The [receipt archive](artifacts) includes the verified original hosted CPU payload and the local CPU rebuild.
