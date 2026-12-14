# ARITH-TENSOR-06 · Private histories and physical delivery

At all-run fidelity **9/10** both delivery gaps are below **0.001**
for the [specified elementary-wire calendar](DELIVERY.md). The
competitor can make private observations, discard wires early, compress
classical reports, overlap disjoint operations, use either route,
skip correction and send repeatedly in either direction. No public
instrument stage or reserved response slot is required.

| Tariff | Cached lower endpoint | Cached circuit cost rounded up | Certified gap rounded up |
|---|---:|---:|---:|
| Calendar | 0.95712240108 | 0.958119796041 | **0.000997394961** |
| Higher distance | 1.11730326414 | 1.118292620606 | **0.000989356466** |

The **exact widths** are $1246743700251631533/1250000000000000000000$
and $49467823299433237/50000000000000000000$. These bound the
possible savings. No cheaper competitor attaining either bound is
known here. With fresh initialization both endpoints
increase by exactly 0.00009 and the widths are unchanged. The
[exact receipt](RESULTS.json) includes the two slopes, alternative
timing cases, all branch schedules, gate parameters, resource ledgers,
failure treatment, scalar score bounds and separate destructive test.

Keep the inaccessible reference, two fixed output rails, charged
communication, no signalling by absence or timing, local computational
readouts and specified gate times. Cached local states cost live
memory from tick zero. A private observation may change a paid
message's content. It cannot tell a remote party when to act for
free. If the interface instead allows free private port switching,
arbitrary local instruments at no clock cost, a timing channel, or
unmetered stock during a run, the new calendar argument does not
certify that model. The [parent comparisons](../arith_tensor_05/DELIVERY.md)
give weaker bounds under their stated assumptions.

## What changed

* [Delivery proof](DELIVERY.md) and [rational verifier](calendar06.py).
  A product domination bound limits how much useful probability can
  share a guessed record. A paired computational outcome pays for
  unusually short private readouts. The pre-flight calculation prices
  Bob's readiness before he learns whether Alice will skip. Both
  timing cases share a slope.
* [Compiler](compile_at06.py). The stock-allowed circuit starts with
  one local zero and a two-bit local seed preparation. It keeps the
  original XOR gates, flags and both CX charges. The fresh version
  reuses the AT-05 schedule. Both choose from a finite menu of feasible
  plans. The lower bound covers the wider protocol class.
* [Repeated directions](GRAPH.md). The full-matrix verifier covers
  arbitrary finite graphs with declared finite action menus.
  The published F–R–F example has exact score $4/5$ with a choice
  based on history. A second verifier treats arbitrary local
  instruments and unbounded finite occupation using mixtures of
  table orders. Its binary and ternary cyclic example has exact
  score $2/3$. Positive progress gives geometric convergence of
  the finite-menu certificates. A free-loop example shows the
  limitation of that iteration.
* [Proof ledger](PROOFS.md). The 31 new Lean theorems include
  conservation of reference Gram matrices, operator estimates for
  complex filters, grouped hidden outcomes and a network bound
  on arbitrary finite policies. The physical clock and private
  history reductions remain analytical. The [run record](RUN.md)
  describes tests, reproducibility and remaining limits.

## Reproduce

Use the three adjacent study directories with LF bytes and Python
3.12.10. From this directory, the following require only the standard
library with assertions enabled.

```sh
python -B -S replay.py
python -B -S compile_at06.py calendar
python -B -S compile_at06.py distance --fresh
python -B -S bellman.py MENU.json WITNESS.json
python -B -S uniform.py
```

For full verification install the [parent numerical pins](../arith_tensor_04/requirements.txt)
and use Lean 4.35.0 with built mathlib
`56a005855ea17e0b0958f73ec801ae140b0a1679`. Set `LEAN` to the executable
and `LEAN_PATH` to absolute built library paths including dependencies.
In Git, run `python -B replay.py --full --parent`. For the extracted
archive omit `--parent`. To make or compare a deterministic handoff
run `python -B -S replay.py --pack arith_tensor_06_complete.zip`.
The ZIP includes the unmodified AT-05 and AT-04 handoff files and
excludes toolchains, packages and Git metadata.

The parent is [AT-05 at 8e7fb942](https://github.com/patrickdugan/hybrid-notebook/tree/8e7fb942e4d56f31d8322ced4687a36ee6cd09fa/research/tensor_geometry/arith_tensor_05).
[The parent bundle](https://github.com/patrickdugan/hybrid-notebook/raw/636a7e95970f4898c4c052cd9ee132b96f29aca1/research/tensor_geometry/arith_tensor_05/arith_tensor_05_complete.zip)
is independently pinned by digest in the replay.
