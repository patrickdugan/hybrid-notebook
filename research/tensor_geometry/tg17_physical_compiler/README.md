# TGB-17 · Physical interfaces and exact Clifford compilation

A synthetic two-module Bell-pair example answers the [TGB-16 continuation question](https://github.com/patrickdugan/hybrid-notebook/blob/af88b47d8b124200e244ec4d328b5d7572b0aed4/research/tensor_geometry/tg16_gauge_preflight/GOAL.md)
within a finite CPU model. The best shared frame depends on the price of time.
Both physical endpoint adapters count. Each row sends one qubit a distance of three.

| Two required modules | Gates | CX included | Live qubit-ticks | Elapsed ticks | Joint score |
|---|---:|---:|---:|---:|---:|
| Conventional frames, optimal synthesis | 11 | 2 | 34 | 21 | 66 |
| Shared frame, minimum gates | 7 | 4 | 39 | 24 | 70 |
| Shared frame, minimum joint score | 9 | 2 | 29 | 19 | 57 |

The score assigns one synthetic cost unit to each gate, live qubit-tick and
elapsed tick. The seven-gate row minimizes live volume plus elapsed time among
all minimum-gate plans. Requiring two extra internal adapters restores the
minimum gate count to 11. Permitting full cross-module fusion reduces it to 5.
The module contract is essential.

The [proofs and experimental report](THEOREM.md) give the full model, the
short negative control, a separately priced controlled-route schedule,
the TGB-14 cut comparison and stronger graph lower bounds. [Holonomy.lean](Holonomy.lean)
proves the general weighted-cycle and common-root formulas.
[receipt.json](receipt.json) records attaining frames, words, event intervals and
costs. All inputs are synthetic. QPU use was zero.

## Reproduce

Use Python 3.11 or newer with assertions enabled and Lean 4.35.0 with Std.
The Python checks have no third-party dependencies. The commands work in this
directory or inside an empty directory after extracting the archive there.

```sh
python bundle.py --check
lean Holonomy.lean
python -m unittest -v
python study.py --verify
```

The 17 tests include the byte-for-byte receipt comparison. The last command
also runs that comparison separately. The Lean file prints the assumptions of
both theorems. No Mathlib download is required.

To unpack from the repository directory, run the following first.

```sh
mkdir replay
tar -xzf tgb17_cpu_repro.tar.gz -C replay
cd replay
```

After intentional changes, `python study.py --write` regenerates the receipt.
`python bundle.py --build` writes the SHA-256 manifest and a normalized
[tgb17_cpu_repro.tar.gz](tgb17_cpu_repro.tar.gz) with fixed names, ordering,
permissions and timestamps. The clean replay also checks an independent
rebuild with the same Python and zlib. The original TGB-16 `gauge.py` is
included unchanged so the extracted study runs offline.
