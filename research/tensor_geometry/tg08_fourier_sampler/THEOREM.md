# Terminal Fourier sampling with bounded workspace

## Claim and model

Let $E/\mathbb F_p$ be a nonsingular short Weierstrass curve with $p>3$
prime, $p\equiv3\bmod4$, full odd prime group order $q$, and nonidentity
public points $P,Q$. Write $Q=dP$ in the proof. Only the curve, the
orders, $P,Q$ and a rational $0<\epsilon<1$ are public compiler inputs.
Set $n=\lceil\log_2 p\rceil$, $m=\lceil\log_2 q\rceil$. The [phase
compiler](phase.py) assumes this promise and the canonical coordinate and
fresh-target contracts of [TGB-07](../tg07_budgeted_cfs/THEOREM.md).

With ideal logical X, Z, H, CX, S†, T and T†, computational-basis
measurement, destructive reset, classical control and all-to-all
connectivity, [the program](sampler.py) samples a pair in $\mathbb Z_q^2$
or reports abort. Against the exact negative-sign order-$q$ Fourier
experiment (zero ideal abort mass), it satisfies

$$
d_{\rm TV}(D,D_*)=\tfrac12\sum_z|D(z)-D_*(z)|\le\epsilon,\qquad
\Pr(\text{verified recovery})\ge 1-q^{-2}-\epsilon.
$$

This is a terminal measurement theorem. It does not promise a coherent
Fourier state for a subsequent quantum subroutine. Its logical width is
$\max(3m+2,Q_{\rm arithmetic},4m+6)$. The accuracy cost is in trials
and classical bits. The public construction is uniform and polynomial in
$n,m,\log(1/\epsilon)$ for a standard precision input, with input reading
and rational arithmetic also depending on the written length of the
tolerance. The explicit finite searches in the study are limited to
$m\le5$. There is no physical noise assumption or hardware runtime claim.

## Exact preparation on success

Keep both scalar registers live. In sequence, initialize each from zero
with $m$ Hadamards. Load $q$ into $m$ clean bits with X gates. Reverse a
ripple addition into the candidate $x$ with an XOR overflow flag, then
apply forward addition without overflow. The reverse step gives
$(x-q)\bmod 2^m$ and the carry of adding $q$ back. Hence the flag is
$[x<q]$. The second step restores $x$. Both restore the carry and constant.
Unload $q$, measure the flag, and reset it. No individual label is read.

An accepted register is exactly the uniform positive superposition on
$0,\ldots,q-1$. Upon rejection reset all $m$ candidate bits. Write
$f=1-q/2^m<1/2$ and choose the smallest $A\ge1$ with
$f^A\le\epsilon/4$. If an arm exhausts its attempts, clear any retained
scalar and abort. The two successes prepare a product, independent of the
retry history. Thus

$$
p_{\rm abort}=1-(1-f^A)^2\le\epsilon/2,\qquad
E[\text{attempts per started arm}]=\frac{1-f^A}{1-f}.
$$

At most $2A$ attempts run. Expected total attempts equal the displayed
expectation times $2-f^A$. This counts abort probability unconditionally.
One can map abort to a fixed failure label without increasing TV.

## From the cleaned phase to Fourier labels

The frozen macro gives $\phi(O)=1$ and $\phi(R)=\chi(y(R))$ on finite
points. Indeed $YZ=yZ^2$ in homogeneous coordinates. Finite $y$ is nonzero
by odd order and $\chi(-1)=-1$, so opposite points cancel in the sum of
signs. The identity contributes one. The
[baseline derivation](../tg04_qpeak/PHASE_PROOFS.md) and compatible
cross-policy erasure leave just the scalar state

$$
|\Psi\rangle=q^{-1}\sum_{a,b<q}\phi(aP+bQ)|a,b\rangle.
$$

Define $|v_s\rangle=q^{-1/2}\sum_x e^{2\pi i sx/q}|x\rangle$. Measuring in
this basis implements the negative Fourier sign. In
$\langle v_s,v_t|\Psi\rangle$, substituting $u=a+db$ produces a geometric
sum over $b$ that vanishes unless $t=ds\bmod q$. The origin has amplitude
$1/q$. For nonzero $s$ the verifier checks the candidate ratio against
the public point. The ideal probability is exactly $1-1/q^2$.

We use [Kitaev, Lemmas 8–10 and Eq. 22](https://arxiv.org/pdf/quant-ph/9511026#page=16)
on measurement composition and the cyclic shift eigenbasis. The following
adaptive axes and finite constants specify our implementation.

### A one-bit test

Let $U_j$ translate a canonical scalar by $-2^j\bmod q$. Then
$U_j|v_s\rangle=e^{2\pi i 2^js/q}|v_s\rangle$. For a probe in $|+\rangle$,
CX its bit into the set positions of the public residue $-2^j\bmod q$ in
a clean $m$-bit source. Apply the [seed modular adder](../tg05_clean_mac/adder_seed.py)
with this source and the scalar target. It restores the source and all
$m+5$ scratch bits. Repeat the CX loads to erase the source. This is one
controlled power, irrespective of $2^j$. Both branches preserve the
canonical subspace. There is no padded-label leakage.

Choose an integer axis $k\in\{0,1,2,3,4\}$. Apply the probe gate below,
then H, measure, correct the classical bit and reset the probe.

| $k$ | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Gate | identity | T† | S† | T | identity |
| Complement result | no | no | no | yes | yes |

Complementing is equivalent to shifting the axis by half a turn. Thus
for $\theta_j=2^js/q\bmod1$, a corrected bit $b$ has mean
$E[(-1)^b]=\cos(2\pi(\theta_j-k/8))$. Conditional on an eigenlabel, every
measurement leaves the eigenvector unchanged up to a scalar. Every trial
with a fixed axis therefore has the same conditional independent law.
No controlled arbitrary-angle rotation occurs. Synthesis error in
operator norm on the promised subspace is zero.

### Error of the adaptive decoder

Use circular distance in turns. For a sign with bias magnitude
$\mu>0$, a majority of $r$ independent odd trials has error at most
$(1-\mu^2)^{r/2}$. To see this, orient the trial signs to have mean
$\mu$ and apply Markov to the exponential of minus their sum. Minimizing
$\frac{1+\mu}{2}e^{-t}+\frac{1-\mu}{2}e^t$ gives
$\sqrt{1-\mu^2}$, with the endpoint obtained by a limit.

Set $\eta=\epsilon/[4(m+1)]$. For $v=3/4,1/2$ define $r(v)$ as the
smallest positive odd $r$ with $v^r\le\eta^2$. All comparisons use integers
or exact fractions.

1. At $j=m-1$, obtain cosine and sine signs with axes 0 and 2 and
   $r(3/4)$ trials each. Use the indicated quadrant center $y$, one of
   $1/8,3/8,5/8,7/8$. Except for probability $2\eta$, both signs whose
   magnitude is at least $1/2$ are correct. At most one can be weaker.
   A weak component puts the angle within $1/12$ turn of the corresponding
   boundary. Even choosing the adjacent quadrant gives error at most
   $\delta_0=1/8+1/12=5/24$.
2. Descend through $j=m-2,\ldots,0$. The two candidate preimages of $y$
   are $y/2$ and $(y+1)/2$. Exactly one lies within $\delta/2$ of
   $\theta_j$ when the previous error is at most $\delta\le5/24$.
   Choose $k=\mathrm{round}(4y)$, ties up. The axis $k/8$ is within
   $1/16$ of the first preimage. If the first is correct, the cosine is
   positive. Otherwise it is negative. Its absolute value is at least
   $\cos(2\pi(1/16+\delta/2))$. On the first descent the radius is at
   most $1/6$, giving bias at least $1/2$. After that it is at most
   $11/96<1/8$, giving bias at least $1/\sqrt2$. Use $r(3/4)$ on the first
   descent and $r(1/2)$ thereafter. Select the first preimage on a positive
   majority and the second otherwise. A correct decision halves the error.
3. After $m-1$ descents the error is at most
   $5/(12\cdot2^m)<1/(2q)$. Round $qy$ to nearest and reduce modulo $q$.
   All estimates are dyadic, including at wraparound. Union-bound the
   *first* bad decision using the conditional guarantees. The error per
   eigenlabel is at most $(m+1)\eta=\epsilon/4$.

### Joint law, including entanglement

For any fixed local transcript, the single-probe Kraus factors on the
canonical subspace are of the form $(I\pm e^{i\alpha}U_j)/2$.
The axis at a later step is a deterministic function of the earlier bits.
The product for that transcript is still diagonal in the same basis.
Summing its squared effects over transcripts producing label $u$ gives
$\sum_s C_{us}|v_s\rangle\langle v_s|$ for a column-stochastic matrix $C$.
Discarding the measured scalar and resetting the probe implements the
partial trace on that side. The other register's algorithm uses fresh
ancillas and no first-label feedback. Hence for any bipartite input,
even a mixed entangled one, the conditional output matrix is

$$
D_{\rm ok}=C_A D_* C_B^{\mathsf T}.
$$

Couple to the ideal joint draw by applying these local channels. Both
labels survive except with probability at most $\epsilon/2$. This directly
bounds joint TV. Adding the abort event costs at most $p_{\rm abort}$,
which proves the claim for any verified event. Marginal agreement by
itself would be insufficient. The [certificate](resources.py) also sums
upward-rounded rational roots of the actual majority bounds to sharpen
the estimate. The smaller of that bound and the proved budget is valid.

## Native gates, lifetimes and complexity

The exact CCX decomposition in [gates.py](gates.py) uses two H, six CX,
four T and three T† without scratch. Between the target Hadamards the
phase polynomial on bits $a,b,u$ in units of $\pi/4$ is

$$
a+b+u-(a\oplus b)-(a\oplus u)-(b\oplus u)+(a\oplus b\oplus u)=4abu.
$$

The operations on controls alone commute with the final target H.
Every parity computation is undone, giving CCZ conjugated to CCX.
No phase approximation accumulates. The field and phase macros use only
computational permutations and the exact product sign. The logical model
has ideal measurement and reset, with no error-correction or factory wires.

| Stage | Scalar storage | Additional live wires | End condition |
|---|---:|---|---|
| Preparation | $2m$ | $m$ constant, carry, flag | Clean auxiliaries or abort |
| Arithmetic | $2m$ | Frozen allocator's checkpoint and field peak | All released clean |
| Sampling | $2m$ | 1 probe, $m$ controlled source, $m+5$ adder pool | Reset probe and retired registers |

The adder pool includes the high bit, shared top padding, $m$ modulus
bits, carry, flag and controlled-gate helper. The same physical wires are
reused after each release. The first terminal measurement retains the
other scalar. The second may reuse the same auxiliary IDs. Thus the peak
is the maximum across stages. **Every** $0<\epsilon<1$ fits the arithmetic
ceiling iff that ceiling is at least $4m+6$ for this layout. The inherited
CFS schedules easily meet this condition. By Hasse, $q<2p$ for $p\ge7$,
so $m\le n+1$. Even the second nonidentity point call has the $2m$ scalars
and at least $15n+2$ extra bits besides the point checkpoints. This is a
layout statement, with no global minimum-width claim.

Each attempt uses $4m$ CCX, $8m+1$ CX, $2\,\mathrm{popcount}(q)$ X,
$m$ H and one flag measurement/reset, plus $m$ resets on rejection.
Each probe costs $20(m+1)$ CCX, $20(m+1)+2+2\,\mathrm{popcount}(-2^j\bmod q)$
CX, $2\,\mathrm{popcount}(q)+1$ X, two H, at most one basis gate and
one measurement/reset. Terminal disposal adds $2m$ resets. For two
registers the number of probes is
$2[3r(3/4)+(m-2)r(1/2)]$. This gives
$O(m^2\log(m/\epsilon))$ extra gates. An abort can skip entire stages.

The schedule barriers delimit each field call, primitive outside field
calls, preparation attempt, probe and reset group. Within a block the
depth assigns each gate one layer after the latest incident wire.
For T-depth, propagate the same maximum but increment only for T or T†.
These are dependency lengths under the declared barriers. A classical
controller completes each decision between blocks. The longest success
transcript accepts on each last try and has all raw probe outcomes one.
It starts at $5/8$, then alternates lower and upper preimages near $1/3$
and $2/3$. More precisely the high estimates stay in $[5/8,2/3]$ and the
low ones in $[5/16,1/3]$. Axes therefore alternate 3 and 1. Every adaptive
slot takes a T or T†, simultaneously maximizing gate count and T-depth.
Abort cleanup can add a reset group but omits the phase and sampling.

For unrestricted widths the [compiler](phase.py) uses the frozen
[Bennett recursion](../tg04_qpeak/SCHEDULING_PROOFS.md) on $2m$ point
steps and a balanced bridge on at most $2n$ Euler steps. The forward
bridge computes two halves and reverses the first, giving at most
$3^{\lceil\log_2 L\rceil}$ leaf calls and $1+\lceil\log_2 L\rceil$
endpoint/midpoint registers for length $L$. Charge the reverse as well.
A field multiply or square uses $O(n^2)$ gates, with at most $6n+3$
scratch. Each point call uses a constant number of such operations.
This yields $O(n^2(m^{\log_2 3}+n^{\log_2 3}))$ arithmetic gates and
$O(m+n\log(m+n))$ arithmetic wires. The finite graph optimizer is optional.

Classical generation uses $O(m)$ public point doublings, $O(m)$ public
shift residues of $m$ bits and the same recursions. It stores repeated
blocks with explicit wire attachments. For a coarse bit-cost bound let
$D=n+m+B+2$ where $B$ bounds the input numerator/denominator bit lengths.
The two recursive trees have $O(D^2)$ nodes, each with at most $O(D^2)$
gates, $O(D^2)$-bit integers suffice for probability powers and public
arithmetic, and trial lengths are $O(D)$. Schoolbook arithmetic, scans
of the live wires and explicit gate emission fit a conservative $O(D^{10})$
bit-work and $O(D^6)$ bit-storage envelope. A dyadic precision request
uses $B=O(1+\log(1/\epsilon))$. The online controller retains two labels,
an $O(m)$-bit dyadic estimate, a constant number of signs and counters of
$O(\log(A+\sum r))$ bits. Majority, modular rounding and public-point
verification are polynomial classical work. Exhaustive test inputs,
floating-point channel matrices and transcript trees are verifier-only.

## Audit of the repetition alternative

[Hales §5.2, Algorithm 4 and Corollary 2](https://arxiv.org/pdf/quant-ph/0212002#page=71)
use $R=2^r$ equal repetitions and $M\ge Rq$. A reversible encoding of
$(i,j)$ as $j+iq$ is injective for $j<q$ with maximum $Rq-1$. A separate
output adder alone leaves which-copy information. One must also erase
the old pair, for example by coherent quotient/remainder XOR followed
by uncomputation of the division scratch. A power-of-two $M$ permits a
binary QFT but still requires a rotation error ledger. The terminal
rounding is classical. On a circular grid an unambiguous choice is
$\mathrm{round}(qy/M)\bmod q$ with a specified tie rule.

The corollary prints an $L^1$ bound $8\log(q)/\sqrt R$, corresponding to
half that in TV for normalized distributions. [Theorem 11 and its proof](https://arxiv.org/pdf/quant-ph/0212002#page=127)
state an asymptotic bound and compare through a subdistribution. The
fixed-radius windows about already rounded centers, read literally, need
care. With $q=17,M=64,R=2$ each window of radius $64/34$ contains only
three integers, at most 51 total. More generally equal integer window
sizes cannot partition a power of two into an odd number of equal bins.
This example concerns rounding conventions, not a refutation of the
asymptotic result. We do not transfer that printed constant to a changed
decoder. A uniform one-register TV theorem could compose by replacing one
local measurement at a time, conditioning on the other side's fixed
measurement result and using convexity for conditional mixed states.

[Hales–Hallgren](https://arxiv.org/abs/quant-ph/9812060) analyze sampling
between different transform domains. [Mosca–Zalka](https://arxiv.org/abs/quant-ph/0301093)
give an exact arbitrary-order route via amplitude amplification. The
measurement construction here needs neither a repetition register nor
precision-dependent physical rotation angles. Its proof uses the explicit
eigenlabel coupling above.
