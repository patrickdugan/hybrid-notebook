# Can feedback beat joint spectral encoding?

**No for a hard budget of independent additive ports. Yes for an
expected budget compared with a fixed batch of that size.** In the
second comparison the gain can already be obtained by choosing a
schedule with classical randomness before any transmission. For a
freely preparable known target, conditioning later choices on quantum
measurement results cannot improve on the optimal mixture of batch
frontiers under the conditions below.

The argument uses the passive energy of the current Schmidt vector
with a spectrum that grows at each crossing. Local monotonicity of
passive energy has precedents in [arXiv:1912.09780](https://arxiv.org/abs/1912.09780)
and the pure-ensemble tail conditions of
[Jonathan and Plenio](https://arxiv.org/abs/quant-ph/9903054).
The essential step here is the **change of spectrum when a subsystem
changes shores**, followed by averaging over the actual schedule.
The proof below supplies these steps directly. No novelty claim is needed.

## 1. Model and statement

Consider the [AT-01 bipartition](https://github.com/patrickdugan/hybrid-notebook/blob/1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f/research/tensor_geometry/arith_tensor_01/THEOREM.md).
Use a finite instrument tree, initially product on each pure classical
component, arbitrary local quantum operations, classical messages in
both directions, and quantum transmissions of specified registers.
Refine all measurements and discards to single Kraus paths. An external
reference may be present on its fixed shore, with no preparer access.
All-run squared fidelity $f$ counts every abort as zero. The pure target
has finite rank $r$ with decreasing positive Schmidt masses $\lambda_j$.
A target fidelity in this paper means a required **lower** threshold.

A schedule $h$ records the actual sequence of port types and directions.
Each port has a nonnegative cost operator $H$ with an attained zero
and a finite eigenvalue list in increasing order including degeneracies.
For infinite lists see section 6. Each use costs the expectation of $H$
in the register **at that use**, summed with actual reach probabilities.
All quantum links are counted. The register can be reused, correlated
with earlier messages or returned in the opposite direction. There is
no free joint gate, entanglement or coherent timing channel.

Define $E_h$ recursively from $E_\emptyset=(0)$. At a port of spectrum
$v$, append the sorted list of all $u_i+v_j$ for $u=E_h$, replacing
the old list. This is a bookkeeping operator. We never assume that
messages sent at different times coexist as physical subsystems.
Write $m_h=\min(r,|E_h|)$, $L_h=\sum_{j\le m_h}\lambda_j$ and

$$
S_h(t)=\sum_{j\le m_h}\frac{\lambda_j}{E_{h,j}+t},\qquad
G_h(y)=\max\left(0,\sup_{t>0}\{y/S_h(t)-t\}\right)
\quad(0\le y\le L_h).
$$

Set $G_h(y)=+\infty$ for $y>L_h$. The empty schedule has $L=\lambda_1$
and costs zero throughout its feasible range.

**Schedule theorem.** Group the terminal paths by schedule. Let $\pi_h$
be its probability and $y_h$ its conditional mean overlap **including
failed paths of that schedule**. Then

$$
0\le y_h\le L_h,\qquad
\mu\ \ge\ \sum_h\pi_hG_h(y_h),\qquad
f=\sum_h\pi_h y_h. \tag{A}
$$

This inequality is global. It does not assert a lower bound on the
mean payments conditional on any one future schedule. For a freely
preparable known target, exogenously available schedules and linear
constraints on their probabilities (including mean resources),
minimizing the right side over mixtures with $\sum\pi_h y_h\ge f_*$
gives the exact infimum. Finite mixtures are attained by the circuits
in section 3. An availability constraint tied to an uncontrollable
measurement outcome can preclude the converse construction.

**Hard-cap corollary.** If each path uses a sublist of a fixed portfolio
of independent ports, then $\mu\ge G_{\rm full}(f)$. Indeed each
sublist embeds in the full list by putting unused factors in ground
states. The sorted full costs are coordinatewise no larger on the
common domain. Apply (A), monotonicity in the costs and convexity of
$G_{\rm full}$ as a supremum of affine functions. If all ports may
actually be used, equality in the optimal price follows. This includes
at most $T$ identical sends, in either direction, with arbitrary
feedback, early stopping and dephased randomness.

## 2. Proof of (A)

For increasing $u$ and a decreasing nonnegative Schmidt vector $s$
pad with zeros and put $P_u(s)=\sum_i u_i s_i$. Use subnormalized
vectors of squared singular values, so their total is the node mass.
When the state is zero every contribution is zero. A root has rank
one. A send of dimension $D$ multiplies rank by at most $D$ by
expanding each product vector in the transmitted basis. A local
linear map cannot raise rank. Thus every vector fits its list.

**Order calculation.** For equal mass vectors $b,q$ in a common order,
if $\sum_{i\le k}b_i\ge\sum_{i\le k}q_i$ at every prefix, then

$$
\sum_i u_i(q_i-b_i)=
\sum_{k<d}(u_{k+1}-u_k)\sum_{i\le k}(b_i-q_i)\ \ge0 .
$$

Here $q$ need not be sorted. For a positive matrix, the sum of its
largest $k$ eigenvalues dominates the mass on any rank-$k$ projector.
Indeed the diagonal weights of the projector in an eigenbasis are in
$[0,1]$ and sum to $k$. Filling the largest eigenvalues first maximizes
the sum, with arbitrary ties. Padding zeros handles smaller supports.

**Local steps.** On the unaffected side the unnormalized reduced
matrices of all children sum to the parent reduced matrix by Kraus
completeness. Apply the parent's leading projector to each child.
Their summed leading $k$ masses dominate the parent's for every $k$.
The order calculation proves $\sum_i P_u(s_i)\le P_u(s)$.
The other side gives the same eigenvalues on a pure branch, so the
argument covers either acting shore, arbitrary matrix-valued Kraus
operators and classical choices. A single child can increase the
normalized potential.

**Crossing step.** Orient the cut at the receiver. Immediately before
receipt let its marginal be $\rho_B$ with eigenbasis $|i\rangle$ and
masses $a_i$. The receiver after receipt holds $BM$ with matrix
$\rho_{BM}$ of eigenvalues $b$, satisfying
$\operatorname{Tr}_M\rho_{BM}=\rho_B$. In the old receiver eigenbasis
and an energy eigenbasis of $M$ form the table

$$
d_{ij}=\langle i,j|\rho_{BM}|i,j\rangle,\qquad
\sum_jd_{ij}=a_i,\qquad c=\sum_{i,j} v_j d_{ij}.
$$

One may restrict $B$ to the support of $\rho_B$ since the complementary
projector has zero expectation and $\rho_{BM}\ge0$. Embed that support
in $|u|$ dimensions, padding if needed. Order the cells by increasing
$u_i+v_j$ and call the resulting diagonal $q$. Leading eigenvalue
sums of $\rho_{BM}$ dominate its mass on **those** cells by the
projector argument. The order calculation gives

$$
\boxed{P_{\operatorname{sort}(u\oplus v)}(b)
\le \sum_{ij}(u_i+v_j)d_{ij}=P_u(a)+c.} \tag{B}
$$

Here $\oplus$ denotes the list of pairwise sums. No measurement in
this basis is performed. No single-use bound on the entanglement of
the isolated message is used. Reversing direction simply exchanges
the roles at the next node. The virtual eigenbasis can be chosen
afresh because the potential depends only on Schmidt values.

**Terminal step.** Sum local and crossing inequalities across the tree.
Internal potentials cancel. The root potential is zero. Thus
$\mu\ge\sum_\ell P_{E_{h(\ell)}}(s_\ell)$ on the actual leaves.
For a valid leaf of mass $p_\ell$, the matrix singular-value trace
inequality and weighted Cauchy–Schwarz give

$$
f_\ell^{\rm joint}
\le \left(\sum_{j\le m_h}\sqrt{\lambda_j s_{\ell j}}\right)^2
\le S_h(t)\left(P_{E_h}(s_\ell)+tp_\ell\right).
$$

The first inequality follows also by projecting the coefficient matrix
onto the first $k$ matched singular directions of the target. The
absolute partial trace is at most the sum of the $k$ largest singular
values of the leaf matrix by the variational principle. Sum by parts
with the decreasing target amplitudes. Plain Cauchy gives
$f_\ell^{\rm joint}\le p_\ell L_h$. Both bounds hold with zero on
the left for an abort. Sum the weighted inequality over all leaves
of each schedule, take its own supremum in $t$, and use nonnegativity.
This proves (A) without postselecting the cost at a previous crossing.

If only successful mass $p$ at conditional fidelity $F$ is known
under a hard cap, retaining just the nonnegative successful potentials
gives the stronger $\mu\ge pG_{\rm full}(F)$. Without extra source
constraints the bound is attained by a classical skip coin and a
valid strategy. For a trusted gap $\gamma$, rejection allowance $e$
and invalid mass $a$, require $f\ge[1-a-(e-a)/\gamma]_+$ and $a\le e$,
as in AT-01. A success-only TV statement requires its own success mass.

## 3. Sharpness and the one-message audit

Fix a deterministic schedule and enumerate its tuples by energy,
including ties. For an interior target use
$B=\sum_{j\le m}\lambda_j/(E_j+t)^2$ and probabilities
$p_j=\lambda_j/(B(E_j+t)^2)$. These are decreasing. The fidelity is
$S(t)^2/B$, the cost is $S(t)/B-t$ and the dual is tight.
The derivative of the log fidelity is $2(C/B-B/S)$ with
$C=\sum\lambda_j/(E_j+t)^3$. Cauchy gives $B^2\le SC$, strictly
unless all relevant energies coincide. As $t\downarrow0$ the
probability vector tends to normalized target masses on the ground
levels. Lower fidelity thresholds are free. If all relevant levels
are ground levels, that covers the whole feasible range.

At the upper endpoint write $L=\sum_{j\le m}\lambda_j$. Then
$tS(t)\to L$ and

$$
\frac{L}{S(t)}-t
=\frac{\sum_{j\le m}\lambda_j E_j/(1+E_j/t)}{tS(t)}
\longrightarrow \frac{\sum_{j\le m}\lambda_j E_j}{L}.
$$

The normalized first $m$ target masses attain this cost. If $f>L$
the dual diverges. These arguments handle degeneracy, truncation at
target rank and skipped messages. In particular the one-message
theorem in [the preparation](THEOREM.md) survives arbitrary downstream
local instruments. The proof of (A) bypasses any need to optimize a
separate conditional Schmidt vector per accepted leaf.

**Prefix circuit.** Place $p_j$ on the $j$th energy tuple. Let $P(x)$
sum the probabilities of words beginning with prefix $x$. Both
parties initially hold the empty prefix. At a nonzero prefix the
scheduled sender performs the coherent isometry

$$
|x\rangle\longmapsto
\sum_z \sqrt{P(xz)/P(x)}\ |xz\rangle|z\rangle_M .
$$

Different prefixes have orthogonal output supports. Complete
arbitrarily on unused prefixes. Move $M$ to the other party, who
appends its symbol coherently. Both now hold the same prefix, so
the next sender may be either party. No prefix is read or sent
classically. After all uses, amplitudes telescope to $\sqrt{p_j}$.
Local basis permutations and isometries decode the target Schmidt
vectors. The sum of message expectations is exactly the mean tuple
energy. This construction assumes the target is known and unrestricted
local isometries are available. It proves the matching upper bound for
each allowed deterministic direction string. Classical randomization
implements the mixture. Additional local storage and compilation costs
belong in a separate objective.

**A constrained reference can make the free optimum impossible.**
Give Alice the input half of
$\sqrt{3/4}|00\rangle+\sqrt{1/4}|11\rangle$, with the other half
$R$ isolated on her shore. Target the same state on $RB$. For a
single binary message of energies $0,1$, zero cost leaves an
$RB$-separable ensemble. For any subnormalized separable output
$\sigma$, its target overlap is at most
$\operatorname{Tr}(\rho_R\sigma_R)$ by bounding each Bob projector
by identity. Including the failure branches fixes the overall
reference, so the maximum is $\operatorname{Tr}\rho_R^2=5/8$,
attained by measuring Alice's label and sending it classically.
Free known-target preparation reaches $3/4$ at zero cost.

In fact projecting the message onto its ground state in a comparison
run leaves a separable subensemble whose $R$ marginal is bounded by
$\rho_R$. Complete that projection by retaining the other outcome to
see this order. The squared difference of the terminal purified
trajectory vectors is at most $\mu$ by contractivity, including all
flags. Taking the norm after projecting onto valid target outcomes
gives $\sqrt f\le\sqrt{5/8}+\sqrt\mu$. Thus even the infimum at
$f=3/4$ is strictly positive. In the separate flag test a coin sends
the input intact with probability $3/8$, otherwise measures it and
aborts. The all-run cost is $3/32$, conditional fidelity one and
joint overlap $3/8$. The original reference marginal is recovered
only after summing the branches as specified.

## 4. Expected counts and heterogeneous portfolios

With identical ports write $G_k$ for the $k$-fold price, including
$k=0$. The exact optimization for mean count at most $T$ is

$$
\inf \sum_k \pi_k G_k(y_k)
\quad\text{subject to}\quad
\sum_k\pi_k=1,\quad \pi_k\ge0,\quad
\sum_k k\pi_k\le T,\quad
\sum_k\pi_k y_k\ge f_*,\quad 0\le y_k\le L_k .
\tag{C}
$$

This is a convex perspective program in $(\pi_k,\pi_k y_k)$.
For fixed finite target rank it suffices to examine finitely many
counts. With one ground state and first positive energy of multiplicity
$d$, the first $r$ levels stabilize after $\lceil(r-1)/d\rceil$
uses, since one excitation may occur at any use. With $z>1$ zero
levels stop once $z^k\ge r$. A one-dimensional zero port never helps.
Discarding later uses in this optimization preserves all relevant
prices and weakly lowers the mean count. This reduction concerns the
optimal preparation problem. It is not an instruction to truncate an
actual adaptive trajectory.

For an explicit lower certificate choose $\alpha>0$ and
$t_k>0$ satisfying $\alpha S_k(t_k)\le1$. Then
$G_k(y)\ge\alpha y-t_k$. If $t_k\le\tau+\delta k$ for every count,
$\delta\ge0$, summation gives
$\mu\ge\alpha f_*-\tau-\delta T$. In the binary rank-four example
the lists stabilize at three uses. [frontier.py](frontier.py)
brackets the roots of $6S_k(t)=1$ by 80 rational bisections, uses
the upper endpoints and checks a common line through counts two
and three. At the fidelity attained by their fair mixture,
$T=5/2$, its primal and dual prices differ by less than $10^{-20}$.
No floating root estimate is needed for this certificate.

For heterogeneous ports the same formulation uses $h$ instead of $k$
and the actual vector of usage counts or other deterministic schedule
charges. A simultaneous constrained block with a specified cost
operator on a fixed admissible subspace is itself a port. Use the
compressed cost eigenvalues there. Several such blocks are allowed.
For independently transmitted registers one may also impose a **joint
hard cutoff** on the sum of their spectral labels. Require that on
each refined path the tensor expansion, resolving each moving wire
in its energy basis, has zero contribution from forbidden tuples.
Each fixed tuple leaves at most one product term from a product
start, by replacing each resolved transfer with a local bra and a
local ket. Thus rank is at most the number $d$ of allowed tuples.
For a cutoff these are the first $d$ levels, so (B) and the shorter
rank bound give exactly the truncated-list price. The prefix circuit
respects the support. This also handles a fixed selection inside a
degenerate boundary shell. A bound on mean total cost alone does
not imply such support. An arbitrary nonadditive joint operator
acting across time requires its own implementation model. A rank
bound for an arbitrary subset does not license replacing the first
$d$ costs with higher ones without another argument.

## 5. Closing the asymptotic gap

Consider the AT-01 rounded positive bosonic toy, a flat target of
rank $2^n$ and fixed $0<f\le1$. Write
$K=4(\zeta(4)/27)^{1/4}$ and $R_n=(n\log 2/K)^{4/3}$.
By the [parent counting proof](https://github.com/patrickdugan/hybrid-notebook/blob/1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f/research/tensor_geometry/arith_tensor_01/GEOMETRY.md)
a fixed $k\ge1$ gives $\log d_k(E)\sim K k^{1/4}E^{3/4}$.
The same calculation applies to the union of $k$ one-particle
alphabets. Hence the last required energy $e_{k,2^n}$ is
asymptotic to $R_n k^{-1/3}$. For any fixed $0<\eta<1$, the
fraction of the first $2^n$ levels with cost at most
$(1-\eta)e_{k,2^n}$ tends to zero exponentially in $n$. This follows
by subtracting the two leading log counts. In particular the perfect
mean cost has the same asymptotic as the last energy.

Uniformly for $0\le y\le1$,
$G_k(y)/R_n=k^{-1/3}y+o(1)$ for each fixed $k\ge1$.
For the lower bound take $t=1$ in the finite dual. The low fraction
above contributes exponentially little to $S_k(1)$. All other
reciprocals are at most $1/(1+(1-\eta)e_{k,2^n})$ and all are at
least $1/(1+e_{k,2^n})$. Let $\eta$ tend to zero. The lower bound
is $y/S_k(1)-1$. For the upper bound mix the perfect state with a
free product state using perfect weight $y$. This overshoots a
lower threshold by at most $2^{-n}$.

**Hard cap.** The exact theorem gives
$\mu_{\min}/R_n\to f T^{-1/3}$ for an integer cap $T\ge1$.
There is no adaptive improvement at any finite rank either.

**Mean count.** Let $g$ be the continuous piecewise-linear function
joining $(k,k^{-1/3})$ at positive integers. Then for fixed real
$T\ge f$ the sharp answer under a mean constraint is

$$
\boxed{\lim_{n\to\infty}\mu_{\min}/R_n=f\,g(T/f).} \tag{D}
$$

If $T<f$, feasibility eventually fails since
$f\le\Pr(k>0)+2^{-n}\le T+2^{-n}$.
For the upper bound, skip with probability $1-f$ and otherwise
perform perfect preparation at the two adjacent integer counts with
mean $T/f$, using one count at an integer. For the lower bound use a
supporting line $a-bx$ of $g$ at $T/f$, choosing the adjacent segment
so $b>0$. Such a line supports all integer values by convexity of
$x^{-1/3}$. Only finitely many $k\ge1$ have $a-bk>0$. On these,
uniformity in $y$ gives
$G_k(y)/R_n\ge (a-bk)y-o(1)\ge ay-bk-o(1)$.
On the remaining positive counts the last inequality with zero
error follows from nonnegative cost and $y\le1$. At zero count,
$y\le2^{-n}$. Thus (C) gives at least
$a f-bT-o(1)=f g(T/f)-o(1)$, even for $n$-dependent policies
with no common finite count cap. The argument does not exchange an
asymptotic with an unbounded count sum.

When $T/f$ is integral this equals $f^{4/3}T^{-1/3}$. Otherwise the
discrete interpolation makes it strictly larger than that smooth
entropy coefficient. At integer $T$ and $0<f<1$ it is strictly below
$fT^{-1/3}$. These statements distinguish whole transmissions from
a continuously divisible resource. They are conditional on the toy
spectrum, the stated preparation freedom and the assigned cost.
Neither a gravity spectrum nor a universal thermodynamic price is
inferred.

**A finite separation.** Use a rank-256 flat target and two sends
on average. A fair coin skips with a matched product output or uses
four toy ports perfectly. The first 256 joint levels of four ports
occupy shells with counts $(1,4,14,64,173)$. Thus the mean price is
$229/128$ at fidelity $257/512$. With a hard cap of two, the counts
are $(1,2,5,22,50,134,42)$. The dual at $t=1/10$ gives at least
$4945916851/2705704096>229/128$. This is a certified strict
comparison with the fixed batch, achieved without feedback.

## 6. Domains, limits and heat constants

The finite proof uses no entropy continuity assumption. It also
extends to discrete nonnegative spectra with finite sublevel counts
on separable spaces, finite-depth instruments with countably many
Kraus outcomes, and finite expected cost. Use trace-class marginals.
Restrict each receiver to the support of its marginal and embed its
eigenvectors into the virtual index set. Append zero coordinates as
needed, or take a countably infinite basis on the support if the rank
is infinite. For a countable port with an unused kernel, order the
positive eigenvalues of a state for its decreasing mass sequence,
padding a finite sequence by zeros. Unused zero-mass directions of an
infinite-rank state have no effect on prefix inequalities. The
energy cells themselves remain countably ordered because a finite
product of these spectra has finite sublevels. Replace the finite
prefix identity by the nonnegative series
$u_1\|s\|_1+\sum_{k\ge1}(u_{k+1}-u_k)\sum_{i>k}s_i$.
Tonelli gives the same diagonal bound and the same average local
decrease. The target still has finite rank. The attaining circuits
need only finitely many tuple labels. For a stopping tree with
almost-sure finite termination, apply the potential bound to its first
$N$ levels, keeping terminated nodes and dropping the nonnegative
unfinished potential. Let $N$ grow by monotone convergence. A hard
bound on expected uses allows arbitrarily large finite stopping times,
but infinite sequences of local operations require a separately
specified terminal law.

**Additional credits.** Initial pure Schmidt rank $d_0$ can be
credited by starting with $d_0$ zeros in the virtual list.
For a complete additional nonlocal instrument $(K_i)$ with finite
operator Schmidt ranks at most $s_i$ on respective outcomes,
replicate each old cost $s_i$ times on outcome $i$. To see why this
suffices, truncate the parent ket $x$ to its leading $k$ Schmidt
terms $x_k$ without normalization. Each $K_i x_k$ has rank at most
$ks_i$. Thus the tail of $K_i x$ beyond $ks_i$ is at most
$\|K_i(x-x_k)\|^2$ by best low-rank approximation. Summing over
outcomes gives at most $\|x-x_k\|^2$ by completeness. The old gaps
occur precisely at the replicated indices $ks_i$. Multiplying these
tail inequalities by their nonnegative gaps proves average decrease.
Zero maps can be omitted. This gives a conservative relaxation for
extra credited resources, without promising attainability. Use the
operator credit or its routed implementation once. The exact
unrestricted preparation frontier above assumes product inputs
and no such extra operations.

**Global heat bound.** At integer cost $m\ge1$, the rounded toy has
$G(m)=\sum_{k=1}^m(1+J_k)^2$, where $J_k(J_k+1)\le k(m-k)$
and $J_k$ is maximal. Thus
$G(m)\le(m^3-m)/6+m(m/2+1)\le m^3$ for $m\ge2$.
At one the count is exactly one, and the real bound follows by
flooring. Integration against $t e^{-tx}$ bounds the one-particle
Laplace sum by $6t^{-3}$. Expanding the bosonic log partition
function gives $\log Z(\beta)\le6\zeta(4)\beta^{-3}$ globally.
This improves the safe preflight multiplier $27/2$. The asymptotic
multiplier one **fails** globally. At $\beta=3$ the first oscillator
alone gives $\log Z>e^{-3}>(4/11)^3>\zeta(4)/27$, using
$e<11/4$ by the exponential series and
$\zeta(4)\le1+1/16+\int_2^\infty x^{-4}dx=53/48$.

**Optimization check.** In the heat bound of [Theorem 3](THEOREM.md)
put $B=TA$ and $\beta_*^p=(p+1)B/J$ for positive $B,J,p$.
At $x=\beta_*/\beta$ the expression $(J-B\beta^{-p})/\beta$
equals $B\beta_*^{-p-1}((p+1)-x^p)x$. Convexity of $x^{p+1}$
at one makes the parenthesis times $x$ at most $p$, with equality
at one. The Lean proof checks this normalized optimization for
natural exponents by polynomial induction, including the cubic case.
