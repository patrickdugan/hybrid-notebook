# Arbitrary schedules with an inaccessible reference

## A state description independent of local memory sizes

This section gives an exact optimization hierarchy for finite instruments
with any finite input rank and a menu of physical ports. It does not
give a universal bound on the number of classical rounds needed.
The [forward](FORWARD.md) and [ordered qubit](ORDERED.md) programs
eliminate that hierarchy for their respective contracts.

Work on the input support. The state variable at a refined history is
the positive matrix $S$ of the reference and Bob's held quantum memory,
plus the classical history needed to enforce the schedule. Its trace
is reach probability. Start from $\rho\otimes|0\rangle\langle0|$.
Alice holds a purification of $S$. This is a sufficient description because
two purifications on her shore differ by a local isometry on the
occupied support, and the reference has not been touched.
Bob's occupied dimension is at most $D$, the product of the port
dimensions already used, by the cut rank argument. Alice's is at
most $rD$ by the dimension of the other two systems together.
Compress only on a refined history with its local maps known.
Any original private records can still be ignored. Granting the
full Kraus index as a dephased classical message is allowed in
this optimization and can itself be implemented by local refinement.
Priced classical traffic needs its own contract.

The permitted transitions are the following. Each has a finite
matrix description and a converse construction.

* **Alice splits.** Choose positive matrices $S_i$ with $\sum_i S_i=S$.
  In a Schmidt purification on the support the transposed effects are
  $S^{-1/2} S_i S^{-1/2}$. They sum to the support projector.
  Taking square roots and extending on the kernel implements the
  split with Alice retaining a purification. A classical coin is
  a proportional split.
* **Bob splits.** Choose $K_i$ on his support with
  $\sum_i K_i^\dagger K_i=1$. The children are
  $(1\otimes K_i)S(1\otimes K_i^\dagger)$. Compress each image
  isometrically. This includes all local changes of basis.
* **Forward.** Choose any $W_{RBM}\ge0$ with
  $\operatorname{Tr}_M W=S$. Charge $\operatorname{Tr}(H_M W_M)$
  and keep $W$ as the next state. A purification of $W$ purifies
  $S$ across $RB$ versus Alice and $M$, so Alice alone can create
  it by a local isometry before moving $M$.
* **Reverse.** Choose a Bob isometry $J:B\to B'M$. Put
  $W=(1\otimes J)S(1\otimes J^\dagger)$. Charge the same expectation
  and keep $\operatorname{Tr}_M W$. The transferred $M$ joins Alice's
  purification. Local discards are separate splits. The occupied
  dimension of $B'$ is at most $D\dim M$ even before the next
  compression, by expanding the $D$ basis images in a basis of $M$.
* **End.** Bob maps his memory to the declared output by a channel,
  Alice discards her memory, and the history supplies the flag.
  Write the final $RB$ matrix into the appropriate valid or failed
  accumulator. The target projection of the former gives all-run
  overlap. The sum of both reference reductions must equal $\rho$.
  The two output matrices also determine the corresponding full
  input instruments on the support by invertible reference filtering.

These operations permit schedules that change with outcomes.
Using only $\rho_R$ at an intermediate node would lose the
correlations in the [strict feedback example](DIRECTIONS.md).
Every extra schedule statistic is charged on the actual node mass.
For instance the expected number of forward sends is the sum of
traces of nodes taking the forward transition.

## Optimization and convergence

Let $\mathcal V_n(S,h)$ consist of tuples of valid and failed output
matrices and all additive resource totals, including energy. At
$n=0$ use the end transition. At $n+1$ take the union of ending and
the following choices:

- for either local split sum one tuple from $\mathcal V_n$ of each
  child with its updated history.
- for a permitted transfer take a tuple at the new state and history
  plus the charged resource vector.

In this notation a classical outcome may be stored as a finite
control label. Consider exogenous finite port menus with permissions
depending on the previous uses, and no restrictions on classical
message alphabet other than any stated finite control labels.
For fixed $n$ no unbounded branching search is necessary.
If the real tuple dimension is $m$ and the split acts on a support
of dimension $d$, keep at most $d^2+m+1$ nonzero children.
For Alice take $d=\operatorname{rank}S$ and preserve the sum of
positive pieces and child tuples. For Bob preserve the sum of
$K_i^\dagger K_i$ on his $d$-dimensional support and child tuples.
Normalize each piece or effect by its trace and divide its tuple
by that same trace. Their weighted sum, divided by the total trace
of all pieces or effects, is a convex combination in at most
$d^2+m$ coordinates. If there are more terms, an affine dependence
allows varying the weights until a term vanishes. Rescale the
survivors. For Bob rescale the Kraus operators by square roots.
All continuations scale linearly in the node mass, and the restored
completeness equation ensures physical probabilities. Zero nodes
can be dropped. This argument assumes resource constraints on totals,
or finite-state rules stored in $h$. Arbitrary constraints on individual outcome
names would need a separate bound.

Thus each depth gives a finite optimization over bounded matrices.
Use the uncompressed dimension bounds with zero padding, channel
Choi matrices at terminals, and one discrete choice per node.
Positivity is expressed by principal minors. The constraints and
objective statistics are real polynomial in real and imaginary
parts. For algebraic data each bounded-depth feasibility problem
is decidable by real quantifier elimination, potentially at extreme
cost. This size bound can be very large.
By induction the transition tuples are exactly the physical ones
at that depth. With $M_n$ the least energy among tuples meeting
the requested threshold and linear constraints, the exact price
in the finite-tree model is

$$
M_*=\inf_{n\ge0} M_n=\lim_{n\to\infty} M_n .
$$

An infeasible depth has value $+\infty$. This takes the infimum
of feasible values at the original threshold. Taking the closure
of an unconstrained union before imposing an endpoint can change
the problem. We do not assert a finite stopping rule for the
hierarchy or an equivalence for arbitrary infinite-round limits.

For any scalar reward (overlap minus nonnegative charges, for
example), another exact description is the least function above
terminal rewards that majorizes the sum of its child values at
every split and the successor value minus charge at every send.
Such a function bounds every finite tree by induction. Conversely
the supremum reward of the trees itself obeys these inequalities:
combine arbitrarily near-optimal finite continuations on the
finitely many children. These two descriptions explain why a
single weighted price valid on every state can certify a converse
without a round cutoff. [ORDERED.md](ORDERED.md) constructs one.

## Exact cases beyond one crossing

**Flat input of any rank.** For a fixed portfolio of independent
additive ports the AT-02 joint spectral price for a flat rank-$r$
target is exact in every direction order. Its converse holds with
the reference fixed. To attain it, prepare the optimal *resource*
of Schmidt probabilities $p_j$ using the coherent prefix isometries
of [AT-02](https://github.com/patrickdugan/hybrid-notebook/blob/edd6df9a5232a8b2b6c596ce891ef6bf93b99fc1/research/tensor_geometry/arith_tensor_02/ADAPTIVE.md).
Each sender appends a symbol with amplitudes given by square roots
of conditional word probabilities and sends that symbol to the
other shore. This step never uses the unknown input. Pad the
resource by zero labels to dimension $r$. Now teleport the actual
input using the $r^2$ shift-and-phase Bell outcomes. For Weyl
unitaries $U$ the corrected Kraus operators are
$U\operatorname{diag}(\sqrt p)U^\dagger/\sqrt r$.
Summing their effects gives identity, since shifts average the
diagonal. Their traces give exactly
$(\sum_j\sqrt{p_j})^2/r$ on the flat purification, the required
overlap. For a menu with mean resource bounds the AT-02 mixture
lower bound is attained by choosing the preparation independently
and teleporting on every branch, even with an empty portfolio.
This proves that input conditioning and feedback cannot beat that
mixture in the flat model.

The two numerical examples in [network.py](network.py) use
$t=2$, sorted tuple costs $e_i$, $S=\sum_i 1/[r(e_i+t)]$ and
$Z=\sum_i 1/[r(e_i+t)^2]$. The seed masses are
$1/[rZ(e_i+t)^2]$. The achieved overlap $S^2/Z$ and price
$S/Z-t$ meet the lower bound $f/S-t$ exactly by weighted Cauchy.
The replay moves the prefix registers in all four and eight
direction strings and contracts all corrected teleportation maps.

**Nonflat input.** For a qubit and an independent hard portfolio
with a cheapest positive gap on a forward port and unique grounds,
the first two prices are zero and that gap. The forward converse
applies to the entire portfolio. The cheapest forward port alone
attains it. A pair of zero levels in any one available port
already suffices for direct transfer or teleportation at zero
entry price. These facts use no fee or binding mean-use constraint.

For a genuinely three-use perfect example take the product source
with binary weights $(4,1)/5$, $(2,1)/3$, $(1,1)/2$.
The two forward ports have gaps 4 and 2. The reverse port has gap 1.
Send the first two digits directly, distribute a Bell pair and
teleport the last digit. The effective maps are $I_8/2$ on each
of four outcomes. The sorted tuple costs are $0,\ldots,7$ and
the decreasing masses are $(8,8,4,4,2,2,1,1)/30$ in that order.
Hence the actual charge $4/5+2/3+1/2=59/30$ meets the universal
passive lower bound. All three registers are needed by rank, and
any order works because the maps act on separate digits. The
same channel works on arbitrary inputs on the support. The energy
statement uses the specified source distribution.
