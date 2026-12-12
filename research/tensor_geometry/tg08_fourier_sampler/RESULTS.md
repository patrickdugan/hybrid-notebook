# The full order-17 sampler fits in 120 logical wires

At $\epsilon=10^{-3}$ the preparation peaks at 17 wires, arithmetic
at 120 and terminal measurement at 26. **The complete logical peak is
120.** The compiled recovery lower bound is 0.9957100125, compared with
ideal $288/289\approx0.9965397924$. The CPU calculation for $Q=3P$ gives
0.99606135334 including bounded aborts. Tighter error targets use more
trials on the same registers. See the [proof](THEOREM.md) and
[exact resource fractions](results/resources.json).

## Cost of completing the circuit

The display case uses $y^2=x^3+2x+4$ over $\mathbb F_{11}$,
$P=(0,2)$ and $Q=(8,9)$. Each row uses the same sequential preparation
and adaptive terminal measurement. The arithmetic peak includes all ten
scalar wires and the entire cleanup. The counts below describe the longest
successful transcript in the declared block schedule.

| Arithmetic path | Peak | Arithmetic CCX | Whole unitary gates | T and T† | Whole depth | T-depth |
|---|---:|---:|---:|---:|---:|---:|
| TGB-07 mixed | 120 | 1,354,760 | 22,227,725 | 10,000,808 | 13,814,764 | 5,099,194 |
| TGB-05 eight fields | 124 | 1,260,680 | 20,770,813 | 9,342,248 | 12,915,996 | 4,765,306 |

The common preparation and sampling add 1,190,846 unitaries and 517,488
T or T† gates to each arithmetic circuit. Choosing the 120-wire path costs
658,560 more T or T† gates, a 7.05% premium on complete T count. The
arithmetic-only premium was 7.46%. Both circuits give exactly the same
phase on every padded input. They have identical sample distributions
and error budgets.

| Mixed path stage | Peak | Unitaries | Measurements | Resets | T and T† | Depth | T-depth |
|---|---:|---:|---:|---:|---:|---:|---:|
| Preparation | 17 | 7,700 | 22 | 122 | 3,080 | 5,410 | 1,760 |
| Arithmetic | 120 | 21,036,879 | 0 | 0 | 9,483,320 | 13,031,500 | 4,824,216 |
| Sampling | 26 | 1,183,146 | 612 | 622 | 514,408 | 777,854 | 273,218 |
| Whole | 120 | 22,227,725 | 634 | 744 | 10,000,808 | 13,814,764 | 5,099,194 |

The [flat stream](results/stream.json) counts 2,858,614 H, 9,296,430 CX,
71,730 X, one Z, 142 S†, 5,714,764 T and 4,286,044 T†. Measurements
and resets bring the total to 22,229,103 operations. The 3,883 barrier
records constrain scheduling and do not count as gates. This transcript
forces the final allowed attempt to succeed twice, then supplies raw ones
to every probe. The decoded pair in this stress test has no role in the
probability estimate. SHA-256 covers 66,698,958 bytes of actual gate,
measurement, reset and barrier records. The depth measure assigns one
layer to each logical operation on its incident wires and excludes
classical decision latency. There is no optimal-depth claim.

### Lifetime and error ledger

* Scalar A uses wires 0–4 and B uses 5–9. Preparation uses 10–14 to hold
  17, wire 15 for carry and 16 for the flag. Success leaves 10–16 clean.
* The phase compiler allocates over 0–119. At the first mixed peak the
  [frozen trace](../tg07_budgeted_cfs/results/peak.json) charges 10 scalar,
  48 point, 11 selection, 28 temporary and 23 field scratch bits. Each
  release is rechecked on the emitted tape. All wires from 10 on return
  to zero and both scalar registers are preserved.
* Terminal measurement reuses 10 for the probe, 11–15 for the selected
  shift constant and 16–25 for the modular adder. A is reset after its
  output is recorded, B after its own output. No quantum memory is
  allocated to store classical votes.
* Acceptance per preparation attempt is 17/32. Each started arm takes at
  most 11 attempts and averages 1.88190103. The probability that either
  arm exhausts its retries is 0.000480100268 to the displayed precision.
  The per-label estimation bound is below 0.000174840. Both labels plus
  abort give TV at most 0.000829780. Padding and synthesis contribute
  zero. The threshold $1-1/289-0.001$ is 0.9955397924 rounded.
* Each label uses 71 cosine, 71 sine, then 71, 31, 31 and 31 adaptive
  probes. The last four decisions select successively finer preimages.
  Error is bounded for arbitrary joint inputs. Neither an independent
  marginal fit nor a sampled success frequency was used.

## CPU evidence

The pinned TGB-07 verification passed locally before implementation.
It covered 103 tests, 727 native circuit replays and 550,912 padded basis
evaluations. TGB-08 adds 12 focused tests and a separate [key census](results/joint.json).

| Order | Keys | Whole peak | Ideal recovery | Proved lower bound¹ | Minimum observed | Maximum joint TV² |
|---:|---:|---:|---:|---:|---:|---:|
| 11 | 10 | 88 | 120/121 | 0.99108740 | 0.99155514969 | 0.00018189073 |
| 13 | 12 | 88 | 168/169 | 0.99315316 | 0.99362215038 | 0.00046343206 |
| 17 | 16 | 120 | 288/289 | 0.99571001 | 0.99606135334 | 0.00048010030 |
| 29 | 28 | 147 | 840/841 | 0.99830677 | 0.99865663375 | 0.00015448930 |

¹ Rounded down from the rational certificate. ² Floating-point distribution
calculations rounded to 11 decimal places, including abort as its own label.

The native arithmetic tape was bit-sliced over all 50,688 padded pairs
across the 66 product-phase fixtures, plus 1,024 for the 124-wire control.
All phases, histograms and peaks matched their original receipts. Every
temporary release and final input was checked. Exact Toffoli lowering
was independently tested for complex amplitudes on all eight basis inputs.

The verifier simulates both preparation arms with finite gates. For every
reachable probe setting it builds the two measurement matrices on all
canonical columns with a nonzero spectator, checking clean scratch and
absence of padded amplitude. The census uses exact CCX macros at this step.
It checks diagonalization numerically and aggregates binomial majority
probabilities over all adaptive histories. It applies both resulting
channels to the joint spectral weights computed from the emitted phases.
An independent affine group calculation with explicit negative DFT
matrices supplies the reference. The largest conditional TV across the
four orders rounded to $6\times10^{-11}$. Observations use double
precision. The theorem does not depend on those numerical residuals.

Independent tests expand all small probes at orders 3 and 5 and one
order-17 setting into individual finite gates. At order 3, direct
density-operator updates sum raw histories by weight for every majority
block, following the actual controller. Their two-register effects match
the spectral calculation on maximally entangled and random complex inputs.
A product-of-marginals negative control gives TV above 0.79 at order 5.
No dense statevector over the full allocation is constructed.

## Constructive scaling

The three larger inputs use explicit public points and the midpoint
checkpoint schedule for both point and Euler chains. Tests establish
primality, nonsingularity, the generator witness and the Hasse bound
excluding a second multiple of the order. The 4,091 case has equal field
and group orders and serves only as a compilation input.

| Field prime | Order | Prep / arithmetic / sample | Whole unitaries | T-depth | Seconds | Peak MiB |
|---:|---:|---:|---:|---:|---:|---:|
| 11 | 17 | 17 / 120 / 26 | 22,227,725 | 5,099,194 | 0.4562 | 42.6 |
| 251 | 271 | 29 / 284 / 42 | 344,980,147 | 78,896,194 | 1.6321 | 54.0 |
| 4,091 | 4,091 | 38 / 422 / 54 | 1,260,455,319 | 287,994,884 | 3.2707 | 90.4 |
| 65,519 | 65,407 | 50 / 562 / 70 | 3,781,049,599 | 863,464,464 | 6.3997 | 148.2 |

[Timings](results/timings.json) are single cold-process observations on
Windows with Python 3.12.10 and NumPy 2.5.4. Wall time covers public
compilation, hierarchical gate generation and dependency accounting after
imports. Peak working set includes the interpreter and imports. Repeated
blocks are scheduled once and summed at barriers. Only the order-17 mixed
stream was fully serialized. Larger rows are resource estimates without
state simulation. No classical orbit search enters the generator.

The model omits routing, physical error correction, resource-state
production and hardware noise. QPU time was zero. No wall-clock quantum
advantage follows from these logical counts.
