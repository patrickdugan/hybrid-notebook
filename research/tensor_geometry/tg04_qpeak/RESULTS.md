# TGB-04: measured peak qubits through complete arithmetic cleanup

The compiler reaches 94, 94, 128 and 157 peak logical qubits on the four
public toy elliptic-curve fixtures. These are allocator-verified peaks of
complete native arithmetic oracles, including temporary field registers and
reverse cleanup. The phase oracle preserves the ideal Fourier information
needed for verified key recovery.

All 66 nonzero keys on the four curves were checked. The native gate replay
covers 264 optimized oracles and 202,752 padded binary scalar-input cases.
Four polynomial-schedule fallbacks and four original-compiler baselines
also pass their native replay. QPU seconds: zero.

## Peak and gate results

The displayed public key is Q=3P. Initial and optimized point-output
baselines both emit an injective n+1-bit compressed point. This charges an
economical point representation. The affine-pair variant is included in the
receipts as an additional comparator.

| Field p | Subgroup q | Field / scalar bits | Initial compiler, compressed point | Optimized compressed point | Optimized phase | Phase CCX gates | Ideal phase recovery |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 7 | 11 | 3 / 4 | 219 | 101 | **94** | 1,100,128 | 120/121 = 99.1736% |
| 7 | 13 | 3 / 4 | 207 | 101 | **94** | 1,016,608 | 168/169 = 99.4083% |
| 11 | 17 | 4 / 5 | 314 | 133 | **128** | 2,242,840 | 288/289 = 99.6540% |
| 31 | 29 | 5 / 5 | 389 | 163 | **157** | 3,114,512 | 840/841 = 99.8811% |

The 128-qubit row concerns a four-bit field and a subgroup of order 17.
These finite circuits use ideal all-to-all logical gates. Their native
arithmetic counts remain far above a practical noisy-device demonstration.
Hardware routing, error correction and physical execution are outside this
CPU experiment.

The phase circuit saves 7, 7, 5 and 6 qubits against the corresponding
optimized compressed-point circuit. The larger reduction against the initial
compiler also includes scratch reuse and checkpoint scheduling. The initial
reference stores every field intermediate and point checkpoint until cleanup.
Its source is the initial compiler implemented in this study.

![Measured peak and gate frontier](figures/qpeak_frontier.png)

## Where the memory changes

The field layer emits only X, CX and CCX. Every oracle preserves its inputs,
XORs its result into an arbitrary target, and restores its arithmetic scratch.
Schoolbook multiplication, restoring modular reduction and carry handling
are fully counted.

The point layer implements the reversible projective schedule in Algorithm 1
of Chevignard, Fouque and Schrottenloher. It uses eight named field temporaries.
Our concrete lower-level multiply-add needs 6n+3 scratch bits for n>=3.
The controlled public point borrows the existing scalar control as the low
bit of its Z coordinate. The resulting step uses 17n+2 extra qubits beyond
its source, target and scalar wire. All borrowed bits are restored.

The first point is prepared directly by X/CX from the first scalar bit,
eliminating a permanently stored identity point. Intermediate point
checkpoints are recomputed when that costs less memory than retaining them.
The optimizer includes the precise scratch of every compute and erase call.

At the last step, the phase only uses Y,Z. The compiler omits the X3 output
updates and allocates a 2n-bit endpoint. For the order-11 fixture this lowers
the phase peak from 97 to 94. The order-17 peak stays at 128 because an earlier
addition sets its maximum. Both outcomes are checked by an independent
weighted path search and native execution.

The compressed point readout retains n+1 output bits while earlier arithmetic
is reversed. The phase readout leaves no output register to carry through that
cleanup. This is an actual peak difference in the complete schedule.

## Memory and Toffoli tradeoff

For the order-17 phase oracle, the exact frontier within the declared
point-macro graph is:

| Peak logical qubits | Arithmetic CCX gates |
|---:|---:|
| 128 | 2,242,840 |
| 136 | 2,082,800 |
| 148 | 1,922,760 |
| 160 | 1,762,720 |
| 172 | 1,602,680 |
| 184 | 1,442,640 |

The objective first minimizes peak live qubits, then minimizes Toffolis at
that capacity. Forward and cleanup paths can differ because retained output
bits reduce the latter's available workspace. Clifford counts are also
recorded. This is an exact finite optimum for the specified macros and
allowed graph; alternate arithmetic representations can change the frontier.

The original order-17 compressed-point baseline uses 990,330 CCX gates at
314 qubits. The lower-memory phase circuit uses more arithmetic work. The
receipts retain both quantities for every comparator.

## Public phase and negative controls

For homogeneous projective coordinates y=Y/Z,

\[
\chi(YZ)=\chi(y),
\]

where chi is the Legendre character and the phase at infinity is +1.
Projective rescaling multiplies YZ by a square, leaving the phase unchanged.
On the declared p=3 mod4 fields, negation flips the sign of each nonidentity
point. Its ideal prime-order Fourier recovery is exactly 1-1/q^2.

The product readout computes Euler(YZ), applies a Z to its sign bit, and
clears the exponentiation and product. Euler outputs are 0,1,p-1, so the
highest output bit identifies the negative character. The split readout
evaluates Y and Z separately. It includes a coherent infinity correction.
Omitting that correction gives a wrong phase on valid infinity gauges.

Returning raw projective triples also gives a useful failure control. For
Q=3P on the first three curves, ideal recovery is approximately 32.31%,
32.81% and 24.39%. Canonical point output gives 90.91%, 92.31% and 94.12%.
Raw scale can carry information about the scalar evaluation path. The
compressed comparator canonicalizes x and supplies a gauge-invariant sign.

Splitting the Legendre computation saves local readout storage on these
examples. Their global peak is set by point arithmetic, so product and split
phase variants have the same minimum whole-oracle width. Their gate counts
differ and remain in the frontier data.

## Scaling and the limits of the implementation

The finite optimizer searches 2^(2 n_s) checkpoint configurations. A separate
emitted Bennett schedule uses public midpoint recursion, with polynomial
classical work and no state-space search. Its phase peaks are 94, 94, 136 and
167 on the four representative fixtures. All four complete native fallbacks
are replayed and preserve the same Fourier recovery.

Checkpointed Euler exponentiation is also implemented. A public exponent
produces O(n) square/multiply stages. The recursive clean bridge retains
O(log n) field checkpoints and makes at most 3^ceil(log2 L) field calls for
a chain of length L. Together with the point schedule, this gives an
implemented O(n log n)-space arithmetic phase oracle for n_s=O(n), with
polynomial public preparation and polynomial gate count. Modern O(n) ECDLP
designs remain a separate benchmark.

The finite Fourier width certificate factors F_q direct-sum I_padding and
uniform state preparation into two-level operations on the existing scalar
wires. Ancilla-free U(2)+CX decomposition gives zero additional Fourier
workspace. Each reported arithmetic peak exceeds the live input/output
width during those stages, so it also bounds the finite complete circuit
in that continuous-gate model.

Dense Fourier synthesis is exponential in n_s. Native rotation synthesis,
precision costs and an efficient large-n Fourier implementation are outside
the emitted arithmetic gate counts. The study establishes finite peak
reductions in this compiler and a polynomial arithmetic construction. A new
cryptographic-size resource record is outside its claims.

## Validation and sources

Every native replay preserves the scalar inputs, checks the oracle value or
phase against independent affine group arithmetic, and verifies that every
released wire is zero. The resulting phase/output labels feed the Fourier
sampler and a public-point-verified ratio decoder.

The CPU packs computational-basis cases into bit slices and applies each
emitted gate to every column. Clean reversible arithmetic and the recorded
phase establish the oracle's action on supported superpositions by linearity.
The small Fourier transforms are evaluated explicitly afterward. This method
exploits the declared oracle structure and the finite fixture input domains.

The separate phase study checks 216,460 cases across the original three
curves, including all RCB point pairs and projective gauges. The arithmetic
suite checks 2,142 native basis cases; specialized DAG lowering adds 28,812
cases in its unit tests. Checkpointed readout checks 2,368 native phase/gauge
cases. [results/verification.json](results/verification.json) records final
test and archive status.

The authors corrected the CFS paper's P-256 abstract figures to **1,193
logical qubits**, 22 runs and **2^38.98 Toffolis per run**. The 1,098 figure
in TGB-03 came from the publisher's uncorrected abstract, whose P-224 and
P-256 values had been swapped. The correction is explicit in the author
record: https://eprint.iacr.org/2026/280 .

The September 2026 Jo-Lee preprint claims 5n/2+o(n) logical qubits and
near-quadratic Toffoli complexity. It is recorded as an unreplicated
comparison target, with no concrete 256-bit number inferred here:
https://eprint.iacr.org/2026/2014 .

Complete proof assumptions and primary references are in
[SCHEDULING_PROOFS.md](SCHEDULING_PROOFS.md) and
[RESOURCE_DESIGN.md](RESOURCE_DESIGN.md).
