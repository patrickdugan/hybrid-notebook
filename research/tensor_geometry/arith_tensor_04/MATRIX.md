# What the two matrix families certify

## Single filter

Consider [the preparation witness](THEOREM.md) for a finite positive-fee
menu. Work on the positive support of $\rho$, and take $0<W\preceq I$.
The analytical filter acts on the reference, never on the hardware.
It commutes with every permitted operation. For the **filtered**
pure history, either side of the cut gives the same nonzero spectrum.
For a local split use the marginal on the untouched side. Its pieces
sum to that marginal, and the passive price is a minimum of linear
forms, hence decreases on average. For a transfer use the receiving
side, which may include the reference. Evaluate its extended price
in the old eigenbasis times the entry energy basis. The old reduction
is unchanged on tracing out the incoming message, and the increase
is at most the filtered entry expectation. The operator
$(I-W)\otimes H_{\rm entry}$ is positive, so this expectation never
exceeds the actual charge. This proves the crossing argument in
both directions, including degeneracies, without assigning an actual
gate to the reference. At a terminal refine all discards, use the
singular-value trace inequality against the inverse-filtered target,
then weighted Cauchy. Along a path each use fee pays for increasing
the offset by the fee times the filtered mass. All leaf masses,
including failures, contribute to the linear offset.

**Pinching audit.** With $\lambda_i$ the ordered reference eigenvalues,
the inverse-filtered squared Schmidt spectrum equals the eigenvalues
of $X=\rho^{1/2}W^{-1}\rho^{1/2}$ by exchanging the factors of a
Gram product. For any vector $b$,

$$
b^\dagger W^{-1}b
=\sup_x(2\operatorname{Re} b^\dagger x-x^\dagger W x).
$$

Completing the square proves the identity and hence operator convexity
of the inverse. Each sum of the largest $k$ eigenvalues is the maximum
of the trace over rank-$k$ projections, by diagonalization. Thus it
is convex and order preserving. Any nonnegative decreasing list of
weights is a nonnegative linear combination of these prefix indicators.
In particular this covers $1/(u_j+t)$ padded with zeros. Average
over independent diagonal sign matrices in a fixed eigenbasis of
$\rho$. They leave the spectrum of $X$ and the root trace invariant
before averaging. Convexity proves that replacing $W$ by its diagonal
can only decrease each weighted spectral test. Positivity and the
identity bound survive. This argument applies to complex filters and
repeated eigenvalues, without a commutation hypothesis.

Set $z_i=\lambda_i/W_{ii}$. Sorting $z$ decreasingly preserves
$z_i\ge\lambda_i$ by order statistics. Pairing the largest $z_i$ with
the largest $\lambda_i$ minimizes $\sum_i\lambda_i^2/z_i$ by exchanging
inverted pairs. This proves the reduction for a single common filter
and every fixed slope $\alpha>0$ and offset $a>0$.

### Exact verification of the convex search

[filters.py](filters.py) minimizes $J(z)=a\sum_i\lambda_i^2/z_i$
under the sorting and lower constraints above and the schedule rows

$$
\sum_{i=1}^{\min(r,|u_h|)}\frac{\alpha z_i}{u_{h,i}+a+\mathrm{fee}(h)}
\le 1 .
$$

The empty row gives $z_i\le a/\alpha$. Retain only count vectors
of total fee below $(r-1)a$. All later rows are automatic since
$\alpha\sum z_i\le ra$. The first $r$ entries of an additive
convolution suffice since adding the minimum next price to the old
prefix yields $r$ no larger entries than any excluded one, with ties
counted. Zero fees are rejected by this enumerator. A violation by
$z=\lambda$ proves infeasibility by row positivity.

Write all rows as $Gz\le b$. A numerical minimizer suggests a rational
point $z$ repaired toward $\lambda$ and nonnegative multipliers $m$.
Check every inequality exactly. For gradient $g=\nabla J(z)$ and
$res=g+G^T m$ a lower bound on the fixed-pair minimum is

$$
J(z)-g^T z-m^T b+\sum_i\min(res_i\lambda_i,res_i a/\alpha).
$$

This follows from the tangent to $J$, adding the nonpositive
Lagrangian penalty at a feasible argument, then minimizing the
remaining linear form over its box. Thus stationarity tolerances
cannot turn an infeasible witness into a certificate. The feasible
point gives the **upper** bound on the scalar score, hence the price
lower bound $\alpha f_*-J(z)$.

The grid uses $\alpha=26/20,\ldots,52/20$ and
$a=\alpha/2+j/40$ for $0\le j\le12$. Of 351 pairs, 285 are feasible.
The best certified price is about 0.826004036373 at $(41/20,41/40)$.
Its fixed-pair width is below $2.23\cdot10^{-13}$ and the widest is
below $1.59\cdot10^{-7}$. The 351-point search does not certify the
best outer parameters. There is a structural ceiling. Any converse
unchanged by reversing the ternary port also holds with that port
forward. There direct perfect transfer costs $11/10$. Mixing with
classical reconstruction at $19/50$ reaches the target for $143/155$.
That ceiling, about 0.92258, is below the proven lower endpoint
for the actual direction. Improving the outer search cannot close
this discrepancy.

### Controls

* For hard dimension $d$ use $W_i=\min(1,\lambda_i/\theta)$ where
  $\ell$ head entries exceed the threshold and
  $\theta^2=\sum_{i>\ell}\lambda_i^2/(d-\ell)$ in one-based indexing.
  Both factors in the rank-only product equal
  $\sum_{i\le\ell}\lambda_i+(d-\ell)\theta$. The parent constructs
  a distribution on size-$d$ supports keeping the head and including
  tail label $i$ with probability $\lambda_i^2/\theta^2$. On a support
  of weight $w$, squared diagonal Kraus entries are $w$ on the head
  and $w\theta^2/\lambda_i^2$ on selected tail labels. This matches
  the product exactly. Replay tests all seven dimensions of two
  nonflat sources against the pinned parent.
* At $(3/4,1/4)$ and threshold $17/20$, binary gap one, the weighted
  lower bound $193/6000$ exceeds twice the freely chosen target
  cost upper bound $2/125$. The actual fixed-reference forward
  optimum is about 0.0727998127. At slope one in the reusable
  rank-three benchmark the original $W=2\rho$ still certifies exact
  scalar value $19/50$, checking only three schedules.
* For the ordered qubit example the parent reverse binary gap is
  $4/5$, the optional following forward gap $1/50$ and the source
  $(17/20,3/20)$. The feedback circuit achieves at least
  0.957659855956 with forward request probability $1/2$ and entry
  cost 0.042. Under the same mean cap and budget the preselected
  ceiling is below 0.953887. Replacing that cap by a forward fee
  $11/50$ gives cost 0.152 and preselected ceiling below 0.954244.
  In that second contract the parent ordered certificate at its
  own threshold 0.957669611539… has price 0.148805009520… within
  $2\cdot10^{-15}$. A direction-blind test could use the first
  port as forward with smaller population $1/8$ at cost 0.1 and
  exceed both thresholds, by the forward qubit formula. These
  comparisons replay [the parent](https://github.com/patrickdugan/hybrid-notebook/tree/10d8152e92175b3fb9bd67f4a89eb18523b8cb9b/research/tensor_geometry/arith_tensor_03)
  directly using [the pinned inputs](INPUTS.zip).

### Residual and failure checks

The two-way numerical test starts with the specified purification and
alternates F and R in either order, with a complex isometry at each
crossing and a complete complex instrument after it. Outcomes stop
with a failure flag or continue to a valid discard-and-prepare output.
One Kraus operator is exactly zero. The test reduces each use fee by
0.01, keeping the old witness offset. The resulting Bellman residual
is bounded by 0.01 times the reach mass by the crossing proof.
At slope one the cheapest modified fee is 0.49, so the preparation's
pruned-tree bound is $19/50+1/49$ for that scalar support. The code
also checks the tighter trajectory-specific inequality using the
actual sum of send probabilities. It checks crossing and local
monotonicity for a separate noncommuting filter without assuming that
filter passes the terminal menu test.

## A general one-reverse result

The common ordered basis in [the direction proof](DIRECTION.md)
has a further use. Suppose there is just one reverse slot of dimension
$r$ equal to the source rank, no other quantum transfers, and arbitrary
free local operations and classical communication. Fix a positive
target distribution $\lambda$ and decreasing seed spectrum $p$.
For a diagonal prehistory with normalized masses $s$ the exact best
overlap after the reverse is the finite concave maximization

$$
\max_{x\ge0}\sum_{\pi\in S_r}
  \left(\sum_i\sqrt{\lambda_i x_{\pi i}}\right)^2,
\qquad \sum_{\pi:\pi(i)=j}x_{\pi i}=s_i p_j .
$$

For a general prehistory of the same diagonal this is an upper bound.
The maximum exists by compactness. The summands are linear plus
nonnegative multiples of geometric means. For attainment allocate
fractions $x_{\pi i}/(s_i p_{\pi(i)})$ in the permutation measurement
using $r$ Fourier phases. Allocate zero-supply cells arbitrarily with
unit total fraction. The completeness and correction proof is exactly
the one in the qutrit construction.

**Converse.** Let $F(c)$ be this allocation maximum with arbitrary
nonnegative cell supplies $c_{ij}$. Its hypograph on the orthant is
a closed convex cone by homogeneity, concavity and compactness of
allocations for bounded supplies. Separate $(c,F(c)+\epsilon)$ from
this cone. The reward coefficient must be strictly positive when
oriented toward the point, since $(c,F(c))$ belongs to the cone.
Divide by that coefficient. The result is a linear majorant $v$
with $v\cdot c<F(c)+\epsilon$. Concentrating supply on one cell
gives $v_{ij}\ge\lambda_i>0$. Concentrating on one permutation shows

$$
\sum_i \lambda_i/v_{i,\pi(i)}\le1.
$$

Indeed maximize the squared inner product in the corresponding
weighted norm by taking $\sqrt{x_i}$ proportional to
$\sqrt{\lambda_i}/v_{i,\pi(i)}$. Conversely these tests suffice
by weighted Cauchy on every summand.

To obtain ordered rows simultaneously put $z_{ij}=\lambda_i/v_{ij}$
and take a maximum-weight permutation $\pi$. On labels put an edge
$k\to i$ of weight $z_{i,\pi(k)}-z_{k,\pi(k)}$. No cycle has positive
weight, by permuting the assigned columns around that cycle. Let
$A_i$ be the maximum path weight ending at $i$, allowing any starting
vertex and empty path. Removing nonpositive cycles bounds this
maximum by simple paths. Put $B_{\pi(k)}=z_{k,\pi(k)}-A_k$.
Then $A_i+B_j\ge z_{ij}$ and $\sum A+\sum B\le1$. Shift the offsets
to make $\min B=0$, so all $A_i>0$. Replacing $v_{ij}$ by
$\lambda_i/(A_i+B_j)$ decreases it entrywise. Sort columns to put
the largest $B_j$ first. Since $p$ decreases, this minimizes every
row's dot product with $p$ and preserves the assignment tests.
For product supply $s_i p_j$ the resulting ordered witness costs at
most $F(c)+\epsilon$. The matrix lemma bounds **all** free
continuations by this value, even with coherent reference blocks.
Let $\epsilon$ decrease to zero.

To optimize prehistories it therefore suffices to mix diagonal
posteriors $s$ of mean $\lambda$ and choose the seed per posterior.
For weights $w$ the prefilter entries $\sqrt{w s_i/\lambda_i}$
give a complete instrument. Entry energy is minimized in the ordered
energy basis. A no-send option has value $\sum_i s_i\lambda_i$ by
measuring the label and preparing it. This eliminates the unbounded
classical history from this one-slot optimization. It leaves a
continuous search over posteriors and spectra. The second-send
inequality (R) in the benchmark is additional and need not hold in
a different network. No general completeness claim for repeated
ports follows.

## Mixed directions at ranks three through six

For the flat rank-$r$ examples take reusable F levels $(0,1/2)$
and R levels $(0,1/2)$ for $r=3,4$ or $(0,1,3/2)$ for $r=5,6$.
Every use costs one in fees. Choose offset $a=2$ at rank three and
one otherwise. Six count vectors below the exact automatic threshold
suffice in each case. The tightest constraint for $W=I$ admits
one F and one R. Among the $r$ cheapest product cells of energies
$u_i$, take squared amplitudes proportional to $(a+2+u_i)^{-2}$.
Alice prepares correlated first digits with prefix probabilities and
sends one copy forward. Bob uses his digit as coherent control to
prepare correlated second digits from the conditional probabilities,
then sends one copy back. Both sides have the same pair of labels.
Relabel the occupied cells and teleport by a complete rank-$r$
Bell measurement with classical corrections. For the flat reference,
the overlap is $(\sum_i\sqrt{p_i})^2/r$ and the energy is
$\sum_i p_i u_i$. The choice of amplitudes saturates weighted Cauchy.
The scalar score equals $a$ exactly. The depth-two construction and
the unlimited converse coincide. [instruments.py](instruments.py)
also replays all $r^2$ effective channel Kraus maps at each rank.
