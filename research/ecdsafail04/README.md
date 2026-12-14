# ECDSAFAIL-04: exact generic memory/fidelity frontier

Status: ANALYTIC_PROOF_AND_EXACT_FINITE_REGRESSION. This is a generic
finite-dimensional quantum information result; it does not optimize or
execute a cryptographic circuit. It complements the ideal-instrument
audit in Hybrid Notebook PR #134. We use the same unknown-input,
no-bypass interface, and extend the exact-rank argument to imperfect
channels and time-integrated memory. No Lean verification of this new
theorem is claimed.

## 1. Interface and metric

Let X be a D-dimensional input code, D >= 2. The desired channel is
the isometry U : X -> Y. Entanglement fidelity F is the overlap of
the output of the channel on half of the normalized maximally
entangled code/reference state with its ideal output. For any
fully refined Kraus family K_h : X -> Y of the channel,

    F = (1/D^2) sum_h |tr(U* K_h)|^2,
    p_h = ||K_h||_F^2 / D,  sum_h p_h = 1.

Here * denotes adjoint and ||.||_F the Frobenius norm. p_h is the
Born probability for the maximally mixed code input; it is not an
arbitrary distribution chosen to improve a resource score.

At a specified memory cut, require that each refined nonzero branch
factor through its counted quantum memory:

    K_h = B_h A_h,
    A_h : X -> C^(2^m_h),
    B_h : C^(2^m_h) -> Y,

with integer m_h >= 0. The maps need not be unitary, and can depend
on the refined history. This follows, for example, if the channel
is the composition of a classical-record-conditioned encoding
instrument into the memory and a decoding instrument, with the
individual Kraus indices refined. Uncharged classical records can
choose the maps. All quantum side information shared across the cut
must be included; any uncounted quantum bypass invalidates the
hypothesis. No preshared receiver-side quantum share is available
outside the counted memory. The expected cut cost is sum_h p_h m_h.

This is a channel-interface claim. Fixed circuits can have higher
memory requirements from locality, gate costs, auxiliary state,
error correction and scheduling constraints.

## 2. Rank/entanglement-fidelity inequality

For any D by D matrix Z, its singular value decomposition gives

    |tr Z| <= ||Z||_* <= sqrt(rank Z) ||Z||_F,

where ||.||_* is the nuclear norm. To see the first inequality,
write Z = V diag(s_i) W* and bound each diagonal entry of the
unitary W*V in magnitude by one. The second is Cauchy-Schwarz
over the nonzero singular values. Since U is an isometry,
||U* K_h||_F <= ||K_h||_F, and rank(U* K_h) is bounded by
min(D, 2^m_h). Summing branch contributions proves

    F <= sum_h p_h f_D(m_h),
    f_D(m) = min(1, 2^m/D).

No premise that the channel preserves computational-basis labels
or that the intermediate encoding is diagonal is used.

If F = 1, every positive-probability refined branch must have
2^m_h >= D, yielding m_h >= ceil(log2 D). If F >= 1-epsilon,
then for any integer m0 with 2^m0 < D,

    Pr(m_h <= m0) <= epsilon / (1 - 2^m0/D).

This is immediate by separating low-memory histories in the
weighted inequality. Zero-probability branches do not contribute.
For exact implementation it is consistent with the prior
prefix-isometry proof, and applies to arbitrary channel
implementations satisfying the cut factorization.

## 3. Exact expected-qubit frontier at one cut

Write k = floor(log2 D), K = ceil(log2 D),
f0 = 1/D, fk = 2^k/D, and s = (1-f0)/K.
For a target entanglement fidelity F in [0,1], let g_D(F)
be the minimum expected number of qubits over all channels with
at least F, under the interface in Section 1. Uncharged classical
randomness is allowed.

For D a power of two, or (fk-f0)/k <= s, the answer is

    g_D(F) = max(0, (F-f0)/s).

Otherwise k < K = k+1 and there are two segments:

    s1 = (fk-f0)/k,  s2 = 1-fk,
    g_D(F) = max(0, (F-f0)/s1, k+(F-fk)/s2).

The proof works directly with integer qubit counts. For m=1..k,
the slope from (0,f0) to (m,f_D(m)) is
(2^m-1)/(D m). It is increasing, because the numerator of the
successive difference before division by positive factors is
(m-1)2^m+1. After K, f_D is constant and the slope from zero
decreases. Therefore in the first case the line from (0,f0) to
(K,1) majorizes all the integer points. In the second case the
upper concave hull has vertices (0,f0),(k,fk),(K,1). Its first
line majorizes all points since s1 > s, including the saturated
ones. Its second line majorizes the intermediate points:
s1 > s implies s1 > s2, so for m<=k it lies above the first
line, and for m>=K it lies above one. Applying each affine
majorant to the random m_h gives the displayed lower bounds.
The piecewise affine function g_D is convex and nondecreasing.

For a simpler closed form independent of the integral-qubit
rounding, the chord between 0 and log2 D majorizes
min(1,2^m/D) by convexity on that interval, and remains above
one beyond it. Thus

    E[m_h] >= log2(D) * max(0, (D F - 1)/(D - 1)).

The integer frontier is at least this bound.

## 4. Achievability, including non-power-of-two codes

For a chosen integer m let d = min(D,2^m). Label a fixed
orthonormal basis of X by 0,...,D-1. Let P_j project onto the
d cyclically consecutive basis vectors beginning at j,
for j=0,...,D-1. Each basis vector belongs to exactly d of
these subsets. Hence

    K_j = U P_j / sqrt(d)
    sum_j K_j* K_j = I,
    rank K_j = d,
    p_j = 1/D,
    F = d/D = f_D(m).

An encoder measures the corresponding subspace POVM, stores
the surviving d-dimensional quantum component in m qubits and
keeps j in an uncharged classical record. A decoder maps the
memory back to the selected subspace and applies U. Each branch
factors through C^(2^m). No preshared entanglement is needed.
The construction only proves abstract interface achievability;
it makes no claim about an efficient physical implementation.

Randomly choosing a whole instrument using an independent
classical coin preserves trace preservation and linearly mixes
entanglement fidelity and expected cost. Mixing the adjacent
vertices of the concave hull attains each target F >= f0.
For F <= f0, the m=0 instrument already meets the target.
Consequently the expected-qubit bounds above are exact in the
stated class, even when D is not a power of two.

## 5. Integrated memory-time theorem

Take a fixed physical interval I of length L over which every
time cut satisfies the interface, with the same final channel,
code dimension and fidelity F. Assume m(t,h) is nonnegative
and measurable under the consistent path probability for the
maximally mixed input. Each cut has its appropriate refined
Kraus factorization; summing the refined probabilities with
the same prefix recovers its actual prefix-history distribution.
We require quantum influences from the input to the eventual
output to traverse counted memory across every cut in I.
In particular, early output delivery outside the counted
interface is not allowed as an uncharged bypass.

At each cut, E[m(t,h)] >= g_D(F). Tonelli then yields

    E[ integral_I m(t,h) dt ] >= L * g_D(F).

At F=1 this becomes L ceil(log2 D). The simple closed form
also gives L log2(D) max(0,(D F-1)/(D-1)).
This is tight in a storage-only model where the cyclic
instrument is applied before I, one selected quantum memory is
held throughout I, and ideal decoding occurs after I. Preparation,
decoding, classical control and physical gate times are not
included in that achievability statement.

For the protected controlled-point code of PR #134, D can be
taken symbolically as 2*card(Point) when the canonical finite
encoding is established. The present theorem makes no claim
about the numeric group order, actual timing contract, or
physical resource use of any entrant.

For random stopping times or histories that deliver early,
a fixed covered interval must be justified separately; multiplying
by an average runtime without an interface/coverage proof is
not established here. Likewise, no conclusion about device
qubit-time follows from static Toffoli counts.

## 6. Boundary control: entanglement-assisted bypass

If a receiver can retain a preshared quantum system outside
the charged memory, a classical communication cut with
teleportation can appear to transmit zero qubits and still
realize an identity channel. For a qubit, the corrected four
branches have K_h = I/2, each of rank two. They cannot factor
through the falsely claimed one-dimensional memory.
This distinguishes a bound on all retained quantum information
from a bound on newly transmitted qubits. The no-bypass premise
is necessary.

## 7. Reproduce the exact finite checks

    node research/ecdsafail04/frontier.mjs > /tmp/memory-frontier.json
    diff -u research/ecdsafail04/receipt.json /tmp/memory-frontier.json

The independent test uses only integer/rational arithmetic.
For D=2..256 it checks the hull's supporting lines and compares
the closed form with enumeration of all one- and two-level LP
extreme points at 65 fidelity targets. For D=2..64 and every
1<=d<=D it checks cyclic projector ranks, trace-preserving
coverage, Born normalization and exact attained fidelity.
It includes a rank obstruction control for excluded quantum
side information.

The analytic trace/rank proof establishes the general result;
the finite regression verifies the discrete hull arithmetic and
construction on the declared finite ranges. These are distinct
from Lean formalization. The new branch is based on main to
keep it independent of the ongoing protected-certificate Lean
repair in PR #134. No upstream modifications, live data, full
entrant replay or hardware experiments are included.
