# Signed Clifford rewrite checker

CPU-only, exact, sign-sensitive. First bounded implementation of the Hybrid Notebook's local rewrite certificate interface.

## Run

Lean 4.35.0 and Python 3.10+ (standard library only). From this directory, create a JSON pair, e.g. `{"n":1,"original":[["z",0]],"rewritten":[]}`.

```sh
python checker.py pair.json --certificate pair.lean
python run_suite.py --out /tmp/signed-clifford-replay
```

Gate lists are in execution order; wire indices are zero-based. Supported names: h, s, sdg, x, y, z, sx, sxdg, cx, cz, swap. Initial exact kernel verifier limits: 1–4 wires, 64 gates per circuit. RESOURCE_LIMIT beyond these bounds. All parameterized rotations, even nominally Clifford angles, t, measurement, reset, delay, barrier, conditional control flow and unknown gates return UNSUPPORTED. Malformed operands return INVALID. The default CLI compiles the kernel sources and checks a generated theorem before returning EQUIVALENT (exit 0) or DISTINGUISHABLE (exit 1). Refusals exit 2/3/4; proof errors exit 5. --emit-only returns an explicitly unverified candidate (exit 6).

## Signed bridge and global phase

The unchanged MathCan module is pinned to [8664c6b](https://github.com/patrickdugan/MathCan/blob/8664c6bac3ddbd96582542653f3833b3477f8422/MathCan/Pregeometry/QuantumDiamond.lean), Git blob 495a64d2c0db4b61ae5ee6f1cbd0460d935651ba. For a Hermitian Pauli word with sign (-1)^r and letters I,X,Y,Z, Y=iXZ. A CNOT c→t updates x_t'=x_t xor x_c and z_c'=z_c xor z_t; its additional sign parity is x_c AND z_t AND (x_t xor z_c xor 1). For example X_c Z_t maps to -Y_c Y_t. Checker.lean proves the support projection agrees with the pinned MathCan diamond pullback for every signed support, and proves the signed target pullback. Centralizer.lean proves the local sign law for both signs and all 16 two-letter inputs by exact Gaussian integer matrix identities.

Compare backward images U† P U for P in X_0,Z_0,...,X_(n-1),Z_(n-1). Equality of these images for unitaries U,V implies that W=U V† commutes with each generator. Z commutation implies an off-diagonal entry for distinct bitstrings equals its own negative, hence vanishes over C. X commutation makes the diagonal invariant under single-bit flips. Lean's commuting_generators_scalar proves this entry-level centralizer statement for arbitrary width with explicit scalar and matrix-entry premises. Unitarity then implies the constant scalar has unit modulus. The operator-algebra reduction and interpretation over complex scalars are the mathematical argument; the finite executable certificate independently checks its conclusion directly.

For each generator P, the kernel checks the proposed signed pullback Q via P A=A Q in exact Gaussian integer matrices. H, SX and SXdg use integer-scaled representatives. Scaled unitarity A†A=s_A I is checked. For two matrices A,B choose nonzero pivot entries alpha=A[r,c], beta=B[r,c]. The proposition GlobalPhaseCert checks beta A=alpha B and |alpha|² s_B=|beta|² s_A, so the normalized ratio (alpha/beta)sqrt(s_B/s_A) has unit modulus. SignedEquivalence requires this proposition and both complete signed tables. This cross-multiplied exact check avoids trusting the Python tableau.

For mismatched rows, the CLI searches product positive eigenstates of X,Y,Z. Distinct signed words have different expectations on some such state: either one word has a nonidentity axis different from the other, or identical support has opposite signs. The finite DistinguishingCert checks unequal expectations directly from the exact output vectors and a nonzero norm. Dropped Z on |+> with X readout gives -1 versus +1. No numerical tolerances are involved.

## Results

25 fixtures, 19 kernel-checked cases (15 equivalent, 4 distinguishing), 66 signed generator comparisons, 160 independent local signed matrix checks. Six exact archived slices passed. The Lean declarations use decide +kernel; the axiom inventory contains standard foundational axioms propext, Quot.sound and Classical.choice, no sorryAx or ofReduceBool.

[PAPER_CERTIFICATES.md](PAPER_CERTIFICATES.md) lists exact source indices and exclusions. [Fixtures.lean](Fixtures.lean), [receipt.json](receipt.json), [ci-receipt.json](ci-receipt.json) preserve the proof declarations and computational evidence. [Passing source CI](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48001409988). No full circuit equivalence or speedup claim. QPU expenditure zero.
