# From trusted terminal statistics to crossing capacity

The experiment has two sealed ports. An auditor draws an independent tag
**after both ports have been surrendered**. The source gets no further
access. A fixed local reflection and a comparison of classical outcomes
already give a positive communication bound. A conditional measurement
gives a stronger one. Neither experiment uses a joint target projector.

## 1. Resource contract

Use a finite adaptive network with a declared bipartition $A|B$. Allow
arbitrary local quantum instruments, basis changes, ancillas, resets,
shared classical seeds, and interactive classical messages. Conditioning on
the entire record, including routing choices and times, is allowed. The
instrument must really dephase a classical record. A coherent control or
timing mode crossing the partition is a quantum system of its full dimension.

All inputs, quantum side channels, catalysts and environments that can
participate must appear in the cut. Fix the source state, its inaccessible
registers and their assignment to shores before analyzing a run. A
reference $R$ is never acted upon by the preparer. If the specification
allows a trusted final comparison to $R$, it is handed only to that
verifier. Otherwise trace it out in the observable test. Keep
$\sum_i p_i\rho_R^i=\rho_R^{\rm in}$, **including aborts**. Do not impose
this equality separately on steered branches. More generally the actual
source and its allowed channels constrain the ensemble. Dropping such
constraints in a lower-bound relaxation is safe. Realizing an optimizer
requires checking them.

For a fixed cut refine the source into pure components and local
instruments into single Kraus maps. This is a mathematical refinement,
with no extra controller access. Use a valid decomposition of the full
specified input, including any purification that must be preserved.
Conditioned product starts have $b_0=0$. Otherwise charge
$b_0=\lceil\log_2 r_0\rceil$ for the component's initial Schmidt rank
across this cut. A known upper bound on this credit suffices. Free
classical correlations need no credit. For example, decompose a separable
input into product terms when no external purification is prescribed.

* A local matrix on either side preserves or lowers the number of product terms.
* Moving a register of dimension $D$ expands each product term into at
  most $D$ terms by resolving that register in a basis. Charge
  $b=\lceil\log_2 D\rceil$ binary wires. Count both directions and every trip.
* For a nonlocal interaction use a physical branch decomposition with
  Kraus operator $K=\sum_{i=1}^s L_i\otimes R_i$ and charge
  $g=\lceil\log_2 s\rceil$. The minimum $s$ for a given operator is its
  operator Schmidt rank. For a general channel a valid uniform bound over
  an allowed refinement suffices. Charge nonlocal instruments, quantum
  buses and correlated fresh inputs too. Count a gate directly **or** its
  routed implementation once.

Thus the final refined rank is at most $2^B$, where
$B=b_0+\sum b+\sum g$. This is the bipartite tensor price used here.
Matrix rank is monotone under local restrictions, additive under direct
sum and multiplicative under tensor product. A raw distribution tensor's
rank has no such implication for coherent memory in this model.

Let $\Pi=|\psi\rangle\langle\psi|$ on the trusted output factors,
$f=\operatorname{Tr}(\Pi\rho)$ for the subnormalized valid output, and
$L(k)$ the sum of the largest $k$ squared Schmidt coefficients of $\psi$,
saturated at one. A rank-$k$ ket has support on a $k$-dimensional subspace
on the first shore. Its squared overlap is at most the target weight
there, at most $L(k)$ by diagonalizing the reduced density matrix. Local
traces can be refined in product bases. The overlap bound survives
averaging, even with an ignored reference. Invalid branches contribute
zero. This is the [Schmidt-number principle of Terhal and Horodecki](https://arxiv.org/abs/quant-ph/9911117).

**Transfer theorem.** Suppose the trusted experiment rejects with
probability $p\ge\gamma(1-f)$, and its ideal reference assigns zero mass
to rejection. If the joint law including the tag is within TV $\epsilon$
of that reference, then

$$
\mathbb E L(2^B)\ge f\ge f_*=(1-\epsilon/\gamma)_+,\qquad
\mathbb E B\ge
h(f_*)=\min_{\pi}\left\{\sum_j j\pi_j:
\sum_j\pi_j L(2^j)\ge f_*,\quad \pi\ge0,\quad\sum_j\pi_j=1\right\}.
$$

Here $j$ runs from zero to $\lceil\log_2\operatorname{rank}\psi\rceil$.
Larger capacities can be clipped for this LP. A hard budget $B\le b_*$
requires $L(2^{b_*})\ge f_*$. The mean communication bound alone is
$[h-\mathbb E b_0-\mathbb E\sum g]_+$. For a hard communication cap
subtract **uniform** upper credits from the required hard budget.
Resource averaging and a hard cap are different conclusions. An affine
minorant $\alpha+\beta L(2^j)\le j$ with $\beta\ge0$ gives the exact
dual check $\mathbb E B\ge\alpha+\beta f_*$. These statements also apply
when the verifier proves only the rejection probability bound.
For comparison to a noisy law with rejection mass $\delta$, use
$\epsilon+\delta$. Add a calibrated one-sided instrument uncertainty
if applicable. Postselection on successful runs would break the proof.

**Inaccessible-reference check.** Give the sender half of a Bell pair
whose other half $R$ stays isolated on its shore. Verify $RB$ in matching
$Z$ or $X$ bases with a fair coin after the handoff. The even-parity
projectors commute and their product is the Bell projector, so
$\gamma=1/2$. Across $(R,A)|B$, $b_0=0$ and $h=(1-4\epsilon)_+$.
Send the input qubit with probability $h$. Otherwise measure it in $Z$
and send the classical bit for local preparation. Both channels preserve
the marginal $I_R/2$. The second has tagged TV $1/4$, giving equality.
If only $B$ is observable a locally prepared maximally mixed state gives
the same one-port law. If $R$ is assigned to the other shore, the initial
credit changes. No communication conclusion can ignore that choice.

## 2. The two original measurements fail together

Use the [TGB-08 phase convention](../tg08_fourier_sampler/THEOREM.md)
on the odd prime order $q$ subgroup with public generator $P$ and
nonidentity $Q=dP$. The scalar $d$ is proof notation. The verifier
evaluates public point arithmetic. Set $g(x)=\phi(xP)$ with
$\phi(O)=1$ and $\phi(R)=\chi(y(R))$ otherwise. The fixtures have
$g(-x)=-g(x)$ for nonzero $x$. Put

$$
|\psi\rangle=\frac1q\sum_{a,b=0}^{q-1}g(a+db)|a,b\rangle,\quad
|v_s\rangle=\frac1{\sqrt q}\sum_a e^{2\pi i sa/q}|a\rangle,\quad
\lambda_s=\frac{|\sum_x g(x)e^{-2\pi i sx/q}|^2}{q^2}.
$$

The Fourier amplitude at $(s,t)$ vanishes unless $t=ds$ by summing over
$b$ with $x=a+db$ fixed. On that graph its squared modulus is $\lambda_s$.
Both local labels are distinct along the graph, so these are the squared
Schmidt coefficients. Define the two original tags.

* **F** measures each local Fourier basis and reports $(s,t)$. Accept the
  graph when $tP=sQ$, including $(0,0)$. If $C_{ab,x}=[a+db=x]$, the
  graph projector is $P_F=CC^*/q$, the projector onto functions of $x$.
* **Z** reports the computational pair $(a,b)$. The ideal law is uniform.
  Every valid pair passes the binary score. Keep the full distribution
  in the TV comparison.

The separable state
$\sigma=\sum_s\lambda_s |v_s,v_{ds}\rangle\langle v_s,v_{ds}|$
has both ideal laws, including the weights and the uniform computational
law. Every adaptive TGB-08 probe has Kraus operators diagonal in the
Fourier basis. Classical postprocessing, local resets after readout and
the full finite Fourier record therefore have the same law on $\sigma$
and $\Pi$. Shared classical sampling and local synthesis suffice if the
law is supplied. This counterexample makes no claim about the complexity
of obtaining the samples. Its overlap is $\sum_s\lambda_s^2$.

## 3. One extra fixed product setting

Choose **one** of the two additions in sections 3 and 4. Give each of
F, Z and the selected addition probability $1/3$. Reject invalid words,
missing outputs and aborts on every tag. The ideal reference uses the
perfect target, ideal F and the reported measurement outcomes. The tag
coin is private and independent of the locked state and all its records.

For the **mirror** addition Alice measures $a$ in the computational basis.
Bob performs a Hadamard test of the involution $J:b\mapsto q-1-b$,
then reads $b$ in the computational basis as well. With probe outcome $z$
the amplitude on $b$ is $(u_b+(-1)^z u_{Jb})/2$. Accept exactly when

$$
(-1)^z=\phi(aP+bQ)\phi(aP+(Jb)Q).
$$

No choice of Bob's basis depends on Alice. The comparison is classical
after the measurements. Report $(a,b,z)$. On the target the allowed
triple has probability $1/q^2$ for each pair. At a fixed point of $J$
only $z=0$ occurs. On an arbitrary input the acceptance effect is
$M=(I+S)/2$, where $S$ reflects $b$ and multiplies by the sign product.
Indeed the two members of each orbit use the same product, so summing
their accepted squared amplitudes gives the projection onto that signed
parity. $S$ is a self-adjoint involution and $M\psi=\psi$.

**Compression identity.** The map $(a,b)\mapsto(x,y)=(a+db,a+dJb)$
is bijective since $2d$ is invertible. Hence each matrix entry of
$C^*SC$ is exactly $g(x)g(y)$. As $Cg=q\psi$,

$$
P_F S P_F=\Pi,\qquad P_F M P_F=(P_F+\Pi)/2 .
$$

Off the target line write $U=P_F-\Pi$ and $V=M-\Pi$. These are
orthogonal projections individually, and $UVU=U/2$ yields
$\|UV\|=1/\sqrt2$. The addition map from
$\operatorname{ran} U\oplus\operatorname{ran} V$ to the state space has
Gram matrix with identity diagonal blocks and off-diagonal norm
$1/\sqrt2$. Its squared norm is at most $1+1/\sqrt2$ by Cauchy-Schwarz.
The product in reverse order is $U+V$. Consequently

$$
(I-P_F)+(I-M)\succeq(1-1/\sqrt2)(I-\Pi).
$$

The tagged ideal gap is $(1-1/\sqrt2)/3$. On the old replacement the
conditional mirror rejection is exactly $(1-\sum_s\lambda_s^2)/2$.
For $q=17$ this is $2240/4913$. This calculation depends on the
signed reflection spanning every ordered pair of cosets. It need not
hold for a noninvertible $2d$.

## 4. A stronger one-way alternative

For the **row** addition Alice measures $a$ and sends it to the trusted
Bob verifier. Bob applies the diagonal signs $\phi(aP+bQ)$, then tests
the uniform state on his canonical words. Report the binary result.
The target passes for every $a$. This is the two-basis one-way test of
[Li, Han and Zhu, section II.B](https://arxiv.org/abs/1901.09783)
specialized to the Fourier Schmidt basis and its computational unbiased
basis. The public sign implementation and the finite zero-frequency
filter below specify what that ideal test costs here.

Write $W_{ab,j}=[a=j]g(a+db)$. The ideal pass projector is
$P_W=WW^*/q$. Exactly one $b$ contributes for each $(x,j)$, so
$C^*W=g\mathbf 1^*$ and $P_F P_W=P_W P_F=\Pi$. Off the target the
two ranges are orthogonal. Hence the sum of failures dominates $I-\Pi$,
the ideal three-tag gap is $1/3$, and $\sigma$ fails this addition with
probability $1-\sum_s\lambda_s^2$. There is no coherent use of a
preparation circuit for the bipartite target.

**Finite filter.** After the signs Bob performs $r$ Hadamard tests of
the shifts by $-2^j$ modulo $q$, $0\le j<r$. Accept only all zeros.
For eigenlabel $s$ the all-zero amplitude is

$$
\prod_{j=0}^{r-1}\frac{1+e^{2\pi i 2^j s/q}}2
=\frac1N\sum_{k=0}^{N-1}e^{2\pi i k s/q},\qquad N=2^r .
$$

It is one at zero. At nonzero labels complete periods cancel. Bounding
the remainder or its complement gives squared modulus at most
$\kappa=(\min(N\bmod q,(-N)\bmod q)/N)^2$. The finite failure effect
dominates $(1-\kappa)(I-P_W)$. Choose the first $r$ with $\kappa\le1/100$.
This always takes $O(\log q)$ probes. Probe resets are local.

**Finite Fourier labels.** Use the adaptive sampler only for readout.
Its [majority and angle proof](../tg08_fourier_sampler/THEOREM.md)
bounds the probability of a wrong decoded label uniformly by $\xi$.
The receipt rounds each majority error $\sqrt{v^n}$ outwards by integer
square root for the frozen odd repetition count $n$, with $v=3/4$ at
the first three levels and $1/2$ thereafter. It checks the prior bound
and all majority histories. Each effect is diagonal in the Fourier
basis. On a wrong pair the probability of remaining wrong is at least
$1-2\xi$ by a union bound. Thus failure dominates
$(1-2\xi)(I-P_F)$ even for coherent inputs. With the ideal tagged
reference the **implemented** gaps are

$$
\gamma_M=\frac{(1-2\xi)(1-1/\sqrt2)}3,\qquad
\gamma_W=\frac{\min(1-2\xi,1-\kappa)}3.
$$

Abort has failure one and automatically satisfies either bound. Honest
joint TV is at most $2\xi/3$ by coupling decoded and exact Fourier labels.
For comparison to the compiled law the receipt also prices
$\epsilon+2\xi/3$. Raw outcomes may be retained privately. The stated TV
law concerns the tag and the reported symbols, with a separate abort
symbol.

**Leakage control.** If the source sees the tag early it can supply
$\sigma$ for F and Z, and for the new tag dephase $\Pi$ in Alice's
computational basis. The latter is a mixture of product rows, and has
the exact law on either addition. Thus secrecy until surrender, trusted
local operations and no subsequent input channel are essential. Providing
only the score of the new tag also permits these product rows in isolation.

## 5. Exact certificates and a tight comparison

For the toy curves $g(0)=1$ and opposite signs cancel. The nonconstant
part of each Fourier sum is imaginary. Therefore $\lambda_0=1/q^2$
and every mass is at least $1/q^2$. For the other masses
[bounds.py](bounds.py) uses only rational operations.

Let $c_j=\sum_x g(x)g(x+j)$ and $m'=(q-1)/2$. With $B_0=2,B_1=X$ and
$B_{j+1}=XB_j-B_{j-1}$, one has $B_j(2\cos t)=2\cos(jt)$. The $m'$
distinct real roots of $1+\sum_{j=1}^{m'}B_j(X)$ are exactly the
nonzero conjugate pairs from the $q$th roots of unity. The certificate
isolates $m'$ disjoint sign changes, enough by degree. At each root

$$
\lambda=\frac{q+\sum_{j=1}^{m'}c_j B_j(X)}{q^2},\qquad
\sum_s\lambda_s^2=\frac{\sum_j c_j^2}{q^3}.
$$

The second identity is discrete Parseval. The derivative bound
$|B'_j|\le j^2$ follows from $|\sin(jt)|\le j|\sin t|$ and continuity.
Bound each mass at the interval midpoint with this derivative margin,
round outwards and include both copies. Upper-bound $L(k)$ by the
smaller of the sum of the $k$ largest upper endpoints and one minus
the sum of the $q-k$ smallest lower endpoints. This needs no sorting
assumption on overlapping intervals. Integer squares bracket the mirror
gap. The LP uses these **upper** masses and **lower** gaps. Stored
primal vertices attain the relaxed LP, and stored supporting lines prove
its lower bound. A dimension in the receipt means a certified minimum
necessary dimension, possibly conservative.

At order 17 the finite row gap is $85/256$, $L(16)=288/289$ and
$\epsilon=1/1000$. Four wires give rejection at least
$5/4352>1/1000$. Also $j\ge -284+289 L(2^j)$ for every integer $j\ge0$,
because at least $(17-2^j)_+$ coefficients are missing. Thus the
required mean is at least $2581/625=4.1296$. This line is tight for
the relaxed LP by mixing $j=4,5$. In comparison the full projector in
TGB-14 yields $4.711$. A lower bound of four for the mirror leaves open
whether the complete law forces a fifth wire.

**A contract with equality.** Keep only ideal F and ideal row, sample
them equally, and report tag and pass/fail. Here $\gamma=1/2$ and
$h=5-2\cdot289\epsilon=4.422$ at the stated error. Delete the
$s=0$ Schmidt term and normalize the result. This rank-16 ket lies in
$\operatorname{ran}P_F$, so its F score is one and its row score is
$288/289$ by the compression identity. Use it with probability
$2\cdot289\epsilon=289/500$ and the complete target otherwise. This
saturates tagged TV and the mean. A sender prepares a Schmidt index
pair, sends four or five binary wires and both sides decode locally.
This assumes unconstrained preparation of the known state and a free
classical branch label. It gives no matching protocol for the richer
three-tag distributions, the finite circuits or a source with additional
marginal constraints.

## 6. Verifier resources and inference costs

All counts refer to a successful valid input and the TGB-08 logical
gate model. A Toffoli is lowered to 15 operations including seven T or
T-dagger gates. X, Z, H, CX, S-dagger, T, T-dagger, measurement and reset
each cost one. Parallel disjoint gates share a layer. Use block barriers,
local fresh zero ancillas and destructive disposal at the end. Time for
classical calculation, wire routing, reset of discarded hardware and
fault tolerance require separate platform prices. No nonlocal quantum
gate occurs in any setting. The instrument costs are **after** handoff
and excluded from the source's transmission and storage certificates.

With $m=\lceil\log_2 q\rceil$ the explicit circuits in
[instruments.py](instruments.py) give these budgets.

* Z reads $2m$ wires in one layer. F uses $4m+6$ peak live wires with
  local scratch released between the serial ports. Static replicated
  scratch would take $6m+12$ sites. Each port uses 265 probes for
  $m=4$ or 306 for $m=5$, one classical majority counter per active level
  and a dyadic estimate. Include probe resets and $2m$ port resets in F.
  Both tags report $2m$ classical bits. The F graph comparison uses two
  public scalar multiples.
* Mirror uses $2m+2$ wires at Bob, plus Alice's $m$. Complement controlled
  by the probe and add the controlled constant $q$ modulo $2^m$. This
  implements $q-1-b$ on the canonical subspace and clears work bits.
  Count $2m$ Toffolis, $5m+2\,\mathrm{popcount}(q)$ CX, two H and
  $2m+1$ measurements in total. Report $2m+1$ bits. Compute both public
  point signs classically in polynomial time in their bit lengths.
* Row uses $m$ measurements and **one $m$-bit classical message** from Alice.
  Bob holds $m$ qubits during delay $D$ for communication, decoding and
  table preparation, costing $mD$ additional qubit-ticks. Report one
  verdict bit. For the bounded compiler enumerate $q$ public signs and
  mark the $(q-1)/2$ negative words by X masks, a clean AND cascade,
  Z and uncomputation. This costs $(q-1)(m-1)$ Toffolis, $(q-1)/2$ Z
  and at most $m(q-1)$ X on $2m-1$ wires. The filter reuses one probe
  and on each test uses the frozen modular adder with $20(m+1)$ Toffolis.
  Peak live width after retiring Alice is $3m+6$. Evaluate every probe,
  including reset. The bounded table has $O(qm)$ gate cost and is
  exponential in $m$. For a polynomial family one may instead load the
  now classical $a$ into $m$ local wires, invoke the
  [clean reversible phase macro](../tg08_fourier_sampler/phase.py)
  on $(a,b)$ and unload $a$. Charge that full macro's width and gate
  count plus at most $2m$ X. For the frozen order-17 point $(8,9)$ the
  macro alone uses 21036879 operations at width 120. With loads, Alice
  and the filter the alternative uses at most 21044638 operations,
  excluding validity checks. This example is separate from the table
  compiler below. The fixed mirror already avoids enumeration.
* If canonical inputs are untrusted, first test $[x<q]$ nondestructively
  on both ports. Use a separate $2m+2$ local block per port, in parallel
  at peak $4m+4$ or sequentially with smaller scratch. Measure two
  validity flags and reject the run if either fails. The calculation
  below includes these gates **only** in the last column. Range
  conditioning is a local projection with the failed mass retained.

| $q$ | F ops | Mirror ops / depth | Row probes, $\kappa$ | Row max ops / depth before adding $D$ | Checks per port | Mean ops upper, F/Z/row with checks |
|---|---:|---:|---:|---:|---:|---:|
| 11 | 857686 | 157 / 107 | 5, $1/1024$ | 8578 / 5594 | 280 | $867952/3$ |
| 13 | 857526 | 157 / 107 | 6, $1/4096$ | 10292 / 6715 | 280 | $869506/3$ |
| 17 | 1184380 | 192 / 131 | 4, $1/256$ | 8777 / 5695 | 346 | $1195243/3$ |
| 29 | 1188496 | 196 / 133 | 5, $9/1024$ | 11496 / 7428 | 350 | $1202102/3$ |

For $q=17$ the added mirror uses 70 T-type gates versus 3808 for row.
The row operation bound uses the worst actually emitted mask count.
F alone uses 514408 T-type gates. Gaps and prices do not certify that
this verifier is minimal. An external trusted trit selects the tag
(e.g. two fair bits with redraw on the spare word, $8/3$ mean bits).
Budget tag distribution, validity flags, transport of reported bits and
classical work separately from logical gate operations.

**A possible finite decision rule.** To exclude a cap $b$, every trial
under that null must have conditional rejection at least
$p_b=\gamma(1-L(2^b))$, also given earlier history. This includes a
fresh private tag and a per-trial resource constraint covering memory
carried over. The probability of $n$ consecutive passes is at most
$(1-p_b)^n\le e^{-np_b}$. The receipt uses $n=\lceil3/p_b\rceil$
and a rational lower Taylor bound on $e^3>20$. For order 17 the mirror
excludes three wires after 135 passes and the row excludes four after
2612 passes at this one-sided 5% level. For the latter the fixed trial
budget has expected verifier gate count at most $3121974716/3$ including
checks. An honest ideal source with finite readout passes all with
probability at least $1-2612(2\xi/3)>0.695$ by the union bound. This
indicates a substantial sampling expense. These are design calculations.
No shots were taken. All passes alone do not estimate TV or establish
the stated expected-capacity bound.
