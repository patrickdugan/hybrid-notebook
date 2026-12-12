# HYBRID-SCALING-01: mathematical extrapolation with charged arithmetic

Date: 11 December 2026. QPU seconds consumed: **0**.

The current Hybrid Notebook arithmetic compiler scales to a source-derived
ledger of **12,290 logical qubits** and **5.856 trillion Toffolis** at the
secp256k1 field size. The calculation follows the emitted arithmetic and its
checkpoint schedule through full cleanup. Its space grows as O(n log n),
while arithmetic work grows as O(n^3.584963).

The source audit also changes the interpretation of the earlier cost range.
Google's 21-second calculation uses a 1,457-logical-qubit arithmetic design.
Luo's September circuit reports 835 qubits and spends considerably more
gates per point addition. Carrying that arithmetic into the same one-window
online model gives about **1,059 seconds elapsed**. An assumed transfer of
the toy reduction to point-addition cost brings this to **305 seconds**.
Those composed scenarios require a combined implementation.

## 1. What this run established

The new sweep emits and counts native X/CX/CCX arithmetic at eleven widths:
2, 3, 4, 5, 8, 12, 16, 24, 32, 48 and 64 bits. Exact bit-sliced execution
checks arbitrary XOR targets, unchanged inputs and zero scratch at return.
Small canonical domains are exhausted; larger widths use deterministic
samples and boundary values. The arithmetic moduli are 2^n - 1. Primality
has no role in these addition and multiplication checks.

There are **44 resource comparisons**, **1,354 basis cases** and **12
point/readout macro comparisons**. The latter compare the analytical
substitution to the original emitted macros on the four toy curves.
Fifteen gym unit tests pass. Another 67 upstream tests exercise the
arithmetic, projective phases, checkpoint scheduling and finite Fourier
recovery contracts. Logs and deterministic JSON receipts are in `results/`.

The public macro calls determine the large rows. A counting backend replaces
each materialized field-gate list with a formula derived from the original
source loops, while retaining the original allocation behavior. This lets
the CPU account for a large reversible circuit without holding a quantum
state vector. The 256-bit row records arithmetic resources; a large-key
recovery experiment remains unexecuted.

## 2. An exact arithmetic recurrence

The existing schoolbook multiplier, including restoring reduction and
reverse cleanup, has

\[
G_{\rm mul}(n)=G_{\rm square}(n)=96n^2+56n
\]

native CCX gates. Its multiplication scratch uses 5n+3 qubits. Squaring
uses 6n+3 scratch qubits because it also materializes a copy of its input.
Their complete standalone oracle widths both equal 8n+3 after charging
inputs and the XOR target. [Compiler](../tensor_geometry/tg04_qpeak/arithmetic.py)
and [new recurrence checks](arithmetic_scaling.py).

| Modular bits | Native multiplier CCX | All-gate dependency depth | Complete oracle qubits |
|---:|---:|---:|---:|
| 8 | 6,592 | 8,375 | 67 |
| 16 | 25,472 | 32,103 | 131 |
| 32 | 100,096 | 125,639 | 259 |
| 64 | 396,800 | 497,031 | 515 |

The recorded CCX dependency depth counts one per CCX and propagates X/CX
dependencies at zero weight. In these multiplier rows it equals the CCX
count, exposing the sequential non-Clifford path of this implementation.
Hardware routing, measurement latency and magic-state factories require
their own schedule.

The checkpoint algorithm evaluates a path of L arithmetic stages through
the recurrence

\[
B(1)=1,\qquad B(L)=2B(\lfloor L/2\rfloor)+B(\lceil L/2\rceil).
\]

When L=2^k, B(L)=3^k. The full phase oracle reverses this path after applying
its phase, giving 2B(L) point calls. For 256-bit scalars, L=512 and each
direction has 19,683 checkpoint toggles. Recomputing intermediates is the
source of the extra gate exponent.

For this schedule, field width n and scalar width s give the point peak

\[
Q_{\rm point}=2s+
\left(3\lceil\log_2(2s)\rceil+19\right)n+2.
\]

The live scalar inputs contribute 2s. Each full checkpoint occupies 3n
qubits; the terminal phase checkpoint keeps Y,Z in 2n qubits. Every
controlled point macro charges another 17n+2 temporary qubits. The
[proof note](SCALING_PROOFS.md) identifies the allocation that attains
this maximum and accounts for cleanup.

For s=n at power-of-two widths:

| Field and scalar bits | Projected point peak | Complete point toggles |
|---:|---:|---:|
| 8 | 266 | 162 |
| 16 | 578 | 486 |
| 32 | 1,250 | 1,458 |
| 64 | 2,690 | 4,374 |
| 128 | 5,762 | 13,122 |
| 256 | **12,290** | **39,366** |

These rows come from the current recurrence and allocator. They describe
the polynomial fallback, whose classical schedule generation also scales
polynomially. The finite optimal scheduler searches 2^(2s) configurations,
so its exhaustive search remains confined to the small comparisons.

## 3. Concrete secp256k1 arithmetic ledger

The public curve parameters determine the macro and Euler-readout costs.
The count treats public nonidentity point selection uniformly; its values
affect Clifford loads while leaving the fixed-curve CCX allocation intact.

| Component | Calls | CCX gates per call or subtotal |
|---|---:|---:|
| Initial public point selection | 1,024 | 0 CCX |
| Full projective point step | 38,340 | 146,954,940 each |
| Final Y,Z step | 2 | 128,005,696 each |
| Complete Euler phase readout | 1 | 221,610,754,048 subtotal |
| Complete arithmetic phase oracle | | **5,856,119,165,040** |

Readout uses a public exponent with 502 square/multiply stages. Its
recursive bridge has 17,571 weighted calls. The readout workspace fits
below the point peak, leaving the whole arithmetic peak at 12,290.
The receipt leaves whole-oracle dependency depth unset.

A direct 15-microsecond-per-Toffoli serial conversion of this particular
oracle would be 87.84 million seconds, about 2.78 years, before its Fourier
and fault-tolerance costs. This is a cost proxy for the present compiler.
Established arithmetic designs use different circuits and have their own
resource ledgers. The result locates the current implementation's expense
in recomputation and its field substrate.

Even one full middle point step in this substrate requires
2s+23n+2=6,402 live qubits at n=s=256. A scheduler optimization alone keeps
that macro requirement. Reaching an 835-qubit implementation requires a
different arithmetic representation and allocation contract.

## 4. Audit of the earlier extrapolation

The original four finite fixtures use field widths 3, 3, 4 and 5, with
scalar widths 4, 4, 5 and 5. Their exact original peak values are
219, 207, 314 and 389. The corresponding optimized compressed-point peaks
are 101, 101, 133 and 163, with phase peaks of 94, 94, 128 and 157.
Thus the phase readout accounts for **7, 7, 5 and 6 qubits** in the matched
optimized comparison. Scratch reuse and scheduling account for the
remaining change from the initial compiler. [Pinned source results](https://github.com/patrickdugan/hybrid-notebook/blob/ec2013c1d8e8026cc686412d3e676856b0e8e820/research/tensor_geometry/tg04_qpeak/RESULTS.md).

The earlier straight-line fit evaluates to 8,121.45 at 256 bits. A fitted
n log n family also follows the small data closely and gives 19,065.55.
Neither fit selects an asymptotic exponent. The constructive recurrence
provides a specific 12,290-qubit calculation for the implemented fallback.
At subgroup order 17, the initial compressed-point compiler uses 990,330
CCX gates and the optimized 128-qubit phase compiler uses 2,242,840.
That recorded result already exposes the memory/work tradeoff.

The earlier depth ratio, 348/1223=0.284546..., belongs to the N=7 toy
order-finding circuit with a generic dense-unitary synthesis baseline.
The archived N=15 CPU comparison has a different ratio, 197/2735, and a
different counting-register width. These controls establish finite
structural rewrites under their own contracts. An ECDLP point-addition
speedup awaits a matched compiled comparison.

## 5. Version-pinned paper inputs

[Google, 8 December v1](https://arxiv.org/html/2612.13694v1) uses a
1,457-logical-qubit architecture with a 1.20-million-Toffoli point addition.
Its 16-bit window adds three lookups, and the model assigns 15 microseconds
to each Toffoli. Fleets of 13 or 37 primed machines each execute one online
window per key. Section I.2 and Table 2 specify these inputs.

[Luo et al., 5 September v3](https://arxiv.org/html/2607.13816v3) gives
3n+6 floor(log2 n)+19 point-addition qubits, or 835 at n=256.
Table 6 reports 70.29 million Toffolis per point addition, while equation 8
charges five lookups and 28 windows for a full circuit. This revision uses
the leading coefficient 1056 in its n^3/log2 n bound. The 919 coefficient
belongs to July v1. Concrete counts and leading asymptotic terms have
separate roles in this calculation.

## 6. Conditional QPU seconds

Write A for point-addition Toffolis, k for lookup multiplicity and w=16.
If fraction f of the point-addition cost receives an assumed factor r,
the reaction-limited time model is

\[
t_{\rm online}=\tau\left(A[(1-f)+fr]+k2^{16}\right),
\qquad \tau=15\ \mu{\rm s}.
\]

For F homogeneous machines operating simultaneously, online active
device time is F*t_online. Both fleet sizes below retain Google's
window and recovery assumptions. The Luo rows additionally assume that
its arithmetic can be integrated with that protocol. A combined peak
allocation for that construction remains uncompiled.

| Arithmetic and assumption | Online elapsed seconds | Aggregate QPU-s, 13 machines | Aggregate QPU-s, 37 machines |
|---|---:|---:|---:|
| Google/Häner paper arithmetic | 20.95 | 272.34 | 775.12 |
| Google/Häner, toy ratio on PA core | 8.07 | 104.92 | 298.63 |
| Google/Häner, toy ratio on all window cost | 5.96 | 77.49 | 220.56 |
| Luo v3 arithmetic, composed protocol assumed | 1,059.27 | 13,770.45 | 39,192.81 |
| Luo v3, toy ratio on PA core | 304.93 | 3,964.04 | 11,282.28 |
| Luo v3, toy ratio on all window cost | 301.41 | 3,918.33 | 11,152.17 |

Every toy-ratio row uses r=348/1223 as a declared scenario input. Its
transfer to Toffoli cost remains unvalidated. Preserving lookup cost
makes the assumed coverage visible. The earlier 78–221 figure corresponds
to the Google all-window scenario after rounding. Under the user's
835-qubit arithmetic premise, the corresponding conditional scale is
about **five minutes elapsed and 3,900–11,300 aggregate QPU seconds**.

The source gate inputs are rounded. Decimal places in machine receipts
serve deterministic arithmetic replay and carry no additional source
precision. These seconds refer to a fault-tolerant hardware model;
present IBM Fez billing has a different circuit and execution contract.

![Conditional online costs](figures/conditional_online_cost.png)

## 7. Setup, hardware throughput and the missing interfaces

The model also records setup arithmetic. Cloned priming counts 17 WPAs
and 11 bare PAs, followed by 13 online WPAs. With Google's arithmetic this
is about 826.47 Toffoli-equivalent device-work seconds for the first target.
Independent priming counts 592 pre-key WPAs and 37 online WPAs. Initial
state preparation, the first lookup-only window, quantum-link operations,
partner-machine memory occupancy and idle maintenance need additional
accounting. A padding window is charged as a full WPA following Google's
convention. Source sections III and IV define this roster.

For K attempted targets per setup and long-run success probability p_s,
the stationary renewal model gives

\[
C_{\rm success}
=\frac{C_{\rm setup}/K+C_{\rm online}}{p_s}.
\]

The `resource_model.py` implementation makes that assumption explicit.
Its throughput check records the necessary time bound

\[
t\ge\max\left(D_{\rm CCX}\tau_{\rm reaction},
N_{\rm CCX}/R_{\rm factory}\right)+t_{\rm additional\ serial}.
\]

A schedule must support the overlap to attain the maximum. Logical error
budgets and routing determine further requirements. The 15-microsecond
scenario accepts Google's hardware regime as an input.

For the Hybrid Notebook phase construction, the next integration gate is
an efficient Fourier/readout implementation with charged rotation precision
and a proof that its phase interface supports the chosen reusable priming
protocol. The current terminal predicate computes a global function of both
scalar registers. Google's reusable eigenstate update has its own coherent
continuation contract. Combining them requires an explicit circuit and
recovery analysis.

The next useful compiler experiment is a matched windowed point-addition
comparison with complete scratch allocation, Toffoli count and dependency
depth. Its reference should use the same output contract and success target.
That experiment supplies the measured factor r and covered fraction f
needed by this cost model.

## Reproduction and provenance

The study is based on upstream commit
`ec2013c1d8e8026cc686412d3e676856b0e8e820`. All new source, reports,
figures, deterministic results and the archive are in this directory.
The [README](README.md) contains replay commands. The
[source ledger](sources.json) fixes external versions, while
[validation.json](results/validation.json) hashes the local dependencies.
The archive's manifest checks each payload against the committed tree.
