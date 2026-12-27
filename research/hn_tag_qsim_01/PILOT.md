# IBM Quantum pilot · frozen offline design

[Study](README.md) · [Plan and exact references](pilot/plan.json) · [Build and analysis](pilot.py) · [Circuit files and count tables](pilot/)

**Prepared only. Zero QPU jobs, zero QPU seconds, no paid fallback.** The implementation contains no cloud client or submission path. It uses the local FakeFez snapshot dated 2025-02-26, without querying an account. Current device availability, calibration and remaining allowance are unknown. Hardware counts, billed time and hardware error are unmeasured.

## Question and fixed design

For each of the four strong-coupling chains, does the raw mean of each observable agree with the exact discrete model within an absolute systematic bias of 0.12? Treat this as a small diagnostic of the execution stack. A successful result cannot certify global state fidelity.

Start all sites at zero. Use one or two kicks of an $X$ rotation on each site and even then odd open-chain $ZZ$ interactions. Both Qiskit rotation angles equal $2\operatorname{atan2}(3,4)$ radians. The outputs are the following ideal means. Full integer fractions are in the plan.

| Sites | Kicks | Mean Z | Mean ZZ | Mean X | CZ count | CZ depth |
|---:|---:|---:|---:|---:|---:|---:|
| 4 | 1 | 0.28000000 | 0.07840000 | 0.20127744 | 6 | 4 |
| 4 | 2 | −0.05345633 | 0.25463233 | 0.26446503 | 12 | 8 |
| 6 | 1 | 0.28000000 | 0.07840000 | 0.18235392 | 10 | 4 |
| 6 | 2 | −0.01139245 | 0.23061281 | 0.25206178 | 20 | 8 |

Use a single SamplerV2 job of eight primitive unified blocs (PUBs), ordered by sites, then kicks, then Z followed by X. Use 2,048 shots per PUB, for 16,384 total. The logical path and physical labels are $0,\ldots,n-1$. No routing, mitigation, twirling, adaptive choices, calibration jobs, postselection, shot increases or retries. The two bases are measured separately. Each X readout uses Hadamards immediately before computational measurement. Report all estimates, including failures.

The code exports active-wire OpenQASM 2 with Qiskit's extended gate names. Load with `qasm2.LEGACY_CUSTOM_INSTRUCTIONS` as shown in [pilot.py](pilot.py). These portable files omit idle wires and global phase. The `native(c, basis)` builder in [compiler.py](compiler.py) retains the full backend width. A live run would require validating the actual target and using full-width ISA circuits there. No offline file is itself authorization to execute.

## Error budget fixed before hardware

- **Model and reference.** The discrete kicks define the target. There is zero product-formula error for this question and no MPS contribution to the reference. Native circuit replay on $|0^n\rangle$ must agree up to global phase to within $10^{-10}$ in vector norm, implying at most $2\times10^{-10}$ expectation discrepancy for normalized states. This numerical acceptance check is separate from the integer reference proof.
- **Sampling.** For each returned bitstring define $s_i=1-2b_i$, reading site 0 from the right. Compute $n^{-1}\sum_i s_i$ in each basis and $(n-1)^{-1}\sum_i s_i s_{i+1}$ in Z. The unit of replication is a whole shot. Within-shot correlations and the reuse of Z shots for two estimates need no independence assumption. For independent shots, each bounded in $[-1,1]$, Hoeffding with a union bound over 12 estimates gives simultaneous coverage at least 95% with radius $\sqrt{2\log(2\cdot12/0.05)/2048}=0.07764721$ rounded upward. Drift or correlated shots can invalidate coverage. Flag such runs as descriptive.
- **Execution bias.** For observed absolute gap $g$ from the exact reference and sampling radius $h$, report $[\max(0,g-h),\min(2,g+h)]$. Call it inside if the upper endpoint is at most 0.12, outside if the lower exceeds 0.12, and unresolved otherwise. The overall screen passes only if all 12 are inside, fails if any is outside and is unresolved otherwise. A gap at most 0.04235 can pass. A gap over 0.19765 can fail. This is a deliberately coarse screen. It cannot identify individual gate, readout or drift contributions.

## Time and stop conditions

The [IBM workload usage guide](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time) gives a rough single-subjob planning formula. At these shots $2+0.00035(16384)=7.7344$ seconds. That is a planning estimate, with no billing guarantee. Even canceled jobs can consume usage. The compiled circuit durations of 2.112–2.664 microseconds per shot omit service costs and repetition delay.

A subsequent live authorization would have to identify a specific existing non-billable instance with at least 15 seconds of unallocated authorized time, confirm there is no paid routing or failover, and enforce a single job usage limit of at most 15 seconds within that allowance. Check [IBM's execution-time rules](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/max-execution-time). If a limit cannot be enforced, total usage cannot be kept within existing authorization, the backend or layout is unavailable, the native check changes, or the estimate exceeds the screen, stop before submission. No credit purchases, paid plans, sessions, alternate instances or reruns. Record target, timestamp, circuit identity, shots, actual usage and all raw results locally. Incomplete jobs have no primary conclusion.

## Rehearsal results

Both sets use seeded Aer density-matrix simulation of the exported circuits. The second adds the [snapshot model](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/local-testing-mode) via `NoiseModel.from_backend(FakeFez())`. Each residual contains sampling variation. The second also includes simulated noise. Neither measures a live backend.

| Source | Largest absolute gap | Inside | Unresolved | Outside |
|---|---:|---:|---:|---:|
| [Ideal sampling](pilot/ideal_analysis.json) | 0.01186 | 12 | 0 | 0 |
| [FakeFez sampling](pilot/fake_fez_analysis.json) | 0.02788 | 12 | 0 | 0 |
| Live hardware | unmeasured | — | — | — |

The largest snapshot gap was mean ZZ for six sites and two kicks, 0.202734375 versus 0.2306128125952. The two rehearsals do not resolve a hardware noise rate.

## Replay contract

Run `python pilot.py verify` to rebuild the plan and circuits and replay both count files. To analyze a count file without cloud access, run `python pilot.py analyze --counts pilot/ideal_counts.json`. Each top-level key matches `plan.json` and maps bitstrings from `meas.get_counts()` to nonnegative integer multiplicities. All eight keys and exactly 2,048 shots each are required. A file's provenance must be established independently of this format check.
