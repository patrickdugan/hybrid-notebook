# An exact mixed-direction program for a qubit

Offer one binary reverse port of gap $g_R$ followed by one optional
binary forward port with fixed usage fee $\delta$ and gap $g_F$.
All three prices are nonnegative. An unused reverse port can be
padded at zero cost. Arbitrary classical communication and local
instruments are allowed between, before and after the sends.
There is no resource initially shared across the cut.
Use the notation of [the determinant bound](DIRECTIONS.md).

We give the support function for $D-\mu$ and show it is attained
with equality in the fidelity bound. Varying the prices gives all
nonnegative cost slopes, including a multiplier on probability of
forward use. This is an exact variational solution for this order.
The order with a forward send first has different information
available to Bob.

## A weighted passive price

After a prehistory, diagonalize its conditional reference state
mathematically. Write its small eigenvalue $w$, and $A,B>0$ for two
test prices in that basis. For a subnormalized joint state $S$ of
the reference and everything held by Bob, let $S_{ii}$ denote its
two diagonal blocks. Put

$$
T=A S_{00}+B S_{11},\quad
H(S)=\operatorname{Tr}T+(\gamma-1)(\operatorname{Tr}T-\|T\|_\infty),
\qquad \gamma=\max(1,1/(4AB)).
$$

This is the least charge obtained by choosing a preferred Bob
direction, giving it multiplier one and its complement multiplier
$\gamma$. The following properties hold for arbitrary complex blocks.

1. Alice's complete instrument splits $S$ into positive pieces
   summing to $S$. The sum of their $H$ values cannot increase
   because the operator norm is subadditive. For a local instrument
   $(K_j)$ of Bob the matrices become $K_j T K_j^\dagger$.
   Their largest eigenvalues sum to at least the old largest
   eigenvalue. Evaluate $\sqrt T K_j^\dagger K_j\sqrt T$ on a common
   leading eigenvector of $T$, then sum. The traces sum exactly.
   Hence local steps on either side decrease $H$ on average.
2. For a pure final $RB$ ket the two possibly nonzero eigenvalues
   $t_1\ge t_2$ of $T$ satisfy $t_1t_2=AB\det S_R$ by the two-row
   Gram determinant identity. Thus
   $H=t_1+\gamma t_2\ge2\sqrt{\gamma t_1t_2}\ge\sqrt{\det S_R}$.
   This uses the unnormalized block, including its probability.
3. To pay for an optional forward use require

$$
(A+\delta)(B+\delta+g_F)\ge1/4,\qquad
(B+\delta)(A+\delta+g_F)\ge1/4. \tag{5}
$$

   At that crossing change prices to $A'=A+\delta,B'=B+\delta$
   and $\gamma'=\max(1,1/(4A'B'))$. Choose the old preferred vector
   tensored with the message ground vector as a test direction for
   the new minimum. On that cell the charge is exactly the old one
   plus fee. On the old preferred vector with excited message,
   (5) gives $\gamma'A'\le A'+g_F$ and
   $\gamma'B'\le B'+g_F$. On all other old directions
   $\gamma'A'\le\gamma A+\delta$ and
   $\gamma'B'\le\gamma B+\delta$ by the reciprocal formulas.
   The diagonal sums on the new register give back the old marginal
   and the actual excited population. Thus the new $H$ is at most
   the old $H$ plus the actual fee and energy. The new price bounds
   the rest of the protocol by steps 1 and 2. Skipping retains the
   old price. This comparison does not measure the joint state.

Immediately after Bob sends half of his seed, the joint state on
a refined prehistory is $\sigma\otimes\tau$ with $\sigma$ the
reference posterior and $\tau$ Bob's retained marginal. Let its
smaller seed weight be $c\in[0,1/2]$. The actual seed cost is at least
$g_R c$. Consequently every protocol on this prehistory satisfies

$$
D_{\rm hist}-\mu_{\rm hist}\le
(1+(\gamma-1)c)\big((1-w)A+wB\big)-g_Rc. \tag{6}
$$

This bounds arbitrary communication by classical messages around
both transmissions. It allows Bob to perform additional operations
in response to Alice's measurement on the received seed.

## Attainment by a small convex program

For each $w,c$ start with four cells $(i,k)$ of respective masses
$(1-w,w)_i(1-c,c)_k$. Here $i$ is the input label and $k$ the
seed label. Allocate masses among the following actions.

- Match $(0,k)$ and $(1,l)$ for $k\ne l$. On allocated masses
  $x,y$ earn $\sqrt{xy}$, with no further cost.
- Match $(0,k)$ and $(1,k)$. Earn $\sqrt{xy}$ at charge
  $\delta(x+y)+g_F y$ or $\delta(x+y)+g_F x$.
- Discard coherence on a singleton at zero charge.

Each cell must be used exactly once in total mass. Maximize net
earnings and subtract $g_R c$. These are rotated cone constraints,
since each matched gain $z$ satisfies $0\le z$, $z^2\le xy$.
Even $c$ can be a variable at fixed $w$ because cell supplies are
affine in $c$. Off-diagonal matches use two opposite-phase outcomes.
A same-label match uses the forward register with the selected
ground label. The construction divides allocated masses by the
source cell masses as in the [five-outcome example](DIRECTIONS.md).
A zero cell requires no division. Complete the kernel separately.
Bob corrects the labels and phases. The final maps are positive
diagonal and saturate the fidelity inequality in the input basis.

To prove optimality first fix $c$. Dual cell prices $A,B$ for $k=0$
and $C,E$ for $k=1$ must be nonnegative. Matching different labels
requires $AE\ge1/4,\ BC\ge1/4$. Matching equal labels requires
(5) on each price pair. These are precisely the conditions that
the price cover each action for every ratio of its two masses,
by the arithmetic-geometric mean inequality. The dual infimum
equals the primal maximum by closed-cone separation. Bounded cell
supplies bound every allocation and gain. Adding downward slack in
the objective preserves closedness. A strict separating vector above
a feasible value must have a positive objective multiplier.

If both $AB$ and $CE$ are at least $1/4$, the price is at least
$\sqrt{w(1-w)}$ before the seed charge. This can be matched by
identical price pairs of product $1/4$ minimizing the weighted sum,
using a limit at $w=0$. Otherwise only one pair has product below
$1/4$. The other pair is componentwise at least that pair scaled
by its reciprocal factor $\gamma$. Assign the smaller pair to
the more probable label, which cannot raise the dual objective,
and reduce the other to precisely the scaled pair. This preserves
all inequalities. The resulting dual is exactly the infimum of
(6) under (5). Thus the feasible construction matches the converse
for **any** intermediate local instruments, including Bob's.

Finally take the upper concave hull of the resulting scores over
$0\le w\le1/2$, allowing mean $w$ at most $b$. Indeed, the smaller
eigenvalue is concave, so these bounds include all earlier
input-dependent histories. Conversely any such distribution can
be split between diagonal posteriors $(1-w,w)$ and $(w,1-w)$ to
obtain mean $(a,b)$. Use one common flip probability to interpolate
between the original mean and its complement. This is realizable
by Alice's diagonal pre-instrument. Reflect the label assignments
as needed. All conditional maps can be chosen positive diagonal in
the original basis. This proves equality in (1) of the direction
analysis as well as in the optimized support bound.

All finite mixtures here have a compact generating set, with zero
allocations retained at boundary points. Hence varying the
nonnegative price multipliers and intersecting the supporting
half-spaces gives the exact minimum costs at fidelity thresholds
and optional mean-use caps. Equivalently take the convex hull of
the attainable action statistics just described, including $w$.
Support comparisons only need nonnegative penalties because
thresholds allow extra fidelity and budgets allow unused cost.
Costs with a usage cap use the fee as its Lagrange multiplier.

## Certified unrestricted example in this order

At $b=3/20,\ g_R=4/5,\ g_F=1/50,\ \delta=11/50$,
[rf.py](rf.py) gives an independent uniform witness for (6).
Set $A=x+s(w-b)$, $B=1/(4(A+\delta))-\delta-g_F$.
All coefficients are stored as rationals. Endpoint bounds give
$0<A\le B$ and $4AB\le1$ throughout the interval. The first
inequality of (5) is tight and the other follows from $A\le B$.

Write $V=(1-w)A+wB$ and $h=U+m(w-b)$ with $m>0$ and
$U=0.148992011996145$. To dominate (6) it suffices to check
$c=0$ and $1/2$. Set $L=4(A+\delta)$ and $N=1-(\delta+g_F)L$.
Then $B=N/L$. The two residuals after clearing positive denominators
are

$$
L(h-V),\qquad 4ANL\big(2h+g_R-(1+\gamma)V\big).
$$

Their degrees are at most 3 and 5 respectively, because
$LV$ has degree at most 3 and $\gamma=L/(4AN)$.
On $[0,b]$ and $[b,1/2]$ every Bernstein coefficient in the
[receipt](RECEIPT.json) is strictly positive. Interpolation at
$n+1$ rational points determines a degree-at-most-$n$ polynomial
exactly. The Bernstein basis is nonnegative on each rescaled
interval, so this checks every posterior. Averaging gives the upper
score $U$ since $\mathbb E w\le b$.

The matching lower construction has seed occupation about
$0.04073181$ and forward probability about $0.51703902$.
This example uses the fee, with no mean-use restriction. Its
exact cell masses give a rational fidelity threshold just above
$0.95766961$. Dividing the required gain by the appropriate
overlap factor and subtracting $U$ gives the lower price.
The feasible and lower prices differ by **less than**
$2\cdot10^{-15}$, enclosing the optimum near $0.14880500952$.
The separate half-use example in [DIRECTIONS.md](DIRECTIONS.md)
does obey the mean-use cap.
