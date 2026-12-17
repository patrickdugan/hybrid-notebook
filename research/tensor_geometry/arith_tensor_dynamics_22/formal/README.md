# Formal verification of finite trace repair

The Lean development works over real symmetric matrices of arbitrary finite dimension. It uses Lean 4.35.0 and Mathlib revision `56a005855ea17e0b0958f73ec801ae140b0a1679`. The lockfile pins all nine dependencies. No local repository imports are required.

## Reproduce

From this directory with Python 3.10+, Git and elan on the path, run

```sh
python verify.py --receipt reproduced.json
```

The default command fetches the pinned dependencies and Mathlib cache using Lake, builds the library, then runs a fresh Lean import and axiom audit. Keep the default command online for initial setup. To run the tested offline path with prebuilt dependencies, supply the parent of all nine package directories and the matching Lean executable.

```sh
python verify.py --packages /path/to/.lake/packages --lean /path/to/lean --receipt reproduced.json
```

Offline mode checks the dependency Git revisions and compiles the source into a temporary directory with warnings treated as errors. Both variants check the Lean version and run `#print axioms` for each named theorem. The project uses one unindented `theorem` declaration per result. The check rejects unexpected axioms, including `sorryAx`. The reference run used the offline path on Windows x86-64. It checks the source against installed dependency objects and trusts the Lean kernel and those objects. It does not bootstrap the compiler or rebuild Mathlib.

Compare the JSON values of `reproduced.json` and `axioms.json`. Source hashes normalize line endings to LF. The ordinary Lake commands for just building the theory are `lake exe cache get` followed by `lake build ATD`.

## Scope

All declarations are in namespace `ATD`. The function `negTrace` sums the negative parts of Mathlib's real eigenvalues with multiplicity.

* `negTrace_le_repair` and `optimal_repair` prove that the negative trace equals the minimum trace of a positive semidefinite (PSD) correction making the matrix PSD. The proof uses unitary diagonalization in both directions.
* `contraction` proves the finite-dimensional reconstruction inequality for a rectangular matrix with a given PSD bound on its Gram matrix.
* `lag_obstruction` proves the lower bound max(0, |Mᵢⱼ| − d) when the two distinct indices have equal diagonal d. `entry_upper` supplies the upper bound n²b from an entrywise absolute bound b.
* `peel` and `rotate` give the exact displacement updates. `rounded_rotation` proves a local error bound 2rM² + 2u(2N + u) from the rotation coefficient defect r, input bound M, rounded output bound N and coordinate errors u.
* `telescope` controls every entry of the residual by n times the uniform displacement bound. `displacement_repair` converts it to a diagonal shift via Gershgorin. `gram_chain` proves that initial, individual update and terminal displacement discrepancies bounded by b, eₜ and c suffice for a PSD correction n²(b + Σ eₜ + c)I. This conclusion allows arbitrary rounding subject to the stated discrepancies.
* `cosine_gram` proves cosine difference matrices PSD. `correlated_tail` proves the infinite signed series estimate for arbitrary PSD unit-diagonal modes with absolutely summable coefficients. Given M = C + H + Σ aₖ Yₖ, H PSD, C + rI PSD and r ≥ 0, the bound is n(r + Σ |aₖ|). The measure normalization and mesh factor are external scalars.

The arithmetic kernel identity, the computation of the sample and coefficient enclosures, the numerical discharge of the displacement hypotheses, the continuum estimates, the spectral representation, and all asymptotic or RH implications remain outside the formalization. The axiom receipt verifies the general mathematical implications only.
