# Spectral cuts in adaptive quantum networks

The statements below are independent proofs under the hypotheses in
[ASSUMPTIONS.md](ASSUMPTIONS.md). The spectral theorem, standard Hilbert
space facts and finite-dimensional quantum instruments are background
mathematics. [Capacity.lean](Capacity.lean) checks selected steps. In
particular it does not axiomatize or verify a quantum network.

## 1. A single interface

Let $H\ge0$ be self-adjoint on a separable Hilbert space $V$ and let
$P_E=\mathbf1_{[0,E]}(H)$ for $0\le E<\infty$. Write $d_E=\dim P_E V$.
For bounded linear $A:X\to V$, $B:V\to Y$,

$$
\operatorname{rank}(BP_E A)\le d_E=\operatorname{Tr}P_E.
$$

Indeed the image is contained in $B(P_EV)$. In the finite case equality
holds exactly when $P_E A$ maps onto $P_E V$ and $B$ is injective there.
This is sharp already with identities. For infinite $d_E$ the upper
bound is understood in extended dimensions. Only the finite case bounds
a memory size. A subspace of dimension $d\ge1$ can be encoded isometrically
in $\lceil\log_2 d\rceil$ binary wires. If $d=0$ a passing branch has
zero mass. No assumption of cheap encoding is implicit.

Finiteness for every finite $E$ is equivalent to compactness of
$(I+H)^{-1}$. Truncating that operator at $E$ leaves norm at most
$1/(1+E)$, hence gives compactness in one direction. In the other,
the resolvent is bounded below by $1/(1+E)$ on the spectral subspace,
impossible on an infinite orthonormal sequence for a compact operator.
A finite heat trace at even one $\beta>0$ suffices since
$d_E\le e^{\beta E}\operatorname{Tr}e^{-\beta H}$. The converse fails
for eigenvalues $\log\log(n+3)$, $n\ge0$, which diverge but give a
divergent heat trace for every positive $\beta$.

A useful alternative is form domination $H\ge aK-bI$, $a>0$, on the
form domain of $H$, contained in that of $K\ge0$. Then
$d_E(H)\le d_{(E+b)/a}(K)$, interpreting negative windows as empty.
Indeed projection onto the latter space is injective on the former.
A nonzero vector in its kernel has strictly larger Rayleigh quotient
for $K$. This uses no commutation. The same argument bounds the
dimension of a **linear code** on which *every* unit vector has mean
cost at most $E$ by $d_E(H)$. Such a code need not literally lie inside
the low spectral subspace. A constraint on one average input has much
less force.

If $\|(I-P_E)A\|\le\eta$, the map $BA$ is within $\|B\|\eta$ in
operator norm of a rank-$d_E$ map. This bounds its $(d_E+1)$st
approximation number, also the corresponding singular value in finite
dimension. Replace operator norm by Hilbert–Schmidt norm on the leakage
and error for the analogous quadratic estimate. Even a tiny diagonal
perturbation on the complement can have arbitrary rank.

## 2. Exact adaptive theorem

Use the [TGB-15 contract](https://github.com/patrickdugan/hybrid-notebook/blob/9c9b78d2f9c78bd1a5ed506ec5e3ee089fb121ba/research/tensor_geometry/tg15_terminal_locality/THEOREM.md).
Fix a cut, including any reference and its shore. Refine the specified
source into valid pure components and dephased instrument histories into
single Kraus paths. Refine local discards by product bases. These are
proof labels only. A coherently controlled history is a quantum register.

For each refined leaf $i$ let $p_i$ be its unconditional probability.
Retain invalid leaves and all aborts, with zero fidelity contribution.
Let $r_{0i}$ be the initial Schmidt rank. At each **actual crossing**
$t$ let $d_{it}$ bound the dimension of a fixed local support available
to that register on the relevant history. One may take the lesser of
the physical dimension and $d_E$ when the register is hard restricted.
For an additional cross-cut Kraus map use a certified product expansion
of length $s_{it}$. Define

$$
k_i=r_{0i}\prod_t d_{it}\prod_t s_{it},\qquad
L(k)=\sum_{j=1}^{\min(k,r)}\lambda_j ,
$$

where $\lambda_j$ are the descending **squared** Schmidt coefficients
of a normalized target of rank $r$. Then for the subnormalized valid
output $\rho$ and $\Pi=|\psi\rangle\langle\psi|$,

$$
f=\operatorname{Tr}(\Pi\rho)
\le C=\sum_{i\ {\rm valid}}p_i L(k_i).
\tag{1}
$$

To prove this, local linear maps preserve a product expansion. Moving a
$d$-level register expands each term into at most $d$ terms by resolving
its basis. A support promise on the full ket suffices since the local
support projector can first be applied to every product term. A
length-$s$ Kraus expansion multiplies the count by at most $s$.
Induct on the path. The first shore of a normalized rank-$k$ ket lies
in a space of dimension at most $k$. Its squared overlap is at most
the mass of the target reduced state on that space by Cauchy–Schwarz.
In its eigenbasis this is a weighted sum of the $\lambda_j$ with
weights in $[0,1]$ summing to at most $k$. Moving weight to the largest
entries proves (1). A normalized Schmidt truncation attains this
geometric bound. Additional reference constraints can obstruct preparation.

Multiplication uses exact dimensions **before** binary rounding.
For binary accounting let $B_i$ sum $\lceil\log_2\rceil$ of the initial
rank, every transmitted dimension and every extra operator Schmidt
factor. Then $k_i\le2^{B_i}$. Count repeated trips, buses, timing
channels, catalysts, quantum side information and fresh entanglement.
Use either a routed implementation or the actual nonlocal operation
once. A local arithmetic test can be free of crossing cost. A global
even-parity projector $(I+Z\otimes Z)/2$ has operator Schmidt rank two
and can entangle $|++\rangle$ on success.

These are flattening ranks across a specified partition. They give no
general upper bound on multipartite tensor rank, ranks of outcome
tables or total allocated hardware. A classical shared label $h$ can
produce product kets $|h,h\rangle$ with a joint diagonal table of
arbitrary rank. In a direct sum of labeled linear maps ranks add.
A coherent superposition across labels must include the label space.

## 3. Approximate cuts with adaptive feedback

The following estimate allows arbitrary downstream filtering. Embed all
refined histories as orthogonal labels for **analysis**, keeping a common
tree including zero-probability continuations. Complete the dynamics on
all inputs, carry halted leaves by identities and make each intervening
instrument an isometry $v\mapsto(K_a v)_a$ or a contraction. Respect
the same classical controls, localities and resource bounds on comparison
paths. These conditions matter when a promised behavior was specified
only on actual inputs.

At chosen times just before transmissions use block-diagonal projections
$P_t$ onto the candidate local subspaces in this direct sum. They can
depend on the past. Denote the actual pre-cut vector by $v_t$ and its
comparison by $w_t$, initially identical. Insert $P_t$ on the comparison
only, with **no renormalization**. Put

$$
q_t=\|(I-P_t)v_t\|^2,\qquad Q=\sum_t q_t.
$$

The $q_t$ are discarded probabilities on the actual input to each cut,
including its reach probability. Orthogonality gives

$$
\|v_t-P_tw_t\|^2
=\|(I-P_t)v_t\|^2+\|P_t(v_t-w_t)\|^2
\le q_t+\|v_t-w_t\|^2 .
$$

Thus for the terminal actual and comparison kets $x_i,y_i$,
$\sum_i e_i^2=\sum_i\|x_i-y_i\|^2\le Q$. No commutation between
successive projectors is required. The comparison leaves have rank at
most $k_i$ by the previous proof, even though their probabilities can
differ. For an infinite-dimensional implementation use bounded
instruments with the indicated finite support bounds on comparison
paths and countable refinements with convergent squared norms. The
finite TGB-15 case already suffices.

Let $S$ be any selected set of valid histories, $P=\sum_S p_i>0$,
$C_S=\sum_S p_iL(k_i)$, $f_S=\sum_S|\langle\psi,x_i\rangle|^2$.
Write $t_i=\min(1,e_i^2/p_i)$ for positive $p_i$. Define

$$
g(l,t)=
\begin{cases}
(\sqrt{l(1-t)}+\sqrt{(1-l)t})^2 & l+t<1,\\
1 & l+t\ge1 .
\end{cases}
$$

Then

$$
\frac{f_S}{P}
\le \frac1P\sum_{i\in S}p_i g(L(k_i),t_i)
\le g\left(\frac{C_S}P,\min(1,Q/P)\right),
\qquad
f_S\le C_S+\sqrt{P Q}.
\tag{2}
$$

Zero-mass terms are omitted. For a nonzero comparison ray, the
distance of $x_i$ from its projection onto that ray is at most $e_i$.
The sine of the angle between normalized rays is therefore at most
$\sqrt{t_i}$. Write the actual ket and target in components parallel
and orthogonal to the comparison ray. Cauchy–Schwarz bounds the
overlap by the cosine of the difference of their angles from the ray
when the target angle is larger, and by one otherwise. This gives $g$,
also trivial for $y_i=0$. The trace distance between normalized pure
rays equals the sine of their angle by diagonalizing their difference
in the two-dimensional span. Thus each fidelity excess is at most
$\sqrt{t_i}$, yielding the last inequality by Cauchy–Schwarz.

For the middle bound, $g$ is nondecreasing and jointly concave. In the
open unsaturated region put $a=l(1-l)$, $b=t(1-t)$. The pure second
derivatives are $-\sqrt b/(2a^{3/2})$ and its swap. The Hessian
determinant is nonnegative precisely when
$|(1-2l)(1-2t)-4\sqrt{ab}|\le1$, the dot-product bound for two unit
vectors. The gradient vanishes on the inner seam $l+t=1$, matching the
constant continuation. Restriction to line segments and continuity
settle the boundary. Apply Jensen with weights $p_i/P$.
Equivalently, if $f_S/P\ge u$ and $t=\min(1,Q/P)$, then

$$
C_S/P\ge \left(\sqrt{u(1-t)}-\sqrt{(1-u)t}\right)_+^2 .
\tag{3}
$$

This is the same angle inequality solved for the required credit.
In particular the denominator cannot be removed after selection. With
tiny probability $p$ prepare a Bell pair across a crossing, otherwise
abort. The mass outside the transmitted vacuum is $p/2$, yet the
conditional fidelity is one at rank two. A rank-one comparison saturates
the angular correction. Treating $p/2$ as the conditional tail fails.

## 4. Trusted transfer and prices

A private tag is sampled after surrender, with no further preparer
access. Assume on the valid subspace a trusted pass effect
$T\le I-\gamma(I-\Pi)$ with $0<\gamma\le1$. All invalid and abort
symbols reject. If their total mass is $a=1-P$, where $P$ now counts
all valid leaves, total rejection satisfies

$$
a+\gamma(P-f)\le r_{\rm rej}\le e,\qquad
e=\epsilon_{\rm TV}+\delta_{\rm ref}+\delta_{\rm cal}.
$$

The upper bound uses the reject event in the **joint** law, allowing
reference rejection and a one-sided calibration allowance. Hence
$a\le e$ and $f\ge [P-(e-a)/\gamma]_+\ge[1-e/\gamma]_+$.
Use the first bound divided by $P$ in (3), or use (1) in the exact
case. For $P=0$ there is only rejection. If only a conditional law is
specified, reapply the gap on the selected state with its own error,
multiply by the success probability for an all-run credit and keep the
discarded histories. Conditional success cannot certify near-perfect
unconditional performance.

For a flat rank-$r$ target $L(k)=\min(1,k/r)$. For a nonflat target use
the sorted cumulative masses. For example a one-mode hard cut of period
$D$ and cap $M$ provides $1+\lfloor M/D\rfloor$ levels. With no other
credit, noiseless hard fidelity $u>0$ needs
$M\ge D(\min\{k:L(k)\ge u\}-1)$. At $D=M=6$ the rank-two caps for
$(1/4)^4$ and $(1/2,1/4,1/8,1/8)$ are $1/2$ and $3/4$, respectively.

For any finite menu of histories with cost $c_j$ and upper credits
$u_j$ (zero for invalid), minimize $\sum\pi_j c_j$ over probabilities
with $\sum\pi_j u_j\ge C_{\min}$ from (1) or (3). Every line
$\alpha+\beta u_j\le c_j$, $\beta\ge0$, certifies
$\mathbb E c\ge\alpha+\beta C_{\min}$. A hard cap needs at least
one allowed credit above or equal to the threshold. For unrestricted
binary pricing take $u_j=L(2^j)$, saturating at full target rank.
Subtract the **mean** initial and gate credits from a mean total
lower bound, clipping at zero. Subtract uniform upper credits for a
hard conclusion. Evaluating $L(2^{\mathbb E B})$ is unsound. A fair
mixture of zero and two wires on a flat four-level target allows
$(1/4+1)/2=5/8>1/2$.

**Strict improvement on a fixed physical link.** Let each use occupy
two transmitted binary rails for three ticks, no other quantum resource,
product start, either four available levels or only $0,1,2$ by a hard
number cutoff. Take the flat four-level verifier of section 5 and joint
TV at most $1/40$, hence $f\ge19/20$. For $j=0,1,2$ uses the restricted
caps are $1/4,3/4,1$. The line $j\ge4u_j-2$ yields mean uses at least
$9/5$ and a hard requirement of two. The unrestricted line
$j\ge(4u_j-1)/3$ needs $14/15$ uses and a hard requirement of one.
Thus necessary mean **physical** transmissions in bits increase from
$28/15$ to $18/5$, and mean flight qubit-ticks from $28/5$ to $54/5$.
These LP optima are attainable for a freely prepared known target and
this binary-score verifier by mixing normalized correlated Schmidt
truncations. Use three levels once or embed four indices in two ternary
digits. A shared dephased coin selects the schedule. No claim of
attainability for an inaccessible fixed reference follows from this LP.

**TGB-15 order 17.** Import its certified row gap $85/256$, TV
$1/1000$ against the ideal reference and $L(16)=288/289$. For a
single period-six one-mode port with $M=90$ and no other credit,
rejection is at least $5/4352>1/1000$. Rank 17 first fits at $M=96$.
In any mixture of such port caps at least $1-(1/1000)/(5/4352)=81/625$
of all runs must allow rank 17 or higher. The earlier binary mean
$2581/625$ already follows from TGB-15. Here the additional conclusion
is about a specified arithmetic alphabet.

**Limits.** Abstract rank alone has no clock. An ideal instantaneous
transfer gives zero duration, and a preshared target or a directly
charged nonlocal entangler can eliminate transmissions entirely.
A fixed-rank code can also be re-encoded into any sufficiently large
permitted alphabet. There is no universal stronger wire or time lower
bound from spectral terminology alone. If each physical transmission
occupies $b$ wires for $\tau$ ticks, its flight contribution is
$b\tau$. Endpoint storage needs its own calendar, bottleneck and
no-bypass assumptions. A register that alone carries a coherent
rank-$k$ message for $T$ ticks needs at least
$T\lceil\log_2 k\rceil$ binary qubit-ticks under that promise.
Do not add overlapping cuts as independent resources.

## 5. A reference-preserving adaptive instrument

Fix $(R,A)|B$, $R$ isolated until terminal verification. Initially
$\sum_{i=0}^3\sqrt{\lambda_i}|i\rangle_R|n_i\rangle_A$ is local to
the first shore, with $(n_i)=(0,6,1,2)$. The four weights are either
of the preceding flat and nonflat lists. Treat this as supplied input.
If starting with the two-bit index in $A$, append a zero and use a
local permutation extending this injective table, one isometry macro.
There is no initial or direct nonlocal credit.

1. Read the residue modulo two coherently into a clean counter and
   measure the counter. On odd, flag failure. On even, repeat modulo
   three, flagging a nonzero residue. Only histories $(1)$, $(0,2)$
   and $(0,0)$ have mass. Announce a single classical success bit
   even on failure. Branch timing is classical and can be padded.
2. On success a local CX from the high word bit to the middle bit maps
   $000,110$ to $000,100$. Send just the high qubit, with two zero
   bits left behind. Bob appends a zero high bit to the received low
   bit at his port. On abort discard locally, deliver an invalid
   symbol and send no qubit. The control instead reads the high bit
   and sends it classically for local preparation. This is a different,
   separable output even though its computational populations agree.
3. The success mass is $p=\lambda_0+\lambda_1$. Its unnormalized ket
   is the first two correlated terms. The failures leave $R$ in
   $|2\rangle$ and $|3\rangle$ with masses $\lambda_2,\lambda_3$.
   Their sum with the successful reduced state is exactly
   $\operatorname{diag}\lambda$. More generally any trace-preserving
   instrument on the complement of $R$ preserves its marginal in the
   full ensemble by Kraus completeness. No such equality is imposed
   branchwise.

The terminal verifier draws a fair private bit after locking both
ports. In Z it measures both two-bit labels and checks equality.
In W it measures $R$ in the real Walsh basis $h_a$ with entries
$(-1)^{a\cdot j}/2$, sends $a$ to Bob, who tests the normalized
vector $b_a(j)=2h_a(j)\sqrt{\lambda_j}$. Report the tag and binary
verdict only, with a distinct failure symbol for abort. The two
projectors are $Z=\sum_j|jj\rangle\langle jj|$ and
$W=\sum_a|h_a,b_a\rangle\langle h_a,b_a|$. Indeed
$Z|h_a,b_a\rangle=\psi/2$ and $\sum_a|h_a,b_a\rangle=2\psi$,
so $ZW=WZ=\Pi$. The gap is $1/2$. For the ideal target both tags
always pass. Joint TV therefore equals total rejection.

On success the conditional squared fidelity is $p=L(2)$, the all-run
overlap is $p^2$ and TV is $1-(p+p^2)/2$. The control replaces $p^2$
by $\lambda_0^2+\lambda_1^2$ and sends zero qubits. In particular
the nonflat example has conditional TV $1/8$ and joint TV $11/32$.

**Costs.** Under the [logical conventions](ASSUMPTIONS.md), the first
filter uses one control, one meter read and one reset. The second
adds three controls, two reads and two resets with a two-qubit peak
counter. Local filter depths are 3 and 8 cumulatively. Successful
decode adds one layer or one data read in the classical control.
Including $R$, preparation uses two reference, three data and at most
two counter wires on the sender side. One valid two-wire receiver port
uses the message plus a fresh zero or two locally initialized bits in
the control. Successful receiver loading in the latter uses at most one
X. On failures no receiver quantum output is needed. Mean qubits
sent equal $p$, or zero in the control, with mean classical bits one
or $1+p$. No coherently carried flag, post-handoff source access,
remote gate, quantum verifier message or uncharged entanglement occurs.

The verifier can hold the coin at Bob and send one classical tag bit
to the reference site. On valid runs Z reads four bits, sends two
to Bob and compares. W uses two parallel Hadamards and two reads at
the reference site, sends two bits, then Bob undoes the known
two-qubit preparation of $b_a$ and reads two bits to test zero.
One implementation prepares $\sqrt\lambda$ using one high-bit
$R_y$, a low-bit $R_y$ for the first conditional angle and a
high-controlled correction for the second, then up to two sign Zs.
For prefix weights $u,v$ the split angle is
$2\arctan\sqrt{v/u}$ for the positive examples here. Reverse this
sequence for the test. With serial rotations, parallel signs and
parallel reads this costs at most five Bob layers and seven operations
including the reads. Bob holds two qubits through classical latency.
Z takes one read layer, W at most seven total quantum layers plus
latency. There is one private coin and a local verdict at Bob.
Use the existing classical validity flag on both tags, sample even
on abort and skip the quantum test there. These are trusted
post-handoff resources. No joint target measurement is assumed.
