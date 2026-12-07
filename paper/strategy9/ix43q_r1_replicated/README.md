# IX-43q-R1: replicated shallow/depth anchors (CPU-prepared)

The pilot completed in one Fez job. See the [measured results](RESULTS.md) and [run receipts](results/). The preregistration follows.

Parent: [IX-43q laboratory-frame addendum](https://github.com/patrickdugan/semaev-index-calculus/tree/a2d258284a4205571ac24e8c37b5e19cd97d1a06/paper/strategy9/ix43q_phase_depth/posthoc_lab_frame). New hypothesis family frozen for future independent data; no provider call, zero new QPU seconds.

## Circuit and resource lock
Original seven physical wires [136,145,123,142,144,146,143], measurement 143, processor width 156. Each replicate contains 0/pi antipodes in X/Y at 0,30,60 CZ plus Z0,Z1 (14 PUBs). Two independently shuffled sets, 28 PUBs x256=7168 shots. Frozen roster in manifest; within-set shuffle fixed, no rerouting or optimization. Depth 1 and 2 gates exactly match the eight archived IX-43q anchor sequences; shallow phase circuits use the prior preparation, direct phase and same measurement suffix. Separate sets are replicates, not known temporal blocks unless provider timestamps verify ordering. Independent compact simulation checked all 14 unique templates, max ideal error 6.273e-15. Python/Qiskit export, 28 statevector checks and QPY round trip must pass before live use.

## Registered analysis for new data
For replicate r and depth k, A_rk=(X0-Xpi)/2+i(Y0-Ypi)/2. A_k is the equal-weight average over the two replicates. Targets are mean raw quadratures, conditional on independently sampled bounded shots; no stationarity across replicate means required for the pooled estimand. Correlated draws may invalidate coverage. The eight primary linear contrasts are x0,y0,x1,y1,x2,y2,d_x=x2-x1,d_y=y2-y1. Simultaneous two-sided Hoeffding via union bound with alpha=.05, pooled effective shots per circuit 512. Coordinate halfwidth sqrt(log(16/.05)/512), difference halfwidth sqrt(2) times that. No historical fitted direction. For visibility change use the intersection of the rectangle norm-difference bound and, when both x lower bounds are positive, the direct bound using x<=sqrt(x^2+y^2)<=x+y^2/(2x). Call attenuation only if upper endpoint <0. Positive-x angle rectangles bound phase changes A1/A0 and A2/A1; otherwise angle interval unavailable. For incremental phase use the cross product x1*d_y-y1*d_x with interval arithmetic. Within positive-x domain its sign determines sign of incremental angle; call clockwise only if upper cross bound <0, counterclockwise only if lower bound >0. Report the angle interval even when sign unresolved; no equivalence decision. The same simultaneous eight-contrast region covers derived statements, so no extra alpha split. Readout and individual replicates are descriptive; no pooling across jobs. No drift attribution without actual timing and no channel identification from two anchors alone.

## Power under explicit synthetic scenarios
2500 independent synthetic trials per scenario, deterministic PRNG seed 431208, 256 binomial shots per PUB, no readout offset or cross-shot correlation; both replicate means identical. Rates are Monte Carlo estimates, not hardware outcomes. Historical model uses frozen fitted gain and rotation; recent scenario uses archived anchor point estimates with shallow visibility .998. Strong-effect scenario is a sensitivity control.

| Scenario | Attenuation detected | Clockwise detected | Counterclockwise detected |
|---|---:|---:|---:|
| ideal | 0.00% | 0.00% | 0.00% |
| historical_repeated | 0.08% | 21.20% | 0.00% |
| recent_attenuation | 50.08% | 0.00% | 0.00% |
| strong_effect | 99.96% | 100.00% | 0.00% |

The cap is suited to a pilot/replication; use observed precision and separately registered design to decide whether further shots are warranted. A zero-spanning interval cannot establish zero phase or attenuation. The budget model at 350 us floor plus 2s overhead and .5s contingency gives 5.0088 s only if the live one-subjob assumptions hold. Six-second cap remains conditional. Last reported balance 126 s; verify current balance. No use of credentials in this bundle.

## CPU replay (from bundle directory)
```sh
python build.py preflight
node analyze.mjs selftest
node analyze.mjs power
python -m pip install 'qiskit==2.6.2'
python build.py build --out /tmp/ix43q-r1-frozen
# only after a separately authorized hardware run:
node analyze.mjs analyze counts.json analysis.json
```
Five synthetic analyzer assertions passed in the JS runtime; see receipt.json for independent simulation and power. Node CLI and Qiskit must be verified on the execution host; hosted CI pending. No live backend validation or QPU submission. Do not modify frozen manifest following observed confirmation data. All receipts belong on a research branch.
