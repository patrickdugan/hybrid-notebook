# TGB-16 CPU preflight: randomized local reflection verification

Status: **CPU_PREFLIGHT / ready for extended replay**. Parent TGB-15
commit 9c9b78d2f9c78bd1a5ed506ec5e3ee089fb121ba (draft PR #87).
Earlier study directories remain unchanged. Zero QPU seconds.

## Contract and result

The trusted verifier locks both canonical registers before choosing a
private measurement family and reflection offset. Abort, invalid words
and failures are included in the joint tagged reference law. Initial
state is conditionally product across the counted cut; no free nonlocal
gate, quantum side channel or preshared entanglement. Classical
communication is free for the source. Use total variation at most
1/1000. This verifies preparation of the signed phase state, a separate
experiment from reproducing the Fourier sampler's raw output law.

At order 17, replacing F and Z by a hybrid of randomized local mirror
and a one-way row test preserves the TGB-15 five-bit necessary hard
crossing budget and 4.1296 mean lower bound. At equal guaranteed gap,
the expected logical-operation upper budget including range checks falls
from 1195243/3 to 201925/51, a ratio of 100.627 between budget upper bounds.
The gap-optimized hybrid increases the mean bound to 30989/7500.
The purely local mirror pair at order 29 already certifies five crossings.

| Order 17 family | Guaranteed gap | Necessary hard budget | Mean lower bound | Expected verifier ops upper, incl. range |
|---|---:|---:|---:|---:|
| TGB-15 F/Z/row | 85/256 | 5 | 4.129600 | 398414.333 |
| Two randomized mirrors | 1/4 | 4 | 3.997523 | 1204.471 |
| Mirror + row, row weight 1/3 | 85/256 | 5 | 4.129600 | 3959.314 |
| Mirror + row, balanced gap | 255/766 | 5 | 4.131866 | 3966.507 |
| Mirror + row, gap 0.30 | 3/10 | 5 | 4.036666 | 3693.553 |
| Two conditional rows | >=255/512 | 5 | 4.419733 | 9469.000 |

Mean bounds shown truncated; operation budgets rounded for display.
Exact rational values and primal/dual witnesses are in receipt.json.
The matched-gap label means the one-third-row policy: it matches the
order-17 inherited gap; for other orders its guarantee may exceed the
parent finite-F gap. The two-row budget uses the inherited worst
toy sign-table price on either shore (as d is invertible, either row
enumerates the same phase signs in a permuted order; the mask-cost
bound can also be obtained by summing over all rows). Its actual depth
and hardware cost remain to be checked.

## Proof

For any q-by-q sign matrix G, write D for the diagonal sign operator
and U for the rank-one uniform projector on the q-dimensional canonical
space. The target is D |+>|+>. The local reflection J_c(x)=c-x mod q
is an involution, and each ordered pair x,y has exactly one c=x+y.
Hence sum_c J_c/q=U, including the fixed points. With a Hadamard probe
and a computational readout of both ports, the accepted parity at a
pair (a,b) is G(a,b)G(a,J_c(b)). The acceptance projector is
(I+D(I tensor J_c)D)/2. For an Alice-side reflection exchange the roles.
Classical public point evaluation supplies the signs for the phase-state
fixtures; the scalar d is used only in proofs and synthetic checks.

Set P_A=D(U tensor I)D, P_B=D(I tensor U)D. They commute and their
product is the target projector. Their common accepting line is unique.
The average Bob mirror effect is (I+P_B)/2; similarly on Alice.
Equal mixing gives gap exactly 1/4, since the two individual
off-target ranges are nonempty. A finite conditional Alice test, with
Bob's computational label sent to Alice after handoff, has failure
effect at least eta(I-P_A), where eta=1-kappa from the inherited
zero-frequency filter. It has perfect completeness on the ideal target.
With conditional test weight w the guaranteed gap is

    gamma = min(w*eta, (1-w)/2).

Taking w=1/(1+2*eta) maximizes this guaranteed gap. At q=17 eta=255/256.
The two conditional tests at equal weight have guaranteed gap eta/2.
No Fourier label decoding error enters these new ideal circuit models.
For one-way tests the message remains m=ceil(log2 q) classical bits;
time to evaluate signs and communicate is excluded from the gate count.

Use TGB-15's Schmidt-spectrum bounds L(k) and transfer theorem:
fidelity >= max(0,1-TV/gamma). Necessarily L(2^B) >= that value
for a hard B-bit cap, and the expected B is bounded below by the
convex lower envelope of the points (L(2^j),j). The code uses
inherited rational upper enclosures on L and exact LP arithmetic.
For q=17, L(16)=288/289 and every mass >=1/289. Thus any cap of four
requires rejection >= gamma/289. A strict exclusion at TV=0.001
requires gamma>0.289. The dual line j>=-284+289 L(2^j) is sharp
for the relaxed LP between levels four and five. At the hybrid
balanced gap it gives 30989/7500. The bilateral mirror LP is solved
separately: its mean bound is 3.997523705854..., stronger than the
earlier loose 3.844 line. These are necessary source communication
bounds, with no matching source construction claimed for the new
full tagged laws.

Leaked family control: if the source learns the measuring shore before
surrender, dephase the target on the opposite shore. The resulting
separable mixture retains the appropriate mirror/conditional law.
Keep both ports locked, the family and offset independent of source
records, and report abort mass. Include the tag and offset in the joint
law or retain a trusted independent audit record.

## Reversible compiler

Let m=ceil(log2 q), p be the probe bit and t=[b>c] on the canonical
input. The two intervals [0,c] and [c+1,q-1] are individually
invariant under J_c. Compute t via disjoint first-differing-bit
predicates using clean X/CX/CCX cascades. Controlled on p, complement b
and add either c+1 or c+1+q modulo 2^m according to t. Load the
constant into a scratch register as a function of p and t; a
Cuccaro-style MAJ/UMA ripple adds it and restores the source and
carry. Unload the constant and recompute the comparator to erase t.
For p=0 the map is identity. For c=q-1 t is redundant on canonical
words and the inherited fixed mirror price is recovered exactly.
The comparator scratch is reused for the addition. The gate list
is classically reversible without relative phases; basis replay
therefore certifies the controlled permutation on coherent canonical
inputs. Padding in the active branch requires the inherited
nondemolition range checks before proceeding.

All orders 11,13,17,29, all offsets and both probe branches were
exhaustively checked on canonical inputs, along with inactive padding.
There were 3276 basis cases and 21629346 signed projector-entry
checks across the 66 nonidentity scalar fixtures. These checks
verify combinatorial identities; they are not independent dense
matrix eigensolver runs or hardware shots.

| Order | Mirror mean ops | Mirror min/max | Peak incl. other port | Balanced hybrid hard |
|---|---:|---:|---:|---:|
| 11 | 4175/11 | 157/539 | 15 | 4 |
| 13 | 4761/13 | 157/569 | 15 | 4 |
| 17 | 8712/17 | 192/802 | 18 | 5 |
| 29 | 15272/29 | 196/862 | 18 | 5 |

The cost uses the parent's 15-operation, seven-T Toffoli lowering,
two Hadamards, probe/register measurements and the other port's
measurements. Both range checks are added to every reported expected
budget. Uniform c produces the tabulated mean; a worst-case budget
uses the maximum. Classical randomness, tag/offset distribution,
public arithmetic, hardware routing, reset/disposal of measured
registers and fault-tolerance are separate. Row/check costs and
spectra are inherited from the pinned TGB-15 receipt, not regenerated
from the unavailable individual parent compiler files in this connector
session. Budget ratios are model comparisons, not measured speedups.
The row table is exponential in bit length; no cryptographic-scale
performance assertion follows.

## Next research steps

Sparse reflections: for a distribution w_c, the operator R=sum_c w_c J_c
has eigenvalues +/-|hat(w)(s)| on each nonzero conjugate Fourier
pair for odd q. Let rho=max_{s!=0}|hat(w)(s)|. With equal bilateral
mirrors the gap is (1-rho)/4; for a hybrid with conditional weight u
the guaranteed gap is min((1-u)(1-rho)/2,u*eta). Optimize support,
weights, mean circuit costs and rejection margin. Start with exhaustive
small supports at q=17, then rational interval certificates; retain
uniform c as the exact baseline. The sparse family is a proposed
extension; no sparse optimum is claimed.

The five-slot, T=12, latency=3 calendar of TGB-15 has, for 4<=h<=5,
the lower bound 22h-40 qubit-ticks when the same one-way slot and
memory assumptions hold. Substitution of h=30989/7500 gives
50.9010666... expected qubit-ticks; the matched-gap policy preserves
50.8512. These are lower bounds under the inherited calendar, not
new attaining source protocols. Re-run the complete network study
before claiming a new exact optimum. Distinguish source volume from
verifier volume; account for classical latency and live ancilla
schedules on each port.

## Reproduce

Use Node.js 18+; no dependencies, QPU credentials or network required
after obtaining these files. The self-contained source embeds the
parent's four fixture records and parent receipt blob SHA. Run

    node preflight.js > regenerated.json
    cmp receipt.json regenerated.json

CPU preflight was executed on the exact source in V8, then repeated
from the committed GitHub file. The stored receipt is the result.
Numerical display fields are diagnostic; exact fields are rational
strings. JS/Node was chosen to permit replay directly in the available
GitHub tool runtime. Port into the existing Python suite and add CI
as part of the extended campaign. The root and ancestor AGENTS.md
lookups returned 404. No prior directories were modified.
