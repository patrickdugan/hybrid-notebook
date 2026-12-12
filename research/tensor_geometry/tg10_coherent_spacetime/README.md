# TGB-10 · Minimum coherent spacetime under a terminal test

What must stay quantum, and for how long, if the only accuracy requirement
is a distribution of measurement outcomes?

**A known law with free classical output has zero coherent cost.** A
trusted measurement of correlations with an inaccessible reference can
force positive cost. For a protected register that must survive a
specified workload, Theorem 1 gives the exact minimum expected qubit-time
at a hard peak. It prices each allowed Schmidt rank by the cheapest walk
that can carry it, then combines states subject to the original reference
marginal and one terminal TV constraint. Theorem 4 provides a lower bound
for more general adaptive control graphs.

* [Theorem, assumptions, proofs and counterexamples](THEOREM.md)
* [CPU results and interpretation](RESULTS.md)
* [Exact resource receipts](results/receipts.json)
* [Standalone reproduction archive](tgb10_spacetime_cpu_repro.tar.gz)
  and [SHA-256 manifest](BUNDLE_MANIFEST.json)

For the six-vertex path at peak 12 and error 1/8, exact delivery costs
520 logical qubit-ticks. Allowing the specified error gives an interior
optimum of 486.5. A fully priced measurement and restoration strategy
achieves 3420/7, about 488.57. The best choice of widths changes when
the endpoint charges enter. See the results for the scope of each price.

## Reproduce on CPU

From a repository checkout or the root of the extracted archive, use
Python 3.12 and run

```bash
python -m pip install -r research/tensor_geometry/tg10_coherent_spacetime/requirements.txt
python research/tensor_geometry/tg10_coherent_spacetime/verify.py --baseline
```

Omit `--baseline` for the fast check. It validates the archive or
extracted payload, runs 29 tests and recomputes the TGB-10 receipts
byte for byte. The full command additionally executes the pinned
TGB-09 preflight, including the four direct gate scans. No QPU account,
cloud service or network is used by verification. The bundled baseline
is [68a91dbe7fef94e46beed1525c46254145779a12](https://github.com/patrickdugan/hybrid-notebook/tree/68a91dbe7fef94e46beed1525c46254145779a12).
The archive includes the frozen dependency files and TGB-09 bundle.

To rebuild from reviewed checkout sources run `python research/tensor_geometry/tg10_coherent_spacetime/bundle.py --build`.
The manifest verifies both compressed bytes and member contents.
Compression libraries can change the compressed hash across environments.
The internal payload index allows verification without re-compression.

## Code map

| File | Function |
| --- | --- |
| [geometry.py](geometry.py) | Rational spectral certificates, quantum instruments, mixed examples, entropy and tensor blocks |
| [frontier.py](frontier.py) | Terminal-law LP, restricted atom search, rational envelopes and adaptive witnesses |
| [pebbles.py](pebbles.py) | Shortest walks, independent certificate checker and constructive schedules |
| [study.py](study.py) | Baseline comparison, resource ledgers, receipt generation and replay |
| [test_geometry.py](test_geometry.py) and [test_pebbles.py](test_pebbles.py) | Invariants, counterexamples and alternative optimization |

All timing units are synthetic. The result makes no hardware performance
claim. No change to earlier research directories is needed.
