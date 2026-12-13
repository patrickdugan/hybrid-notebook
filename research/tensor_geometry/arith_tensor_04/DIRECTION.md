# A direction-aware certificate with free classical communication

For the menu below and all-run squared fidelity at least $9/10$, the
infimum of the expected excitation plus fees is in

$$
[0.949181111052721,\ 0.949181111055794089688427].
$$

Both endpoints are exact rationals. This result is for the supremum
or infimum over **all finite adaptive protocols** under the stated
contract. The proof checks arbitrary complex local instruments, either
first direction, reuse and stopping. It does not enumerate protocols.

## Contract and result

Alice holds the input $A$ of the purification
$|\psi\rangle=\sum_{i=0}^2\sqrt{\lambda_i}|i\rangle_R|i\rangle_A$,
$\lambda=(1/2,3/10,1/5)$. The target replaces $A$ by Bob's output.
No operation acts on the reference $R$. All matrices below use its
fixed target basis as mathematical coordinates. Bob initially holds
a product state conditional on shared randomness. There is no shared
entanglement or other quantum channel. Free classical histories are
dephased. All local operations are ideal. Each independent noiseless
forward send F has levels $(0,1)$ and fee $1/2$. Each reverse send
R from Bob has levels $E=(0,1/2,1)$ and fee $3/4$. Reuse is unlimited.
Here R in a schedule denotes a reverse send. Charge expected entry
energy and the full fee on each use, with its reach weight. Separate
simultaneous independent sends can be serialized without extra cost.

A complete instrument includes failures. Let $f$ be the sum over valid
leaves of the target projection against the subnormalized output.
Failure has zero overlap and retains its marginal in the total.
Let $C$ be total expected charge. We prove

$$
\alpha f-C\le y\cdot\lambda=0.850465757817245,\qquad
\alpha=1.99960763207774,
$$

$$
y=(0.99980381604089,\ 0.71919526891508,\ 0.67402634561138).
$$

Thus $C\ge\alpha(9/10)-y\cdot\lambda$. The controller below attains
the right endpoint of the price interval and loses at most
$2.007\cdot10^{-12}$ in the displayed scalar objective. The proof
does not assume that its measurement, seed, or even its direction
is optimal.

## A one-send controller

Use the exact [plan and cover](COVER.json) and [verifier](qutrit.py).
Put $k=0.117365350762$ and
$p=(0.528460272124,0.292288951719,0.179250776157)$.

1. Alice tests with diagonal Kraus operators
   $\operatorname{diag}(\sqrt{k/\lambda_0},0,0)$ and
   $\operatorname{diag}(\sqrt{1-k/\lambda_0},1,1)$.
   For the first outcome Bob outputs zero. This is a **valid** output
   of probability $k$ and joint contribution $k\lambda_0$.
   For the second, the remaining masses are
   $m=(\lambda_0-k,\lambda_1,\lambda_2)$.
2. On continuation Bob prepares
   $\sum_j\sqrt{p_j}|j\rangle_B|j\rangle_M$ and sends $M$ on R
   ordered in the energy basis. Alice holds $A,M$. Write
   $h_\pi$ for the six flow entries in lexicographic permutation
   order, $H_{ij}=\sum_{\pi(i)=j}h_\pi$ and
   $t_{\pi i}=h_\pi/H_{i,\pi(i)}$. All cells have $H_{ij}>0$.
   These weights allocate each cell. They are **not** outcome probabilities.
3. With $\omega=e^{2\pi\mathrm{i}/3}$, Alice uses the bras

$$
\sum_i \omega^{\ell i}\sqrt{t_{\pi i}/3}\,\langle i,\pi(i)|,
\qquad h_\pi>0,\quad\ell=0,1,2.
$$

The phase sum kills cross terms. In each cell the fractions sum to
one, proving completeness. Alice sends the outcome and Bob applies
$|\pi(i)\rangle\mapsto\omega^{-\ell i}|i\rangle$. For
$x_{\pi i}=m_i p_{\pi(i)} t_{\pi i}$ the corrected map from the
original input is diagonal with entries
$\sqrt{x_{\pi i}/(3\lambda_i)}$. Each sign or phase has probability
$\sum_i x_{\pi i}/3$. Together with the first outcome the squared
maps sum to identity, including on coherent inputs. No branch needs
another copy of the input. All 16 nonzero outcomes are accepted.

$$
f=k\lambda_0+\sum_{\pi:h_\pi>0}
       \left(\sum_i\sqrt{\lambda_i x_{\pi i}}\right)^2,
\qquad C=(1-k)(3/4+p\cdot E).
$$

Rounding **each square root down** to 24 decimal places by integer
square root gives $f>0.900000000000533$. The individual contributions
to cost are $0.287205124127294089688427$ in excitation and
$0.6619759869285$ in fees. The exact amplitudes define the ideal
policy. Double precision matrices are a separate implementation check.

## A common ordered basis for matrix prices

Refine all local maps to pure subnormalized histories, keeping or
refining environments and private indices. An upper bound may grant
this information for free and simulate a protocol that ignores it.
Let $S$ denote the reduction on the reference and all of Bob's memory,
$\sigma=\operatorname{Tr}_B S$, $S_{ii}=\langle i|S|i\rangle$ and
$m_S=\operatorname{Tr}S$. Alice purifies $S$. The occupied dimension
of Bob is bounded by the product of dimensions already sent, since
each transfer multiplies cut Schmidt rank by at most its dimension
and a local linear map cannot raise rank. Use local isometries on
each history to compress or pad with zero coordinates. In particular,
after only one reverse send a space of dimension three suffices.

For a positive table $v_{ij}$ with each row nondecreasing in $j$ define

$$
H_v(S)=\min_{(b_j)}\sum_{ij}v_{ij}\langle b_j|S_{ii}|b_j\rangle
$$

over one **common** ordered orthonormal basis of Bob. It is a
nonnegative homogeneous minimum of linear forms. This construction
allows a different price for each reference label and each level
of a nested sequence of Bob subspaces.

* Alice's instrument gives $\sum_l S_l=S$. Evaluating all children
  in a minimizing parent basis proves $\sum_l H_v(S_l)\le H_v(S)$.
* For Bob take a Kraus family $\sum_l K_l^\dagger K_l=I$ on the
  occupied input, extended to the padded space if needed by additional
  zero-reach outcomes. Each output can be compressed on the image.
  For the minimizing old basis choose in outcome $l$ a nested sequence
  of subspaces of dimensions $t=1,\ldots,d$ containing the images
  under $K_l$ of the first $t$ basis vectors. At each step one new
  vector suffices, with arbitrary completion for dependence. Write
  $Q_t,Q_{lt}$ for the old and new complementary projections. Then
  $Q_{lt}K_l=Q_{lt}K_lQ_t$, whence

$$
\sum_l K_l^\dagger Q_{lt}K_l
=Q_t\left(\sum_l K_l^\dagger Q_{lt}K_l\right)Q_t\preceq Q_t.
$$

Row $i$ has price operator $v_{i0}I+\sum_{t=1}^{d-1}
(v_{it}-v_{i,t-1})Q_t$. Multiply the projection bounds by these
nonnegative differences and trace against $S_{ii}$. The constant
part sums exactly. Minimizing in each child can only decrease the
sum further. This proof permits noncommuting blocks and singular maps.

For a pure terminal on the reference and Bob's $r$-label output,
expand the ket in the reference basis and the minimizing Bob basis.
Weighted Cauchy bounds $\alpha$ times its squared overlap by $H_v$
times

$$
\sum_{ij}\frac{\alpha\lambda_i}{v_{ij}}|\langle i|b_j\rangle|^2.
$$

This factor is at most one if every assignment of the columns to
distinct labels has sum at most one. Indeed the squared basis entries
form a doubly stochastic matrix. For fewer occupied columns complete
them to a basis with zero price reciprocals on the added columns.
A doubly stochastic matrix is a convex combination of permutations.
To see this, any nonintegral part has a cycle of fractional edges in
its bipartite support, since row and column sums are integral. Perturb
alternating edges in both directions to their first boundary and
express the matrix as a convex combination of the two simpler ones.
Iterate. This also proves the rectangular injection test. With more
memory at termination first refine the local discard and decoder into
pure terminal branches. The preceding local inequalities pay for this.
Invalid outputs need only nonnegativity.

## Before the first send and the forward cases

Use $Y=\operatorname{diag}(y)$ and $U=\operatorname{Tr}Y\sigma$.
Before sending, refined histories are product across the cut.
All free local splits preserve the sum of $U$. For a product pure
terminal the one-column test is $y_i\ge\alpha\lambda_i$ for each $i$.
This includes every possible local preparation, conditioning or discard.

After F and FF use

$$
U=\operatorname{Tr}Y\sigma+\text{fees so far}\cdot m_S+
       \sum_j u_j\lambda_j^\downarrow(S_B)
$$

where $S_B=\operatorname{Tr}_R S$ and the virtual prices $u$ are
$(0,1)$ and $(0,1,1,2)$ respectively. The last term is the minimum
over Bob bases by the same doubly stochastic argument. Thus this
is $H_v$ with rows $v_{ij}=y_i+\text{fees}+u_j$. For a forward crossing
use the old minimizing basis times the message energy basis and add
the prices. The expectation there is exactly old passive price plus
actual entry cost. Taking the new minimum proves the transfer
inequality. The one-column initial price has $u=0$.

After FR drop all accumulated passive prices and keep just $Y$ and
fees. This is affordable by positivity, including any reverse entry
cost. After a third send following F, switch to $\alpha m_S$ forever,
since $\min y+3/2\ge\alpha$. This covers any further reward. At a pure
end following F, FF or FR the occupied output has at most two, three
or three columns. The verifier takes the maximum of
$\sum_j\alpha\lambda_{i_j}/(y_{i_j}+\text{fees}+u_j)$ over distinct
labels for the lowest such prices. In the FR test all $u_j=0$.
Each maximum is below one. Extra zero-mass columns cost nothing.

## The reverse case and all subsequent sends

Condition on any positive-mass prehistory immediately before the
first R. The cut is still product. Bob sends half of a local pure
state, with arbitrary retained memory. Thus after the crossing
$S=\sigma\otimes\tau$ with $\tau$ normalized. Its decreasing
eigenvalues $p$ lie in the closed triangle with vertices
$(1,0,0),(1/2,1/2,0),(1/3,1/3,1/3)$. Equal nonzero Schmidt
spectra imply entry charge at least $m_S E\cdot p$ by rearrangement.

Choose the following witness **after conditioning on this seed**.
It remains fixed on all subsequent free histories up to another send.
With $d_i=\alpha\lambda_i$ require

$$
z_{ij}=A_i+B_j,\qquad A_i>0,\quad B_0\ge B_1\ge B_2=0,\qquad
\sum_i A_i+\sum_j B_j\le1,\qquad v_{ij}=d_i/z_{ij}.
$$

Rows are ordered and every assignment test passes. It suffices to
satisfy two further conditions

$$
\sum_j p_j v_{ij}\le y_i+3/4+p\cdot E\quad(\text{each }i),
\qquad \sum_i \frac{d_i}{v_{i0}+1/2}\le1. \tag{R}
$$

On the product, a common eigenbasis sorted by $p$ minimizes every
row. Multiply the first inequalities by $\sigma_{ii}$ and sum.
The incoming root witness plus actual first charge therefore funds
$H_v(S)$, regardless of reference coherences. Free rounds and ending
here are already covered. For a second send of **either** kind switch
to the linear witness $\sum_i(v_{i0}+1/2)\sigma_{ii}$. Indeed
$H_v\ge\sum_i v_{i0}\sigma_{ii}$ and the fee alone pays the difference.
The second test in (R) is weighted Cauchy on the target diagonal
entries, extending the square norm to each entire row. It covers
arbitrary future outputs. This linear witness sums exactly through
all later complete actions since they never act on the reference.

Telescoping the local inequalities proves the claimed root bound.
Each charge uses its actual reach mass once. There is no maximum
number of intervening free classical rounds.

### Verifying the continuum of seeds

The five offsets divided by $10^{14}$ at the 158 stored vertices
are interpolated affinely *within each triangle*. The verifier rebuilds
the four midpoint children recursively from the root and requires
every child, every declared leaf and precisely the vertices used.
The 208 leaves include depth 18 near the tight seed. The proof works
even on edges with more than one possible witness.

Positivity, ordering and the sum test are affine. For the second
test in (R), $d_i z/(d_i+z/2)$ is concave for positive $z$.
The tangent at $z=0.55,0.41,0.31$ respectively has slope
$(d_i/(d_i+z/2))^2$. The sum of tangent upper bounds is at most one
at each vertex, hence throughout each triangle. For the first tests
multiply by $\prod_j z_{ij}>0$ to get

$$
(y_i+3/4+p\cdot E)\prod_j z_{ij}
-d_i\sum_j p_j\prod_{k\ne j}z_{ik}\ \ge0.
$$

In barycentric variables homogenize to degree four by multiplying
the second term by the sum of those variables. Expand the four
linear factors over ordered vertex choices, grouping by multiplicities.
Dividing each group sum by its multinomial gives a Bernstein
coefficient. These coefficients average with nonnegative weights
summing to one. All $208\cdot3\cdot15=9360$ are **strictly positive**
in integer and rational arithmetic. [The independent check](test_certificates.py)
also evaluates each expansion against the original expression at all
15 degree-four simplex lattice nodes. There is no sampling assumption.

### Finding the two sides

[synthesize.py](synthesize.py) first looks for equality with a partial
skip of label zero. For normalized continuation weights $s=m/(1-k)$,
the equality conditions for the phase measurement suggest a flow
matrix $H_{ij}=\lambda_i s_i p_j/z_{ij}^2$ with equal row sums and
equal column sums. Seek $\sum A+\sum B=1$, a constant vector
$s^T v-E$, $y=vp-\mathbf1(3/4+p\cdot E)$ and $y_0=\alpha\lambda_0$.
The predicted fidelity is $(1-k)\sum H_{ij}/3+k\lambda_0$.
Solve these equations at target, decompose the flow on five
permutations and round. For each candidate triangle vertex maximize
a common slack numerically, then fix the two column offsets and
bisect the three row tests in integers. Subdivide if coefficient
positivity fails. None of the stationarity assumptions, optimizer
termination reports or rounded residuals enter the independent proof.
