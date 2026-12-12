# TGB-09 CPU depth preflight

This bounded study measures two compiler changes to the complete TGB-08
sampler: an exact three-T-layer Toffoli and arithmetic scheduling across
field-block boundaries. Preparation and adaptive sampling keep their
original gates and control barriers.

The order-17 mixed path retains 120 logical wires and 10,000,808 T/T-dagger
gates. The combined candidate has T-depth 3,332,691, a 34.64% reduction
from 5,099,194. Its unit-operation logical depth is 14,033,444, a 1.58%
increase. [RESULTS.md](RESULTS.md) reports the additional CNOT cost and
all experimental arms. [THEOREM.md](THEOREM.md) specifies the scheduling
model and transfer of the recovery guarantee.

## Reproduce

```bash
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg09_depth_preflight/verify.py --stream
```

The command checks the archive payload, runs the 12 TGB-08 tests and 12
preflight tests, regenerates 20 resource rows, and directly scans four
order-17 finite-gate streams. Omitting `--stream` uses the tested cached
transfer summaries for those rows.

The archive includes frozen source dependencies and receipts from
[TGB-08 commit 69189ab](https://github.com/patrickdugan/hybrid-notebook/tree/69189ab7019a0b50bfebd8837238025467bd4e0a/research/tensor_geometry/tg08_fourier_sampler).
It omits the predecessors' nested reproduction archives. Its own
`verify.py` is the supported standalone replay entry point. The original
TGB-08 archive remains available at that pinned source for its complete
predecessor verification.

## Next study

[GOAL.md](GOAL.md) specifies a CPU experiment with weighted logical gates
and constrained magic-state supply. This preflight measures dependency
depth; physical error correction, routing and hardware calibration remain
parameters for subsequent work. QPU usage is zero.
