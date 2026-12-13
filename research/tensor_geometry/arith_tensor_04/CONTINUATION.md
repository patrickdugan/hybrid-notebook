# AT-04 continuation: certified stopping for constrained compilation

Base: AT-04 preparation commit `4674d748e9efcbbe99c6ebf96deaca01a3cd3e32`.
The original [THEOREM.md](THEOREM.md) establishes a scalar score cutoff.
Here we extend it to exact inequality constraints with strict feasibility,
and reduce its single-filter matrix witness search to convex diagonal
problems. These are analytical proofs; no Lean compiler is available here.

## 1. A robust constrained stopping theorem

Use the AT-04 finite-tree model, free flagged abort, nonnegative cost C,
a reward f in [0,1] (all-run squared fidelity), and optional nonnegative
resource totals q_j. Each counted action contributes at least delta > 0
to C, conditional on reaching that action. Additional actions may be
free. An exogenous classical coin may mix protocols without a charge or
an increment in their counted depth. Reference preservation is automatic
for complete instruments, including failures. The target and input are
fixed throughout the optimization. No unknown-input retry is used.

Define M as the infimum of C subject to f >= f_* and q_j <= b_j. Define
M_K identically but with at most K counted actions on every path. Suppose
a finite protocol, with at most K_s counted actions and cost C_s, satisfies

    f_s >= f_* + s_f,  q_s,j <= b_j - s_j,

where every margin s_f, s_j is strictly positive. Let L be any valid
nonnegative lower bound on M (zero always works). Put A=(C_s-L)/s_f.
For K>=K_s the following holds:

    0 <= M_K-M <= (A-delta)_+ p_(A/delta-1)(K)   if A>delta,
                  0                             otherwise.       (7)

Here p_B is the exact residual-count envelope in THEOREM.md section 1.
Thus the same exponential stopping rule now gives an additive minimum-cost
guarantee at the original fidelity threshold and all the original resource
ceilings, provided the strictly feasible protocol exists. The counted
cutoff is max(K_s, cutoff(A,delta,epsilon)), using the rational procedure
in stopping.py. It bounds full optimization depth only when every relevant
nonterminal transition is counted. Free classical rounds remain unbounded.

**Proof of duality.** For a protocol define its constraint vector
`g=(f_*-f, q_1-b_1,...)`. The set of attainable (g,C) is convex by the
free shared coin. This holds at each hard cap as well. Add the nonnegative
orthant and take closure to form an upward-closed convex set U. The infimum
at g=0 in U equals the original feasible infimum: for any approximating
sequence with g_i<=epsilon, mix it with the strict protocol with weight
at most epsilon/(epsilon+min_i s_i). This repairs every constraint while
its added cost tends to zero. This argument is important even when the
finite-tree attainable set is not closed.

The point (0,M) in U has a supporting hyperplane, because lowering its
cost leaves U. Its normal can be chosen componentwise nonnegative by
upward closure. Its cost coordinate must be positive, since otherwise
its other coordinates would assign a strictly smaller value to the
strict protocol. Normalize this coordinate to one. The support inequality
is C+alpha(f_*-f)+sum_j l_j(q_j-b_j)>=M with alpha,l_j>=0.
Hence the Lagrange dual is exact, with a supporting multiplier. In terms
of the scalar support function V(alpha,l)=sup(alpha*f-C-sum_j l_j q_j),

    M = sup_{alpha,l>=0} [alpha*f_* - sum_j l_j b_j - V(alpha,l)].

The same argument gives M_K and V_K for K>=K_s. A multiplier with
alpha*s_f+sum_j l_j s_j > C_s-L has dual value <L, by evaluating its
infimum on the strict protocol. Such a multiplier cannot improve either
supremum, since M_K>=M>=L. Both duals can therefore be restricted to the
same compact multiplier region, with alpha<=A. All costs in the scalar
subproblem remain nonnegative and the counted tariff is still >=delta.
Apply THEOREM.md (2) uniformly with reward cap A to V-V_K (its pruning
proof only needs an upper bound on the reward coefficient). Subtract the
two duals over their common region to obtain (7).

**Boundary.** A perfect-fidelity constraint f_*=1 lacks a strict margin.
There is no general inference at that endpoint from an approximate
scalar support function. As an abstract decision-tree control, with
probability 1/L a rare history requires L mandatory unit-cost actions
for success, otherwise success is immediate. Mean cost one suffices
for perfect fidelity, yet every cap below L loses that rare success.
This shows why no count bound based on mean cost alone follows for
arbitrary scalar endpoint problems. It is not a quantum LOCC lower bound.
The same issue applies to extra active constraints lacking strict slack.
When the original quantum model supplies exact equalities, such as the
reference marginal, enforce them in the attainable set rather than
pretending they are slack inequalities.

## 2. Pinching the reference-filter witness

For the single-filter certificate of THEOREM.md sections 3-4, a general
positive definite W<=I offers no advantage over a filter diagonal in a
fixed eigenbasis of rho. This reduces the search dimension from r^2 real
parameters to r. It does not rule out stronger history-dependent or
multiple-operator witnesses.

Indeed the inverse-filtered target spectrum is the spectrum of
X(W)=rho^(1/2) W^(-1) rho^(1/2). For any sorted nonnegative coefficients
c_j=1/(u_j+t), padded by zeros, the function sum_j c_j lambda_j(X(W))
is convex in W. The inverse is operator convex (the quadratic form of
the inverse is a supremum of affine functions of W). The weighted sum
of decreasing eigenvalues is a nonnegative combination of Ky Fan sums;
each is convex and monotone in the Loewner order. Thus composing with
the inverse preserves convexity. Averaging W over independent diagonal
sign conjugations in the rho eigenbasis pinches W to its diagonal. These
conjugations commute with rho and preserve all weighted spectral sums
and tr(W rho). By convexity each sum S_h(t) can only decrease under
pinching. The weighted price f/S-t*tr(W rho) weakly increases, and every
terminal inequality alpha*S_h(t_h)<=1 remains valid. Positivity and
W<=I survive the averaging.

Write z_i=lambda_i/W_ii. Then z_i>=lambda_i, and the weighted root trace
is sum_i lambda_i^2/z_i. The z_i may be taken decreasing in the same
order as lambda_i: sorting preserves the sorted spectral constraints,
keeps z_i>=lambda_i by the order-statistic inequality, and cannot
increase that trace by the elementary two-index rearrangement inequality.

For a fixed alpha>0 and root offset a>0 in the reusable positive-fee
menu, the optimum within this witness class solves a convex program:
minimize a*sum_i lambda_i^2/z_i over ordered z>=lambda, subject to

    alpha * sum_{i<=min(r,len(u_h))} z_i/(u_h,i+a+fee(h)) <= 1.

Each constraint is linear in z. The empty-schedule constraint gives
alpha*z_1<=a, so the total inverse-filtered mass is at most r*a/alpha.
Consequently only schedules with fee(h)<(r-1)*a need to be explicitly
checked, independent of the unknown z. With positive fees this is a
finite rational convex problem for fixed rational a and alpha. An outer
search over a,alpha can improve the certificate; a grid search is only
a lower bound on the best achievable converse, not a certificate of the
witness family's global optimality. Direction-specific constraints
remain a potential source of improvements beyond this family.

## 3. Rank-three fixture and reproducibility

Use source weights (1/2,3/10,1/5), reusable forward binary levels (0,1)
with fee 1/2 and reverse ternary levels (0,1/2,1) with fee 3/4. A reverse
maximally entangled qutrit followed by teleportation transfers the input
perfectly with cost C_s=5/4 in one counted send. The free classical
measure/reprepare strategy has fidelity 19/50. At target 9/10 a mixture
of these two strategies costs 65/62 and is feasible. The strict perfect
strategy supplies a fidelity margin 1/10. There are no additional
ceilings in this fixture. Local operations are free.

The earlier certificate at alpha=1 gives L=13/25. A stronger exact
certificate is W=I, alpha=2, a=1: the only nonautomatic terminal checks
are the empty, one-forward and one-reverse schedules, with S equal to
1/2, 34/75 and 568/1155, all <=1/2. The root is one; hence
C>=2f-1, giving L=4/5 at f=9/10. The cutoff for minimum-cost tolerance
1/1000 changes as follows (counts include charged transmissions only):

| Valid cost lower bound L | Uniform dual reward cap A | Sufficient K |
|---:|---:|---:|
| 0 | 25/2 | 255 |
| 13/25 | 73/10 | 138 |
| 4/5 | 9/2 | 79 |

This proves the constrained value at cap 79 is within 0.001 of the
unrestricted finite-tree value. It neither computes that value nor
makes enumeration of arbitrary classical instruments at cap 79 practical.
The feasible and lower cost brackets are 65/62 and 4/5; closing them
requires further direction-aware certificates or optimization.

`constrained.py` uses only the Python standard library. It searches 12
rational witness parameter choices, verifies each terminal constraint
by exact arithmetic and records the best witness. Six local CPU tests
passed: robust-bound checks on over 200 capped instances of 100 seeded
finite decision trees, rational witness checks, cutoff boundaries,
100 additive-prefix checks, 100 sorted-filter checks and the abstract
endpoint control. The tests exercise scalar and diagonal arithmetic;
the matrix pinching and duality proofs above have not been kernel-checked.
No GPU, QPU, paid compute or real quantum hardware was used.

    python constrained.py --test
    python constrained.py > constrained-replay.json
    cmp CONSTRAINED.json constrained-replay.json
    sha256sum -c CONSTRAINED.sha256

Byte replay passed locally. These files supplement the original prep
manifest, which remains unchanged. Run both manifests for full replay.

## 4. Updated Astra goal

Continue the six-hour CPU-only contract in README.md. Prioritize auditing
(7) for exact inequality constraints, including multiple resource ceilings,
strict-slack restoration, endpoints, and genuinely free classical rounds.
Formalize the scalar supporting-multiplier and cutoff steps; give exact
primal/dual certificates for a small finite quantum menu. Independently
test the pinching argument on arbitrary complex positive filters, then
implement the fixed-a convex witness solver and rational certificates.
Try direction-aware witnesses on the rank-three fixture above, aiming for
a feasible circuit and a global price gap <=1e-3 (or publish a certified
remaining gap). Compare positive per-round tariffs to free-classical
witnesses and keep the all-run reference marginal and failure flags.
Preserve earlier studies; no GPU/QPU/Colab, <=4 CPU threads, <=4 GiB
incremental RSS, and no interruption to training. Reserve 30 minutes for
replay, Lean status, exact receipts, privacy audit, deterministic archive,
commit/push, remote verification and draft PR update. Report negative
results and blockers. Gravity remains conditional.
