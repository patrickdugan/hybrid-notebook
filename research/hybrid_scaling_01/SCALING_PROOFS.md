# HYBRID-SCALING-01: scaling derived from the emitted arithmetic

Source baseline: `ec2013c1d8e8026cc686412d3e676856b0e8e820`.
Date: 2026-12-11. All calculations in this study use CPUs.

The existing compiler gives a constructive arithmetic scaling law. Its
balanced reversible schedule uses O(n log n) logical qubits and
O(n^(2 + log2(3))) native gates when the scalar width grows with the field
width. The latter exponent is approximately 3.584963. This note gives the
recurrence, a concrete width formula, and the conditions needed to turn
arithmetic counts into an estimate of seconds.

## 1. Parameters and source contract

Let p be the odd prime field modulus, n = bit_length(p), q the odd prime
subgroup order, and s = bit_length(q - 1). The circuit computes a public
predicate of aP + bQ, with two s-bit scalar inputs and Q supplied as a public
point. It prepares 2s public doubles in ordinary classical arithmetic.

The source files used here are:

- [SCHEDULING_PROOFS.md](../tensor_geometry/tg04_qpeak/SCHEDULING_PROOFS.md),
  which states the complete compute/readout/cleanup contract.
- [scheduler.py](../tensor_geometry/tg04_qpeak/scheduler.py), especially
  `bennett_path` and `polynomial_schedule`.
- [rcb_reversible.py](../tensor_geometry/tg04_qpeak/rcb_reversible.py), which
  emits the complete controlled projective-addition macro.
- [readout_checkpoint.py](../tensor_geometry/tg04_qpeak/readout_checkpoint.py),
  which emits public-exponent evaluation with recursive recomputation.
- [arithmetic.py](../tensor_geometry/tg04_qpeak/arithmetic.py), which emits
  clean X/CX/CCX field kernels.
- [PHASE_PROOFS.md](../tensor_geometry/tg04_qpeak/PHASE_PROOFS.md), which gives
  the phase predicate and the finite Fourier contract.

An emitted X/CX/CCX circuit acts as a permutation on binary basis states.
The field-operation promise specifies canonical residues and clean scratch.
Exact basis replay checks its coherent action on the tested basis span by
linearity. The general resource proof follows the circuit construction;
sampling large inputs supplies additional implementation checks.

## 2. The small-width fit

The four representative rows in the source receipt are:

| p | q | n | s | Initial compressed-point peak | Optimized compressed-point peak | Optimized phase peak | Polynomial phase schedule peak |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 7 | 11 | 3 | 4 | 219 | 101 | 94 | 94 |
| 7 | 13 | 3 | 4 | 207 | 101 | 94 | 94 |
| 11 | 17 | 4 | 5 | 314 | 133 | 128 | 136 |
| 31 | 29 | 5 | 5 | 389 | 163 | 157 | 167 |

An ordinary least-squares line through all four phase rows is

\[
\widehat Q(n)=\frac{349}{11}n-\frac8{11}.
\]

It evaluates to 8,121.4545 at n = 256. The initial-compiler line is
`(981 n - 574) / 11`. The repeated n = 3 rows add another curve fixture;
there are three distinct field widths in this series.

A fit `a n log2(n) + b` has a = 9.28461413816537 and
b = 50.659365837689634. Its largest residual on these rows is about
3.064 qubits, and its 256-bit value is about 19,065.55. The linear fit's
largest residual is about 1.818 qubits. Their extrapolations differ by
more than a factor of two despite these small residuals.

Finite data alone leave the exponent unidentified. For example, adding
`lambda (n-3)(n-4)(n-5)` to any interpolating expression preserves every
observed width. A circuit recurrence supplies the information needed to
choose a scaling family. The exact optimizer's exhaustive search also
has to be charged: its state space has 2^(2s) checkpoint configurations.

The phase-specific difference in the matched optimized rows is 7, 7, 5
and 6 qubits. Scratch reuse and checkpoint scheduling account for further
changes relative to the original compiler. At q = 17, the initial
compressed-point circuit uses 990,330 CCX gates, while the optimized
128-qubit phase circuit uses 2,242,840. These receipts describe a
space/time tradeoff within the declared arithmetic graph.

## 3. Exact recurrence for the public schedule

Write L = 2s for the number of point checkpoints. The first checkpoint is
a public bit-controlled choice between the identity and a known point.
It uses X/CX gates. Subsequent checkpoints use the complete point macro.

Let B(L) count clean-endpoint edge toggles in `bennett_path`. Directly
from its midpoint recursion,

\[
B(1)=1,\qquad
B(L)=2B(\lfloor L/2\rfloor)+B(\lceil L/2\rceil).
\tag{1}
\]

The first half is computed, the second half is computed, and the first
half is erased. For L = 2^k,

\[
B(2^k)=3^k.
\tag{2}
\]

The general bound is `B(L) <= 3^ceil(log2 L)`. After a phase readout,
reversing the forward schedule returns every point checkpoint to zero.
The complete point phase therefore has 2B(L) edge toggles. At s = 256,
L = 512, B(L) = 19,683, and both directions contain 39,366 toggles.

For a power-of-two path, leaf j has forward multiplicity

\[
m_j=2^{k-\operatorname{popcount}(j-1)}.
\tag{3}
\]

The first leaf has multiplicity L and the last leaf has multiplicity one.
The first leaf contributes zero CCX gates. Let g_full count CCX gates in
a full point step and g_YZ count them in the final Y,Z step. Selection of
the public point changes X/CX gates while preserving these CCX counts for
nonidentity public addends on a fixed curve. The complete point CCX count
is then

\[
G_{\rm points}
=2\left[(3^k-L-1)g_{\rm full}+g_{YZ}\right].
\tag{4}
\]

Equation (4) excludes the terminal Legendre readout, which is added below.
At 256 bits its coefficient becomes
`2 * (19,170 * g_full + g_YZ)`.

Each field multiplier in the current substrate has O(n^2) native gates.
The point schedule uses a constant number of field updates, giving

\[
G_{\rm points}=O(n^2 s^{\log_2 3}).
\tag{5}
\]

This compiler gains memory by recomputing earlier values. The recurrence
exposes every recomputation in its gate count.

## 4. Exact point-schedule peak

Assume n >= 3 and all controlled public addends are nonidentity. The
source macro requires 17n + 2 temporary qubits beyond its source, target
and scalar wire. Its allocation can be read directly from the code:

| Allocation inside a point step | Qubits |
|---|---:|
| Selected public point, with its low Z bit borrowed from the scalar input | 3n - 1 |
| Eight named CFS temporary field registers | 8n |
| Product and native scratch at a multiply-add | 6n + 3 |
| Total extra scratch | 17n + 2 |

The last multiply-add that writes Y or Z attains this allocation even
when X output updates are omitted. Every borrowed input is restored.

Set k = ceil(log2 L). Immediately before the schedule first produces its
final checkpoint, k full intermediate checkpoints are live. The final
Y,Z checkpoint adds 2n wires. Its point step therefore reaches

\[
\boxed{Q_{\rm point}=2s+(3k+19)n+2,\qquad
k=\lceil\log_2(2s)\rceil.}
\tag{6}
\]

Here the 2s scalar wires remain live throughout. The midpoint recursion
reaches this configuration along its deepest right branch. Before the
final checkpoint exists, the recursion has at most k full checkpoints.
After it exists, cleanup can hold at most k full checkpoints in addition
to the 2n-bit endpoint. Adding the per-step scratch proves the upper
bound in (6), while the final point step attains it. Reversing the whole
schedule visits the same peak configurations.

For s = n and power-of-two n, equation (6) becomes

\[
\boxed{Q_{\rm point}(n)=(24+3\log_2 n)n+2.}
\tag{7}
\]

| Field and scalar bits | Complete point toggles | Point-schedule peak |
|---:|---:|---:|
| 8 | 162 | 266 |
| 16 | 486 | 578 |
| 32 | 1,458 | 1,250 |
| 64 | 4,374 | 2,690 |
| 128 | 13,122 | 5,762 |
| 256 | 39,366 | 12,290 |

These values follow the existing allocation and recurrence. Large rows
count the schedule symbolically; the complete cryptographic-size gate
list and quantum state are outside this calculation.

A useful implementation-specific floor comes from any middle point
step that writes all three coordinates. The preserved scalar inputs,
source, target and macro scratch require

\[
Q\ge 2s+23n+2.
\tag{8}
\]

At n = s = 256 this is 6,402 qubits before extra checkpoints. Improving
the scheduler alone therefore leaves substantial work in the arithmetic
representation if the target is an 835-qubit circuit.

The architecture also retains 2s scalar inputs and a full source/target
pair of 6n coordinate wires during an ordinary point step. This is 2,048
wires at 256 bits before temporary arithmetic. A width near 835 requires
changes to the input/control and point-update representation as well as
improvements inside the field kernels.

## 5. Checkpointed Euler readout

For e = (p-1)/2, binary square/multiply exponentiation has chain length

\[
\ell=\operatorname{bitlength}(e)-1
       +\operatorname{popcount}(e)-1\le 2n-4.
\tag{9}
\]

Its clean bridge obeys the same recurrence (1). Let b_sq and b_mul be the
weighted leaf counts of square and multiply operations in this bridge.
The product phase computes YZ, evaluates Euler(YZ), applies the sign,
then clears the exponent and product. Its native CCX count is

\[
G_{\rm phase}=2g_{\rm mul}
       +2b_{\rm sq}g_{\rm sq}+2b_{\rm mul}g_{\rm mul}.
\tag{10}
\]

For the secp256k1 field modulus `2^256 - 2^32 - 977`, the public exponent
has 255 bits and Hamming weight 249. The emitted binary exponent chain
has 502 stages. Its bridge has 17,571 calls, with 8,452 square leaves and
9,119 multiply leaves, including repeated calls. Thus (10) gives

\[
G_{\rm phase}=16{,}904g_{\rm sq}+18{,}240g_{\rm mul}.
\tag{11}
\]

The product, exponent endpoint, midpoint checkpoints and native square
scratch give the complete readout bound

\[
Q_{\rm readout}\le
2s+(\lceil\log_2\ell\rceil+10)n+3.
\tag{12}
\]

This includes the existing 2n-bit Y,Z endpoint. For secp256k1, (12) is
5,379 qubits, below the point peak in (6). The complete arithmetic phase
oracle therefore has projected peak 12,290 under the stated macro
contract. Its full gate count adds (4) and (11).

The [arithmetic receipt](results/arithmetic_scaling.json) evaluates these
quantities with the source-derived kernel counts:

| Quantity at 256 bits | Native CCX gates |
|---|---:|
| Full point step | 146,954,940 |
| Final Y,Z step | 128,005,696 |
| Complete Euler product readout | 221,610,754,048 |
| Complete arithmetic phase oracle | 5,856,119,165,040 |

Combining (5) and (10), for s = O(n),

\[
Q_{\rm arithmetic}=O(n\log n),\qquad
G_{\rm arithmetic}=O(n^{2+\log_2 3}).
\tag{13}
\]

The retain-every-intermediate construction uses O(n^2) memory and O(n^3)
arithmetic work under the same schoolbook field substrate. Equation (13)
records how the recursive schedule changes both resources.

## 6. What the phase proof extends to large groups

For p congruent to 3 modulo 4 and an odd prime-order subgroup, let the
phase of infinity be +1 and let the phase of a finite point be the
Legendre character of its affine y coordinate. In homogeneous
coordinates, `chi(YZ) = chi(y)`, since YZ = y Z^2. This also establishes
invariance under projective rescaling.

Each finite point and its inverse contribute opposite signs. Infinity
leaves the subgroup mean equal to 1/q. Exact q-dimensional Fourier
sampling therefore recovers the ratio d with probability

\[
P_{\rm phase}=1-q^{-2}.
\tag{14}
\]

The canonical full-point oracle has success 1 - 1/q under the same
registered ratio decoder. Their difference is `1/q - 1/q^2`, which
shrinks as the subgroup grows. The phase construction's resource value
comes chiefly from its readout and cleanup contract at cryptographic
sizes. The algebra in (14) extends independently of the finite fixture
sizes, subject to the group and Fourier assumptions stated here.

The public predicate and public doubling chains require polynomial
classical preparation. They use the public point Q directly. The tests
keep secret scalars and enumerated group tables in the independent
verification layer.

## 7. Fourier implementation and priming interfaces

The finite certificate currently factors `F_q direct-sum I_padding`
through dense two-level operations. It proves an ancilla-free width
statement in its continuous gate model. Dense synthesis costs exponential
classical work in s and emits an exponential number of such operations.
The native arithmetic totals omit rotation synthesis and its precision.

Efficient arbitrary-order Fourier algorithms are established. For
example, Mosca and Zalka give an exact construction with efficiently
computed gate parameters in an ideal gate model; Hales and Hallgren
give efficient Fourier-sampling approximations between domains. A
concrete integration has to record its live workspace, synthesized gate
counts, error budget and registered decoder. The complete runtime remains
an interface quantity until those resources are supplied.

One useful interface is a bound epsilon on the final output distribution's
total-variation distance from the ideal sampler. It gives
`P_verified >= 1 - q^(-2) - epsilon`. Half-diamond-norm bounds for the
preparation and transform channels add under composition, so they provide
a conservative epsilon. A bound on logical-fault probability can be added
to the same failure budget by a union bound.

The arithmetic phase oracle also uses a different input/output contract
from a protocol supplied with a group-character state. For

\[
|\chi_\nu\rangle=q^{-1/2}\sum_u \omega^{\nu u}|uP\rangle,
\]

translation by bQ has eigenphase `omega^(-nu d b)`. A known nonzero nu
supports a one-register phase-estimation procedure once preparation and
maintenance of this state are charged. Its resource ledger includes
preparation, transmission or storage, and any consumption or restoration
of the state. The current two-register public-predicate circuit supplies
no direct multiplier for that protocol's post-key runtime.

For a reusable preparation of aggregate QPU cost C_pre, K attempted keys
per preparation, per-attempt online QPU cost C_on and stationary verified
success probability p_s, a renewal model gives the amortized cost

\[
C_{\rm key}=
\frac{C_{\rm pre}/K+C_{\rm on}+C_{\rm refill}}{p_s}
+C_{\rm maintenance}.
\tag{15}
\]

The refill term charges resources consumed each attempt. Maintenance here
is already expressed per successful key and must match the service's
metering rule. A preparation consumed by each run belongs in the
per-attempt term. This is the same attempts-per-setup convention used by
`resource_model.py`.

## 8. From circuit resources to seconds

Width constrains which hardware can execute a schedule. A runtime model
also needs operation dependencies and a fault-tolerant implementation.
For a declared machine, critical-path time L_crit, N_T magic states and
aggregate factory rate R_T impose

\[
t_{\rm run}\ge\max\{L_{\rm crit},N_T/R_T\}.
\tag{16}
\]

Communication and initialization impose additional bounds and scheduling
costs. Equality in (16) requires a compatible pipeline. Logical-depth
reduction, native CZ reduction and fault-tolerant Toffoli reduction each
have their own operation map.

For a fleet, aggregate active QPU seconds are

\[
C_{\rm on}=\sum_j t_j.
\tag{17}
\]

If M machines all execute for the same duration t, this is Mt. The wall
clock time is t. Different machine sizes, error-correction choices and
factory allocations give different capacities per QPU second.

To transfer a measured reduction r to an existing serial runtime, let f
be the affected fraction and h the added cost as a fraction of the old
runtime. Under a fixed bottleneck and unchanged success probability,

\[
\frac{t_H}{t_B}=(1-f)+fr+h.
\tag{18}
\]

A single small-instance ratio specifies r at that instance. Determining
f requires mapping the transformations to the target circuit. The
present compiler recurrence supports the arithmetic resource projection
in this note; a numerical Bitcoin-key runtime additionally requires
the inputs in (15)--(18).

## 9. Boundary compression and partitioning

The exact frontier in [TGB-03](../tensor_geometry/tg03_shor_bridge/PROOFS.md)
uses a quantum message of dimension k and Z actual classical outcomes.
For its registered mid-oracle relation experiment,

\[
S^*(q,k,Z)=\min(1,Zk/q),\qquad
P^*_{\rm ratio}=\frac{\min(q-1,Zk)}q.
\tag{19}
\]

With b quantum bits and at most c classical bits, k <= 2^b and Z <= 2^c.
For success at least 1 - epsilon, equation (19) requires

\[
b+c\ge\log_2((1-\epsilon)q).
\tag{20}
\]

For a subgroup with q close to 2^256, a 128-qubit boundary would therefore
need roughly 128 additional classical bits for high relation success in
this idealized frontier. Attaining the frontier permits group-character
basis transformations. Their preparation, gate count and workspace remain
part of an implementation. The classical transcript size alone supplies
no runtime bound.

A distinct condition applies to preserving the complete entangled source:
the same paper proves `F_e <= min(1,k/q,Zk^2/q^2)`. Thus increasing the
classical transcript can preserve the registered relation while the
source-fidelity bound remains `k/q`. The two quantities specify different
observable contracts.

For quasiprobability circuit cutting, write a channel decomposition as
`U = sum_i a_i F_i` and let Gamma = sum_i |a_i|. Estimating a bounded
observable by sampling this decomposition has variance overhead Gamma^2.
Independent decompositions multiply their coefficient norms. Required
shots scale as `O(Gamma^2 log(1/delta) / epsilon^2)` under a bounded-estimator
concentration bound, before charging each fragment's duration. Joint
decompositions can change Gamma and require their own calculation.

These observable estimates also need a reconstruction argument if the
application requires sampling a useful secret-key measurement outcome.
The fragment width, coefficient norm, retained transcript and reconstruction
cost must therefore accompany a proposed small-QPU partition.

## Primary references

- Cuccaro, Draper, Kutin, Moulton, *A new quantum ripple-carry addition
  circuit*: https://arxiv.org/abs/quant-ph/0410184
- Li, Tromp, Vitanyi, *Reversible simulation of irreversible computation*:
  https://arxiv.org/abs/quant-ph/9703009
- Renes, Costello, Batina, *Complete addition formulas for prime order
  elliptic curves*: https://eprint.iacr.org/2015/1060
- Chevignard, Fouque, Schrottenloher, low-space ECDLP arithmetic:
  https://eprint.iacr.org/2026/280
- Mosca, Zalka, *Exact quantum Fourier transforms and discrete logarithm
  algorithms*: https://arxiv.org/abs/quant-ph/0301093
- Hales, Hallgren, *Sampling Fourier Transforms on Different Domains*:
  https://arxiv.org/abs/quant-ph/9812060
- Gidney, Ekera, *How to factor 2048 bit RSA integers in 8 hours using 20
  million noisy qubits*: https://arxiv.org/abs/1905.09749
- Piveteau, Schmitt, Sutter, *Circuit cutting with classical side
  information*: https://arxiv.org/abs/2503.22384
- Schmitt, Piveteau, Sutter, *Cutting circuits with multiple two-qubit
  unitaries*: https://arxiv.org/abs/2312.11638

The Gidney--Ekera reference gives a worked fault-tolerant cost-accounting
example. Its integer-factoring circuit and concrete hardware estimate
have their own parameters.
