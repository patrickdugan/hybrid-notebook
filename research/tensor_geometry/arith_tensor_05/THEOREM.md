# Transfer rules and the charged calendar

The parent is [AT-04 at 04ef536](https://github.com/patrickdugan/hybrid-notebook/tree/04ef536ea970d5572981239601a547bda88b7832/research/tensor_geometry/arith_tensor_04).
Use its product cut, finite adaptive trees, fixed inaccessible reference,
complete local instruments, ideal channels, classical histories and
all-run squared target overlap. A refined branch of mass $p$ pays
$p$ times each conditional charge. Rejects earn zero overlap. Valid
and rejected reductions together preserve the reference. The results
below allow unbounded finite classical depth. A local price may be
dropped for a converse whenever it is nonnegative.

## 1. Price the flight itself

Keep the [14 parent coordinates](../arith_tensor_04/CALENDAR.md)
and the original routes. For a route of distance $D$ and delay $t$,
define $s=r_{\rm entry}+t r_{\rm flight}$,
$b_F=r_{\rm fees}/2+D r_{\rm distance}$ and
$b_R=3r_{\rm fees}/4+2D r_{\rm distance}$.
An F or R use of entry expectation $e$ costs at least $b_F+se$
or $b_R+se$. Call the sum of these four charged coordinates **traffic**.
The omitted calendar coordinates are nonnegative. In particular
there is no assumption that each competitor executes the same gates.

| Tariff | $(D,t)$ | $s$ | $b_F$ | $b_R$ |
|---|---|---:|---:|---:|
| Calendar | (3,3) | 1.03 | 0.50021 | 0.75042 |
| Calendar | (4,2) | 1.02 | 0.50028 | 0.75056 |
| Higher distance | (3,3) | 1.03 | 0.59 | 0.93 |
| Higher distance | (4,2) | 1.02 | 0.62 | 0.99 |

A competitor can choose routes adaptively. The proof checks both
reverse tariffs for each possible seed. Taking the cheapest flat fee
and cheapest energy scale independently on the reverse would lose
the correlation between them. For example, the two calendar lines
cross at $e=0.014$. At the higher distance tariff the short route is
cheaper on the entire physical interval $0\le e\le1$.

Use the [AT-04 ordered-basis construction](../arith_tensor_04/DIRECTION.md).
The target weights are $\lambda=(1/2,3/10,1/5)$ and $E=(0,1/2,1)$.
For slope $a$ and root vector $y$, require $y_i\ge a\lambda_i$.
Set $h=\min b_F$, $b=\min b_R$, $s_0=\min s$ and $\delta=\min(h,b)$.
After first F use flat charges $h,2h,h+b$ and virtual price prefixes
$(0,s_0),(0,s_0,s_0),(0,0,0)$ for F, FF, FR. The parent proof
works because each actual fee and each actual excitation coefficient
dominates the one used. Check every injection of those prefixes into
reference labels. At the third use $\min y+3\delta\ge a$ in both
data files, so total mass times $a$ suffices thereafter.

After first R, choose a price table depending on the sorted Schmidt
spectrum $p$ of Bob's seed. Write $d_i=a\lambda_i$,
$z_{ij}=A_i+B_j$ and $v_{ij}=d_i/z_{ij}$, with $A_i>0$,
$B_0\ge B_1\ge B_2=0$ and $\sum A+\sum B\le1$.
This makes every terminal permutation admissible. Require

$$
\sum_j p_j v_{ij}\le y_i+b_R+s E\cdot p
\quad\text{for every row and route},\qquad
\sum_i\frac{d_i}{v_{i0}+\delta}\le1.
$$

The first test prices the product after the first reverse send.
The second pays for switching to a linear reference price after
any second send. For the first test, divide by $s$ and invoke the
parent polynomial routine with slope $a/s$ and root coordinates
$(y_i+b_R)/s-3/4$. This is an exact change of variables.
Each of the three row polynomials per route has 15 homogeneous
degree-four Bernstein coefficients after clearing the three positive
denominators. Verify them all on a complete midpoint triangulation
of the decreasing probability simplex. For the second test use
the tangent to $d_i z/(d_i+\delta z)$ at $z=0.55,0.41,0.31$
respectively. Its slope is $(d_i/(d_i+\delta z))^2$. Concavity
makes the tangent an upper bound and vertex checks suffice.
[traffic.py](traffic.py) rebuilds both covers using fractions.
Neither the numerical root solver nor a sampled grid justifies
a continuous inequality.

Consequently for full delivery price $P$ and traffic $C$,

$$
a f-P\le a f-C\le y\cdot\lambda.
$$

For a circuit at verified fidelity floor $f_0\ge f_*=9/10$, the
possible cost saving is at most $P-a f_*+y\cdot\lambda$ and the
possible scalar score gain is at most $P-a f_0+y\cdot\lambda$.
The traffic upper price uses the physical circuit's actual seed and
route. Only the **traffic** interval has width below $2.3\cdot10^{-8}$.

## 2. Eliminate unused local gate slots

The two plans use the complete partial skip and five-permutation
Fourier instrument of the parent, with newly optimized rational seed,
skip and flow parameters. The [parent verifier](../arith_tensor_04/qutrit.py)
recomputes every allocation, summed reference, failure mass and
fidelity floor by integer square roots. The source is supplied once.
A skip is valid and outputs label zero. A continued run sends one
reverse qutrit. The following implementation uses exactly the parent's
ideal two-level gates on at most four rails, at three ticks per gate.
It would need repricing for a different native basis.

* Prepare the seed directly on two logical qutrits using rotations
  of four-rail words $(0,5)$ and $(5,10)$, with squared sines
  $1-p_0$ and $p_2/(1-p_0)$. This produces the required correlated
  state without separate bit copies. All four seed rails are charged.
* Of nine logical input cells, six appear twice in the five triples.
  For a repeated cell $u$ allocate a fresh unused word $v$. Rotate
  $|u\rangle$ to $\sqrt{1-w}|u\rangle+\sqrt w|v\rangle$, where $w$
  is the second allocation fraction. The initial amplitude at $v$
  is zero. The triples now occupy disjoint words. A three-dimensional
  Fourier transform takes three two-level gates. Eliminate entries
  with rotations in planes 01, 02, 12 and reverse the adjoints.
  The remaining unitary diagonal has first two entries one. Fold
  the last phase into the first chronological gate. Total slots
  are $6+5\cdot3=21$. The word-to-outcome map replaces a physical
  permutation. Four measured bits and their announcement are charged.
* Each of the six three-label permutations is a product of two
  swaps or identities on distinct pairs whose union is all labels.
  Attach the phase of the label untouched by the second pair to
  the first gate and the other two output phases to the second.
  Thus two two-level gates suffice for the corrected permutation.
  The unused word rejects without retry. Keep the announcement and
  both reserved correction slots even on this zero-probability event.

The unchanged skip path reserves 15 ticks, 23 live qubit-ticks and
one gate. The continued path uses 26 gates, no CX, $96+t$ ticks,
$481+6t$ live qubit-ticks, five measured bits, five classical bits,
two instrument rounds and two messages. Relative to AT-04, remove
six ticks with six live rails for copies, 234 ticks with six live
rails for the joint transform, and six ticks with two live rails
for corrections. The trusted destructive test remains a separate
increment of 36 ticks and $116+2T$ live qubit-ticks at mean latency
$T$. Return excitation averages $7/20$ because the ideal channel
preserves label populations in aggregate. This test cannot supply
resources to a delivery protocol. See [calendar05.py](calendar05.py)
for phase conventions, ledger and numerical channel replay.

## 3. A sufficient update at any mixed-direction history

Let $S$ be the subnormalized reference–Bob state, $S_{ii}$ its
positive diagonal blocks in the target basis. On an ordered table
$v$ with nonnegative nondecreasing rows use the parent potential

$$
H_v(S)=\min_{(b_j)}\sum_{i,j} v_{ij}\langle b_j|S_{ii}|b_j\rangle .
$$

The basis must be common to all rows. Local Alice splits preserve
$S$ in sum. Bob splits transport each minimizing prefix to nested
output subspaces containing its images. Weighting the complementary
projection bounds by the successive row differences proves local
monotonicity. This permits arbitrary complex instruments including
rank-deficient branches. The terminal test for positive prices is
$\sum_j a\lambda_{i_j}/v_{i_j,j}\le1$ for each injection of the
first $\min(r,n)$ slots into distinct target labels, for rank $r$
and available Bob dimension $n$. It follows from weighted Cauchy
and the doubly stochastic basis-change argument in AT-04. Use
a fixed ambient dimension on each stage, padding with zero coordinates.
At a pure terminal following refined local discards, embed the output
and its target in a common space of dimension at least both $n$ and $r$.
The occupied Bob subspace fits inside the chosen $n$ dimensions.
Complete the target labels and Bob basis to square orthonormal bases.
In weighted Cauchy assign zero reciprocal coefficients to dummy target
labels and unoccupied columns outside the chosen space. The squared
basis entries are doubly stochastic. In any permutation at most $r$
columns contribute, and moving them to earlier columns in their original
order can only increase the reciprocal sum. This proves the terminal
test even for $n>r$, without assuming an arbitrary noncommuting block
minimum is invariant under changes of ambient dimension.

Fix an old minimizing basis of dimension $n$ and a message of
dimension $d$ with energy charges $e_l$ and flat fee $b$. Order
the $nd$ pairs $(l,j)$ into slots $k(l,j)$ and propose an ordered
new table $w$. For **forward**, it suffices that

$$
w_{i,k(l,j)}\le v_{ij}+b+e_l.
$$

Indeed evaluate the new price in the old basis times the physical
energy basis. The trace over the message is the old state. This
works for all extensions created by Alice.

For **reverse**, expand Bob's isometry into maps $K_l$ on the old
basis, with $G_l=K_l^\dagger K_l$ and $\sum_l G_l=I$. After moving
the message the new blocks are $\sum_l K_l S_{ii}K_l^\dagger$.
Choose an output basis whose successive spans contain the vectors
$K_l b_j$ in the proposed order. Such a basis exists by extending
one dimension per vector, with padding if necessary. Put

$$
T_{il}(j,j')=\min(w_{i,k(l,j)},w_{i,k(l,j')}).
$$

A sufficient test is the following Loewner inequality for every row,
where $\circ$ denotes entrywise multiplication.

$$
\sum_l T_{il}\circ G_l\ \preceq\
\operatorname{diag}(v_i)+bI+\sum_l e_l G_l. \tag{1}
$$

To prove it, fix a positive price threshold. Let $P$ be the output
projection onto slots of price at least the threshold, and $Q_l$
the diagonal projection onto old indices whose assigned slots have
at least that price. The prefix construction gives $PK_l=PK_lQ_l$.
Thus $K_l^\dagger P K_l\preceq Q_l G_l Q_l$. Sum over levels.
Now sum these comparisons at successive distinct positive row
prices, each weighted by its increment above the preceding price
(starting at zero). The weight retained in entry $(j,j')$ equals
the smaller assigned price. This yields the left side of (1).
Tracing against each $S_{ii}$ and summing gives exactly the claimed
Bellman bound. Off-diagonal terms of $G_l$ generally matter.
[repeated.py](repeated.py) evaluates this construction numerically.

The reverse order and table may depend on the actual Gram matrices.
For a global certificate one must cover **all** tuples $G_l\succeq0$
summing to identity and all allowed successors. Every such tuple
can be realized by stacking square roots. For a fixed table and
order, (1) is affine in the tuple. A finite polytope outer cover
with all vertices checked would suffice, even if some vertices
are nonphysical. One also needs terminal and transfer inequalities
at every reachable control state. Their sum telescopes on any
finite tree, including a graph with loops. This is a sufficient
rule, with no general termination or completeness result. In
particular, numerical examples alone cannot establish uniformity.

## 4. An exact loop with zero use fees

Suppose every row of the current table, extended by repeating its
last entry, has oscillation $v_{i,\max}-v_{i,0}\le g$. An independent
link with a single ground level, all other levels at least $g$,
and a nonnegative fee can be reused arbitrarily in **either**
direction without changing the table.

For forward, assign all ground pairs first in old order. Additional
columns cost at most $v_{i,\max}$, an increase of at most $g$ per
unit of excited mass. For reverse, transport the ordered images of
the ground map $K_0$ first. At an old complementary projection $Q$
the transported complementary projection $P$ satisfies

$$
\sum_l K_l^\dagger P K_l
\preceq Q K_0^\dagger K_0 Q+\sum_{l>0}G_l
\preceq Q+\sum_{l>0}G_l .
$$

This is [reverseTail](Operators.lean). Weighting by the row differences
charges at most the row oscillation times the excited mass. Sum the
rows to bound it by entry cost. This argument uses the excited
probability, which may be arbitrarily small. It imposes no minimum
charge per step. The terminal test must already pass with the
additional padded columns.

**Certified example.** Keep the AT-04 benchmark with entry and
fees only. Immediately after the first original send, unlock extra
binary links $(0,71/10)$ with zero fee in both directions. Original
links remain reusable. The first-send restriction matters because
the proof uses a product cut at the first original reverse send.

* After original F use $y_i+1/2+(0,1,71/10)$ with the last entry
  repeated. [repeated.py](repeated.py) verifies the enlarged
  three-column terminal test. After another original F use
  $y_i+1+(0,1,1)$ with constant tail. The forward test still holds
  by assigning all ground pairs first. Original FR can drop the
  passive prices. After three original sends use the old constant
  bound. Extra sends preserve the applicable table between steps.
* After original R keep the seed-dependent table from the parent.
  Its row oscillation is $d_i B_0/[A_i(A_i+B_0)]$. On each parent
  triangle verify $gA_i(A_i+B_0)-d_i B_0\ge0$ by the six degree-two
  Bernstein coefficients per row. The exact 3,744 checks give a
  sufficient $g$ of about 7.03884, rounded upward to 7.1 here.
  After any second original send the parent reference-linear
  witness still applies. Its oscillation is zero.

Thus the original cost bracket remains valid for this enlarged
menu. The parent circuit ignores the extra links. At $g=7$ the
particular oscillation certificate fails. This is not evidence of a
cheaper protocol or an optimal transition in the price. Multiple
ground levels or links available before the first paid send require
additional arguments.
