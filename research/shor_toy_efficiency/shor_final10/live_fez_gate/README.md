# SHOR-FINAL10 read-only Fez preparation

**Hardware admission stopped.** Fez reported **66 QPU seconds remaining** on 8 December 2026 at 16:50 UTC+08:00. The six-second request plus the protected 64-second reserve requires 70 seconds. The same six-second request at the current balance would require explicit approval of a reserve of **60 seconds or less**. Zero probes, submissions and billed QPU seconds arose from this preparation.

## Frozen single-arm payload

The [original hosted ZIP](shor-final10-original.zip) matches SHA-256 `4c777f1b3a69c8593c86710768a32a6cdfcce40d3b84b085e3c4c963df4fc11f`. Its three member hashes and CRC passed. The compact QPY matched the complete ordered native registry. The selected circuit retained **372 CZ gates and depth 746**. The registered compiler improvement gate failed and the frozen single-arm fallback contains only the selected circuit and two readout controls. Each has 1,024 shots in the captured envelope. This is a public prime toy order-finding fixture for N=31, base 2. Ideal recovery is 68.4955% and the uniform reference is 18.75%. [Pinned CPU preflight](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48017045190) · [Original artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48016576797/artifacts/16148435464)

## Physical path and local wire verification

Before accessing any hardware outcomes, the selector ranked **3,348** eligible ordered paths using the 16:30:10 UTC+08:00 Fez calibration. It required distinct operational sites, calibrated reset, the exact native single-site operands and bidirectional CZ links. The score sums the selected circuit's operation counts times the corresponding calibrated CZ, SX, X and readout error. Ties use the worst used CZ error and then the site order. The score serves only to rank candidate layouts.

Selected path in compact-wire order: `105,117,125,124,123,136,143,144,145,146`. The common physical readout map in classical bit order 0 through 4 is `146,145,136,144,143`. Every operand passed the live ISA check. Physical embedding preserved the frozen gate and measurement sequence and global phase. The physical QPY round trip and the local Executor wire check reproduced all three circuits in registered order, including the controls on the same measurement map. The captured wire requests a six-second execution limit, enabled shot initialization and the default 250 µs repetition delay. It contains three circuit items. Twirling and dynamical decoupling are disabled and no mitigation workload is present. [Path ranking and alternatives](path-selection.json) · [Calibration snapshot](fez-backend-properties.json.gz) · [Physical QPY](physical.qpy) · [Local serialized envelope](local-executor-envelope.json.gz)

## Execution estimate

The calibrated serial gate and measurement sums are **50.660 µs** for the selected circuit, **8.300 µs** for all-zero readout and **8.420 µs** for all-one readout. Measurement duration is 1.660 µs per active readout qubit, and the ten-site initialization estimate uses the 1.684 µs calibrated reset duration. The registered model includes initialization, repetition delay, a 350 µs per-shot model floor, 0.5 seconds contingency and two nominal seconds per provider subjob. It gives **3.5752 seconds for one subjob** or **5.5752 seconds for two**. The provider did not supply a guaranteed split, overhead or charge on the Open instance. The model therefore leaves the conservative timing gate unverified. [Admission and selected calibration](admission.json) · [IBM workload usage](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time)

Hardware recovery, its registered interval, TV to ideal and readout-control results remain unmeasured. The required 236 accepted outcomes are a prospective threshold. This preparation supplies no hardware feasibility result or extension of the Lean Clifford-fragment certificate.

## Reproduction

From the benchmark directory, use Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0. Choose fresh output directories. The first command re-verifies the ZIP and ranks the current calibration. The second replays preparation on the archived path.

```sh
python select_path.py --archive live_fez_gate/shor-final10-original.zip --bundle /tmp/final10-bundle --out /tmp/final10-selection
python prepare_live.py --bundle /tmp/final10-bundle --out /tmp/final10-live --path 105,117,125,124,123,136,143,144,145,146
python analyze.py --selftest
```
