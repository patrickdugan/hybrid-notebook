# TGB-06: seven live field temporaries

This study changes the lifetime of CFS point-addition intermediates. It uses
the native TGB-05 arithmetic and preserves the exact projective coordinates
and complete cleanup path. [THEOREM.md](THEOREM.md) gives the construction;
[RESULTS.md](RESULTS.md) records the measured resources and CPU checks.

The nonidentity point step uses at most seven temporary field registers.
For an odd prime with bit length $n\ge3$, the additional workspace is

$$
Q_{\mathrm{step,extra}}\le(3n-1)+7n+(5n+3)=15n+2.
$$

The terms charge the selected public point, its live field intermediates
and arithmetic scratch. Source points, scalar inputs and target registers
are counted separately by the whole-circuit allocator.

## Run the checks

Use Python 3.12 and the frozen CPU requirements. From the repository root,
or a clean extraction of [tgb06_cpu_repro.tar.gz](tgb06_cpu_repro.tar.gz), run

```sh
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg06_seven_field/verify.py --workers 4
```

This checks every archive payload, the immutable TGB-04 and TGB-05 bundles,
the adder seed, all three unit suites and every TGB-06 receipt. Add
`--baseline` to regenerate the full TGB-04 and TGB-05 studies as well.
The new hosted CPU workflow runs the same verification command with two
workers. All experiments use CPU simulation; QPU time is zero.

The point API computes into fresh output registers and provides an explicit
inverse for erasure. The schedule excludes odd moduli below three bits.
Curve completeness follows the assumptions of the frozen projective formula.
The implementation and proof state the corresponding domain restrictions.

## Source and provenance

The starting point is TGB-05 commit
[`7cae584b44bef43aa03a1a01e037468ec7ac9532`](https://github.com/patrickdugan/hybrid-notebook/commit/7cae584b44bef43aa03a1a01e037468ec7ac9532).
Both earlier study directories remain byte-for-byte fixed. Their source
hashes and archives are included in the new bundle.

`seven_field.py` generates an allocation-aware schedule and binds it through
`seven_policy()`. Each release uses the frozen allocator's zero check.
`study.py` compares all original toy keys and padded inputs with the saved
phase and output hashes, then explores the memory and gate frontier.

To regenerate receipts in a checkout, run `study.py --write --workers 4`
and then `bundle.py --build` from this directory. `bundle.py --verify`
checks the archive; `bundle.py --verify-payload` checks a clean extraction.
Process isolation keeps each temporary policy binding local to its worker.
