# A 34.64% T-depth reduction at the existing logical peak

Starting from [TGB-08](https://github.com/patrickdugan/hybrid-notebook/tree/69189ab7019a0b50bfebd8837238025467bd4e0a/research/tensor_geometry/tg08_fourier_sampler),
the combined candidate lowers the complete order-17 sampler's T-depth
from 5,099,194 to **3,332,691**. It keeps **120 logical wires** and
**10,000,808 T/T-dagger gates**. The alternate Toffoli adds one CNOT per
arithmetic CCX, increasing unit-operation depth by **1.58%** and unitary
gate count by **6.09%**. These measurements concern the declared logical
models. QPU usage was zero.

## Experimental arms

All four arms use the frozen preparation and terminal measurement.
Only the arithmetic phase changes. The fixture is
$E/\mathbb F_{11}:y^2=x^3+2x+4$, $P=(0,2)$, $Q=(8,9)$, with order 17.

| Arithmetic lowering / barriers | Complete T-depth | Complete unit-operation depth | Complete unitaries |
|---|---:|---:|---:|
| Frozen / block barriers | 5,099,194 | 13,814,764 | 22,227,725 |
| Frozen / shared-wire dependencies | 5,078,659 | 13,757,687 | 22,227,725 |
| Three-T-layer / block barriers | 3,346,206 | 14,090,466 | 23,582,485 |
| Three-T-layer / shared-wire dependencies | **3,332,691** | **14,033,444** | **23,582,485** |

Barrier relaxation alone saves 20,535 T layers, or 0.4027%. The combined
change saves 1,766,503 T layers, or 34.6428%. It adds 1,354,760 CNOTs,
equal to the number of arithmetic CCX gates being replaced. Preparation
and sampling retain their original CCX lowering.

The zero-ancilla replacement uses four T, three T-dagger, seven CNOT and
two H gates. Its local T-depth is three and its unit-operation depth is
ten. The frozen network uses six CNOTs, T-depth four and depth eleven.
Composing these gates through the full circuit changes the critical
paths, so local depth ratios alone do not predict the complete result.
The exact integer parity certificate is in [lowering.py](lowering.py)
and [audit.json](results/audit.json). Three-T-layer Toffoli synthesis is
established work by [Amy et al.](https://arxiv.org/abs/1206.0758); this
study verifies its independently derived gate sequence directly.

## Coverage and the 124-wire control

Each row below uses four experimental arms. The table compares the
frozen block schedule with the combined candidate.

| Field / order | Path | Peak | Frozen T-depth | Combined T-depth | Frozen unit depth | Combined unit depth |
|---|---|---:|---:|---:|---:|---:|
| 7 / 11 | Minimum width | 88 | 2,299,304 | 1,538,184 | 6,262,372 | 6,356,674 |
| 7 / 13 | Minimum width | 88 | 2,205,560 | 1,478,276 | 6,002,460 | 6,096,926 |
| 11 / 17 | Minimum width | 120 | 5,099,194 | 3,332,691 | 13,814,764 | 14,033,444 |
| 31 / 29 | Minimum width | 147 | 7,499,478 | 4,845,544 | 20,263,360 | 20,627,513 |
| 11 / 17 | Eight-field control | 124 | 4,765,306 | 3,127,262 | 12,915,996 | 13,143,169 |

These are five public display profiles, using $Q=3P$ on each curve.
The study regenerates and checks their frozen TGB-08 resource records.
It does not repeat the prior 66-key native arithmetic census. The
composition theorem transfers correctness to every input supported by
the original exact arithmetic and phase interface.

## Meaning of the depth measurements

The profiler records the previous operation on every physical wire.
Independent gates may overlap across arithmetic block boundaries.
Cached max-plus matrices carry each block's exact dependence on its
incoming clocks; separate matrices charge either one per logical gate
or one per T/T-dagger and zero per Clifford gate. The largest resulting
clock is the exact optimum for that fixed dependency graph and weight
function. Alternative gate commutations or different arithmetic formulas
define further searches.

The 120-wire allocation is an upper bound using the same physical IDs.
All arithmetic gates are unitary, and the new Toffoli is exactly equal
to the old operation on arbitrary inputs, including external references.
The phase-entry and exit barriers remain. Every preparation branch and
adaptive measurement retains its original causal boundaries.

Consequently the ideal joint output distribution and TGB-08 error
certificate are unchanged. At order 17 the proved verified-recovery
lower bound remains **0.9957100125** as displayed in the frozen report.
The exact rational certificate is copied into each profile's receipt.
No new hardware recovery measurement is implied.

The decrease in T-depth comes with additional Clifford work. A physical
comparison needs a weighted dependency schedule, magic-state supply,
layout and error correction. The two depth columns use different weight
functions and should not be interpolated to estimate an intermediate
hardware cost.

## Verification

The local verification runs the **12 frozen TGB-08 tests** and **12 new
tests**. The new suite checks the full complex Toffoli matrix under all
six port permutations, a composed circuit with a spectator, and an exact
integer phase identity. Scheduler tests compare with an independently
materialized dependency DAG and exercise unequal arrival clocks and
physical wire attachments.

The resource audit covers **20 arm/profile combinations**. Four direct
order-17 scans check both relaxed lowerings on the 120- and 124-wire
paths against the cached summaries. These scans process **83,849,132
finite arithmetic gates** in total. Measurements and preparation remain
charged through their frozen stage receipts.

The reproduction archive contains the code, proof, receipts and required
frozen source files. Its manifest verifies every included byte. Hosted
CI runs the same `verify.py --stream` command.

```bash
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg09_depth_preflight/verify.py --stream
```
