# TGB-06 results: seven live field temporaries

The order-17 product-phase circuit reaches **120 live logical qubits and
1,589,960 arithmetic CCX gates** through complete cleanup. Its ideal
Fourier recovery remains **288/289**, with phase and output hashes equal
to both frozen studies. QPU time is zero.

| Construction | Logical peak | Arithmetic CCX | Ideal recovery |
|---|---:|---:|---:|
| TGB-04 | 128 | 2,242,840 | 288/289 |
| TGB-05 | 124 | 1,260,680 | 288/289 |
| TGB-06 | 120 | 1,589,960 | 288/289 |

TGB-06 saves four wires against TGB-05 and adds 329,280 CCX gates, a
26.12% gate increase. Against TGB-04 it saves eight wires and 652,880
CCX gates, reductions of 6.25% and 29.11%. Both newer constructions remain
available as choices for different memory budgets.

## Construction and scope

[seven_field.py](seven_field.py) retires $A=X_1X_2$ after the cross-XZ
term is formed. It reconstructs A after the early temporaries clear, then
erases $E=X_1Z_2+Z_1X_2$ through

$$
E+A+Z_1Z_2=(X_1+Z_1)(X_2+Z_2).
$$

This makes room for the late $3A$ temporary. Explicit allocation and release
actions accompany every arithmetic update. Cleanup reverses the augmented
non-output sequence, including those allocation actions. Each release is
checked for zero by the native allocator. The [proof](THEOREM.md) establishes
the same seven-field bound through forward and inverse execution.

For an odd field prime of bit length $n\ge3$, the nonidentity public-point
step needs at most

$$
(3n-1)+7n+(5n+3)=15n+2
$$

additional wires. The selected public point uses $3n-1$, because its Z low
bit borrows the scalar control. An identity public point uses one additional
wire. Source points, targets and original scalar wires are accounted for
separately. TGB-06 restricts its point API to $n\ge3$.

The extra arithmetic per point call is six XOR multiplications and twelve
direct modular additions. With the frozen native primitives its CCX cost is

$$
\Delta G=6(96n^2+56n)+12\cdot20(n+1)
        =576n^2+576n+240.
$$

At $n=4$, this adds 11,760 CCX per call. The fixed phase path makes 26 XYZ
calls and two YZ calls. They cost 56,540 and 52,920 CCX respectively;
the product-phase readout adds 14,080. The direct first-checkpoint selections
use X and CX gates. These charges give the measured 1,589,960 total.

The native arithmetic generator and point schedule use quadratic gate
complexity in field bit length. The exact checkpoint optimizer has its
existing finite, exponential search scope. These bounds concern different
parts of the computation.

## Fixed comparison

The display fixture is $y^2=x^3+2x+4$ over $\mathbb F_{11}$,
$P=(0,2)$, $Q=3P=(8,9)$ and subgroup order 17. It uses the same recorded
forward and cleanup toggles as TGB-04 and TGB-05. Only Y and Z are produced
in the final phase checkpoint. All 1,024 padded scalar pairs run together
as packed basis columns for each public key and readout.

| Readout at Q=3P | Peak | CCX | CX | X | Z | CZ |
|---|---:|---:|---:|---:|---:|---:|
| Product phase | 120 | 1,589,960 | 749,844 | 79,858 | 1 | 0 |
| Split phase | 120 | 1,597,006 | 752,492 | 80,186 | 2 | 1 |
| Affine | 128 | 1,604,240 | 755,296 | 80,512 | 0 | 0 |
| Compressed | 125 | 1,614,810 | 759,252 | 81,008 | 0 | 0 |

Both phase circuits finish with only the original ten scalar wires.
[peak.json](results/peak.json) records all 96 maximum-width events for
each phase variant, referencing 36 distinct register layouts. The first
maximum occurs during the XOR multiplication into Y3 at compute step 4.
Its complete allocation is

| Live registers | Wires |
|---|---:|
| Original scalar inputs | 10 |
| Four XYZ checkpoints | 48 |
| Selected public point | 11 |
| Seven field temporaries | 28 |
| Arithmetic scratch | 23 |
| Total | 120 |

The nonidentity point-step charge falls from 66 to 62 wires. Its output
registers keep their ordinary roles throughout the schedule.

## Verification

The [fixed receipts](results/fixed.json) cover 66 public keys and 264 native
circuits, with 202,752 padded scalar inputs and 656,236,174 emitted gates
summed once per circuit. Every circuit preserves its input registers and
releases zero scratch. Native phase and output hashes match TGB-04 and
TGB-05. The compiler sees public curve parameters and public points;
the saved fixture scalar is used only by the verifier.

[Point replay](results/points.json) covers all 17 source points, including
infinity, every nonzero gauge over the field, both scalar controls and all
16 nonidentity public points. Each coordinate selection, XYZ or YZ, has
5,440 cases. Forward and inverse evaluation therefore cover 21,760 basis
cases. Checks require exact RCB coordinates, the affine group law, preserved
source/control ports, canonical arithmetic operands and at most seven live
field temporaries.

All **87 unit tests** passed: 67 from TGB-04, 12 from TGB-05 and eight new
tests. The suites exercise the original arithmetic and scheduler, the TGB-05
MAC, the new lifetime schedule and inverse allocation, zero controls,
identity public points, coordinate selection, invalid ports and policy
restoration after exceptions. Their command is included in `verify.py`.

| Field prime | Subgroup order | Keys | TGB-05 peak / CCX | TGB-06 peak / CCX | Ideal recovery |
|---:|---:|---:|---:|---:|---:|
| 7 | 11 | 10 | 91 / 572,944 | 88 / 715,984 | 120/121 |
| 7 | 13 | 12 | 91 / 547,344 | 88 / 690,384 | 168/169 |
| 11 | 17 | 16 | 124 / 1,260,680 | 120 / 1,589,960 | 288/289 |
| 31 | 29 | 28 | 152 / 1,894,272 | 147 / 2,384,832 | 840/841 |

The gate columns use Q=3P. Every key in each subgroup passed the fixed-path
checks. Fourier recovery uses the frozen ideal transform on the valid
order-q square and a maximum residual of $2\times10^{-12}$.

## Memory and gate frontier

The existing optimizer found **82 nondominated schedules under the
seven-field policy**, across the four curves and four readouts. Each passed
native replay and the Fourier check. All 81 saved TGB-05 frontier paths
occur among them when compiled with the new point schedule. The compressed
order-29 frontier grows from seven schedules to eight.

The order-17 phase frontier under this policy is:

| Logical peak | Product CCX | Split CCX |
|---:|---:|---:|
| 120 | 1,589,960 | 1,597,006 |
| 128 | 1,476,880 | 1,483,926 |
| 140 | 1,363,800 | 1,370,846 |
| 152 | 1,250,720 | 1,257,766 |
| 164 | 1,137,640 | 1,144,686 |
| 176 | 1,024,560 | 1,031,606 |

[frontier.json](results/frontier.json) contains the full schedules and the
mapping from every frozen path. This search fixes the point arithmetic
policy. A compiler choosing among TGB-05 and TGB-06 also retains the
124-qubit, 1,260,680-CCX option, which dominates several rows above.
The new 120-qubit row extends the known portfolio toward smaller memory.
Global circuit optimality and a seven-field lower bound remain open.

## Reproduction and hosted coverage

The starting commit is
[`7cae584b44bef43aa03a1a01e037468ec7ac9532`](https://github.com/patrickdugan/hybrid-notebook/commit/7cae584b44bef43aa03a1a01e037468ec7ac9532).
The TGB-04 and TGB-05 study directories, archives and existing workflows
remain byte-for-byte fixed. The new archive contains their indexed payloads
and both earlier archives alongside this study.

From a checkout or a clean extraction, run:

```sh
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg06_seven_field/verify.py --workers 4
```

The local environment used Python 3.12.16 and NumPy 2.3.5. The new hosted
workflow runs the archive checks, all three unit suites and the complete
TGB-06 replay with two workers. It covers candidate tests that were absent
from the older seed-only workflow. Add `--baseline` locally to regenerate
the complete TGB-04 and TGB-05 studies too.

`bundle.py --build` creates a deterministic archive and its external hash
index. `--verify` compares every member with the source tree; a clean
extraction uses `--verify-payload` and its internal index. `study.py --verify`
requires exact receipt bytes across all four result files.

The resource counts cover native arithmetic and phase marking. Fourier
rotation synthesis has a separate frozen certificate. Routing, error
correction and physical runtime need hardware models beyond this study.
The demonstrated problem size is the declared toy subgroup; the general
contribution is the point-step workspace construction.
