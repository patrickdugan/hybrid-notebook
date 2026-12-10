# Peak-live-qubit contract and scheduling proofs

## 1. Declared circuit graph

The public scalar function is `aP+bQ`. For scalar width n_s, two classical
doubling chains supply 2 n_s public constants. Controlled additions advance
through L=2 n_s point checkpoints.

The first checkpoint selects the known identity or a known point using
X/CX gates. Its scalar bit remains in the input register. This removes the
need for a permanently allocated identity-point register.

Each subsequent edge is a clean reversible point macro. A forward call has
a zero output register and produces the next projective point. An inverse
call clears that output while its predecessor and scalar control remain
available. Macro scratch is restored at each call. The graph therefore has
an undirected compute/erase edge whenever the predecessor is present.

Full point checkpoints have width 3n. The final phase checkpoint contains
only Y,Z and has width 2n. This omission is implemented by removing the
marked X3 output updates from the CFS arithmetic schedule. No subsequent
update reads X3. All internal temporary registers and their cleanup remain
charged. This transformation applies only at the terminal phase boundary.

Let S be the set of live checkpoints, w_j their widths, C=2 n_s the live
scalar-input width, and a_j the extra scratch of point macro j. Toggling j
has exact charged peak

\[
Q_j(S)=C+\sum_{i\in S\cup\{j\}}w_i+a_j.
\]

The allocator implements this ledger by reusing only clean, released wires.
Its native replay independently checks every claimed peak.

## 2. Output persists during cleanup

Suppose the readout retains O output bits. It is allocated only when needed,
then survives through cleanup of the point checkpoints. A full canonical
affine pair has O=2n. The compressed point representation has O=n+1. The
phase oracle has O=0.

The compressed point stores affine x and one Legendre sign bit, with x=p
reserved for infinity. On the declared p=3 mod4 curves, opposite points
have opposite signs, so this is injective. A raw projective tuple can retain
path-dependent scale and is therefore an invalid matched full-point output
without additional analysis.

Let d(S) be the least prefix peak reaching an apex S containing the final
checkpoint. Write R(S) for the complete readout peak, including all live
checkpoints, persistent outputs and local scratch. Then

\[
\boxed{Q^*=\min_S\max\{d(S)+O,R(S)\}.}
\]

For the upper bound, follow a path attaining d(S), perform readout, then
reverse it. The reverse has O additional retained output bits. For the
lower bound, take any legal full circuit. Reversing its cleanup gives a
prefix path with base peak at most Q-O. Thus d(S)<=Q-O. The readout also
requires R(S)<=Q. This proves the formula within the declared graph, even
when different forward and cleanup paths are allowed.

## 3. Minimize Toffolis at a specified peak

For a capacity B, let D_B(S) be the shortest native-Toffoli path from the
empty checkpoint configuration to S, using only transitions of peak <=B.
The initial public selection has zero Toffolis; all edge weights are
nonnegative. With readout Toffoli cost G_R,

\[
\boxed{G^*(Q)=\min_{S:R(S)\le Q}
\{D_Q(S)+D_{Q-O}(S)+G_R\}.}
\]

The two paths can differ. Their native Clifford gate counts are recorded,
while this optimization objective specifically counts Toffolis. Separate
shortest-path searches recover both routes. Exhaustive independent graphs
verify the objective on small instances; weighted controls verify the
partial-coordinate example and its one-qubit-less infeasibility.

This optimum is conditional on the point macros, allowed checkpoint graph
and readout policies. A different arithmetic representation can have a
different optimum.

## 4. Polynomial schedule without exhaustive search

The exact optimizer has 2^L configurations. Its role is finite comparison.
An emitted Bennett schedule instead divides a segment at its midpoint,
computes the midpoint and endpoint, then reverses the first half to clear
the midpoint. Its operation list is public and independent of scalar values.

For L>=1, it uses at most 1+ceil(log2 L) movable point registers and at most
3^ceil(log2 L) edge toggles to leave a clean endpoint. The final phase readout
is followed by reverse cleanup. The same construction is implemented for
the Euler square/multiply chain in `readout_checkpoint.py`.

Each field multiplier uses O(n^2) native gates and O(n) scratch in this
substrate. CFS uses a constant number of field updates. For n_s=O(n), the
resulting arithmetic phase oracle has

\[
Q_{\rm arithmetic}=O(n\log n),\qquad
G_{\rm arithmetic}=O(n^{2+\log_2 3}).
\]

Public point preprocessing is O(n_s) group doublings, with polynomial field
work. The compiler contains no orbit enumeration, per-key truth table or
discrete-log labels. Verifier fixtures enumerate tiny groups separately.
These bounds describe this implemented construction and follow established
reversible checkpoint methods. They are larger in space than modern O(n)
ECDLP circuit designs.

## 5. Exact finite Fourier width

Each scalar register uses n_s binary wires. The checker constructs
F_q direct-sum I_padding and verifies a two-level factorization. It also
verifies uniform preparation over Z_q. Gray-code conjugation realizes each
two-level operation as pattern-controlled one-qubit gates on the same
wires; Barenco et al. establish U(2)+CX decompositions without workspace.

Therefore the finite complete circuit has width

\[
\max\{Q_{\rm arithmetic},\,2n_s+O\}.
\]

The arithmetic term dominates every reported fixture. This finite existence
certificate uses dense classical synthesis exponential in n_s. Native
rotation synthesis and a polynomial large-n Fourier implementation are
outside the emitted-gate ledger. The native Toffoli counts in the tables
apply to arithmetic through its full cleanup.

## Primary references

- Cuccaro et al., ripple addition: https://arxiv.org/abs/quant-ph/0410184
- Renes, Costello, Batina, complete addition: https://eprint.iacr.org/2015/1060
- Chevignard, Fouque, Schrottenloher, reversible projective addition and
  low-space ECDLP: https://eprint.iacr.org/2026/280
- Li, Tromp, Vitanyi, reversible pebbling: https://arxiv.org/abs/quant-ph/9703009
- Barenco et al., elementary gate decomposition: https://arxiv.org/abs/quant-ph/9503016
