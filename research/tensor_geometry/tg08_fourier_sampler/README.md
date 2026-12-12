# TGB-08 · Finite Fourier sampling

The order-17 product-phase experiment fits its **120-wire** arithmetic
ceiling with a 17-wire preparation and a 26-wire terminal sampler.
The two-register output is within $10^{-3}$ total variation of the ideal
Fourier experiment, including preparation abort. The [proof](THEOREM.md)
gives the uniform construction and the [results](RESULTS.md) compare
120 and 124 wires, T-depth, classical costs and validation scope.

The starting point is
[TGB-07 at 6ea3513](https://github.com/patrickdugan/hybrid-notebook/tree/6ea3513a5fdd1b2c265629a047194abdcc982535/research/tensor_geometry/tg07_budgeted_cfs).
All predecessor code and archives remain unchanged. Only CPU resources
are used. The algorithm performs terminal Fourier measurement. It cannot
replace an intermediate coherent QFT followed by further quantum gates.

## Reproduce

Use Python 3.12 in a checkout or unpack
[tgb08_cpu_repro.tar.gz](tgb08_cpu_repro.tar.gz) into a clean directory.
From its root run

```sh
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg08_fourier_sampler/verify.py --workers 4 --baseline
```

Omit `--baseline` to check the TGB-07 archive without rerunning its full
study. Both forms check the TGB-08 payload, unit tests, joint census,
resource profiles and every byte of the deterministic finite stream via
SHA-256. The archive index is in [BUNDLE_MANIFEST.json](BUNDLE_MANIFEST.json).
Timings are observations and only their archived hashes are checked.

## Public generator

From this directory, the following Python constructs the display circuit.

```python
from fractions import Fraction
from phase import compile_phase
from projective_phase import Curve
from sampler import Plan, emit
from resources import report

curve = Curve(11, 2, 4, (0, 2), 17)
phase = compile_phase(curve, (8, 9), mode="minimum")
plan = Plan(curve.q, Fraction(1, 1000))
print(report(plan, phase))
gates = emit(plan, phase)
```

Call `next(gates)` for the first operation. After a measurement tuple
`("M", wire)`, call `gates.send(bit)` with the observed bit to obtain
the next operation. Otherwise call `next(gates)`. Instructions list gate
name and wire IDs, with control first for CX. Reset discards and prepares
zero. A barrier separates scheduled blocks. The generator returns the
label pair or None for abort via `StopIteration.value`. The terminal
measurement includes feed-forward. No single fixed transcript represents
the entire algorithm.

The default `mode="bennett"` uses polynomial compilation. The bounded
`minimum` and `eight` modes reproduce the TGB-07 minimum-width and
TGB-05 fast choices for scalar widths up to five. Use separate processes
for independent phase compiles because the frozen dispatch bindings are
scoped to a process. Only [validation.py](validation.py), the tests and
the [study harness](study.py) use bounded spectra and fixture labels.

To materialize the 120-wire stress transcript, from this directory run
`python stream.py --output sample.bin` with a new filename. Every record
is three bytes, opcode followed by two wire IDs padded with 255. See the
[opcode map and digest](results/stream.json). The default check streams
without writing the binary. The stress transcript supplies synthetic
measurement bits solely to verify maximum resource counts.

Maintainers can regenerate receipts with `python study.py --write` and
`python stream.py --write`, then package with `python bundle.py --build`.
For new timing observations use `python study.py --timings new.json`.
On Windows only that optional benchmark needs psutil. On Linux it uses
the standard resource module.
