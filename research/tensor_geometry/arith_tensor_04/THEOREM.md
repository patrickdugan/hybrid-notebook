# AT-04 | Stopping bounds and reference-weighted Bellman witnesses

The preparation below remains the baseline. The [stopping audit](STOP.md)
strengthens (2) and the constrained extension. The [matrix audit](MATRIX.md)
and [direction-aware proof](DIRECTION.md) give the new certificates.
See [the calendar](CALENDAR.md) for priced delivery.

This study extends the finite-tree contract in AT-03 NETWORK.md at parent
`10d8152e92175b3fb9bd67f4a89eb18523b8cb9b`. All rewards below are
all-run squared overlaps, including invalid leaves as zero. Charges are
nonnegative and all quantum paths and references are accounted for.
The new arguments are ordinary mathematical proofs, not compiled Lean
operator or network theorems.

## 1. Sharp residual-count tail and a value cutoff

Fix a finite adaptive protocol maximizing the scalar score
`alpha * fidelity - expected total charge`, with alpha >= 0. At each
history a free flagged abort is admissible, contributing zero overlap
and preserving the inaccessible reference in the full ensemble. Designate
certain actions as counted; their conditional immediate charge is at
least delta > 0 whenever used. Other actions may have arbitrary
nonnegative charge. There is no negative tariff, forced completion,
extra hard validity constraint, or separately required minimum success
probability in this scalar problem.

Let V be the supremum over finite trees, and V_K the same supremum with
at most K counted actions on each path. Free operations may continue
after the K-th action until another counted action would be used.

Prune a finite tree from the leaves upward, replacing every negative-net
continuation by the free abort. This only improves the scalar score.
For every reached history of the pruned tree, conditional remaining
reward is at most alpha and conditional remaining charge is at most
alpha, so the expected remaining counted actions is at most B=alpha/delta.
The quantum marginal summed over valid and invalid leaves is unchanged:
a local trace-preserving discard with a failure flag has the same
reference reduction as a complete continuation. The history is a
classical label, not a coherent control register.

For N the number of counted actions on a pruned path, write
S_k=Pr(N>=k). Applying the conditional bound at the stopping history
immediately after the k-th counted action (and at the initial node for
k=0), the tail-sum formula gives

    sum_{j>k} S_j <= B S_k.                       (1)

Together with S_0=1 and monotonicity, this implies the following exact
upper envelope for the probability of reaching L actions. Put q=floor B:

    p_B(L) = 1,                              0 <= L <= q;
             B/(q+1) * (B/(B+1))^(L-q-1),    L >= q+1, B > 0.

At B=0 the envelope is one at L=0 and zero thereafter.

Proof: fix L and S_L=s. Define b_0=1 and
b_{i+1}=max(b_i,(sum_{j=0}^i b_j)/B). Backward induction with (1) gives
S_{L-i} >= s b_i, hence s <= 1/b_L. For i<=q the sequence b_i is one.
Then b_{q+1}=(q+1)/B; subsequently the second term is active and the
sequence grows by the factor 1+1/B. Conversely S_{L-i}=b_i/b_L for
0<=i<=L, and S_j=0 beyond L, is decreasing, normalized and satisfies
(1). This establishes sharpness of the envelope given only (1).

The pre-action stopping history gives a stronger condition. For k>=1,
condition immediately before the k-th counted action, including that
action in the remaining count. Then

    sum_{j>=k} S_j <= B S_k.                      (1a)

If B<1 no counted action survives pruning. For B>=1 and S_1>0, the
conditional survival sequence of N-1 given N>=1 satisfies (1) with
B replaced by B-1. Hence

    S_L <= p_(B-1)(L-1),   L>=1, B>=1.            (1b)

This is sharp under (1a): take S_1=1 and use the extremal distribution
above for the remaining count with parameter B-1. At B=1 use exactly
one action. A scalar stopping tree with cost delta at each action,
terminal reward alpha on all leaves, and continuation coins after
actions realizes this distribution. Every pre-action conditional
expected count is <=B by (1a), and all other continuation values are
nonnegative. Neither envelope establishes sharpness of the optimal-value
gap in a specific quantum model.

Truncate the pruned tree immediately before the (K+1)-st counted action,
if such an action is reached. At a truncation node the expected net
continuation value is at most (alpha-delta), since that action costs at
least delta and all later charges are nonnegative. If delta>=alpha,
such an action is never needed for a positive improvement. Retain every
other continuation. The difference in scalar score is at most

    0 <= V-V_K <= (alpha-delta) * p_(B-1)(K),   alpha>delta. (2)

If alpha<=delta the gap is zero.

Indeed the bound applies to every finite protocol after pruning, and
one may take its supremum without assuming that an optimizer exists.
An exact rational cutoff for any tolerance epsilon>0 is the smallest
nonnegative K for which the right side of (2) is <= epsilon.
The simpler block estimate alpha*2^(-floor(K/ceil(2B))) is valid for
B>0 by conditional Markov, but can require many more counted actions.

This controls only the designated actions. To bound the entire AT-03
semialgebraic depth hierarchy, charge a positive fee on every split or
transfer transition; terminal processing and free abort are the base
case. Apply the bound to the priced scalar objective and use the AT-03
finite-branching and bounded-memory arguments at that depth. This gives
an effective additive approximation in the algebraic-data finite-tree
model, though quantifier elimination can still be prohibitively large.
For a hard threshold or other constrained problem, pruning may violate
feasibility; (2) alone is not an approximation guarantee for its minimum
cost. Scalar bounds can instead certify the appropriate Lagrange dual,
with an explicit feasible protocol needed for a primal certificate.

## 2. Approximate Bellman certificates

At any subnormalized history S of mass p, let U(S,h) be an upper-witness
candidate on future scalar reward, including the current control state h.
Require U>=alpha times joint terminal overlap for all permitted terminal
operations, including U>=0 for an immediate abort. A complete local split
must obey sum U(children)-actual charge<=U(parent)+eta*charged_mass;
a transfer must obey
U(next)-actual charge<=U(parent)+eta*charged_mass. Here charged_mass is p
for a counted action and zero otherwise. For arbitrary positive eta the
local inequalities must still hold exactly at free actions. Sum them
over the finite tree, retaining reach weights. For a pruned tree,
expected counted actions are at most B. Therefore

    V <= U(root) + eta*B.                         (3)

A variant permits residuals at any step bounded by eta times its actual
nonnegative joint charge; summation gives V<=U(root)+eta*alpha. The
inequalities must cover every permitted matrix transition, not merely
a grid of sampled states. A certified finite-tree lower score L combined
with (3) certifies the suboptimality of that actual circuit.

## 3. A reference-matrix-weighted passive witness

Take the AT-02 independent additive port model, with arbitrary adaptive
use directions and a fixed inaccessible reference R of source density
rho, initially product across the communication cut. Assume the target
is the given pure identity-transfer purification psi, so its R density
is rho. Work on its finite support. Choose a fixed positive definite
operator W on R with W<=I (not necessarily diagonal in the source basis).
It is a mathematical filter, never physically applied to R. Refine
complete local instruments into pure subnormalized histories and apply
W^(1/2) on the reference factor of each ket. This commutes with every
allowed operation. The weighted marginal on Bob's memory for a joint
matrix S is

    T_W(S)=Tr_R[(W^(1/2) tensor I) S (W^(1/2) tensor I)].

The sum of terminal weighted masses, including failures, is
w=Tr(W rho). For each schedule h let u_h be the increasing virtual
spectrum, starting from (0), extending at each transfer by sorting the
pairwise sums with the physical excitation spectrum. Separate use fees
are not included in u_h. Let P_h(S) be the dot product of u_h with the
decreasing eigenvalues of T_W(S), padding zeros as needed. Apply the
AT-02 passive crossing proof to the filtered pure trajectory. A complete
local split decreases the sum of P on average, and at either direction
of transfer P_next<=P_parent+weighted excitation charge. The latter
charge is at most actual excitation charge because W<=I, the message
cost operator is nonnegative, and they act on different factors. This
argument does not require either party to know a Schmidt basis of R.

Let tau_j be the decreasing squared Schmidt coefficients of the possibly
unnormalized ket (W^(-1/2) tensor I) psi. Equivalently these are the
eigenvalues of W^(-1/2) rho W^(-1/2). Define

    S_h(t) = sum_{j<=min(rank rho, len(u_h))} tau_j/(u_h,j+t),  t>0.

For a pure valid terminal ket x, its overlap with psi equals the overlap
of the filtered x with the inverse-filtered target. The Schmidt trace
inequality and weighted Cauchy-Schwarz therefore give

    joint fidelity <= S_h(t) * [P_h(x)+t Tr(W x_R)].

For a discarded local environment first refine its terminal outputs into
pure branches. The sum of their passive prices is at most the price
before local terminal processing; their weighted reference masses sum
exactly. Invalid leaves contribute zero overlap and are still included
in the weighted mass. This proves, for an arbitrary grouped schedule,
with f_h the joint (unconditional) overlap of all its valid leaves and
w_h the sum of weighted reference masses of all its leaves,

    mu >= sum_h max(0, f_h/S_h(t_h) - t_h w_h),   (4)

where mu is total expected excitation charge, f=sum_h f_h, w=sum_h w_h.
For a hard portfolio of independent zero-ground ports, all sublists
embed into the full virtual spectrum with zeros. Its increasing sorted
list is no larger coordinatewise on their common support. Thus one may
use the full portfolio list at every terminal and obtain

    mu >= max(0, f/S_full(t)-t Tr(W rho)).         (5)

In particular the weighted rank-only bound for hard product dimension d
is f<=Tr(W rho) sum_{j<=d} tau_j, from unweighted Cauchy-Schwarz on the
filtered states. Minimizing over positive W recovers the AT-03 diagonal
hard-dimension dual, since the normalization W<=I is irrelevant to that
product. With W=I, (5) is the AT-02 free-target bound. With a nonflat
reference it can be strictly stronger, but is not asserted exact for
energy costs or capable of distinguishing arbitrary direction orders.

Example: rho has weights (3/4,1/4), one binary port has costs (0,1),
f=17/20, W=diag(1,1/2), t=3/10. Then tau=(3/4,1/2), w=7/8,
S=75/26, and (5) certifies mu>=193/6000. The free-target price is <=2/125:
a rank-two profile with smaller mass 2/125 attains overlap >=17/20 by
squaring the positive cross term. Hence the weighted lower certificate
exceeds twice the free-target optimum. It is still below the exact
forward fixed-reference price 0.0727998127... from AT-03; direction-aware
witnesses may be needed for tightness.

## 4. Reusable positive-fee menus: a finite certificate for unlimited rounds

Let each physical port type j have a nonnegative excitation spectrum and
fee delta_j>0, charged upon use regardless of the transmitted level.
Port types may be reused in either assigned direction, with arbitrary
adaptive choices. Let t_h=a+sum of fees along h, with a>0. Set

    U(S,h)=P_h(S)+t_h Tr(W S_R).

Local splits preserve t_h. At a transfer, the passive crossing inequality
and t_next-t_h=delta_j imply U(next)<=U(parent)+joint excitation charge
+delta_j*Tr(S), since Tr(W S_R)<=Tr(S). At every allowed end require
alpha*S_h(t_h)<=1. Then the terminal inequality in section 3 certifies
U as an exact Bellman supersolution. Its root value is a Tr(W rho),
so

    sup [alpha*f - excitation charge - use fees] <= a Tr(W rho). (6)

Although arbitrary finite trees are allowed, the terminal check needs
only count vectors with t_h < alpha*Tr(W^(-1) rho). At and above that
threshold alpha*S_h(t_h)<=alpha*sum(tau)/t_h<=1 automatically.
Below it there are finitely many count vectors since every fee is
positive. The sorted spectrum is independent of direction and order;
only its first rank(rho) entries are needed. Keeping that many smallest
entries after every convolution preserves that prefix, by monotonicity
and multiplicity. If some fees vanish, this finite enumeration argument
requires a separate hard cap or another proof of the missing checks.
Free classical rounds are already covered by the exact local inequalities.

**Exact nonflat rank-three certificate.** Take lambda=(1/2,3/10,1/5),
alpha=1, W=2 rho, a=1/2. Offer indefinitely reusable forward binary
ports (0,1) with fee 1/2 and reverse ternary ports (0,1/2,1) with fee 3/4.
Here tau=(1/2,1/2,1/2). Only the empty, one-forward and one-reverse
count vectors lie below threshold 3/2. Their values of S_h(t_h) are
1, 3/4, and (1/2)(4/5+4/7+4/9)<1, respectively. Consequently the
supremum over all finite adaptive trees is at most
(1/2)*Tr(2 rho^2)=19/50. A local measurement in the source basis followed
by classical reconstruction at Bob has fidelity Tr(rho^2)=19/50 and
zero charge. Thus (6) is exact for this unlimited heterogeneous menu.
This is an example of a useful matrix witness even with infinitely many
possible transmission counts and free classical rounds. It is not a
universal certificate-completeness theorem.

## 5. Vanishing round fees

In the original finite-tree scalar problem let V(eta) charge an extra
eta>0 per designated classical split, with each fixed finite policy
having finite expected count. Then V(eta)<=V(0), is nondecreasing as eta
decreases, and tends to V(0) as eta approaches zero: choose any finite
policy of score within epsilon of V(0) and take eta small enough that
its expected added charge is <=epsilon. This pointwise argument does not
produce a uniform convergence rate or finite stopping rule for unpriced
classical rounds. For any particular policy its round count gives its
own explicit charge difference. A bound on only paid transmissions
cannot bound free classical depth; a scalar tree with arbitrarily many
free transitions illustrates the logical limitation, not a quantum
lower bound on necessary LOCC rounds.

Gravity, noisy hardware, thermodynamic work and arbitrary infinite-round
LOCC closures remain outside these claims. The [report](REPORT.md)
distinguishes the analytical arguments from the checked scalar lemmas.
