# ARITH-TENSOR-01 · What limits coherent memory?

**The dimension available to the transmitted quantum state matters.**
The arithmetic Hamiltonian has a unique vacuum and infinitely many
orthogonal states in every window $[0,E]$ with $E>0$. A hard energy
budget on that operator therefore leaves the transmitted dimension
unbounded. Adding positive cost per particle restores finite windows
in finitely many modes. Infinitely many equal-cost modes defeat that
repair.

[The theorem](THEOREM.md) proves a stronger statement for approximate
interfaces. Insert local spectral projections in an unnormalized
comparison network. The squared distance of its final trajectory from
the original is bounded by the sum $Q$ of leakage probabilities along
the **original** run. For any selected valid mass $P$, the joint
target overlap satisfies

$$
 f_S\le\sum_{i\in S}p_i L(k_i)+\sqrt{P Q}.
$$

Here $k_i$ multiplies initial Schmidt rank, admitted crossing dimensions
and other operator Schmidt factors. $L$ sums the largest squared target
Schmidt coefficients. Theorem 3 gives the tighter angular form and
inverse. This handles adaptive measurements without assigning the
comparison experiment the original branch probabilities. Conditioning
can magnify an error by a factor depending on $1/P$.

[Formal scope and source audit](ASSUMPTIONS.md) ·
[Derivations](GEOMETRY.md) · [Machine-readable results](RECEIPT.json)
· [Reproduction](README.md)

## 1. Filtering and occupation

With total occupation at most 24, the exact survivor dimensions are

| Prime-power limit | Period | 1 mode | 2 modes | 3 modes | 8 modes |
|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 25 | 325 | 2,925 | 10,518,300 |
| 2 | 2 | 13 | 169 | 1,547 | 5,998,876 |
| 3 | 6 | 5 | 65 | 635 | 3,162,380 |
| 4 | 12 | 3 | 39 | 417 | 2,679,964 |
| 5 | 60 | 1 | 1 | 1 | 1 |

The six original million-cutoff survivor counts replay exactly.
The weighted Hamiltonian search gives 25 successive records through
one million. Its minimum is $19/128$ at $907200$. This finite
search illustrates a general infinite-window proof, independent of
these particular weights. The conditional receipt also exhibits a
case with success $1/1000$ and **zero** probability of surviving a
subsequent hard truncation.

For a uniform five-bit word the three coherent filters retain
$0,12,24$, each succeeding with probability $3/32$. The local
success-path budget and the split-register implementation give

| Method | Peak meter bits | Controls | Fourier transforms | Read / reset bits | Local depth | Split depth | Split qubits sent | Split mean sent |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Modulo 12 | 4 | 5 | 0 | 4 / 4 | 7 | 9 | 8 | 8 |
| Phase modulo 12 | 4 | 5 | 2 | 4 / 4 | 9 | 11 | 8 | 8 |
| Modulo 4 then 3 | 2 | 7 | 0 | 4 / 4 | 11 | 13 | 4 | 1 |

The first streaming check aborts on 24 words and uses only the two
local bits. Of the remaining eight, five fail the second check.
Split mean depth is $25/4$ with $5/4$ mean classical flag bits,
versus one flag bit for either direct method. Local communication
is zero. These are logical macro costs. Matrix tests check all
residue columns and every accepted-state matrix entry for a complex
input. A leaked copy of the accepted word preserves both populations
but changes the $(0,12)$ entry from $-i/2$ to zero.

## 2. Trusted terminal experiment

The explicit two-stage protocol retains the full reference marginal
after averaging the successful and two failed histories. It sends
one qubit on success or a classical replacement bit in the separable
control. Mean qubits equal the success probability in the coherent
case. Both versions send one classical status bit on every run.

| Target and channel | Success | Fidelity given success | Joint overlap | Joint TV |
|---|---:|---:|---:|---:|
| Flat, coherent | 1/2 | 1/2 | 1/4 | 5/8 |
| Flat, classical | 1/2 | 1/4 | 1/8 | 11/16 |
| Nonflat, coherent | 3/4 | 3/4 | 9/16 | 11/32 |
| Nonflat, classical | 3/4 | 5/12 | 5/16 | 15/32 |

The two ideal trusted settings have gap $1/2$. In the coherent cases
the conditional fidelity attains the rank-two limit. The status flag
is essential to the joint law. A separate test of two noncommuting
truncations with an intermediate instrument gives squared residual
$29593/105625$ below the leakage sum $25/169+22393/105625$.

For a two-wire physical link with one level excluded, the flat example
at joint TV $1/40$ raises the minimum mean uses from $14/15$ to $9/5$.
With three ticks of flight per use this forces $54/5$ mean flight
qubit-ticks. Removing the timing assumption removes that conclusion.
Under the inherited order-17 finite row witness a single period-six
port capped at 90 falls short at TV $1/1000$. At least $81/625$ of
runs must admit rank 17 or larger if that port is the only source
of crossing credit. These conclusions depend on the physical interface.

## 3. Bosonic counts

**TOY_ONLY.** The [source audit](ASSUMPTIONS.md#null-cone) establishes
the correspondence at the level of a conditional upper bound.
The independent model has $G(E)\sim E^3/6$. The computed
$\log d(E)/E^{3/4}$ approaches the predicted $1.789815627\ldots$.

| Budget | Modes | $\log_2 d$ in bits | Local exponent | $\ln d/E^{3/4}$ |
|---:|---:|---:|---:|---:|
| 16 | 671 | 17.140 | 0.87971 | 1.48506 |
| 64 | 43,699 | 53.471 | 0.80577 | 1.63799 |
| 256 | 2,798,073 | 157.720 | 0.77405 | 1.70818 |
| 1,024 | 178,954,337 | 454.558 | 0.76101 | 1.74056 |
| 4,096 | 11,453,231,109 | 1,297.702 | 0.75567 | 1.75683 |

Local exponent means $\log_2(\ln d(E)/\ln d(E/2))$. The recurrence
and independent shell convolution agree at every cost through 512
for the baseline and 128 for each variant. At budget 16 the ceiling,
exact rational and floor counts are 144,421, 156,163 and 290,928.
Doubling polarization gives 2,485,637 with ceiling costs. Dropping
the first radial label gives 39,505. Starting at angular label two
gives 5,926, or 24,071 with two polarizations. At budget 1,024 the
control spectra $G(n)=n^p$ for $p=1,2,4$ give slopes 0.53500,
0.69016 and 0.81676 toward $1/2,2/3,4/5$. A free oscillator at
budget zero and increasingly many unit-cost modes at budget one
both grow as cutoff plus one in their respective controls.

## 4. Quotient tensors

All 14,400 ordered products in the binary icosahedral model close
exactly. Character arithmetic agrees with the rational Hilbert
series for 1,025 degrees. The finite-degree certificate in Geometry 4
extends this equality to the whole series. Scalar multiplicities
multiply the following dimensions by $n+1$.

| Group | Order | Degree 4 | 6 | 12 | 20 | 30 | 60 | 120 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Trivial | 1 | 5 | 7 | 13 | 21 | 31 | 61 | 121 |
| Cyclic | 4 | 3 | 3 | 7 | 11 | 15 | 31 | 61 |
| Binary dihedral | 8 | 2 | 1 | 4 | 6 | 7 | 16 | 31 |
| Binary tetrahedral | 24 | 0 | 1 | 2 | 2 | 3 | 6 | 11 |
| Binary icosahedral | 120 | 0 | 0 | 1 | 1 | 1 | 2 | 3 |

For simultaneous left-invariant matrices, one group convolution uses
14,400 multiplications against 1,728,000 for a naive dense product.
The exact integer results agree entrywise. In the [one-thread sample](TIMING.json)
median microseconds were 16.285 for reduced input/output, 37.690
including conversions, 135.705 for dense multiplication, and 280.595
for dense multiplication plus projection. All outputs agreed exactly
on these bounded integer-valued float64 inputs. Table construction
took 153.843 ms. Ignoring any other setup, amortization against the
dense baseline therefore begins around 1,570 repeated products at
these medians. A one-off conversion loses. The measurement covers
the regular action with promised invariance. A speedup for general
harmonic products remains untested.

The same classical null-field construction works on every finite left
quotient with arbitrary amplitude at fixed radius. A positive sum of
centered divisor characters has explicit off-axis zeros. Neither a
unique physical quotient nor RH follows from the finite identities.

## 5. Verification record

The campaign started at 11:59:47 UTC on 2026-12-13. Development,
source audit, numerical checks and the initial proof replay took
approximately 27 minutes before final packaging and remote checks.
The starting commit was `9196566355594c73ada6beda70632060e0614f85`.
All four original hashes and the supplied PDF hash matched. Preflight
CI had passed. The pinned parent archive replay passed TGB-11 through
TGB-15, including the 17 terminal tests. This used the available
NumPy 2.5.4. The parent pins 2.3.5. No parent files
changed. The new deterministic Python checks use only the standard
library. The new suite passes 31 tests including the original eight.

Lean 4.35.0 checked 17 declarations with only `propext`,
`Classical.choice` and `Quot.sound` in the union of dependencies.
Compilation used one worker with `-M 2400`. A measured warm proof run
took 13.86 seconds wall, 13.45 CPU seconds and 1,328 MiB sampled peak
working set. A baseline spectrum run through 4,096 took 3.12 seconds
wall, 2.92 CPU seconds and 18.6 MiB sampled peak. The initial bundle
build and tests took 6.09 seconds wall and 5.69 CPU seconds with a
25.3 MiB sampled peak. These measurements cover individual local processes.
Local numerical work ran serially, with one math thread. The timing
sample used NumPy 2.5.4 and threadpoolctl 3.8.0 on Windows x86-64
with CPython 3.12.10. No training workloads were changed, no GPU
or QPU was used and no Colab credits were spent. The material left
open is classified in the [ledger](ASSUMPTIONS.md).
