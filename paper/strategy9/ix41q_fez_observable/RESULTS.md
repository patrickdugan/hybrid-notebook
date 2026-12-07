# IX-41q · Fez validation of fused spectral observables

One Fez job, `dcb413q47qes73bm4b4g`, returned all **7,680 shots**.
IBM finalized a charge of **4 QPU seconds**, leaving **134 seconds**.
Nineteen of the 21 registered comparisons intersected their ideal
reference or, for estimator differences, included zero. The two
misses were **singleton character 1** and the **weighted singleton
Hadamard estimate** containing it.

## CPU gates and hardware receipt

The pinned preflight and build passed all 64 integer field cells and
all 15 logical statevectors. An independent replay checked the
square-root brackets and quantization envelope, rebuilt all three
weighted certificates from raw residues, and compared complex
amplitudes before the final ancilla Hadamard. This last check
distinguishes the positive controlled phase from its complex
conjugate even when the registered X expectations agree.
[Independent CPU receipt](results/independent-cpu.json)

The IX-40a Stage C confirmation ZIP from hosted run 47752401376
matched both the published artifact SHA-256 and the internal raw
confirmation and calibration-policy hashes. The advancement gate
passed. Dense aggregate acceleration was **1.4501×** versus the
frozen parent selector, and the overall median time ratio was
**0.9665**, meeting the prespecified thresholds of at least
1.20× and at most 1.10. The few-direction cohort still lost
slightly with the selector at 0.9781×. That result is a finite
hosted CPU performance gate for the parent experiment.
[Stage C confirmation report](results/stage-c-confirm-report.json) ·
[Downloaded artifact](results/stage-c.zip)

The initial logical-to-physical mapping for `[x0,x1,x2,y0,y1,y2,a]`
was **[136, 145, 123, 142, 144, 146, 143]**. All basis readouts
used the first six physical qubits in that order, and every
character measured ancilla **143**. The routing used a compact
seven-wire target. Ten restoration swaps across the batch account
for changes introduced by routing. Calibration and all used CZ
links, per-circuit gate counts, depths, durations and hashes are
in the frozen receipts. There were **207 native CZs** across
the 15 circuits, with per-circuit depth 2–81 and scheduled
duration 1.684–4.468 µs. The largest difference between
transpiled and logical ideal outcome probabilities was
**1.23 × 10⁻¹⁵**.

The target snapshot was dated **2026-12-07 12:20:48 UTC+08:00**.
The scheduled model estimated **3.954 s** and the conservative
model estimated **5.188 s** against the six-second allowance.
The conservative model used IBM's approximate two-second
single-subjob overhead and 350 µs per-shot baseline, with an
additional 0.5 s contingency. The live pre-submission allocation
was 138 s. Runtime received a six-second execution limit with
the device default repetition delay and initialization enabled.
Transport retries and redirects were disabled for submission.
The first billing receipt was pending and the final provider
receipt records the completed charge. No further job was submitted.
[Transpilation and QPY hashes](results/frozen/transpilation.json) ·
[Calibration](results/frozen/calibration.json) ·
[Job and billing](results/usage.json) ·
[IBM time-estimate method](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time)

## All 21 registered comparisons

The table shows the observed estimate and its simultaneous 95%
Hoeffding interval under the independent-draw model. Exact
integer ideal endpoints are in [the manifest](manifest.json).
Ideal values below are rounded. For differences, the reference
is zero. Intervals are displayed as produced by the registered
analysis, including endpoints beyond the range of a physical
mean. [Unmodified counts](results/counts.json) ·
[Full numerical analysis](results/analysis.json)

| State | Comparison | Ideal | Observed | Sampling interval | Intersects |
| --- | --- | ---: | ---: | --- | --- |
| Product | Basis | +0.156250 | +0.140166 | [−0.022089, +0.302422] | Yes |
| Product | Character 0 | +0.250000 | +0.238281 | [+0.076101, +0.400461] | Yes |
| Product | Character 1 | +0.250000 | +0.230469 | [+0.068289, +0.392649] | Yes |
| Product | Character 2 | 0 | +0.042969 | [−0.119211, +0.205149] | Yes |
| Product | Character 3 | 0 | +0.031250 | [−0.130930, +0.193430] | Yes |
| Product | Weighted Hadamard | +0.156250 | +0.161621 | [+0.075612, +0.247630] | Yes |
| Product | Basis − Hadamard | 0 | −0.021455 | [−0.205106, +0.162196] | Yes |
| Correlated | Basis | +0.125000 | +0.139030 | [−0.023226, +0.301285] | Yes |
| Correlated | Character 0 | 0 | +0.121094 | [−0.041086, +0.283274] | Yes |
| Correlated | Character 1 | 0 | −0.003906 | [−0.166086, +0.158274] | Yes |
| Correlated | Character 2 | 0 | +0.082031 | [−0.080149, +0.244211] | Yes |
| Correlated | Character 3 | +1.000000 | +0.863281 | [+0.701101, +1.025461] | Yes |
| Correlated | Weighted Hadamard | +0.125000 | +0.172852 | [+0.086843, +0.258860] | Yes |
| Correlated | Basis − Hadamard | 0 | −0.033822 | [−0.217473, +0.149829] | Yes |
| Singleton | Basis | −0.286612 | −0.272197 | [−0.434452, −0.109941] | Yes |
| Singleton | Character 0 | +0.707107 | +0.644531 | [+0.482351, +0.806711] | Yes |
| Singleton | Character 1 | −0.707107 | −0.347656 | [−0.509836, −0.185476] | **No** |
| Singleton | Character 2 | −1.000000 | −0.937500 | [−1.099680, −0.775320] | Yes |
| Singleton | Character 3 | −1.000000 | −0.925781 | [−1.087961, −0.763601] | Yes |
| Singleton | Weighted Hadamard | −0.286612 | −0.195312 | [−0.281321, −0.109304] | **No** |
| Singleton | Basis − Hadamard | 0 | −0.076884 | [−0.260535, +0.106767] | Yes |

## Error sources and IX-42q

The **arithmetic** quantization radius is 0.0000755312.
The registered **sampling** half-widths are about 0.162256
for basis, 0.162180 for a character, 0.086009 for weighted
Hadamard, and 0.183651 for the difference. The difference
intervals are wide enough that zero remains compatible with
all three pairs. The hardware observations include device
bias and drift outside the independent-draw sampling model.

The main **hardware deviation** is singleton character 1.
Its +0.359451 residual contributes +0.089863 to the weighted
singleton residual of +0.091299. Singleton characters 0 and
1 both use **25 CZs on the same links with the same multiplicities**
and end on the same ancilla; their depths are 54 and 55.
Their ideal phase on the occupied cell is π/4 and 3π/4,
respectively. Re-scoring the observed singleton basis samples
with the exact character-1 cosine predicts **−0.650622**,
still 0.302966 below the measured Hadamard value. This
diagnostic does not isolate the source of bias. The basis
also showed 16, 53 and 19 outcomes outside the prep support
for product, correlated and singleton respectively, while all
three **basis means** agreed within the registered intervals.
[Exploratory diagnostics](results/diagnostics.json)

**IX-42q should test the π/4 and 3π/4 singleton phases first.**
Use matched native sequences with a common CZ order, measure
both X and Y, and include an ancilla readout control and a
shallow equivalent phase control. That comparison can separate
coherent phase offsets, loss of visibility, and readout bias
before increasing the grid or number of observable terms.
The current experiment covers three finite synthetic states
and one Fez execution.

## Offline replay

From this directory with Qiskit 2.6.2:

```sh
python run.py preflight
python run.py build --out /tmp/ix41q-logical
python verify_results.py results
```

The last command verifies the frozen artifact hashes, integer and
phase checks, compact transpiled distributions, raw counts, all
21 analysis outputs and the completed billing receipt. It uses no
service credentials.
