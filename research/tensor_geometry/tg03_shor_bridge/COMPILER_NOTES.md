# Exact public toy phase-oracle compilation

The compiler builds an explicit diagonal oracle from public elliptic-curve
data. For a subgroup of prime order `q`, let `n=ceil(log2 q)` and encode
the scalar inputs `a,b` in two binary registers of `n` qubits each. The low
`n` bits hold `a`; the high `n` bits hold `b`.

For valid scalar inputs, the Boolean phase function is

\[
f(a,b)=\operatorname{compressed\_point\_label}(aP+bQ)\bmod2.
\]

The public point label is zero for the identity and `1+2x+(y mod2)` for an
affine point. Inputs with `a>=q` or `b>=q` receive `f=0`, which gives phase
`+1`. The compiler receives public `P,Q,q` and curve parameters. The scalar
`d=2` is used solely to generate each test fixture's public point `Q=dP`.

## Boolean construction

The full binary truth table contains `2^(2n)=4^n` entries. An exact Mobius
transform over `GF(2)` produces the algebraic normal form

\[
f(z)=\bigoplus_{S\subseteq\{0,\ldots,2n-1\}}
\alpha_S\prod_{j\in S}z_j.
\]

For each nonzero coefficient, apply a phase gate that multiplies a basis
state by `-1` when all bits in `S` equal one. A degree-one term is a Z gate.
Degree two gives CZ. Higher degrees specify a controlled phase on that many
input qubits, and a degree-zero term specifies an overall phase. Their
product implements `|a,b> -> (-1)^f(a,b)|a,b>` exactly.

This abstract oracle uses `2n` live input qubits and zero extra output
ancillas. Arbitrary-degree controlled phase operations are the primitive
gate family in this receipt. Their native decomposition, state preparation
and the final Fourier transforms require separate synthesis and accounting.

## Executed finite cases

| Subgroup order | Input qubits | Binary truth entries | ANF phase terms | Largest gate degree | Exact ratio recovery after ideal Z_q Fourier transforms |
|---:|---:|---:|---:|---:|---:|
| 7 | 6 | 64 | 16 | 6 | 48/49 |
| 11 | 8 | 256 | 124 | 8 | 120/121 |
| 19 | 10 | 1,024 | 482 | 10 | 360/361 |

The explicit point labels in these examples require respectively 4, 4 and
5 output bits in a value-output truth-table oracle. A dense subgroup-index
encoding uses `n` bits after enumerating its public basis. Both comparator
encodings are recorded in the receipt so their conventions remain visible.

The fixed point-label parity has fiber sizes differing by one on an odd-order
subgroup. Every nonidentity point pairs with its inverse, and their nonzero
opposite y coordinates have opposite parity. Thus its mean sign has magnitude
`1/q`. For the ideal `Z_q` Fourier experiment, the trivial-outcome probability
is `1/q^2`, giving the displayed recovery probability `1-1/q^2`. Recovery uses
the public-point check implemented by `elliptic_cpu.scores`.

## Verification and cost

The study performs 1,359 recorded checks. Every binary input is verified by
independent point arithmetic and an independent ANF evaluator, including all
padding cases. The phase sequence also acts on an explicit state vector,
which is compared with the direct group-defined phase state. Its ideal
Fourier distribution agrees with the separate elliptic oracle simulator.
The six unit tests include a known nonlinear Boolean function, an all-basis
phase check, public-key sensitivity, and padding identity behavior.

Classical preparation is charged separately for each public key. It enumerates
all `q` subgroup elements, a `q^2` public point table, and the complete binary
truth table. The enumerated list `[a]P` contains `Q` at index `d`; scanning
that list exposes the discrete logarithm. This setup itself supplies classical
key recovery using `O(q)` group additions, which costs less than constructing
the full two-input table. The compiler therefore serves as a control whose
preprocessing already exposes a classical solution.

The Mobius transform uses `O(n 4^n)` bit operations, and the
number of phase terms can reach `4^n`. This compiler is an exact finite
demonstration with exponential classical preparation. A polynomial-cost
construction for cryptographic inputs requires a different synthesis method.
The receipt leaves native gate counts unresolved and keeps semiclassical
input recycling outside the compiled oracle.

Files: [phase_compiler.py](phase_compiler.py) and
[test_phase_compiler.py](test_phase_compiler.py). `run_study()` returns the
deterministic receipt, including every monomial, the degree histogram and a
SHA-256 digest of the Boolean truth table. QPU usage is zero seconds.
