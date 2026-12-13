# TGB-13 · Coherence storage and generation under arbitrary basis changes

## 1. Problem and units

A terminal distribution can require a coherent state shortly before
measurement while putting little constraint on how long it was stored.
The quantity that crosses an earlier cut is what the remaining operations
cannot supply. We give two ways to price that supply. Both allow arbitrary
unitaries and adaptive instruments. One gives sharp storage costs for a
specified support budget. The other is continuous in the matrix entries
for a fixed list of operators and distinguishes weak and strong rotations.

Use a common window of $D$ logical ticks on every run entering arithmetic.
We label its outputs $t=1,\ldots,D$ and its input $t=0$. Let $b_t$
count binary wires crossing cut $t$ and $Q_t$ count occupied wires in
tick $t$, including its inputs, newly allocated outputs, retained idle
data, scratch and in-flight resources. Thus $Q_t\ge b_t$ and
$V=\sum_{t=1}^D Q_t$. A layer pays at least the larger of its input
and output widths even if it reuses those wires. Section 6 treats
continuous time. All statistical assertions about this window condition
on entering it.

The processor has arbitrary classical records and feedforward. No later
postselection, correlated uncounted environment, uncharged source of
coherent states, or shortcut to the reported label is allowed. Fresh
basis states are free in the generation account. A supplied superposition
is a preparation map subject to the same charge as other operations.
All control branches must lead to the trusted test. Include any late
decoding that creates coherence in the window or its suffix budget.
A final coordinate injection into the readout ports can be left outside
the timed window. Its physical wire cost is then excluded explicitly.
The clock, port costs and any separately priced input preparation must be
specified for an end-to-end claim.

Fix the computational basis at the trusted decoder. Intermediate bases
can be chosen arbitrarily, including on classical histories, provided
input and output coordinates match across each interface. For isometries
or unitaries represented by $U$ and successive basis matrices $B,C$, use
$C^\dagger U B$. Adjacent changes cancel only when expressed consistently.
A relabeling of a basis does not supply a free preparation in a different
physical basis. The bounds hold for every consistent choice of frames.
The generator prices themselves can change with those choices and with
the layer partition.

### Terminal data used here

The [TGB-12 arithmetic witness](../tg12_arithmetic_cut/THEOREM.md)
for the order-17, 120-wire fixture measures **both** Fourier labels
with a fixed adaptive decoder. It permits total variation error 0.001,
including preparation abort, against either the ideal or the compiled
experiment. We recall its inputs so the distinction between a statistic
of the readout and a resource of a path is explicit.

* Let $p$ be the exact Fourier-basis law of the delivered state before
  decoder noise. TGB-12 Section 1 proves
  $\mathrm{TV}(p,p_*)\le\delta$ against the ideal line law.
  With $\eta=24029799/137438953472$ and frozen entrance probability
  $s=(1-(15/32)^{11})^2$, take $\delta=0.001+2\eta$ for the ideal
  target and $\delta=0.001/[s(1-4\eta)]$ for the compiled target.
* Both are below $13/6137$. Every pure decomposition of a compatible
  delivered state therefore has a component with at least **68** nonzero
  computational amplitudes. Indeed if all components had support at most
  67, the TGB-12 occupancy inequality would require
  $61/17\le 10/3+(361/3)\delta$. Conversely nine signed components of
  support 68 with a classical mixture reproduce the exact ideal Fourier
  spectrum. Their integer autocorrelations are checked again here.
* The proof also supplies a linear score on the predecoder law. In
  Section 5 we change its penalty to obtain an amplitude-sensitive
  expectation bound. We always use the one global error constraint,
  without imposing it separately on a selected history.

These are facts about the required state entering the trusted test.
We do not assume preservation of an unknown input or an external
reference. The ideal normalized storage problem below deliberately
allows different implementations and mixed input preparations.

## 2. Discrete generation and a simultaneous path bound

For every instrument at a layer choose a physical Kraus representation
$\{K_a\}$ in the designated bases. Refine the mathematical history by
the realized Kraus index, without granting the decoder a hidden index.
A coherent control still inside the device is a quantum wire. Include
it in the matrices. On a particular refined branch define

$$
 k(K_a)=\max_j |\{i:(K_a)_{ij}\ne0\}|,\qquad
 g_0(K_a)=\lceil\log_2 k(K_a)\rceil .
$$

Ignore identically zero branches. Column support is measured before
normalizing the selected output. For a layer-wide price take the
maximum over branches. Basis permutations with phases, computational
measurement and reset cost zero in this ledger. A general one-qubit
rotation with all entries nonzero costs one. A multi-qubit unitary
may cost more. Sequential products have column support at most the
product of the factors' column supports by expansion. Tensor products
multiply these supports exactly. Ceilings can be postponed when the
individual integer column caps are known.

**Theorem 1.** Let $K$ be a required terminal coherence number, meaning
every compatible output state's pure decomposition has at least one
component of support $\ge K$. There exists a single refined trajectory
on which, simultaneously at every cut $t$,

$$
 2^{b_t}\prod_{j=t+1}^D k_j\ \ge K,\qquad
 b_t+\sum_{j=t+1}^D g_{0,j}\ \ge\ \lceil\log_2 K\rceil .
 \tag{1}
$$

**Proof.** Refine the input to pure states and every subsequent instrument
to individual Kraus maps, including basis projections on forgotten
systems. The resulting pure outputs form a decomposition of the delivered
state. At least one has support $\ge K$. Follow that same trajectory
backwards. At cut $t$ it has support at most $2^{b_t}$. Each subsequent
linear map expands support by at most its column cap. Classical selection
merely selects the map and renormalization cannot increase the number
of nonzeros. This gives the product inequality for all cuts on one
path. Take logarithms and use integrality for the second. $\square$

For continuous outcome ensembles the same reasoning uses the positive
probability set of outputs with support at least $K$. A state supported
almost surely on smaller pure atoms would lie in their compact convex
hull. We use finite dimensions and finitely many layers.

### Sharp formula for fixed layer capacities

If each layer has a branch-independent column cap $c_j\ge1$, compute

$$
 n_D=K,\qquad n_{t-1}=\lceil n_t/c_t\rceil,\qquad
 m_t=\lceil\log_2 n_t\rceil .
$$

Theorem 1 gives $b_0\ge m_0$ on the witnessing path and

$$
 V_{\rm worst}\ \ge\ \sum_{t=1}^D m_t .
 \tag{2}
$$

Nested ceilings here equal the ceiling after division by the product.
The bound applies to a common deterministic allocation and to worst-case
volume. One exceptional path cannot establish a mean bound.

**Achievability in the code storage model.** Suppose a feasible ensemble
of atoms of support at most $K$ is available as a mathematical target.
An arbitrary initial code state is supplied, a classical atom label is
free, arbitrary block unitaries respecting the column caps take one tick,
and a final basis injection is ideal. These assumptions specify a
finite optimization problem about storage and generation alone.

For each atom group its terminal coordinates into at most $n_{D-1}$
groups of size at most $c_D$. Replace each group by one coordinate
with amplitude equal to its Euclidean norm. Continue backwards with
the other caps. Store the resulting input on $m_0$ wires. Forwards,
append zero wires as needed. For each group use a unitary block whose
one occupied input column is the normalized child vector and complete
that column to an orthonormal basis within the block. Skip zero groups.
Each block has at most $c_t$ rows, so **all** columns respect the cap.
Disjoint input and output basis permutations and unused singleton
slots fit inside $2^{m_t}$ because $m_t\ge m_{t-1}$. The amplitude
and phase of every desired leaf are obtained by the norm recursion.
Hence each layer needs only $m_t$ occupied wires. This realizes (2)
for every atom with the same allocation.

For the sampler take $K=68$. This proves a sharp code-window optimum
including arbitrary nonbinary expansion capacities. It neither prepares
the initial state for free in a real device nor synthesizes the original
phase channel. The physical decoder receives the two canonical scalar
ports after expanding the code. A unit-depth block unitary is an ideal
primitive here. Elementary rotations, locality, scratch, larger port
widths and mandatory arithmetic generally raise implementation costs.

## 3. Joint volume and generation frontier

Let $w=\lceil\log_2 K\rceil$. On every path assume an integer budget
$G$ for $\sum_j g_{0,j}$ and rate cap $r$ per tick. Then the exact
minimum worst-case code-window volume is

$$
 V_{\min}(D,G,r)=
 \sum_{a=0}^{D-1}[w-\min(G,ra)]_+ .
 \tag{3}
$$

Here $a=D-t$ is the number of remaining layers. The minimum input
requirement is $[w-\min(G,rD)]_+$ qubits. With a basis-only input
and no earlier coherence, feasibility requires both $G\ge w$ and
$rD\ge w$. Both suffice in the code model.

**Proof.** Bound the suffix sum on the path in (1) by $\min(G,ra)$
at every cut and charge $Q_t\ge b_t$. To attain all the suffix bounds
up to the necessary $w$, place $\min(w,G,rD)$ generation bits as
late as possible, at most $r$ per layer. Set $c_j=2^{g_{0,j}}$
as allowed capacities and use the preceding construction. Dividing
by a power of two subtracts exactly its exponent from the required
binary width until zero. This gives (3) including the final tick, which
must hold $w$ wires even when generation is unbounded. $\square$

**Example.** For $K=68$ and one binary expansion per tick, $G=0$
costs $7D$. With $G=7$ and $D\ge7$, only the last seven ticks need
carry a code in this ideal problem, at respective widths
$1,2,3,4,5,6,7$. Their sum is 28. This is a counterexample to a
duration-proportional lower bound when the model permits arbitrary
late coherent preparation.

## 4. Continuous generation prices for arbitrary basis changes

Nonzero support is discontinuous at an identity gate. A different cost
controls how much amplitude can move, even with many small rotations.
For normalized pure $x$ use

$$
 L(x)=\|x\|_1^2,\qquad C(x)=\log_2 L(x).
$$

These are the vector 1-norm and the order-one-half Rényi entropy of its
basis probabilities, respectively in squared and logarithmic form.
Cauchy-Schwarz gives $1\le L(x)\le2^b$ on $b$ wires. For a complete
instrument at a history, including any discarded systems, define

$$
 A(\mathcal I)=\max_j\sum_a\left(\sum_i |(K_a)_{ij}|\right)^2,\qquad
 g(\mathcal I)=\log_2 A(\mathcal I),\qquad
 \sum_a K_a^\dagger K_a=I .
$$

Unlike a realized support count this is charged **before** the outcome.
A hidden Kraus representation is part of the certificate. The theorem
holds for every complete refinement consistent with the visible
instrument. One may minimize over such refinements for a mathematical
channel bound. No uniqueness of this representation is assumed.

**Lemma 2.** For the normalized output $X'$ on a random branch,

$$
 \mathbb E[L(X')\mid x]\le A(\mathcal I)L(x),\qquad
 \mathbb E[C(X')\mid x]\le C(x)+g(\mathcal I).
$$

The multiplicative factor is tight over input vectors, including
uncorrelated or entangled spectator wires.

**Proof.** The branch probability $\|K_a x\|_2^2$ cancels the
normalization in the first moment. The triangle inequality in the
outcome Euclidean norm gives

$$
 \left(\sum_a\|K_a x\|_1^2\right)^{1/2}
 \le \sum_j |x_j| \left(\sum_a\|K_a e_j\|_1^2\right)^{1/2}
 \le\sqrt{A(\mathcal I)}\|x\|_1.
$$

The maximizing basis input attains equality. Tensoring with identity
preserves the column expression. Concavity of the logarithm gives the
second claim. Completeness and Cauchy-Schwarz on each column give
$1\le A\le\max_a k(K_a)$. $\square$

For a unitary $U$ this is $g(U)=2\log_2\|U\|_{1\to1}$.
Parallel independent instruments multiply their factors directly.
For successive instruments the factors multiply as an upper bound,
by the lemma applied twice. A pair of inverse Hadamards can have
positive individual charges and zero composite charge. A grouped
charge applies only to a cut outside the group. Within a group account
for the remaining operations. The charges are resource upper limits
on coherence generation, not statements that every input gains the
listed amount.

### A hard bound for the sampler

Let $a_d(p)$ be the unnormalized Fourier coefficients of the restriction
of $p$ to the target line, and $A_L(p)=\sum_d|a_d(p)|$. Write the 289
canonical coordinates as cosets indexed by $j$, each with 17 positions
indexed by $u$. The line amplitudes of an atom $x$ are the normalized
17-dimensional Fourier transform of $y_j=\sum_u x_{ju}/\sqrt{17}$.
The cyclic autocorrelation identity and two triangle inequalities give

$$
 A_L(p_x)\le\|y\|_1^2\le L(x)/17.
$$

By convexity this also bounds the averaged law with $\mathbb E L/17$.
The archived sign autocorrelation gives $A_L(p_*)=61/17$. Each
coefficient changes by at most $2\delta$ under the global TV constraint.
Thus every physical pure refinement at delivery satisfies

$$
 \mathbb E L(X_D)\ \ge\ 61-578\delta=M_* .
 \tag{4}
$$

**Theorem 3.** On every common cut $t$, if
$b_t+\sum_{j>t}g_j\le B_t$ on all paths, then

$$
 B_t\ge\log_2 M_* .
 \tag{5}
$$

**Proof.** Let $G_{t:i}=\sum_{t<j\le i}g_j$. The current charge is
determined by the history before the layer. Lemma 2 says that
$L(X_i)2^{-G_{t:i}}$ has nonincreasing conditional expectation.
Iterating conditional on the cut history gives
$\mathbb E[L(X_D)2^{-G_{t:D}}\mid\mathcal H_t]\le L(X_t)\le 2^{b_t}$.
The path cap then implies $\mathbb E[L(X_D)\mid\mathcal H_t]\le2^{B_t}$.
Apply (4). $\square$

This path-cap conclusion does not license replacing $B_t$ by its mean.
A heralded Hadamard with probability 0.01 and identity otherwise has
$A=1.01$, yet the successful branch can double $L$. Conversely, mixing
one highly coherent branch with many basis states can make
$\log_2\mathbb E L$ substantially greater than $\mathbb E\log_2 L$.

### Example with weak rotations

Use the real rotation
$U=\left(\begin{smallmatrix}100&-1\\1&100\end{smallmatrix}\right)/\sqrt{10001}$.
It has the same support price as a Hadamard but an amplitude factor
$10201/10001$. If five wires are available at the cut and these
rotations are the only later generators, the maximum allowed count $N$
must satisfy

$$
 32 (10201/10001)^N\ge61-578\delta .
$$

Exact rational comparisons give $N\ge32$ for the ideal target and
$N\ge33$ for the compiled target. Counting nonzeros alone gives only
$N\ge2$. These are necessary counts. Repeated rotations need not
realize the largest possible gain, and no sufficiency is claimed.

## 5. Expected prices under adaptive storage and generation

### Binary support charge

A refined path ending at support $m$ has effective binary width
$u=\lceil\log_2 m\rceil\le b_t+\sum_{j>t}g_{0,j}$ by the same path
calculation as (1), now on **every** branch. The proof of
[TGB-12 Proposition 5](../tg12_arithmetic_cut/THEOREM.md) applies
to any ensemble with these individual support limits. In particular,
its score is at most $157/50+(19/10)(u-6)$ on each component and
at least $17/5-65\delta$ in the mean. Consequently

$$
 \mathbb E b_t+\sum_{j>t}\mathbb E g_{0,j}
 \ge h_0=6+\frac{17/5-65\delta-157/50}{19/10}.
 \tag{6}
$$

The bound is 6.09066 bits or more for the ideal comparison. A ceiling
on this expectation would be unjustified.

### Angle-sensitive charge

A separate score bounds $\mathbb E C$ directly. Take the symmetric
17-vector $w$ with first nine entries $(5,5,3,-5,-5,-5,5,-5,-3)/5$.
For a law $p$ with leakage $\alpha$ off the line put

$$
 S(p)=\sum_d w_d a_d(p)-7\alpha .
$$

The line scores are eigenvalues of the circulant with first row $w$.
Positive rational pivots of $25I-\operatorname{circ}(5w)$ from TGB-12
give the upper bound 5. For the lower bound, direct absolute summation
gives $-\|w\|_1$, which need not be $-7$. We therefore also verify
positive pivots of $35I+\operatorname{circ}(5w)$ for the bound $-7$.
The off-line score is $-7$, so oscillation is at most 12.
The ideal line law gives $S(p_*)=17/5$ by the same autocorrelation.

Write $z=L(x)/17$ and $\kappa=(\log_2 5)/4$. The line mass
$\|y\|_2^2\le\|y\|_1^2\le z$, giving $\alpha\ge(1-z)_+$.
Since $|w_d|\le1$, we have

$$
 S(p_x)\le \min(z,5)-7(1-z)_+,\qquad
 \log_2 z\ge\kappa(S(p_x)-1).
$$

For the logarithm inequality on $[1,5]$ use the chord between 1 and 5.
Above 5 use monotonicity. On $[1/17,1]$ use the chord ending at 1
and $8\kappa\ge(17/16)\log_2 17$. The latter comparison is certified
by integer powers. Averaging gives a bound on the mean logarithm
**without** interchanging logarithm and expectation. Iterating Lemma 2,

$$
 \mathbb E b_t+\sum_{j>t}\mathbb E g_j
 \ge \mathbb E C(X_D)
 \ge h_1=\log_2 17+\frac{\log_2 5}{4}(12/5-12\delta).
 \tag{7}
$$

For the ideal comparison the certified lower approximation exceeds
5.4711. Each ledger has its own units and proof. Adding (6) and (7)
would double count the same terminal requirement.

## 6. Spacetime and a continuous clock

For either expected ledger use the matching pair $(h,g)$ from (6)
or (7). Each generation charge in layer $j$ appears in the suffixes
of exactly $j-1$ earlier paid cuts. Therefore

$$
 \mathbb E V+\sum_{j=1}^D(j-1)\mathbb E g_j\ \ge Dh .
 \tag{8}
$$

In particular a total expected charge at most $G$ gives
$\mathbb E V\ge Dh-(D-1)G$. The full cut profile is stronger.
If each tick also has expected charge at most $r$, summing the
nonnegative parts gives

$$
 \mathbb E V\ \ge\ \sum_{a=0}^{D-1}[h-\min(G,ra)]_+ .
$$

The analogous hard-cap formula follows from (5) for deterministic
width and deterministic suffix allowances, with the appropriate
hard threshold. Round up each deterministic width if desired.
Only the discrete support result (3) is claimed sharp in general.

### Finite-time arbitrary rotations

For a fixed set of live wires evolving under a piecewise continuous
Hermitian Hamiltonian $H(t)$, the following charge density is sufficient

$$
 r(t)=\frac{2}{\hbar\ln2}\max_j\sum_{i\ne j}|H_{ij}(t)|.
$$

Indeed the diagonal term in the Schrödinger equation contributes only
phase to each component. The upper derivative of $|x_i|$ is at most
$\sum_{j\ne i}|H_{ij}||x_j|/\hbar$, also at a zero component by the
triangle inequality. Sum over $i$ and differentiate $2\log_2\|x\|_1$.
This gives $\dot C\le r(t)$ almost everywhere. For a differentiable
moving basis $B(t)$ use $B^\dagger H B-\mathrm{i}\hbar B^\dagger\dot B$
by differentiating $B^\dagger x$. Charge discontinuous basis changes
as operations. Ignoring the moving-basis term could hide the entire
cost of a rotation.

Allow intervening instruments as jumps of charge $g$ from Lemma 2.
Let $\mu$ be the expected nonnegative charge measure comprising
continuous generation and jumps. Suppose $[0,T]$ is a common timed
interval with all generation up to delivery accounted for, including
any endpoint pulse. Integrating the cut bound via nonnegative Fubini
gives

$$
 \mathbb E V + \int_{(0,T]} t\,d\mu(t) \ge T h_1 .
 \tag{9}
$$

An input preparation before the interval is accounted for through
the live state. A terminal jump at $T$ is weighted by the entire
interval. If $\mu$ has density at most $R$ with **no uncharged jumps**
and total mass at most $G$, then for $R>0$ put
$a=\min(h_1,G,RT)$. Integrating
$[h_1-\min(G,R(T-t))]_+$ gives

$$
 \mathbb E V \ge T(h_1-a)+\frac{a^2}{2R}.
$$

For $R=0$ this becomes $Th_1$. In particular, once $T\ge h_1/R$,
even unlimited total budget with this finite rate requires at least
$h_1^2/(2R)$. For a basis-only start the separate generation necessity
$RT\ge h_1$ follows by starting Lemma 2 with $C=0$. There is no
unconditional physical rate or positive physical duration in the
archived sampler data. Arbitrarily fast, unpriced late preparation can
make a storage-only integral arbitrarily small.

## 7. Interpretation

The age factor in (8) and (9) measures how many earlier storage
obligations a generator could replace. It prevents charging one
terminal requirement as many independent generation costs. A delayed
generator can serve many earlier cuts, while every occupied wire
is still counted once per tick.

The hard and adaptive prices remain lower bounds for richer physical
implementations whenever the same interface, timed boundaries and
charge limits are valid. The fitted code-window optimum has no claim
to optimality for the complete reversible workload. A known law with
direct classical reporting still costs zero coherent volume. No
assumption about a QPU clock, physical noise, thermodynamic work or
asymptotic computational advantage enters these results.

For context, [García Díaz et al.](https://arxiv.org/abs/1805.04045)
study coherence resources for implementing channels. [A note on
coherence power of N-dimensional unitary operators](https://arxiv.org/abs/1510.06683)
discusses additive coherence gain. The multiplicative column estimate,
terminal score bounds and timing conventions used here are proved
above for the stated accounting model.
