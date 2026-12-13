# Unknown qubits and a strict feedback advantage

Write $\rho=\operatorname{diag}(a,b)$, $a=1-b\ge b>0$, $P=a^2+b^2$.
The input is its fixed purification. The channel output is a qubit.
Throughout this note a branch with zero mass contributes zero.
Prices are charged on all runs. In particular a failed teleportation
cannot be retried on a new copy of the same unknown input.

## A scalar measuring the coherent part of fidelity

Let $p_i,\sigma_i$ be the weights and normalized reference marginals
of refined pure leaves, including discards on both sides. Define

$$
D=\sum_i p_i\sqrt{\det \sigma_i},\qquad
f\le P + 2\sqrt{ab}\,D. \tag{1}
$$

Indeed the two-dimensional purification formula in
[section 4](THEOREM.md#4-closed-qubit-forward-frontier) bounds each
leaf. The trace terms sum to $P$, even if some leaves are invalid.
For a diagonal channel with positive diagonal Kraus operators and
no failures this bound is an equality. If a normalized prehistory has
reference marginal $\sigma$ with $\sigma_{11}=w$ (labels 0 and 1),
its remaining average determinant root is at most
$\sqrt{\det\sigma}\le\sqrt{w(1-w)}$. The first inequality follows
from concavity. For a qubit $\det\sigma=w(1-w)-|\sigma_{01}|^2$ is
concave and nonnegative, so taking its square root preserves concavity.

## Exact one-reverse price at every fidelity

Suppose there is one Bob-to-Alice transfer with a unique ground level
and next price $g>0$. Classical communication and local processing
before and after it are unrestricted. Refine the prehistory, including
any instrument selecting the seed. The shores are product on each
path. Let $\sigma$ describe the conditional input reference and let
$s$ be the largest eigenvalue of Bob's moving marginal. Set
$c=\min(1-s,1/2)$, with $c=0$ on a skip. The actual price is at least
$gc$ by the ground projector bound.

On this history replace Alice's normalized purification temporarily
by one with equal Schmidt weights in its own Schmidt bases. This is
a mathematical probe of the remaining channel. The conditional real
state can be recovered by a filter on the reference with singular
values $\sqrt{2\lambda_j(\sigma)}$. A terminal subnormalized
coefficient matrix $X$ contributes $|\det X|$ to the determinant sum.
Thus the real sum is the probe sum multiplied by
$2\sqrt{\det\sigma}$. No operation need act on the inaccessible
reference. For a rank-one posterior the sum is zero directly.

Across the cut, immediately after the reverse send, the probe has
Schmidt tail after its first entry $1-s$. The downstream complete
local instruments can only decrease this tail on average by the
unaffected-marginal argument of AT-02. The final probe leaves have
smaller eigenvalues in $[0,1/2]$. Their weighted mean is at most $c$.
The function $\sqrt{x(1-x)}$ is increasing and concave there.
Consequently on this prehistory

$$
D_{\rm hist}\le2\sqrt{\det\sigma}\sqrt{c(1-c)}. \tag{2}
$$

Averaging uses Cauchy–Schwarz, concavity of the qubit determinant,
and concavity of $c(1-c)$. With $\bar c$ the mean of $c$, this gives
$D\le2\sqrt{ab}\sqrt{\bar c(1-\bar c)}$, $\bar c\le\mu/g$.
In particular early input filtering, classical interaction, and a
larger excited alphabet cannot improve on an optimal binary seed.

Bob can prepare $\sqrt{1-c}|00\rangle+\sqrt c|11\rangle$ and send
one half at cost $gc$. Measure the input and received half in the
Bell basis and correct at Bob. The four effective Kraus matrices
are two copies each of $\operatorname{diag}(\sqrt{1-c},\sqrt c)/\sqrt2$
and its swap, up to phases. Populations survive unchanged and
coherences are multiplied by $2\sqrt{c(1-c)}$. All four outcomes
count. This attains (1) and (2). For $P<f\le1$ the exact price is

$$
\boxed{\mu_R(f)=\frac g2
\left[1-\sqrt{1-\left(\frac{f-P}{2ab}\right)^2}\right].} \tag{3}
$$

For $f\le P$ the price is zero. Two ground levels make perfect
teleportation free in this objective. A one-dimensional port cannot
exceed $P$. At equal positive gaps and nonflat input, (3) strictly
exceeds the forward price for every $P<f\le1$. The inverse argument
of the square root uses $4a^2b^2<ab$. At $f=1$ the prices are
$g/2$ and $gb$. For example with $b=1/4$ and $f=37/40$, the reverse
excited probability is $1/5$ and the forward one is
$(1-\sqrt{13/25})/2$.

**Perfect endpoint in any rank.** For full support each final
input-to-output Kraus map of a perfect channel is proportional to
identity, by equating its action on the purification and cancelling
the invertible Schmidt matrix. Failure maps vanish on that support.
Summing all continuations of a pre-send history shows that its
effect is a scalar times identity. The continuation is complete
and its total probability is independent of the input. Bob's
conditional message in a single reverse use is prepared locally
from a product history, hence also independent of that input.
Replace the input by a maximally entangled one on the support.
The cost is unchanged. The passive lower bound is now the mean of
the first $r$ levels. It is attained by distributing a maximally
entangled pair of rank $r$ and teleporting in that dimension.
Insufficient dimension rules out perfection. The same substitution
is unjustified after a previous quantum crossing.

## Choosing a direction before transmission

An input-independent lottery is weaker than a local instrument.
Take $b=1/10$, and offer a single forward use with gap $91/18$ or
a single reverse use with gap $3/2$. Score $D/\sqrt{ab}-\mu$.
The forward contribution is bounded using
$D\le\sqrt{c(1-c)}$ at charged occupation $c\le1/2$
(take $c$ to be the mean final smaller eigenvalue).
The reverse bound is (2) averaged as above.
For $L,g>0$,

$$
\max_{0\le c\le1/2}\{L\sqrt{c(1-c)}-gc\}
=v,\qquad v(g+v)=L^2/4,\qquad c_*=\frac v{g+2v}.
$$

Squaring the desired inequality leaves
$(v-(2v+g)c)^2\ge0$. Taking $L=1/\sqrt{ab}$ or $2$ gives
$v=1/2$ on either direction. This bounds every input-independent
lottery. Both optimizers are feasible.

Instead let Alice make a diagonal measurement yielding posterior
small masses $z=9/109$ and $w=2b-z$ with equal probability. For
posterior $u$, the squared Kraus diagonal is
$((1-u)/(2a),u/(2b))$. These effects sum to identity.
Send the first directly and teleport the second using $c=1/5$.
The normalized score is at least $0.52924$ by
[directions.py](directions.py). The effective Kraus operators are
positive diagonal so the gain translates directly into fidelity
at the charged cost.

## Genuine feedback after the first crossing

Now take $(a,b)=(17,3)/20$. At most one reverse binary port of
gap $4/5$ and one forward binary port of gap $1/50$ are available.
Both have a unique zero ground. Impose $\Pr(F)\le1/2$ on actual
forward requests. There is no bound on classical messages.

**Comparison class.** Allow an arbitrary local pre-instrument,
including classical interaction. Each prehistory commits to a
schedule before the first quantum transfer. Its actual forward use
or reservation is counted even if sent in the ground state.
Inside the selected schedule arbitrary feedback and processing are
allowed. This includes either order if both ports are selected.
A decision after receiving the first quantum register to omit a
charged slot belongs to the adaptive class.

On a history with posterior population $w$, the reverse-only
contribution to $D-\mu$ is bounded by
$2\sqrt{w(1-w)c(1-c)}-(4/5)c$. It is at most
$(4/5)w+1/50$. Indeed with $h=(4/5)w+1/50$ one has
$h(h+4/5)-w(1-w)=(41/25)(w-1/10)^2$. Apply the preceding square
argument. This also covers a total skip. On any schedule using
forward communication even the free determinant bound is at most
$\sqrt{w(1-w)}\le(4/5)w+241/1000$, by squaring.
These inequalities allow arbitrary off-diagonal posteriors.
Writing $q=\Pr(F)$ and using $\mathbb E w=b$ gives

$$
D-\mu\le(4/5)b+(1-q)/50+241q/1000\le501/2000. \tag{4}
$$

**Adaptive instrument.** Bob sends half a pure seed with excited
probability $1/20$. In the order (input label, seed label) Alice
has diagonal probabilities

$$
\frac1{400}\begin{pmatrix}323&17\\57&3\end{pmatrix}.
$$

Use the following branches. The first two rows each stand for two
phase outcomes. Entries in their two mass columns combine both phases.

| Alice's paired labels | Mass at input 0 | Mass at input 1 | Continuation |
|---|---:|---:|---|
| 00 and 11 | 163/400 | 3/400 | Correct at Bob |
| 01 and 10 | 17/400 | 17/400 | Correct at Bob |
| 00 and 10 | 160/400 | 40/400 | Request the forward link |

For either phase pair, on label $(i,j)$ of source mass $m$ and
allocated mass $x$, use a row amplitude
$(\pm\mathrm i)^i\sqrt{x/(2m)}$ with the same sign across the row.
Opposite phases cancel cross terms. Bob maps $j$ to $i$ and cancels
the phase. In the last row send $i$ coherently with amplitude
$\sqrt{x/m}$ at that label. Bob's old register is then $|0\rangle$.
The five effects sum to identity by column allocation. This decision
uses a joint measurement on the unknown input and the received half.
Alice feeds the outcome back to Bob. Replacing that measurement by
an early classical coin loses the correlations in the table.

All five outcomes are valid. The two phase pairs have combined
probabilities $166/400$ and $34/400$. The remaining probability is
$1/2$. The final reference populations sum to $(17/20,3/20)$ and
the channel has positive diagonal corrected Kraus operators. Thus

$$
D=\frac{\sqrt{489}+17+80}{400},\qquad
\mu=\frac45\frac1{20}+\frac1{50}\frac{40}{400}=\frac{21}{500}.
$$

Equation (1) gives $f>0.95765$ while (4) gives $f<0.95389$ for
every preselected plan at that budget. This proves a strict
advantage over both fixed schedules and arbitrary input-conditioned
preselection. It does not assert global optimality of the five
outcomes.

**Fee variant.** Drop the mean constraint and charge $11/50$ on
each forward use in addition to the gap. This is equivalently a
two-level spectrum $(11/50,12/50)$ on a used forward port.
The preselection bound becomes
$D-\mu_{\rm fee}\le(4/5)b+\max(1/50,241/1000-11/50)=141/1000$.
The adaptive cost is $19/125$, with unchanged fidelity. At this
price every preselected policy has $f<0.95425$.
With freely padded zero-ground ports and no usage constraint, a
fixed portfolio can simulate the skip by sending the ground state.
The separation concerns a real resource constraint on using a slot.
It does not establish an advantage from charging fictitious messages.
