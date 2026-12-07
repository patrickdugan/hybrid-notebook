# IX-43q · Fez routed phase depth

The additional zero-phase routed block did **not meet the registered criterion for extra clockwise rotation**. The two-block anchor measured **+3.12°**, compared with the frozen **−30.45°** prediction. Affine-adjusted visibility fell from **0.856** to **0.684**, compared with a frozen two-block prediction of **0.630**. The visibility drop was descriptive. A conservative projection of the simultaneous primary intervals allowed zero change.

## Execution and billing

This chat submitted one `ibm_fez` job, `dcb7ddko36ts73d59d50`, after explicit authorization and a fresh live check. The 16 circuits completed at 512 shots each. IBM finalized **4 QPU seconds** of usage, with **126 seconds remaining** from a pre-submission balance of 130 seconds. Submission used one POST with retries and redirects disabled. [Job ID](results/job.json) · [Submission intent](results/submission-intent.json) · [Completed billing](results/usage.json)

CPU preflight reproduced the historical fit and verified all 16 cases. Qiskit 2.6.2 verified the 16 compact statevectors and exported the 156-wire ISA circuits. The 0-, 30- and 60-CZ sequences retained the frozen operation order and physical layout `[136, 145, 123, 142, 144, 146, 143]`, with measurement on qubit 143. Fez supported every required operation and operand at the live check. IBM's stored executor inputs matched the 16 ordered sequences, including their zero-angle RZ instructions. [CPU preflight](results/cpu-preflight.json) · [Frozen QPY and registry](results/frozen/) · [IBM input fingerprints](results/provider-inputs.json)

The calibration timestamp was December 7, 2026 at 16:33:50 UTC+8. The dependency-scheduled estimate was 4.1018 s, the serial timing estimate was 4.1114 s, and the conservative estimate was **5.3672 s** against the six-second allowance. The conservative model used one subjob, the 350 μs per-shot floor, 2 s overhead and 0.5 s contingency. The backend default 250 μs repetition delay and qubit initialization were enabled. Gate twirling, measurement twirling and dynamical decoupling were disabled. [Calibration](results/calibration.json) · [Live checks, durations and hashes](results/live-preflight.json)

## Five registered primary contrasts

The projections used the same historical angle, **−15.2262255°** (`−0.2657477680554024` radians). The repeated-channel predictions used the frozen historical fit and gain. The intervals are simultaneous 95% Hoeffding intervals conditional on that fit direction and independent new shots and circuits. [Raw counts](results/counts.json) · [Registered analyzer output](results/analysis.json)

| Contrast | Estimate | Simultaneous interval | Frozen repeated-channel prediction | Prediction inside interval |
| --- | ---: | ---: | ---: | --- |
| R1 | +0.8027 | [+0.7010, +0.9044] | +0.7830 | Yes |
| R2 | +0.6480 | [+0.5462, +0.7497] | +0.5998 | Yes |
| T1 | +0.2934 | [+0.1916, +0.3951] | 0 | No |
| T2 | +0.2148 | [+0.1131, +0.3166] | −0.1633 | No |
| T2 − T1 | −0.0785 | [−0.2224, +0.0653] | −0.1633 | Yes |

The registered rule required a negative T2 interval, a negative T2 − T1 interval, and a T1 interval containing zero. T1 and T2 were positive throughout their intervals, and the T2 − T1 interval spanned zero. The fixed historical direction and the repeated-channel prediction each missed the observed perpendicular response. The one-block direction itself differed from the historical fitted direction, which limits attribution of any two-block change to simple accumulation of that previous channel.

## Visibility and transfer checks

The anchor difference cancels a common readout offset. Dividing the anchor magnitude by the new Z-control gain of **0.99805** gives the affine-adjusted visibility. The measured offset was **+0.00195**. The anchor angles come directly from the antipodal differences. [Descriptive point estimates and projected bounds](results/descriptive.json)

| Routed blocks | Anchor angle | Raw visibility | Adjusted visibility |
| --- | ---: | ---: | ---: |
| 1 | +4.85° | 0.8546 | 0.8563 |
| 2 | +3.12° | 0.6827 | 0.6840 |
| 2 minus 1 | −1.73° | −0.1720 | −0.1723 |

Projecting the simultaneous R/T intervals onto the raw visibility difference gives **[−0.429, +0.087]**. The observed visibility decrease is consistent with attenuation, with the magnitude of the block-to-block change unresolved under these bounds. The two-block adjusted point estimate was about 0.054 above the historical 0.630 prediction. The registered model check operates on the linear projections and does not provide a separate interval for adjusted visibility.

The held-out 3π/4 transfer arm also showed decreasing adjusted visibility with depth. These estimates are descriptive and use the same shallow Z-control correction.

| Routed blocks | Observed raw X, Y | Frozen predicted raw X, Y | Adjusted residual angle | Adjusted visibility |
| --- | --- | --- | ---: | ---: |
| 0 | −0.7227, +0.6797 | −0.6838, +0.7111 | +1.91° | 0.9941 |
| 1 | −0.5664, +0.5586 | −0.3752, +0.6933 | +0.60° | 0.7971 |
| 2 | −0.3594, +0.3945 | −0.1425, +0.6154 | −2.37° | 0.5346 |

One job leaves drift, correlated noise, and differences between the effective noise of the inserted zero-phase block and the target block unresolved. The provider-input check establishes the stored native operations and operands. Pulse scheduling and pulse-level causes remain unresolved.
