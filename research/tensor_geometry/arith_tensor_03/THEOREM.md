# ARITH-TENSOR-03: reference-preserving spectral transfer

These proofs use [the AT-02 cut contract](https://github.com/patrickdugan/hybrid-notebook/blob/edd6df9a5232a8b2b6c596ce891ef6bf93b99fc1/research/tensor_geometry/arith_tensor_02/ADAPTIVE.md).
Fidelity is squared overlap averaged over all runs. Aborts contribute zero.
[FORWARD.md](FORWARD.md) reduces section 3 to a finite assignment
program. [DIRECTIONS.md](DIRECTIONS.md) and [ORDERED.md](ORDERED.md)
solve the qubit reverse and ordered mixed cases.
[NETWORK.md](NETWORK.md) treats general adaptive protocols.
[ASSUMPTIONS.md](ASSUMPTIONS.md) separates the mathematical proofs
from the compiled scalar results.

## 1. Exact dimension frontier

Alice holds the input half of
$|\psi\rangle=\sum_j\sqrt{\lambda_j}|j\rangle_R|j\rangle_A$,
where the decreasing positive weights sum to one and have rank $r$.
The reference $R$ is isolated on Alice's shore. Bob must receive the
corresponding state on $RB$. Start product across $(RA)|B$. Allow
local instruments, classical communication, and a hard pathwise
product of quantum message dimensions bounded by $d$ (cap at $r$).
There is no other nonlocal resource. All outcomes, even aborts,
enter the reference marginal $\rho=\operatorname{diag}(\lambda)$.
For attainment assume a fixed portfolio of sufficient dimension
and unrestricted local isometries.

The exact optimal all-run squared overlap is

$$
F_d(\lambda)=C^2,\qquad C=a+(d-\ell)\theta,\qquad
a=\sum_{j\le\ell}\lambda_j,\qquad
\theta^2=\frac{\sum_{j>\ell}\lambda_j^2}{d-\ell}.
$$

Choose $0\le\ell<d$ with
$\lambda_\ell\ge\theta\ge\lambda_{\ell+1}$, omitting the first
inequality when $\ell=0$. Start at zero and remove the next head
entry whenever it exceeds the threshold. Section 6 checks stopping
and ties.

**Dual.** For any positive diagonal $Y=\operatorname{diag}(y_j)$
with sum of the largest $d$ ratios $\lambda_j/y_j$ at most one,
a pure subnormalized ket $x$ of Schmidt rank at most $d$ satisfies

$$
|\langle\psi,x\rangle|^2\le\operatorname{Tr}(Y\,\rho_R^x).
$$

Apply the rank-$d$ overlap inequality to
$(Y^{1/2}\otimes I)x$ and $(Y^{-1/2}\otimes I)\psi$.
The former has squared norm equal to the displayed trace.
The latter has squared Schmidt coefficients $\lambda_j/y_j$.
Projecting it onto the reference support of the former keeps at
most their largest $d$ sum by the leading-eigenvalue principle.
Refine all local discards and instruments to pure branches.
Each send multiplies rank by at most the sent dimension by
expanding product terms in a message basis. Local linear maps
cannot increase rank. Thus this argument includes adaptive
directions. The valid reference sum is at most $\rho$.

Take $z_j=\lambda_j/C$ on the head and $\theta/C$ elsewhere.
With $y_j=\lambda_j/z_j$ the largest $d$ ratios sum to one and

$$
\operatorname{Tr}(Y\rho)=C\left(a+\sum_{j>\ell}\lambda_j^2/\theta\right)=C^2.
$$

**Attainment.** Choose tail subsets $S$ of size $d-\ell$ with
inclusion probabilities $q_j=\lambda_j^2/\theta^2$. These lie
in $[0,1]$ and sum to $d-\ell$. Place successive half-open intervals
of lengths $q_j$ on $[0,d-\ell)$. For uniform $t\in[0,1)$ select
the intervals containing $t+k$ for $k=0,\ldots,d-\ell-1$.
Every selected label is distinct and each inclusion probability
equals the corresponding length. Splitting at fractional cumulative
endpoints gives finitely many outcomes.

For sampling coefficient $w$ Alice's diagonal Kraus entries are
$\sqrt w$ on the head, $\sqrt w\,\theta/\lambda_j$ on selected
tail labels and zero otherwise. The inclusion probabilities give
$\sum K^\dagger K=I$. On the tail the nonzero postmeasurement
amplitudes are $\sqrt w\,\theta/\sqrt{\lambda_j}$. Alice announces
the outcome, sends the state in $d$ dimensions and Bob decodes.
Each branch contributes $w C^2$ to overlap. The outcome probability
is the branch norm squared, given in section 6.

For a fixed sequence with sufficient product dimension pad the code
and transfer its mixed-radix digits. A reverse port can distribute a
maximally entangled pair of its dimension to teleport one digit.
This proves hard-dimension attainability in any direction order.
It leaves the optimal energy of that implementation open.

At $d=1$ the answer is $\sum_j\lambda_j^2$. For flat input it is
$d/r$ after capping. At $d=r$ it is one. For weights
$(4,2,1,1)/8$ and $d=2$, the answer is
$(1/2+\sqrt{3/32})^2$ while free preparation reaches $3/4$.

## 2. Approximate restriction and mean price

In the [AT-01 comparison network](https://github.com/patrickdugan/hybrid-notebook/blob/1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f/research/tensor_geometry/arith_tensor_01/THEOREM.md)
insert support projectors on comparison paths without renormalizing.
Complete every projection with a failure outcome away from $R$.
Let $Q$ be the sum of actual leakages at the chosen crossings.
The squared terminal vector residual is at most $Q$ as proved in
section 6. If every comparison valid branch has rank at most $d$,
the dual bounds its aggregate overlap by $F_d$ even if the reference
has lost trace. The triangle inequality on the valid target
projection gives

$$
f\le\min\{1,(\sqrt{F_d}+\sqrt Q)^2\}.
$$

For one mandatory crossing with nonnegative discrete cost $H$,
let $d(E)$ count eigenvalues at most $E$, including multiplicity.
At every $E>0$ the leaked mass is at most $\mu/E$. Hence

$$
\mu\ge\sup_{E>0} E(\sqrt{f_*}-\sqrt{F_{d(E)}})_+^2 .
$$

Use $F_0=0$ and $F_d=1$ for $d\ge r$. Several projections require
a uniform bound on comparison ranks and actual leakage at every
cut. A bound on mean cost alone does not impose a rank cap.

## 3. Exact variational forward energy frontier

Let $e_h$ be the ordered additive tuple spectrum for schedule
$h$, truncated to $r$. For a normalized reference matrix $\sigma$
of rank at most the list length set

$$
C_h(\sigma)=\sum_j e_{h,j}\,s_j(\sigma),\qquad
V(\sigma)=\left(\operatorname{Tr}\sqrt{\sqrt\rho\,\sigma\sqrt\rho}\right)^2,
$$

where $s_j$ are decreasing eigenvalues. Include the empty schedule
as a single zero level if available. For a finite forward menu the
minimum mean price at threshold $f_*$ is

$$
\min\sum_i p_i C_{h_i}(\sigma_i)
\quad\text{subject to}\quad
\sum_i p_i\sigma_i=\rho,\quad
\sum_i p_i V(\sigma_i)\ge f_*,\quad
p_i\ge0,\quad\sum_i p_i=1 .
$$

Impose the rank bounds and any exogenous linear constraints on
schedule probabilities. The schedule can depend on the outcome of
Alice's instrument. A preset independent coin is more restrictive.

The pure-leaf converse follows from the global passive bound of
AT-02 and the maximal overlap of a purification. Invalid leaves
keep their reference mass and may be refined with overlap zero.
Every feasible ensemble can be prepared by local Kraus operators
on Alice's input, sending the encoded digits forward and decoding
at Bob. [The full proof](FORWARD.md) checks the transpose,
compactness, flags and rank conventions, proves that commuting
ensembles suffice, and supplies a finite program. The converse
remains valid for mixed directions. Attainment in the construction
uses forward transport. Under a hard forward portfolio unused
ports with a zero ground can be padded freely. At fidelity one each
positive leaf must equal the target. If the portfolio is sufficient,
the exact price is $\sum_j\lambda_j e_j$.

## 4. Closed qubit forward frontier

Let $(a,b)=(a,1-a)$, $1/2\le a<1$, and $P=a^2+b^2$.
For a unit-gap binary forward port the passive price of a normalized
qubit state is its smaller eigenvalue $c$. Squaring the sum of the
square roots of the two eigenvalues in the overlap gives

$$
V(\sigma)=\operatorname{Tr}(\rho\sigma)+2\sqrt{ab\,c(1-c)}.
$$

Reference preservation fixes the mean trace term at $P$.
Concavity and monotonicity on $[0,1/2]$ give
$f\le P+2\sqrt{ab\,\mu(1-\mu)}$ for $0\le\mu\le b$.
Each value is attained by the two posterior diagonals
$(1-\mu,\mu)$ and $(\mu,1-\mu)$ with first weight
$(a-\mu)/(1-2\mu)$. Use the singleton at $a=\mu=1/2$.
The exact price vanishes for $f\le P$. Otherwise it is

$$
\mu_F(f)=\frac{1-\sqrt{1-(f-P)^2/(ab)}}{2}.
$$

Multiply by the positive port gap for a different scale.

## 5. Direction asymmetry

A single reverse binary port of energies $0,1$ can distribute
a Bell pair for teleportation at cost $1/2$. At $(a,b)=(3/4,1/4)$
a direct forward encoding instead costs $1/4$ at perfect fidelity.
Full-support perfect transfer forces each Kraus operator to be a
scalar multiple of identity. Before the unique reverse send,
histories therefore have input-independent probabilities. Bob's
preparation on each history starts on a product shore. Substitution
of the flat input leaves its charge unchanged and requires at least
the mean of the two levels by the cut bound.
[The reverse proof](DIRECTIONS.md) extends this to arbitrary rank
at perfect fidelity and proves strict qubit direction asymmetry at
every threshold above purity for a nonflat input.

## 6. Audit and channel interpretation

**Threshold.** On removing $x>\theta$ from a tail of quota $k>1$,
the new squared threshold is $(k\theta^2-x^2)/(k-1)<\theta^2$.
It stays positive since the input has full support on its stated
rank. At quota one the stopping inequality holds automatically.
Equality in the removal test would leave the threshold and the
value unchanged. On the support use strict removal and allow
unit-length intervals in the systematic sampler. Half-open
intervals disambiguate integer endpoints. The resulting inclusion
identities imply Kraus completeness entry by entry. With sampling
coefficient $w$, the probability of the subset is explicitly

$$
p_S=w\left(a+\theta^2\sum_{i\in S}1/\lambda_i\right)
$$

where $S$ here denotes selected tail labels only. The overlap
contribution is $w C^2$ regardless of this probability.
The weighted projection proof uses only the largest $d$ squared
Schmidt coefficients of the filtered, possibly unnormalized target.
For a rank-deficient source all inverse operations are restricted
to its support. A complementary map on the kernel restores a
channel on the ambient space.

**Leakage.** On the direct sum of refined live branches let $x,y$
be the actual and comparison amplitudes before one comparison
projection $P$, padded by identities elsewhere. Orthogonality gives

$$
\|x-Py\|^2=\|(1-P)x\|^2+\|P(x-y)\|^2
\le\|(1-P)x\|^2+\|x-y\|^2 .
$$

Common subsequent complete instruments preserve the sum of squared
norms. Thus the leakage in section 2 is always charged on $x$.
Completing all cuts with failure outcomes keeps the comparison
subensemble's reference matrix below $\rho$. Renormalizing that
subensemble would lose the order. The tests check the residual,
operator order and target estimate on one- and three-use circuits.

**An unknown channel versus one verifier input.** With only
classical communication the free preparation threshold is
$\lambda_1$, while preserving the inaccessible reference gives
$\sum_i\lambda_i^2$. Perfect overlap on the given support implies
the identity channel there. For a quantitative imperfect guarantee,
keep a validity flag with a specified success value and include a
fixed output on failure. Let $V$ be a Stinespring isometry of this
channel and choose a unit environment vector $\eta$ along its
projection on the ideal reference-output ket with success flag.
The overlap of the two purifications is $\sqrt f$ after a phase
choice. At zero projection take any unit vector. Write
$J|i\rangle=|i,\mathrm{ok}\rangle|\eta\rangle$. Then

$$
\lambda_{\min}\|V-J\|_{\rm op}^2\le
\sum_i\lambda_i\|(V-J)|i\rangle\|^2=2(1-\sqrt f).
$$

The same norm bounds the vector difference on every purified input.
Trace distance between two normalized pure states is at most their
vector distance, and partial trace cannot increase it. This gives
a worst-case entangled-input trace distance bound of
$\min(1,\sqrt{2(1-\sqrt f)/\lambda_{\min}})$, using half trace norm.
The small-weight dependence matters. A phase flip on a label of
weight $\epsilon$ has $f=(1-2\epsilon)^2$ yet sends an equal
superposition with an unflipped label to an orthogonal state.
A test on one biased source cannot certify uniform small error
without assumptions on its support and weights.

The general recursive frontier can still require arbitrarily deep
optimization over local rounds. No efficient universal stopping
criterion, physical gravity spectrum, noise law or work interpretation
is claimed.
