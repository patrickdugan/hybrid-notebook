# Certificates on repeated mixed-direction graphs

## Contract and quantifiers

[graph.check](graph.py) takes the physical contract and the proposed proof
separately. Edges are keyed by port name. The contract declares the full
menu, per-port direction, nonnegative energy list and fee, root state,
source, slope and any product restrictions. Every state permits stopping
and arbitrary complete local instruments. All computations use fractions.
Reachability, equality of the state and exit lists, dimensions, assignments,
terminal injections and interpolation endpoints are checked. Adding an exit
to both inputs changes the question. The checker cannot infer a physical
menu from a proof.

Use the [common-basis potential](THEOREM.md) with subnormalized histories,
a fixed target basis for the inaccessible reference, and one ordered Bob basis
shared across all rows. Every row is positive and nondecreasing. A finite
dimension bounds the occupied dimension, with zero padding. A null dimension
permits arbitrary finite occupation with a constant price tail. Work with
sufficient padding at each node of any finite tree, propagating dimensions
forward. Use at least the listed widths. The original Bob state has rank
one, so the initial value is the source average of the first column.
Failure is a zero-reward exit. Free refinements, including rejected
outcomes, obey the local comparisons with no error term.

For a slope $a$ put $d_i=a\lambda_i$. At each node check the sum of
$d_i/v_{ij}$ on injections of the first $\min(r,n)$ slots into the $r$
labels. It must be at most one. For a single constant column this reduces
to the largest ratios. Columns past the listed width repeat the last price.
The [rectangular argument](THEOREM.md) handles larger spaces. For varying
tables, convexity of the reciprocal extends the endpoint checks.

## Fixed orders and Gram matrices

For either direction, an order assigns the pairs (old slot $j$, message
level $l$) bijectively to the new positions $k(j,l)$. Check
$$
 w_{i,k(j,l)}\le v_{ij}+b+e_l.
$$
For an unbounded old width the extra tail copies go last. Check the new
tail against the old tail plus $b+\min e_l$. A loop may instead put all
ground images first if every excited level plus the fee dominates each
row oscillation. This certifies both directions, since the fee pays at
least its amount times the excited mass.

The forward proof is evaluation in the product basis. For reverse this
condition also handles **all** complex Gram tuples. Fix the order. For
one row assign the input cap $c_{jl}=v_{ij}+b+e_l$. Build an ordered
orthonormal basis by extending the nested spans of $K_l b_j$ in slot
order, with padding for dependencies. For a threshold $t$ let $P$ select
new prices at least $t$ and $Q_l$ select **caps** at least $t$. Then
$P K_l=P K_l Q_l$ since a column with smaller cap has all its images
in earlier, cheaper positions. Positivity gives
$K_l^\dagger P K_l\preceq Q_l G_l Q_l$, $G_l=K_l^\dagger K_l$.
Sum layers over the union of actual prices and caps, with nonnegative
weights equal to consecutive differences. At $(j,j')$ the right side is
$$
 \sum_l [\min(v_{ij},v_{ij'})+b+e_l]G_l(j,j')
 = [\operatorname{diag}(v_i)+bI+\sum_l e_l G_l]_{jj'}.
$$
This uses $\sum_l G_l=I$. No old diagonal has been commuted through a
Gram effect. This bounds the physical pullback directly. The coordinate
test is necessary for the earlier matrix test (1) to hold for all tuples
with a single fixed order and table, by putting $G_l=I$ on any one level.
The converse fails. For example take old prices $(2,3)$, zero fees and
energies and assign $(1,3)$ on level zero and $(2,3)$ on level one.
Take the two Gram matrices to be the orthogonal plus and minus qubit
projections. In (1) the right side minus the left is the matrix with
rows $(1/2,1/2)$ and $(1/2,0)$. Its determinant is $-1/4$ even though
the cap test passes. Enlarging a diagonal mask does not generally
increase a compression in Loewner order.

With separate output bases in the free local split the same calculation
uses old order and zero fees and energies. The common output basis
in a reverse send is essential. Tracing against each positive diagonal
block and summing proves the one-step inequality. Local Alice splits
use preservation in sum and evaluate children in the old basis. Sum
along any finite history tree. This handles loops of arbitrary finite
length even for zero use fees and gives an upper bound on
$a f-\text{charge}$ without a depth search.

## Binary reverse transition at arbitrary occupied dimension

A stronger rule uses a scalar parameter of the actual effect, sufficient
for a two-price table. Write the old row as $(y,y+g,\ldots)$, allowing
higher tail prices, and the new row as $(u,v,v,\ldots)$ with
$\Delta=v-u\ge0$. Put $h=y+b$, and let $\gamma$ be the price of level 1.
Use the old minimizing basis and $P_0=|0\rangle\langle0|$, $Q=I-P_0$.
Let $G=K_0^\dagger K_0$, $0\preceq G\preceq I$, $p=G_{00}$, common
to every row. For $p>0$ choose $K_0|0\rangle/\sqrt p$ as first new
basis vector. Dropping the other nonnegative discount, the pullback
is at most $vI-\Delta GP_0G/p$.

Write $G$ in blocks $(p,z^\dagger\,;\,z,C)$. Since $G^2\preceq G$,
$\|z\|^2\le p(1-p)$. Positivity of $I-G$ gives
$I-C\succeq zz^\dagger/(1-p)$ in the interior. Subtract the proposed
pullback from $hI+gQ+\gamma(I-G)$. Its first entry is
$T=h+\gamma(1-p)-pu-(1-p)v$, the off-diagonal is $(\Delta-\gamma)z$,
and the remaining block dominates
$$
 B I+\left(\frac{\gamma}{1-p}+\frac{\Delta}{p}\right)zz^\dagger,
 \qquad B=h+g-v.
$$
Check $T,B\ge0$. On the line of $z$ the determinant is affine in
$\|z\|^2$. At zero it is $TB$. At the other endpoint it is
$$
 (h+g(1-p)-u)(h+gp+\gamma-v)-g^2p(1-p).
$$
Check this determinant and its two rotated diagonal factors. This
proves positivity also for singular effects and complex phases. For
$p=0$ use any first vector and bound by $vI$. For $p=1$ the first
discount is exact on the first coordinate. In both cases $z=0$ and
the scalar diagonal conditions suffice. On a **promised product cut**
the old state occupies only its first slot, so the single test $T\ge0$
suffices. Using it on an entangled cut can give a false ceiling.

Linearly interpolate the table on each closed segment of $p$. The
five scalar tests have degree at most two, so their Bernstein
coefficients are $f(0),2f(1/2)-(f(0)+f(1))/2,f(1)$ in segment
coordinates. Terminal inequalities are convex and outgoing loop
conditions affine. [BINARY.json](BINARY.json) uses 46 knots and
1,350 coefficients in the unrestricted case, 13 knots and 72
coefficients for product-only. [Numerical search](binary_search.py)
only proposes vertices. The exact tests certify all dimensions.
[The matrix diagnostic](switches.py) checks 192 further rows including
singular effects, dimension 31 and nonzero imaginary off-diagonals.

## A strict benefit from an additional send

Use source $(A,B)=(4/5,1/5)$, slope one, free classical processing,
unlimited F and R binary messages of gap 2 and a single optional
R of gap $1/2$ at any time. Use fees are zero.

| Contract | Certified score |
|---|---:|
| Product whenever the optional R is taken, including strategies that skip it | at most 0.8382 |
| Full graph | 0.84515299064562 to 0.845152990664 |
| Permit the cheap slot in either direction | exactly 0.9 |

Let the tangents of $x,y,t$ be the three rationals in
[graph.binary_plan](graph.py). Write $|\theta\rangle$ for
$(\cos\theta,\sin\theta)$. Coherently tag input label 0 with
$|x-t\rangle$ and label 1 with $|y-t\rangle$. Keep the input and
send the tag on F at gap 2. Since $x<t<y$, the occupied Bob
dimension is two. Rotate by $t$ and copy the computational label
coherently to a fresh bit. Send the copy back on cheap R. Alice measures
her input and the returned bit in the Bell basis and Bob corrects the
flip and sign. The two corrected diagonal maps for each sign have
entries $(\cos x,\sin y)/\sqrt2$ and $(\sin x,\cos y)/\sqrt2$.
They sum to identity in adjoint products. The score is
$$
 A^2+B^2+2AB\sin(x+y)
 -2[A\sin^2(x-t)+B\sin^2(y-t)]
 -[A\sin^2x+B\sin^2y]/2 .
$$
All squared terms are rational and the positive sine term has a
certified integer-root floor. The gap is below $1.84\cdot10^{-11}$.
A one-send protocol necessarily belongs to the product comparison,
so the extra send is genuinely useful. Permitting a cheap direct F
delivers perfectly at cost $1/10$, matched by the fixed-order proof
in `blind_comparison`. A direction-insensitive certificate that also
covers that enlarged menu must allow this score.

For a separate three-alternation regression take 16 flat labels.
Allow successive binary F,R,F,R slots of charge $1/32$ each and zero
energy, then unlimited use in either direction. After $i$ sends the
cut rank is at most $2^i$. [graph.alternating](graph.py) checks the
entire ladder and loops with a constant row $7/8+i/32$ through
$i=4$. Distribute four Bell pairs by locally preparing each at its
sender and sending one half. Teleport the four input bits using free
classical messages. This gives exact optimum $7/8$ and earlier stops
alone have fidelity at most $1/2$.

## Unlocking the high-gap port

For extra gap-7.1 binary links available **after** an original AT-04
send, the parent price interval survives. The [original oscillation
test](repeated.py) fails at 7. [switches.improved_cover](switches.py)
changes four vertices on $p_2=0$, adding .02 to $A_2$ and subtracting
.01 from each of $B_0,B_1$. Recheck all original quartic, assignment
and continuation tests. The quadratic threshold is now below 4.632.
Solving each first-F three-column test for the tail price gives the
binding sufficient gap 5.167723409747334 approximately. The exact
fraction in [RESULTS.json](RESULTS.json) is authoritative. It suffices
for all later oscillation tests, including FF. Necessity is open.

If the extra links are available **before** the first original send,
split off masses $(.131,.0008,0)$ by a diagonal filter and send
that two-label branch directly on the expensive F. Use the original
partial-skip controller's continuation seed and cell allocations on
the remaining masses. Its Fourier instrument is complete independently
of those masses. This gives fidelity above 0.90005812 and cost below
0.939338158, beating the old lower bound by more than 0.00984295.
This is a feasible counterexample to stability under earlier availability.
It does not identify the new optimum.

For the original positive-fee menu only, add mean ceilings of one
each on F and R. The earlier near-optimum still fits. Mixing half of
that controller with half of perfect R has strict slacks at least
$(1/20,1,0.058682675381)$ for fidelity, F and R. The [parent scalar
bound](../arith_tensor_04/STOP.md) with free public abort, cost lower
0.949181111052721 and minimum toll $1/2$ gives multiplier limits
below 3.009, .151 and 2.564 respectively. At 44 counted sends the
loss bound is below .000843, and at 43 it exceeds .001. This is a
sufficient bound for the constrained value. It gives no bound on
unpaid classical depth. We do not apply this step to the calendar
with a potentially paid abort, or to the zero-fee examples.
