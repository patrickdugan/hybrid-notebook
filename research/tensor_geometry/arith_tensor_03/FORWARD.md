# A finite assignment program for the forward frontier

Use the model and all-run normalization of [the preparation](THEOREM.md).
Restrict to the support of the input, dimension $r$, and take its
Schmidt basis. Put $L=\operatorname{diag}(\sqrt{\lambda_i})$.
Each allowed forward schedule $h$ has $d_h\le r$ relevant levels
$e_{hj}$ in increasing order, already including multiplicities and
any mandatory schedule fee. These are the first $r$ or fewer entries
of the sorted tuple list. A zero-send option is a one-level schedule.
Any finite menu and linear restrictions on its actual probabilities
are permitted. The sender may select a schedule by a local instrument.
An early independent coin constraint would define a different problem.

**Result.** Commuting reference ensembles suffice. This follows from
a reduction that also bounds arbitrary noncommuting inputs to the
variational program. It does not rely on pinching preserving passive
energy.

For each injection $I:\{1,\ldots,d_h\}\to\{1,\ldots,r\}$ allocate
masses $x_{hIj}\ge0$ and write

$$
m_{hI}=\sum_j x_{hIj},\quad
G_I(x)=\left(\sum_j\sqrt{\lambda_{I(j)} x_j}\right)^2.
$$

The optimum is the minimum of

$$
\sum_{h,I,j}e_{hj}x_{hIj},\qquad
\sum_{h,I,j:I(j)=i}x_{hIj}=\lambda_i,\qquad
\sum_{h,I}G_I(x_{hI})\ge f_* . \tag{1}
$$

Impose the schedule restrictions on $\pi_h=\sum_I m_{hI}$.
This is a finite convex problem. Each cross term uses
$\sqrt{x_jx_k}$, represented by $z_{jk}\ge0$,
$z_{jk}^2\le x_jx_k$ and a positive coefficient in the overlap
constraint. This is a rotated second-order cone. The feasible
masses are bounded and closed. A feasible minimum exists.

## From a general leaf to assignments

Refine the protocol histories, local discards and aborts. Each valid
terminal pure leaf on $RB$ has a subnormalized marginal $S$ on $R$.
Its rank is at most $d_h$ by the cut rank bound. The sum of all
marginals, including failures, is $\rho=L^2$. AT-02 gives a **global**
lower bound by the sum of passive prices. One way to see it is to
assign decreasing Schmidt masses to the increasing list of costs
already used. A local measurement decreases this quantity on average
by the leading-projector inequality on the other shore. At receipt,
in the receiver's old eigenbasis and the message cost basis, the
diagonal has row sums equal to the old Schmidt masses. The expected
pair cost is the old price plus the actual crossing cost. The new
ordered eigenvalues dominate any such diagonal on every prefix,
including the order by pair cost. Summing the gap inequalities and
then telescoping proves the bound. This reasoning charges the
actual use. It grants no conditional lower bound on a previous
payment given a later choice. A fixed fee simply adds to the final
cost on every leaf of that schedule.

Factor $S=XX^\dagger$ with $X$ an $r$ by $d_h$ matrix whose columns
are orthogonal and arranged by decreasing norm. Use zero padding.
The passive cost is $\sum_{ij}e_{hj}|X_{ij}|^2$.
The largest possible squared overlap is

$$
\|LX\|_1^2=
\max_{U^\dagger U=1}\left|\sum_{ij}
\sqrt{\lambda_i}\,\overline{U_{ij}} X_{ij}\right|^2, \tag{2}
$$

by the singular value decomposition, completing an isometry on zero
singular directions. This is the squared version of the purification
identity in [Watrous, Theorem 3.22](https://cs.uwaterloo.ca/~watrous/TQI/TQI.3.pdf).
It bounds the actual leaf even if that leaf is misaligned.

Choose a maximizing $U$. The table $W_{ij}=|U_{ij}|^2$ is a
convex combination of injections with weights $q_I$. Complete
$U$ to a unitary, apply the doubly stochastic decomposition and
drop the added columns
([Watrous, Theorem 4.28](https://cs.uwaterloo.ca/~watrous/TQI/TQI.4.pdf)).
For each selected cell $i=I(j)$ with $q_I>0$, allocate

$$
x_{Ij}=q_I |X_{ij}|^2/W_{ij}.
$$

The denominator is positive. Summing the masses on each covered cell
returns $|X_{ij}|^2$. For a cell with $W_{ij}=0$, put its
$|X_{ij}|^2$ in a separate singleton allocation using any injection
containing that cell, with all other masses zero. Such a cell had
zero contribution in (2). The triangle inequality followed by
Jensen for the square shows that (2) is bounded by

$$
\left(\sum_I q_I\sum_j\frac{\sqrt{\lambda_{I(j)}}|X_{I(j),j}|}
{\sqrt{W_{I(j),j}}}\right)^2
\le\sum_I G_I(x_I)
$$

where zero-weight terms are omitted. The singleton allocations only
increase the bound. Trace, diagonal marginal, schedule mass and
cell cost have all been preserved. Summing across leaves now gives
the *full* required marginal because $\rho$ is diagonal. We have
changed individual leaf marginals. Treating each separately as
unchangeable would invalidate the reduction.

For an unflagged lower threshold we may replace invalid outputs by
ordinary ones and count any extra overlap. For a prescribed success
mass keep failure allocations separate with zero overlap. They may
be refined to singletons in a ground column, preserving any required
schedule mass and weakly decreasing price. Merge allocations of
each type by homogeneity and concavity of $G_I$. This proves the
lower bound for any directions.

**Implementation.** For allocation $h,I$ Alice uses
$K=\sum_j\sqrt{x_{hIj}/\lambda_{I(j)}}|j\rangle\langle I(j)|$.
The marginal equations give completeness, including abort maps.
The outcome probability is $m_{hI}$. Encode each $j$ as its assigned
energy tuple and send the digits. Bob decodes $j$ to $I(j)$.
All coherences within each branch survive. Its overlap contribution
is exactly $G_I$. Multiple forward sends require no adaptive traffic
after this first instrument. No unknown state is copied. If an
allocation is out of passive order the declared encoding still
pays its stated cost. Sorting can only improve it.

**Complex conventions.** More generally for a desired coefficient
matrix $Z$ with reference rows, $LK^T=Z$. Thus
$K^\dagger K=(L^{-1}ZZ^\dagger L^{-1})^T$.
Completeness uses the transpose of the sum. Substituting an adjoint
for this transpose can give a wrong imaginary off-diagonal. Extend
on the kernel of the input by a separate zero-probability operation.
The pre-reduction hull uses $r^2-1$ real coordinates for a normalized
Hermitian marginal, two for cost and overlap and $b$ schedule statistics.
Affine elimination of one weight at a time reduces any convex
combination to at most $r^2+2+b$ points. This count assumes a
finite menu, with extra herald observables counted explicitly.

## A common witness

For $t>0$, let $U_0=\operatorname{diag}(u_i)$ be a Hermitian price.
For every schedule and injection require

$$
u_{I(j)}+t e_{hj}>0,\qquad
\sum_j\frac{\lambda_{I(j)}}{u_{I(j)}+t e_{hj}}\le1. \tag{3}
$$

Weighted Cauchy gives $G_I(x)\le\sum_j(u_{I(j)}+t e_{hj})x_j$.
Equivalently (2) obeys the bound directly since its Cauchy factor
is a convex combination of these sums. This proves the requested
operator inequality with $a=1/t$ and $Y=U_0/t$. Schedule surcharges
$\delta_h$ in cost units replace $e_{hj}$ by $e_{hj}+\delta_h$.
For constraints $A\pi\le b$ take $\delta=A^T\eta$, $\eta\ge0$,
and subtract $\eta^Tb$ in the resulting cost lower bound.
Equality constraints use unrestricted multipliers.

The tests are also necessary for the corresponding universal
diagonal inequality. A one-cell input forces positive denominators
when $a>0$. Within each injection take
$x_j=\lambda_{I(j)}/(u_{I(j)}+te_{hj})^2$ to force (3).
For a fixed price of energy, the normalized fidelity maximization
dual follows by separating the compact convex set of attainable
mass, energy and overlap statistics with downward overlap and upward
cost slack. More explicitly, maximize overlap subject to a trial
cost cap $M$. Assign the multipliers $u$ to row masses and $t\ge0$
to cost. After removing those constraints each nonnegative block
can be scaled freely, so its Lagrangian supremum is zero exactly
when (3) holds, and infinite otherwise. This gives the infimum of
$\lambda\cdot u+tM$ (plus any schedule terms). To see no gap, take
the cone of these statistics generated by trace-one allocations
and the slack directions. Convergent row masses bound the total
allocation weight. Compactness then bounds the allocations'
remaining coordinates and hence the slack magnitudes. The cone is
closed. Separating a point with the same feasible data but strictly
higher fidelity gives a strictly positive overlap multiplier, which
can be normalized to one. Endpoints can require limits. For
$t=0$ this test also contains the hard-dimension dual. Positive
$t$ yields a price certificate at any requested threshold.

If success weight $p$ is specified and failure can skip for free,
reserve masses $l_i\ge0$ with $\sum_i l_i=1-p$ outside the valid
blocks. Require $u_i\ge B$ on all labels. Then

$$
\mu\ge (f_*-\lambda\cdot u+B(1-p))/t. \tag{4}
$$

Here $f_*=pF_{\rm success}$ uses the unconditional normalization.
If failure schedules are compulsory, retain their actual fees
and include their masses in the schedule constraints. Replacing
every conditional marginal by the original $\rho$ would discard
the filtering freedom. Perfect all-run fidelity instead forces
every positive leaf to realize the same target, giving the passive
price of $\rho$ for a sufficient fixed forward portfolio.

## What the solver certifies

[prices.py](prices.py) uses a numerical perspective dual search with
variables $\alpha=1/t$, $Y_i=u_i/t$ and optional abort price.
Nonnegative least squares on candidate active assignments estimates
the equality profiles. This step carries no proof weight. The code
repairs row masses and the successful trace exactly, and may mix in
the hard strategy for an interior overlap threshold. It evaluates
each primal square root downwards by integer square root. A common
rational enlargement of $u,t$ repairs every reciprocal inequality.
The standalone verifier reconstructs every assignment, exact price
and failure mass from the archived rational strings. Permutations
within degenerate levels are interchangeable.

The finite program applies at all ranks. The numerical search is
intended for interior points with small menus, some zero ground,
and no extra linear constraints beyond the optional success mass.
It can fail to find a tight certificate. The exact verifier checks
what it returns. It enforces a specified bracket width separately
for the published cases. Closed endpoint formulas and the full
program do not depend on numerical convergence.

## Exact energy at maximum dimension-limited fidelity

For one fixed list, even the truncated endpoint admits a rational
price formula for rational input weights and energies. Take the
threshold $\ell,\theta$ from [the hard theorem](THEOREM.md).
Define $q_i=1$ on the head, $q_i=\lambda_i^2/\theta^2$ on the
tail and $m_i=\lambda_i/q_i$. Order all labels by **decreasing
$m_i$**, which need not be decreasing $\lambda_i$.
Let $P_k$ be the mass of the first $k$ units of length in the
concatenated intervals of lengths $q_i$ with densities $m_i$.
If $d$ is the number of relevant levels, the exact optimum at $F_d$ is

$$
e_1+\sum_{k=1}^{d-1}(e_{k+1}-e_k)(1-P_k).
$$

**Necessity.** The assignment reduction preserves or improves
overlap, so at maximal overlap every nonzero allocation must
saturate the hard dual. Its injection selects the $d$ largest
ratios up to ties. All strict head labels occur. Equality in
weighted Cauchy forces the masses on selected labels to be
$w m_i$ for a common branch coefficient $w$, since the
Cauchy profile is proportional to $\lambda_i/y_i^2$.
The row totals force the summed coefficients for label $i$
to equal $q_i$. Summing over all labels gives $\sum w=1$.
Hence the first $k$ columns have at most $k$ units of total
length, with at most $q_i$ of each density. Filling highest
densities first bounds their mass by $P_k$.
Summation by parts gives the claimed lower bound.

**Sufficiency.** Apply the systematic sampler to these intervals
in their new order. For phase $u\in[0,1)$ select the labels
at $u,u+1,\ldots,u+d-1$ and assign them in that order.
The first $k$ points sample exactly the first $k$ units on
average. Assigning masses $w m_i$ on each phase interval
therefore saturates every $P_k$ at once. This also handles
threshold ties because every interval of length one is selected
almost surely. The branch overlap equals $w F_d$.
For $(4,2,1,1)/8$ and levels $0,1$, this gives
$P_1=7/12$ and price $5/12$ at
$(1/2+\sqrt{3/32})^2$.

The entry point `prices.fixed` compares a rational threshold
with both exact radical endpoints by sign and squaring. It
returns infeasibility, a zero-price strategy, a maximal-overlap
strategy, or an interior bracket. The string `max` selects the
upper endpoint even when its fidelity is irrational.
