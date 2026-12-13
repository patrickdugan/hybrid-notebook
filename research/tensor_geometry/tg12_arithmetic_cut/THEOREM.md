# TGB-12 · What must survive the arithmetic phase?

## Result and contract

Consider the order-17, 120-wire minimum-width fixture with the actual
[TGB-08 terminal measurement](../tg08_fourier_sampler/THEOREM.md).
The controller must report the full joint distribution including abort.
The tolerance is $10^{-3}$ in total variation (TV), relative either to
the ideal Fourier experiment or to the frozen compiled experiment.
We use a separate proof of robustness for each target.

**The arithmetic exit state must have computational-basis coherence
number at least 68.** This value is attained by a mixture with exactly
the ideal spectrum. At an earlier arithmetic cut, seven fixed binary
wires are necessary if the remaining arithmetic cannot expand basis
support beyond the dimension carried through that cut. The condition
allows arbitrary classical records, computational measurements, resets,
recomputation and a wide family of gate decompositions. Variable
allocations require a separate expected-width argument.

The input to the trusted readout must be on the canonical $17\times17$
subspace, with no extra correlated advice to the decoder. The program
may abort during preparation. We analyze the normalized ensemble of runs
entering arithmetic, all of which continue to readout. Use a common
interval across these runs when integrating a cut bound. All coherent
data, in-flight messages, work and stored resource states count as live.
Classical data and the choice of branch do not count as quantum wires.
They cannot supply uncharged coherent states. We do not impose
reference-state fidelity on the processor.

## 1. Recover a constraint before decoding

Write $p_*$ for the ideal Fourier law, $p$ for the actual state measured
in the exact Fourier basis, and $C$ for the classical channel induced
by the trusted two-register adaptive probes. By the
[TGB-08 proof](../tg08_fourier_sampler/THEOREM.md) their conditional
law is $Cp$ for any canonical state. The [per-label certificate](../tg08_fourier_sampler/resources.py)
gives $\eta=24029799/137438953472$ and
$\operatorname{TV}(Ce_i,e_i)\le 2\eta$ on every joint letter. Thus
$\operatorname{TV}(Cp,p)\le 2\eta$ and the induced 1-norm of $C-I$
is at most $4\eta$ by its column sums.

For two laws with a separate abort symbol and successful masses $r,s$,
the full TV is at least $\max(r,s)$ times the TV between their conditional
laws. Indeed for $s\ge r$, the positive part of $sQ-rP$ on the letters
where $Q>P$ already contributes at least $s\,\operatorname{TV}(P,Q)$.
Exchange the laws for the other order. In particular we do not discard
the preparation error by renormalizing.

With $\epsilon=10^{-3}$ we have $\operatorname{TV}(p,p_*)\le\delta$,
where the two choices are

$$
 \delta_{\rm ideal}=\epsilon+2\eta,\qquad
 \delta_{\rm compiled}=\frac{\epsilon}{s(1-4\eta)},\qquad
 s=(1-(15/32)^{11})^2 .
$$

For the first comparison the ideal law never aborts. For the second,
$s$ is the compiled successful mass and
$\|C(p-p_*)\|_1\ge(1-4\eta)\|p-p_*\|_1$. The respective upper bounds
are approximately 0.001350 and 0.0010012. Neither argument needs
independence of approximation errors at different cuts.

## 2. A robust coherence-number witness

For a normalized pure vector its support size counts nonzero amplitudes
in the computational basis. For a mixed state its coherence number is
the smallest possible largest such support over pure-state ensembles.
Mixing arbitrarily many classical branches of support at most $k$ cannot
increase that number beyond $k$.

### Quotient coordinates

The ideal law is supported on a frequency line $L$ of length $q=17$.
As in TGB-08, the phase sign is constant along each of the $q$ cosets
of the annihilator of $L$. Use coordinates $(j,r)$ with $j$ the coset
index and $r$ the position inside the coset. Each line character is
constant there, with value $\exp(2\pi\mathrm{i}sj/q)$ up to the Fourier
sign convention. This coordinate change is a permutation of basis words.

For a normalized input vector $x$, set

$$
 y_j=\frac1{\sqrt q}\sum_r x_{jr},\qquad
 p_L(s)=|(\mathcal F_q y)_s|^2,\qquad
 \alpha=1-\|y\|_2^2 .
$$

Here $\mathcal F_q$ is the unitary Fourier transform. These identities
follow by summing the two-dimensional Fourier amplitude along each
coset. The unnormalized line law $p_L$ has mass $1-\alpha$, so $\alpha$
is the leakage off the line. For mixtures use the averaged line law
and leakage.

Define an unnormalized transform on that line and its absolute sum by

$$
 a_d(p)=\sum_s p_L(s)\exp(2\pi\mathrm{i}sd/q),\qquad
 A(p)=\sum_{d=0}^{q-1}|a_d(p)|.
$$

For a pure vector, summing roots of unity gives
$a_d=\sum_j y_{j+d}\overline{y_j}$ with indices modulo $q$.
Thus $A(p)\le(\sum_j|y_j|)^2$ by the triangle inequality.

The exact arithmetic replay gives the ideal autocorrelation $a_d=c_d/17$
with the symmetric first half

$$
 (c_0,\ldots,c_8)=(17,5,1,-3,-3,-3,1,-3,-3),\qquad c_{17-d}=c_d
 \quad(1\le d\le8).
$$

Indeed the normalized ideal amplitudes are signs divided by 17. Their
coset sums give $y_j=\pm1/\sqrt{17}$. The checker computes the integer
cyclic autocorrelation of the signs, verifies the orbit structure and
checks the original phase digest. Consequently $A(p_*)=61/17$.

### Lemma 1 · Occupancy bound with leakage

If the coherence number is at most $k$, set $k=q\ell+r$, $0\le r<q$.
For any $t\ge1$,

$$
 A(p)\le M_k(t)[1+(t-1)\alpha],\qquad
 M_k(t)=\ell+\frac{r}{r+t(q-r)} .
$$

**Proof.** For a pure atom write $n_j$ for its support count in coset
$j$. Drop the empty cosets. Cauchy-Schwarz gives
$\sum_j(q/n_j)|y_j|^2\le1$. A second weighted Cauchy-Schwarz inequality
gives

$$
 \left(\sum_j|y_j|\right)^2
 \le \left(\sum_j \frac{n_j}{n_j+t(q-n_j)}\right)
      \left(\sum_j[1+t(q/n_j-1)]|y_j|^2\right).
$$

The second factor is at most $(1-\alpha)+t\alpha$. For the first,
$n/(n+t(q-n))$ is increasing and convex on $[0,q]$. Transferring one
position from the smaller of two partially occupied cosets to the
larger never decreases the sum. Filling as many cosets as possible
therefore gives $M_k(t)$. For mixtures use convexity of $A$ and
linearity of leakage. This also proves the auxiliary bound
$\alpha\ge\max(0,1-k/q)$ by applying the first Cauchy-Schwarz estimate
with $n_j\le k$. $\square$

### Theorem 1 · The exact threshold is 68

If $\operatorname{TV}(p,p_*)<13/6137$, every compatible state has
coherence number at least 68. There exists a state of coherence number
68 with exactly the ideal Fourier law.

**Lower bound.** Write $\delta$ for a TV upper bound. Since $p_*$ is
supported on $L$, $\alpha\le\delta$ and the line 1-norm difference is
at most $2\delta-\alpha$. Each $a_d$ changes by at most that amount.
At $k=67$, $t=32$ the lemma gives $M=10/3$. Combining the bounds,

$$
 \frac{61}{17}\le M(1+31\alpha)+17(2\delta-\alpha)
              \le \frac{10}{3}+\frac{361}{3}\delta .
$$

This requires $\delta\ge13/6137$. Both Section 1 error bounds are
strictly smaller. The radius is sufficient and need not be the largest
possible. The proof does not round an approximate numerical rank.

**Matching state.** [witness.py](witness.py) gives nine signed vectors
$v_i$ of length 17, each with four entries equal to $+1$ or $-1$ and
all others zero. Take weights $w_i/884$ from the integer certificate
MIX. Let the amplitudes of atom $i$ be $v_i(j)/\sqrt{68}$ on all 17
positions of coset $j$. Each atom is normalized and has support 68,
with zero leakage and quotient amplitudes $v_i/2$. The exact check is

$$
 \sum_i w_i=884,\qquad
 \sum_i w_i\sum_j v_i(j+d)v_i(j)=208 c_d
 \quad(0\le d<17).
$$

Dividing by $4\cdot884$ gives $c_d/17$. Invertibility of the line
transform gives exactly $p_*$ and applying the unchanged probes gives
exactly $Cp_*$. Use the original preparation abort probability for the
compiled comparison. This is a convex feasibility certificate discovered
with a linear program over signed supports. Its verification needs only
integer arithmetic. $\square$

The mixture also gives a seven-wire storage example at an isolated
boundary with ideal endpoints. Record the atom in a nine-valued
classical register and store its amplitudes on 68 binary code words.
A label-dependent basis injection into the canonical output can use
fresh zero wires. This demonstrates sharpness for the state and
storage problem. It does not price preparing that code, decoding it,
erasing the record or implementing the original phase channel.

## 3. Which arithmetic cuts inherit the bound?

### Proposition 2 · Suffix criterion

At a boundary suppose $b$ live qubits and arbitrary classical records
are all that cross. Condition on a classical history and refine all
later operations to Kraus paths. Assume that for each path the span
of possible final scalar vectors from the cut lies in a coordinate
subspace spanned by at most $2^b$ computational basis vectors. Different
paths may use different subspaces. Then $b\ge7$ for a fixed-width cut
of the successful ensemble.

**Proof.** Refine the conditional memory to a pure-state ensemble.
Each nonzero resulting path gives a pure atom of support at most $2^b$,
after also refining the final trace over discarded systems in a basis.
These atoms decompose the actual readout input. Theorem 1 excludes
$2^b<68$. $\square$

A sufficient condition is that each Kraus path maps each basis input
to at most one basis output, up to a scalar. This covers reversible
basis arithmetic, phases, permutations, zero initialization, classical
randomness, destructive basis measurement, reset and any amount of
recomputation using such operations. It also covers discarding a
register by refining its partial trace. The proof permits arbitrary
classical information about the computation at the cut. It does
require the output to go through the specified trusted measurement.
Classical records cannot replace the missing amplitudes by merely
choosing more subensembles.

### Lemma 3 · A cut inside a decomposed permutation

A monomial unitary takes each computational basis vector to a basis
vector times a phase. Consider any unitary decomposition of such a
gate, with the same property on its **full** wire space. Split it at
any downward-closed set of its physical gates. Use $E$ for wires touched
only before the cut, $T$ for wires touched on both sides and $F$ for
wires touched only after. Ignore untouched wires. The remaining action
has a factorization

$$
 R_{TF}=M_{TF}(V_T\otimes I_F)
$$

where $M$ is monomial and $V$ is unitary. In particular, a basis change
is needed only on wires already spanning the cut.

**Proof.** Write $U=(I_E\otimes R)(L_{ET}\otimes I_F)$ for the whole
monomial gate. Thus $I_E\otimes R=U(L^\dagger\otimes I_F)$. Supply
the fixed basis word zero on $E$ at the cut and allow every input on
$T$. Let $J$ be the union of the coordinate supports of
$L^\dagger(|0\rangle_E\otimes|t\rangle_T)$ over all basis words $t$.
These orthonormal vectors require $|J|\ge\dim T$, where $\dim T$
means the Hilbert-space dimension.

For each fixed basis word $f$ on $F$, the monomial $U$ maps the
coordinates $J\times\{f\}$ to distinct output coordinates with $E=0$.
The output $E$ is unchanged on the left side of the identity and a
monomial cannot cancel distinct coordinates. Varying $f$ gives disjoint
sets inside a space of dimension $\dim T\dim F$. Therefore
$|J|\le\dim T$. Identify $J$ with the basis of $T$ in any fixed order.
The coefficients of the orthonormal vectors now define a square unitary
$V$ independent of $f$. The images of the coordinates under $U$, with
their phases and the zero $E$ removed, define $M$. $\square$

### Corollary 4 · Overlapping schedules

Start with an ordered sequence of monomial gates, each expanded on its
own ports into an exact unitary decomposition. Preserve the original
order of physical operations sharing a wire, including ordering between
expansions. Keep each wire used on both sides of a split expansion live
across that split. Take a layer boundary of any such schedule.

The remaining operations can be grouped by original gate order via
commuting disjoint operations. Apply Lemma 3 to each split gate.
Every $T$ wire of a split gate has already seen an operation of that gate,
so no earlier expansion has a remaining operation on it. Its $V_T$
therefore commutes to the start of the suffix. These rotations act
only on live memory. All later factors are monomial. Fresh ancillary
wires are basis initialized. This proves the suffix criterion because
rotating a $2^b$-dimensional live input before a basis injection still
gives at most $2^b$ output coordinates for each fixed history.
An intervening classical decision may choose a new basis-preserving
suffix as above, provided there is no extra correlated quantum input
and any pending rotation can still be moved to the live memory.

The two exact TGB-08 and TGB-09 three-wire decompositions satisfy the
full-space hypothesis. The proof can use the elementary gates as the
monomial units without requiring every high-level arithmetic identity
to hold on padded inputs. We checked all 31 and 34 downward-closed
prefixes of the respective decompositions numerically as a regression
test. The lemma itself is independent of those checks.

This argument would fail if the middle of a decomposition could release
a wire for free and later recreate it with a hidden coherent state, or
if the macro were only known to be monomial on a restricted code.
A free Hadamard after the cut can double the support of a basis word.
More generally if at most $h$ additional binary support doublings are
allowed per path, the bound becomes $b+h\ge7$. This follows by
multiplying the support bound by $2^h$. With arbitrary fresh coherent
preparation one can discard a known input, retain no quantum information
during a chosen earlier interval and prepare a compatible state later.
The earlier interval then has no positive measurement-only guarantee.

## 4. Adaptive allocation under one error budget

The fixed-width theorem alone gives no expected-width result. Here
is a separate linear witness for a common arithmetic cut with
branch-dependent width $b$. It even allows the classical history
to reveal which width was used.

Let $w$ be the symmetric 17-vector with first nine entries
$(5,5,3,-5,-5,-5,5,-5,-3)/5$. Define

$$
 H(p)=\sum_d w_d a_d(p) -60\alpha .
$$

This is a real linear score on the full Fourier outcome law.
The values on the line are eigenvalues of the circulant with first
row $w$. They are at most 5. Indeed all 17 rational elimination
pivots of $25I-\operatorname{circ}(5w)$ are positive, as listed in
[receipt.json](receipt.json). Successive symmetric elimination
expresses that matrix as a congruence of a positive diagonal matrix.
The values are at least $-17$ by the triangle inequality. Off the
line the value is $-60$. Thus the oscillation is at most 65, and
$H(p_*)=17/5$ by the integer autocorrelation.

**Proposition 5.** Under the suffix criterion on each history, with
no later selection of successes,

$$
 \mathbb E[b\mid\text{entered arithmetic}]
 \ \ge\ 6+\frac{17/5-65\delta-157/50}{19/10}.
$$

**Proof.** Put $k=\min(2^b,289)$ and $e=\max(0,1-k/17)$. For every
branch the spectral cap gives $H\le5-65e$. Since $|w_d|\le1$,
Lemma 1 also gives

$$
 H\le M_k(t)+[M_k(t)(t-1)-60]e
$$

whenever the bracket is nonpositive. Take the smallest applicable
bound for $t=20,32$ and the spectral cap. The rational checks for
widths zero through six yield, in order,

$$
 -959/17,\ -898/17,\ -776/17,\ -532/17,\ -44/17,\ 94/79,\ 292/93 .
$$

Each lies below $157/50+(19/10)(b-6)$. At $b\ge7$ the same affine
function dominates the spectral cap of five. Average over the actual
branches. TV can decrease the target score by at most $65\delta$ since
at most $\delta$ probability is moved across that range. Rearranging
proves the claim. $\square$

This gives at least 6.09066 mean qubits for the ideal comparison
and 6.10259 for the compiled comparison. These are lower bounds,
with no claim of attaining the adaptive optimum. An interval used in
this expectation must be present on every entering run, or must have
a separate conditional certificate. The proof never assigns a fresh
TV allowance to a branch or divides the tolerance between cuts.

## 5. Spacetime consequences and a stronger alternative promise

Let $D$ be a compulsory common arithmetic duration in logical ticks.
If the suffix criterion holds at the start of every unit layer and the
wires then live are charged for the layer, summing Proposition 2 gives

$$
 V_{\rm arith}\ge7D
$$

on a successful fixed-width schedule. Here fixed means common to all
branches at a given time. The allocation may vary deterministically
with time. With variable branch allocations integrate Proposition 5
instead. These are applications of [TGB-10 Proposition 3](../tg10_coherent_spacetime/THEOREM.md).
The frozen preparation contributes the probability $s$ when expressing
an unconditional expected arithmetic bound. If it changes, use the
actual probability of entering the interval.

For a fixed physical dependency graph the compulsory duration is
at least its critical path. We use the [TGB-09 arithmetic depths](../tg09_depth_preflight/THEOREM.md)
and include the first $D$ layers even if extra delays are inserted.
For an alternative graph prove a new duration. The tensor witness
alone supplies no universal clock. Existing scalar reservations may
already give a larger implementation-specific number.

For comparison, if one requires the **full coherent phase channel**
on every canonical input, supply half a maximally entangled state of
rank 289 with an inaccessible reference. The output should be maximally
entangled up to the prescribed unitary. If all information passes
through the counted memory and classical records, a $b$-qubit cut has
Schmidt number at most $2^b$ by the Kraus factorization of
[TGB-10](../tg10_coherent_spacetime/THEOREM.md). Its squared fidelity
is at most $2^b/289$ by projection onto the left Schmidt support.
Consequently even fidelity 0.999 requires **nine** fixed binary wires
through every such cut, regardless of fresh uncorrelated coherence
or alternative decompositions. This conclusion uses a reference test
absent from the terminal sampler. The nine-atom matching state in
Section 2 demonstrates why the measurement argument takes a different
form.

No argument here proves the necessity of 120 wires, the given
arithmetic depth across all algorithms, an asymptotic speedup, or a
positive volume for a known law with direct classical output. A
classical sampler may bypass the entire quantum computation if it is
allowed to report the answer itself.
