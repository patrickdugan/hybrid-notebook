# First returns and exact spatial coupling at the arithmetic cut

**ASTRA-CARRY-FINAL-01 · Mathematical companion to draft PR #105**

The stationary purity conjecture remains open. This note gives two sufficient tests, an exponential-accuracy finite-size reduction that works in both directions, and an obstruction to using a fixed physical width to test first returns. The circuit throughout is the binary modular adder with a Hadamard on every wire between additions.

## 1. Results and remaining estimate

Let $L$ denote time, $D=2^L$, and let $G_L,H_L$ be the stationary lower and upper carry Grams with traces $1,D$. Put

```math
P_L=\operatorname{tr}(G_L H_L G_L H_L),\qquad
J_L=D\operatorname{tr}(G_L^2 H_L^2).
```

The principal reduction replaces the joint weighted moment by a **first-return experiment**. In the Hilbert space of physical operators, start at the identity, change the carry at the cut by a sign or a flip, and remove the identity component after each step until the final test. The intermediate evolution uses four explicitly specified arithmetic operations. Let $E_m^{[N]}$ be the total squared first-return amplitude with $m$ intermediate steps and $N$ paired sites on either side, defined in Section 3.

**Theorem 1 (one positive series).** Write $N_m=10(m+2)$. The single inequality

```math
\boxed{\displaystyle
\sum_{m\ge2}(2/3)^{m-2} E_m^{[N_m]}\ \le\ 2/3}
\tag{A}
```

implies $J_L\le(39/20)^L$ and $P_L\le(39/40)^L$ at every depth. For example, it suffices to show $E_m^{[N_m]}\le(5/4)^{m-2}/9$ for $m\ge2$. Each term uses a positive map on the operator space of a finite circuit, with three injection vectors and three detection vectors. There are no conditional eigenvalue estimates. Individual returns are **centered** throughout their interior. Ordinary returns include arbitrarily many shorter excursions, whose growth is handled separately by the theorem.

**Theorem 2 (spatial coupling and linear width).** Let $p_r(k)=\Pr(\operatorname{Bin}(k,1/2)<r)$. The ordered finite and stationary squared Schmidt spectra, padded with zeros, have total variation distance at most $1-(1-p_L(t))(1-p_L(u))$ for $t,u$ lower and upper paired sites. The same bound holds for the absolute difference of their square-root purities. In particular, for $t,u\ge 4L$,

```math
\left|\sqrt{P_L(t,u)/P_L}-1\right|
 \le 2(16\sqrt2/27)^L.
\tag{B}
```

Hence the conjectured upper exponential rate is exactly the rate along the sequence $t=u=4L$. Already at $t,u\ge(2+\epsilon)L$ with any fixed $\epsilon>0$, the yes-or-no question of exponential decay is equivalent. A related unconditional consequence is that the subleading spatial transfer radius equals **exactly $1/2$ at every depth**. The proof tracks fresh bits of the adder, with a binomial tail for the meeting of the two ends.

**Theorem 3 (order of limits).** For each fixed finite $t,u\ge1$,

```math
\limsup_{m\to\infty} (E_m^{[t,u]})^{1/m}\ \ge\ 3-2^{-t}.
\tag{C}
```

Thus even the discounted series in (A) diverges if one freezes the width. This is an obstruction to a fixed-width return proof. It gives no lower bound of this size on the stationary returns.

**Theorem 4 (separate shores).** Section 7 gives another route. It suffices to control two series of connected operator norms, each involving only one half of the arithmetic. An explicit pair of tail bounds implies $P_L\le(14/15)^L$. No joint eigenbasis estimate enters this test.

Neither (A) nor the two tails in Theorem 4 are certified here. The exact low-order terms below distinguish these tests from estimates already ruled out at short times. None of the arguments extrapolates a fitted slope.

## 2. Four unitary modifications of one carry

Use a finite cut with $t,u\ge1$. The lower and upper registers each consist of paired bits of two integers $x,y$. At each step put the paired Walsh transform first, then perform the modular addition keeping $x$. The extra Walsh at time one is local across the cut and cancels in the history Grams. Write $V_-,V_+$ for these steps separately on the two shores. Let $P_d$ project onto the lower **output** carry $d=[y_{\mathrm{out}}<x]$ and $S$ increment the upper $y$ register. Define

```math
K_d=P_d V_-,\quad R_d=S^d V_+,\quad
U=\sum_d K_d\otimes R_d.
```

This is exactly the full step. For $p=(a,b)\in\{0,1\}^2$ use the real Pauli $W_p|d\rangle=(-1)^{bd}|d\oplus a\rangle$ and set

```math
U_p=\sum_d (-1)^{bd}K_d\otimes R_{d\oplus a}.
```

Every $U_p$ is unitary since the lower ranges are orthogonal, $\sum K_d^*K_d=I$, and each $R_d$ is unitary. The letter $0=(0,0)$ gives $U_0=U$. These are mathematical insertions at one internal bond. The physical circuit under study always uses $U$.

Use $\tau$ for normalized physical trace, and ordinary trace on history matrices. Write $K_d,R_d$ also for chronological products on length-$L$ words, earliest step on the right. Then $G_{d,e}=\tau_-(K_d^*K_e)$, $H_{d,e}=\tau_+(R_d^*R_e)$, and $U^L=\sum_d K_d\otimes R_d$. The physical squared Schmidt weights are the eigenvalues of $H^{1/2}GH^{1/2}$ by the two-sided Gram factorization. They sum to one. The stationary limits are taken at fixed $L$ as both widths grow, as proved in [Stationary carry transfer, Sections 1–4](https://github.com/patrickdugan/hybrid-notebook/blob/ac97fad6b381b91304c7b57689256e7b4f0fff1f/paper/coherent_width/CARRY_STATIONARY.md). Section 4 gives an independent coupling proof of convergence.

For a word $w=p_1\ldots p_L$, define $U_w=U_{p_L}\cdots U_{p_1}$ and $W_w$ the tensor product of the corresponding real Paulis in history order. Consider the real echo

```math
a(w)=\tau(U_w (U^L)^*)=\operatorname{tr}(W_w GH).
\tag{1}
```

Indeed expansion pairs each lower history $d$ with upper history $r$ with coefficient $(W_w)_{r,d}$. Its overlap with the true circuit is $\sum_e G_{d,e}H_{e,r}$, since all matrices are real. The real Paulis form an orthogonal matrix basis of squared norm $D$, and $W_w^T=(-1)^{\sum_j a_j b_j}W_w$. Parseval and transposition give the two exact identities

```math
J_L=\sum_{|w|=L}a(w)^2,\qquad
P_L=D^{-1}\sum_{|w|=L}(-1)^{\sum_j a_j b_j}a(w)^2.
\tag{2}
```

Here and below we use finite-width versions on both sides before taking stationary limits. The minus signs are essential. Dropping them recovers the [direct moment bound](https://github.com/patrickdugan/hybrid-notebook/blob/ac97fad6b381b91304c7b57689256e7b4f0fff1f/paper/coherent_width/CARRY_DIRECT_MOMENTS.md#3-one-mixed-moment-and-exact-temporal-increments). Also $|a(w)|\le1$ and $P_L\ge1/D$, the latter by rank at most $D$.

## 3. Remove intermediate returns

Use the physical operator Hilbert space with inner product $\langle X,Y\rangle=\tau(X^*Y)$. Its distinguished unit vector is $e=I$. Write $\Pi=|e\rangle\langle e|$, $Q=I-\Pi$ and

```math
T_p X=U_p X U^*,\quad
d_p=Q T_p e,\quad f_p=Q T_p^*e,\quad B_p=Q T_p Q\big|_{e^\perp}.
```

These $T_p$ are unitary maps on operators, distinct from the spatial carry matrices of earlier papers. For any word $w$ put

```math
b(w)=\langle e,T_{p_L} Q T_{p_{L-1}} Q\cdots Q T_{p_1}e\rangle
```

with no $Q$ at length one. This amplitude excludes all intermediate visits to the identity. Inserting $\Pi+Q$ until the first $\Pi$ gives, with $a(\varnothing)=1$,

```math
a(w)=\sum_{w=uv,\ |u|\ge1} b(u)a(v).
\tag{3}
```

This triangular relation also defines stationary $b$ from stationary $a$. It is an amplitude identity. The alternatives in (3) do not in general add as probabilities.

For $m\ge0$ define the nonnegative scalar

```math
\begin{aligned}
E_m^{[t,u]}&=\sum_{|w|=m+2}|b(w)|^2
 =\operatorname{Tr}_{\mathrm{op}}\big(F\,\mathcal R^m(D_0)\big),\\
D_0&=\sum_{p\ne0}|d_p\rangle\langle d_p|,\qquad
F=\sum_{p\ne0}|f_p\rangle\langle f_p|,\qquad
\mathcal R(Y)=\sum_{p}B_p Y B_p^* .
\end{aligned}
\tag{4}
```

The trace in (4) is the ordinary trace on the operator Hilbert space. Both endpoint operators have rank at most three. The formula follows by squaring $\langle f_{p_{m+2}}, B_{p_{m+1}}\cdots B_{p_2}d_{p_1}\rangle$ and summing. A zero letter at either endpoint gives zero since $T_0e=T_0^*e=e$. Equivalently $4^{-(m+2)}E_m^{[t,u]}$ is a first-detection probability. Start at $e$, choose a uniform independent letter at each step and apply $T_p$. Test $\Pi$ versus $Q$ after each step and stop at the first $\Pi$. The unnormalized surviving vectors account for all conditional probabilities. This interpretation does not require physical postselection.

Write $E_m^{[N]}=E_m^{[N,N]}$ and $E_m=\lim_{t,u\to\infty} E_m^{[t,u]}$. At length one the echo vector is $(1,2^{-t},0,0)$ in the order identity, sign, flip, signed flip. The sign mean follows by counting the strict comparison and the flip traces vanish because a unit shift has zero trace. Thus $b_1$ in the stationary limit is the identity letter alone.

### 3.1 A scalar return budget

In (3) group the vector of all length-$n$ echoes by the length of $u$. In the stationary limit the length-one term is supported on first letter zero, orthogonal to every other term. Apply the triangle inequality only to the remaining terms and use the Euclidean norm of a tensor product. With $J_0=J_1=1$ this gives

```math
J_n\le J_{n-1}+
 \left(\sum_{m=0}^{n-2}\sqrt{E_m J_{n-2-m}}\right)^2 .
\tag{5}
```

For $1<q<2$ put $A(q)=\sum_{m\ge0} E_m q^{-m}$. If $q<\lambda<2$ and

```math
A(q)\le(\lambda-1)(\lambda-q),
\tag{6}
```

then $J_n\le\lambda^n$ for all $n$. Indeed the induction hypothesis bounds the square in (5) by

```math
\lambda^{n-2}\left(\sum_{m\ge0}\sqrt{E_m}\lambda^{-m/2}\right)^2
\le\lambda^{n-2}\frac{A(q)}{1-q/\lambda}
\le(\lambda-1)\lambda^{n-1}.
```

In particular $A(q)<2-q$ suffices. This test counts excursions once, regardless of how often shorter returns recur in the full moment.

### 3.2 Exact initial terms

For length two the identity word and the first-return vector have disjoint support. At length three the two placements of a length-two excursion and the length-three excursion also have disjoint support, by the endpoint rule. Consequently

```math
E_0=J_2-1=\frac{17}{225},\qquad
E_1=J_3-1-2E_0=\frac{13470851}{200930625}.
\tag{7}
```

For reproducibility the only prior data needed are the [three-time lower state](https://github.com/patrickdugan/hybrid-notebook/blob/ac97fad6b381b91304c7b57689256e7b4f0fff1f/paper/coherent_width/CARRY_THREE_TIME.md#4-the-complete-three-time-stationary-lower-history-density)
and the [upper three-time law](https://github.com/patrickdugan/hybrid-notebook/blob/ac97fad6b381b91304c7b57689256e7b4f0fff1f/paper/coherent_width/CARRY_UPPER_CONCENTRATION.md#5-exact-upper-three-history-law).
In computational history coordinates the first gives
$8G_3=I-Z\otimes(I/6+X/10)\otimes Z$.
The second gives $H_3$ with diagonal one. For bits numbered in time order, its only other entries flip a pair of bits. For adjacent flips the entry is $1/3$ when the two bits agree and $-1/5$ otherwise. For the two outer flips it is $-119/945$ when they agree and $153/945$ otherwise. Taking the trace of $(8G_3)^2H_3^2$ divided by eight gives $J_3=244764326/200930625$. The two-time marginal gives $J_2=242/225$. No longer history is assumed.

## 4. Exact spatial coupling by fresh bits

Here is the key arithmetic fact. In a maximally mixed block one can expose just enough of the low end to implement an incoming correction, and just enough of the high end to determine an outgoing carry. The untouched middle remains maximally mixed, even in the presence of coherent histories. We first prove this at one step and then iterate. All projections used to split the fresh state describe a convex decomposition of a density matrix. This proof strengthens the earlier fixed-depth spatial estimate while leaving temporal decay to a separate argument.

### 4.1 The two ends of an unused block

Call a block fresh if its state is the normalized identity in tensor product with everything else, after tracing out physical reference systems. For Gram calculations those references can be traced out at the start. Use $k$ fresh paired sites between any already active lower and upper registers. The active registers may be entangled with controls and older records. Apply the Walsh and the base adder to the fresh block with zero incoming bit. These two unitaries leave its state unchanged. Use base output coordinates $(x,v)$ there, with $v=x+y\bmod 2^k$. They are independent uniform strings. A true incoming bit $d$ from below requires a further increment by $d$ on $v$. The outgoing bit above the block is

```math
[v<x]+d[v=2^k-1].
\tag{8}
```

The two events are disjoint. This formula follows by comparing $x+y$ with $2^k$ before and after adding $d$. It implements the exact arithmetic coherently on the incoming bit, including off-diagonal terms between $d=0$ and $d=1$.

Count $i$ sites from the low end through the **first zero of $v$**, and $j$ sites from the high end through the **first mismatch of $v,x$**. Missing stops count as infinity. On $i+j\le k$ the event fixes disjoint regions, with probability $2^{-i-j}$. Conditional on these lengths, the state factors into the uniform mixture on the specified low event, the normalized identity on the middle, and the uniform mixture on the specified high event. In particular the values of the two unequal bits are still present as physical data.

* The increment controlled by $d$ acts entirely on the low $i$ sites, since it cannot wrap them.
* The carry in (8) is determined by the high $j$ sites alone. Those sites are unchanged by the increment.

Thus the step on each good component is the tensor product of the two edge operations with identity on the remaining middle. The assertion holds on the support of the fresh component for **both** incoming values, so it also holds for superpositions, including a controlled phase on the outgoing bit or a coherent copy of that bit. No record in the actual circuit is measured by this argument. On the complementary component we retain the whole exact evolution and charge its trace weight. With only an incoming correction one needs just the low stop. With only an outgoing record and zero incoming bit one needs just the high stop. Empty active registers are allowed, with their boundary bits passed straight through.

Let $\xi_\nu$ be independent random variables with $\Pr(\xi_\nu=i)=2^{-i}$ for $i=1,2,\ldots$. Write

```math
p_r(k)=\Pr(\xi_1+\cdots+\xi_r>k)
      =2^{-k}\sum_{h=0}^{r-1}\binom{k}{h}.
\tag{9}
```

The second expression counts fewer than $r$ successes in $k$ fair tosses, with out-of-range binomial coefficients zero. The mixture above agrees **exactly** on good lengths with two independent draws, discarding those whose sum exceeds $k$. Independence of overlapping stops in the finite register is never assumed. A one-ended step uses one draw.

Iterate from the normalized identity. At each step absorb the newly exposed sites into the active ends. At later steps these sites undergo the full Walsh and arithmetic as part of the active registers. Only the still fresh middle is split afresh. On each good sequence its conditional state is again the normalized identity independent of the edges. The good mass through $L$ steps is therefore $1-p_{2L}(k)$ for a two-ended block and $1-p_L(k)$ for a one-ended block. The total sum of required lengths controls all earlier partial sums because all lengths are positive. This proves the coupling by induction. Without a width limit the same construction defines a countable mixture of finite experiments, since only finitely many sites are exposed almost surely in any finite time.

### 4.2 Exact subleading spatial radius

Use the spatial transfer $\mathcal F_L$ of the binary adder. For clarity, let $M_{a,d}^{(k)}$ be the physical map through $k$ sites with prescribed incoming history $a$ and projected outgoing history $d$. The convention for the transfer is

```math
(\mathcal F_L^k(|d\rangle\langle d'|))_{a,a'}
 =\tau\big((M_{a',d'}^{(k)})^* M_{a,d}^{(k)}\big).
```

This defines the one-site map at $k=1$. Composition follows by summing the two intermediate carry histories independently at a spatial join, using the product Walsh and product trace. Prepare the incoming bits coherently uniform and copy each outgoing bit to a fresh zero qubit. The final density $\Omega_k$ on these two history registers is the displayed matrix with paired indices $(a,d),(a',d')$ divided by $D$. This is the normalized Choi matrix in the convention of [Stationary carry transfer](https://github.com/patrickdugan/hybrid-notebook/blob/ac97fad6b381b91304c7b57689256e7b4f0fff1f/paper/coherent_width/CARRY_STATIONARY.md).

With no width limit the two active ends evolve independently. The low end receives the uniform controls and the high end writes records. Their states are $H_L/D$ and $G_L$, respectively. Indeed the one-ended couplings identify each as the limit of the matching finite experiment, with no outgoing record at the low end and zero incoming bit at the high end. The finite and unlimited two-ended experiments contain the **same positive summand** of trace $1-p_{2L}(k)$. Subtracting it and using the triangle inequality gives the ordinary trace-norm estimate

```math
\left\|\Omega_k-(H_L/D)\otimes G_L\right\|_1\le 2p_{2L}(k).
\tag{10}
```

**Corollary.** For every $L\ge1$ the subleading spatial spectral radius is exactly $1/2$, even for singular stationary Grams.

Indeed for fixed $L$ the Choi bound is $O_L(k^{2L-1}2^{-k})$. Reshuffling entries gives the same rate for convergence of the powers of $\mathcal F_L$ to $X\mapsto H_L\operatorname{tr}(G_L X)$ in any fixed matrix norm. The limit has rank one and is a projection. Hence the eigenvalue one is simple and all others have modulus at most $1/2$. To see sharpness, take $Z_1$ diagonal on output histories with entry $(-1)^{d_1}$. For incoming history all zero,

```math
(\mathcal F_L^k(Z_1))_{0,0}=2^{-k}.
```

Summing the later records preserves trace, leaving the bias of the first carry. This holds also at $k=0$. Applying this matrix coefficient to the characteristic polynomial identity for $\mathcal F_L$ shows that $1/2$ itself is a root. The degree of the polynomial prefactor in (10) grows with time. The sharp spatial radius by itself gives no temporal entropy rate.

### 4.3 Common mass in the physical Schmidt spectrum

Write $G^{[t]},H^{[u]}$ for finite Grams at depth $L$. The one-ended couplings give positive common summands

```math
G^{[t]},G_L\succeq G_{\mathrm{g}},\qquad H^{[u]},H_L\succeq H_{\mathrm{g}},
```

where the subscript denotes the sum over good length sequences, with original weights. Set $g=1-p_L(t)$ and $h=1-p_L(u)$. Then

```math
\operatorname{tr}(G_{\mathrm{g}}H_{\mathrm{g}})=gh.
\tag{11}
```

This step avoids a factor of $D$ in passing from history states to the physical spectrum. To prove it, fix one length sequence on each shore and normalize each conditional experiment, retaining the usual factor $D$ in the upper Gram. Every new block starts in a specified mixed state independent of the past. Its insertion is trace preserving. The conditioned lower arithmetic has two orthogonal final record sectors, and summing their diagonal blocks recovers the preceding conditional Gram. With a prescribed upper control, the conditioned step is an isometry on its input support with the new block appended in a fixed state (purify the block if desired). Equal last controls therefore give the same preceding Gram in both upper diagonal blocks. Multiplying the two Grams and taking the trace cancels the last bit, exactly as for the original Grams. Iteration gives one for **every** pair of fixed sequences. Future lengths do not reweight earlier controls since their probabilities are state independent. Averaging with the original good weights proves (11), including zero good mass.

For positive $A,B$ the ordered eigenvalues of $B^{1/2}AB^{1/2}$ are increasing separately in either argument in the positive order. For the second argument use the equal spectrum of $A^{1/2}BA^{1/2}$, then apply the min-max principle. Thus the ordered finite and stationary spectra both dominate, coordinate by coordinate, the vector $c$ formed with $G_{\mathrm{g}},H_{\mathrm{g}}$. Its mass is $gh$. If $\lambda,\lambda'$ denote the two probability vectors, then

```math
\frac12\|\lambda-\lambda'\|_1\le 1-gh,\qquad
\big|\|\lambda\|_2-\|\lambda'\|_2\big|\le 1-gh.
\tag{12}
```

For the latter inequality both norms lie between $\|c\|_2$ and $\|c\|_2+1-gh$. In particular all top-$r$ masses differ by at most $1-gh$ simultaneously.

For $1<z<2$, Markov's inequality gives $p_L(k)\le z^{-k}(z/(2-z))^L$. For $k\ge(2+\epsilon)L$ the exponential base is at most $z^{-1-\epsilon}/(2-z)$. It equals one at $z=1$ and has derivative $-\epsilon$ there, so a fixed $z>1$ close enough to one gives exponential decay. Thus exponential decay of the purity is equivalent in the stationary and any such finite-width regime, in either direction. At $k=4L$, take $z=3/2$ to get $p_L(k)\le(16/27)^L$. Divide the second inequality of (12) by $\sqrt{P_L}\ge 2^{-L/2}$ to prove (B). In particular $16\sqrt2/27<1$ gives equality of the upper exponential rates.

### 4.4 Finite first returns

To compare a particular echo $a(w)$, put a single control qubit in $|+\rangle$ and run the modified and ordinary circuits in its two branches on the maximally mixed physical input. The mean of Pauli $X$ on the control at the end equals $a(w)$ by reality. The same one-ended construction works from the cut outwards on both shores simultaneously. The high stop on the lower shore supplies the outgoing bit. The controlled sign and flip at the cut then act on active data, and the low stop on the upper shore implements the incoming correction. On all good lengths the two experiments coincide, including control coherence. The two bad parts each have mass at most $p_n(t)+p_n(u)$ at time $n$. Consequently

```math
|a^{[t,u]}(w)-a(w)|\le 2(p_n(t)+p_n(u)).
```

For $b(w)$ expand the $n-1$ interior factors $I-\Pi$. Each of the $2^{n-1}$ signed terms is a product of ordinary echoes of consecutive pieces. Such a product is the mean of a product of Pauli $X$ tests on independent experiments. On either shore the probability that **some** piece runs out of sites is at most $p_n(k)$ for width $k$, since the sum of all its independent required lengths then exceeds $k$. This gives

```math
|b^{[N]}(w)-b(w)|\le 2^{n+1}p_n(N).
\tag{13}
```

At $N=10n$, $z=9/5$ gives $p_n(N)\le(9(5/9)^{10})^n\le 36^{-n}$. For $n\ge2$ the right side of (13) is at most $12^{-n}$. Taking the Euclidean norm over all words and setting $n=m+2$ proves

```math
|\sqrt{E_m^{[N_m]}}-\sqrt{E_m}|\le 6^{-(m+2)}.
```

In the weighted sequence norm of (A) the total error in the square roots is at most $6^{-4}\sqrt{54/53}<1/1000$. Consequently (A) implies

```math
A(3/2)\le E_0+\tfrac23 E_1+
 \tfrac49(\sqrt{2/3}+1/1000)^2
 <\tfrac{171}{400}=(39/20-1)(39/20-3/2).
```

One may substitute $49/60$ for the square root in this strict inequality. Equation (6) and $P_L\le2^{-L}J_L$ prove Theorem 1. The simpler pointwise test there sums a geometric series with ratio $5/6$.

## 5. Why a fixed spatial box cannot certify (A)

Fix finite $t,u$. Put $\mu=2^{-t}$. Let $\mathcal K$ be the linear span of $B_w d_p$ over all finite words, including the empty word. Then $\mathbb C e\oplus\mathcal K$ is invariant under every $T_p$. In finite dimension each restricted unitary is onto, so the subspace reduces every $T_p$ and contains all $f_p$. Work on this restricted space.

From $U_p U^*=\sum_d(-1)^{bd} P_d\otimes S^{(d\oplus a)-d}$, the Gram matrix of the three centered injections $d_p$, in the order sign, flip, signed flip, is

```math
\begin{pmatrix}
1-\mu^2 &0&0\\
0&1&\mu\\
0&\mu&1
\end{pmatrix}.
```

The cross terms with a single flip vanish by the zero increment trace. In particular $\|D_0\|=1+\mu$. Block unitarity gives $B_pB_p^*=I_{\mathcal K}-|d_p\rangle\langle d_p|$, so

```math
\mathcal R(I_{\mathcal K})=4I_{\mathcal K}-D_0
\succeq(3-\mu)I_{\mathcal K}.
```

By the definition of the span and finite dimension, some $M$ and $\epsilon>0$ satisfy $\sum_{j=0}^{M}\mathcal R^j(D_0)\succeq\epsilon I_{\mathcal K}$. Iterate the positive map and test against $F$ to get

```math
\sum_{j=0}^{M}E_{m+j}^{[t,u]}
\ge\epsilon(3-\mu)^m\operatorname{Tr}_{\mathrm{op}}F .
```

Here $\operatorname{Tr}_{\mathrm{op}} F>0$ since the flip has trace zero. Taking upper exponential rates proves (C). The spanning time and the smallest positive weight in this proof can depend on width. Taking time to infinity first would therefore give a false obstruction to the stationary conjecture.

## 6. What a positive test would prove operationally

For any probability spectrum of purity $P$, the top $r$ weights sum to at most $\sqrt{rP}$. Thus retaining mass $1-\delta$ needs rank at least $(1-\delta)^2/P$. In the [unknown-input contract](https://github.com/patrickdugan/hybrid-notebook/blob/ac97fad6b381b91304c7b57689256e7b4f0fff1f/paper/coherent_width/CARRY_DIRECT_MOMENTS.md#7-operational-implications-under-the-unknown-input-contract), start with no shared entanglement and test on local maximally entangled pairs with references. Each refined local operation preserves or decreases the branch Schmidt rank, and each transmitted qubit multiplies it by at most two. A branch with $B$ crossings therefore has squared overlap with the ideal Choi vector bounded by $\min(1,\sqrt{2^B P})$. Half diamond error $\delta$ requires average overlap at least $1-\delta$.

In particular, **conditional on (A)**, at the widths of (B) we may use
$P\le (39/40)^L(1+2(16\sqrt2/27)^L)^2$.
Writing $s=\log_2(1/P)$ for the actual spectrum, a hard cap must be at least $s+2\log_2(1-\delta)$. For $s>0$ the chord bound for $2^{(B-s)/2}$ on $[0,s]$ gives mean cost at least
$s(1-\delta-2^{-s/2})/(1-2^{-s/2})$ when positive.
These imply respective hard and worst-input mean asymptotic rates at least $\log_2(40/39)$ and $(1-\delta)\log_2(40/39)$ for fixed $\delta<1$. The arithmetic hypothesis remains (A).

## 7. An independent test on each shore

The remaining estimate can alternatively be split into separate arithmetic statements. The following proof uses no temporal mixing assumption. On the stationary prefix of length $n$, write $X_n=2^n G_n$ and $Y_n=H_n$, with $X_0=Y_0=1$. For either sequence $Z=X,Y$ define matrices $C^Z_j$ recursively by the unique expansion

```math
Z_n=\sum_{j=1}^n Z_{n-j}\otimes C^Z_j,\qquad C_1^Z=I_2 .
\tag{14}
```

Tensor factors in this formula are in chronological order. Equivalently, the matrices retain only intervals without interior returns to the identity, **on the given shore alone**. For the upper shore use the two unitaries $V_i=R_i$. For the lower shore first change temporal basis by a Walsh on each bit, then use $V_i=(P_0+(-1)^i P_1)V_-$. This follows by transforming the recorded branches and multiplying by $\sqrt2$ per step, the normalization in $X_n$. In these unitary bases use

```math
\mathcal V_{ij}(Z)=V_j Z V_i^*,\qquad
(C_j)_{\mathbf a,\mathbf b}
=\langle e,\mathcal V_{a_j b_j} Q\cdots Q\mathcal V_{a_1 b_1}e\rangle .
```

Here $e,Q$ use just the selected shore, with no projection at length one. Splitting at the final interior visit to $\Pi$ gives the convolution in (14) at finite width with $C_1^Z=Z_1$. The normalization $C_1^Z=I_2$ for both shores holds after taking spatial limits. For the lower test rotate back to the recorded basis when multiplying $X$ and $Y$. This rotation preserves the operator norms in the tests. There is no division by a history eigenvalue.

**Separate-shore criterion.** For numbers $x,y>1$, if

```math
\sum_{j\ge2}x^{-(j-1)/2}\|C^X_j\|_{\mathrm{op}}\le\sqrt{x-1},
\qquad
\sum_{j\ge2}y^{-(j-1)/2}\|C^Y_j\|_{\mathrm{op}}\le\sqrt{y-1},
\tag{15}
```

then $J_L\le(xy)^L$. In particular $xy<2$ suffices.

**Proof.** Extend shorter histories by identities at their later times. Use normalized Hilbert-Schmidt norm on the common history space and put
$M_{a,b}=\|X_a Y_b\|_2^2$, so $M_{L,L}=J_L$.
The last-bit block forms of the physical Grams give two exact orthogonal splittings. Indeed, distinct last lower outputs are orthogonal, their sum on the diagonal recovers the prefix Gram, and equal upper controls cancel in the upper inner product. Thus $\Delta X_a=X_a-X_{a-1}\otimes I$ is diagonal and traceless in its last bit, and $\Delta Y_b=Y_b-Y_{b-1}\otimes I$ is off-diagonal there. Consequently

```math
\begin{aligned}
M_{a,b}&=M_{a-1,b}+\|\Delta X_a Y_b\|_2^2 &&(a>b),\\
M_{a,b}&=M_{a,b-1}+\|X_a\Delta Y_b\|_2^2 &&(b\ge a,\ b>0).
\end{aligned}
\tag{16}
```

In the equality case $a=b$ the second splitting works because $X_a$ is block diagonal. This choice of which end to remove avoids any need to commute the two history states.

By (14), the extra norm in the first line is at most
$\sum_{j=2}^a\|C^X_j\|_{\mathrm{op}}\sqrt{M_{a-j,b}}$.
Move the interval factor to the **left** of its own prefix, with which it commutes. In the second line move the interval factor to the **right** of its own prefix to obtain
$\sum_{j=2}^b\|C^Y_j\|_{\mathrm{op}}\sqrt{M_{a,b-j}}$.
Induction on $a+b$ from $M_{0,0}=1$ now gives $M_{a,b}\le x^a y^b$. For example the first extra square is bounded by $x^{a-1}y^b(x-1)$ by (15). This proves the criterion.

**Explicit tail version.** The same three-time data as in (7) give

```math
\|C^X_2\|=0,\quad \|C^X_3\|=4/15,\qquad
\|C^Y_2\|=1/3,\quad \|C^Y_3\|=17/105.
```

Indeed $C^X_3=X_3-I$. Subtracting both adjacent pair corrections in $Y_3$ leaves just a weighted permutation flipping the outer two bits. Take $x=4/3$, $y=7/5$. It suffices that

```math
\boxed{\displaystyle
\sum_{j\ge4}(3/4)^{(j-1)/2}\|C^X_j\|_{\mathrm{op}}\le 1/3,\qquad
\sum_{j\ge4}(5/7)^{(j-1)/2}\|C^Y_j\|_{\mathrm{op}}\le 1/5.}
\tag{D}
```

The two left sides of (15) are then at most $1/5+1/3$ and
$\sqrt{5/7}/3+(5/7)(17/105)+1/5$, respectively, strictly below their thresholds. Since $(4/3)(7/5)/2=14/15$, this proves $P_L\le(14/15)^L$ as claimed in Theorem 4. The conditions permit growth of individual connected norms and impose no uniform Loewner comparison on the conditional branches.

## 8. Scope and reproduction

The unconditional conclusions are the echo and return identities, the exact spatial radius, the spectrum and width estimates including (B), the fixed-box obstruction (C), and the implications from (A) or (D). The estimates (A) and (D) concern infinite tails. Their validity for the homogeneous circuit is unknown. Failure of either sufficient test would leave the purity question open. The finite-box divergence in (C) does not answer that question.

From `paper/coherent_width` with Python 3.10 or newer, using only the standard library, run

```sh
python carry_first_return_checks.py --verify
```

Omitting `--verify` emits the deterministic JSON receipt. The verifier uses the two published three-time formulas, checks the signed echo and centered recurrence on a small exact circuit, and verifies the unequal-length identities on those stationary marginals. It checks the coherent fresh-block split, the first carry mode and the rational inequalities. The infinite-depth arguments are analytic. The receipt covers finite identities and constants only. No stationary solve, depth sweep, hardware run or compiler benchmark is required. Independent review and formal verification remain outstanding.
