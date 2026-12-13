# Occupation, counting and geometry

This file supplies the independent derivations behind the experiments.
The sources, their scope and which steps are formalized appear in
[ASSUMPTIONS.md](ASSUMPTIONS.md). Logs are natural except where marked.

## 1. Arithmetic sectors

On bosonic Fock space over a nonzero one-particle space let $\Pi_n$
project onto total occupation $n$. Functional calculus for $N$ gives

$$
P_m=\frac1m\sum_{r=0}^{m-1}\exp(2\pi i rN/m)
=\sum_{m\mid n}\Pi_n,\qquad
P_m P_l=P_{\operatorname{lcm}(m,l)}.
$$

For $m\ge1$ the geometric sum is one on multiples and zero otherwise.
The spectral sum converges strongly. Applying all prime powers at most
$B\ge1$ gives $Q_B=P_D$ for $D=\operatorname{lcm}(1,\ldots,B)$,
since only the highest included power of each prime matters. The empty
product at $B=1$ is the identity. For $R_M=\sum_{n=0}^M\Pi_n$ and
$s\ge1$ finite modes, stars and bars for the $s$ occupations gives

$$
\operatorname{Tr}Q_BR_M=
\sum_{a=0}^{\lfloor M/D\rfloor}\binom{aD+s-1}{s-1}.
$$

Equivalently these are selected coefficients of $(1-z)^{-s}$,
including the vacuum. For individual caps $m_i$ replace this generating
function by $\prod_i(1-z^{m_i+1})/(1-z)$. One mode gives
$1+\lfloor M/D\rfloor$. The vacuum alone survives iff $M<D$.
In infinitely many modes every positive sector has infinite multiplicity.
For fixed finite $B$ the norm of $Q_B-\Pi_0$ is one, yet
$Q_B\to\Pi_0$ strongly since the nonvacuum survivor mass is bounded
by the tail from $D$ onward and $D\to\infty$.

**Circuits.** On a binary word $n=\sum_b2^b n_b$, start a clean
$m$-level counter. For each active bit apply a controlled permutation
$r\mapsto r+2^b\bmod m$. Alternatively prepare $F_m|0\rangle$,
apply phases $\exp(2\pi i\,2^b r n_b/m)$ and finish with $F_m^*$
where the forward Fourier sign is positive. The residue amplitude at
$y$ is $m^{-1}\sum_r\exp(2\pi i r(n-y)/m)$. Thus both methods map
$|n,0\rangle$ to $|n,n\bmod m\rangle$ including its phase.
Extend these gates by identity on spare binary levels. Measure the
residue and accept zero. The zero-outcome Kraus map is exactly $P_m$.
The full readout distinguishes different failed residues. For a
two-outcome Lüders instrument on both outcomes one could copy only
the zero predicate and uncompute the counter before reading that
flag, at extra cost. This variant is not priced here.

A streaming check reads and resets after each maximal prime power,
stopping at first failure. On joint success every counter record is
identical, so off-diagonal terms between surviving occupations remain.
Copying the word to an environment destroys those terms even when
success is certain. For a split word the counter visits the high-bit
shore and returns if any active high controls remain. The receipt
counts both trips. These circuit prices use the logical alphabet of
[ASSUMPTIONS.md](ASSUMPTIONS.md).

## 2. Why a unique vacuum can carry no finite capacity bound

Enumerate the prime powers $q_i=p^k$ once, with $w_i>0$,
$\sum_iw_i=W<\infty$. Then $H=\sum_iw_i(I-P_{q_i})$ converges
in operator norm and $0\le H\le WI$. Its eigenvalue on sector $n$ is

$$
h(n)=\sum_{i:q_i\nmid n}w_i.
$$

All moduli divide zero. For any $n>0$ some modulus exceeds $n$, so
$h(n)>0$. The kernel is exactly the vacuum line. For any $\epsilon>0$
select a finite set $S$ with remaining weight below $\epsilon$.
Every positive multiple of $D_S=\operatorname{lcm}_{i\in S}q_i$
(with empty LCM one) has $0<h(n)<\epsilon$. Putting them in the
same mode gives infinitely many orthogonal states, even after any
additional finite arithmetic checks by enlarging the LCM. Hence
$\operatorname{Tr}\mathbf1_{[0,E]}(H)=\infty$ for every $E>0$.
Also $e^{-\beta H}\ge e^{-\beta W}I$ has infinite trace for finite
$\beta>0$. This conclusion concerns windows **from zero**. A bounded
spectrum need not intersect arbitrary translated intervals.

For $\lambda>0$, $H+\lambda N$ is self-adjoint on the number domain
by bounded perturbation and diagonal here. The exact dimension in
$s$ modes is the sum of $\binom{n+s-1}{s-1}$ over
$0\le n\le\lfloor E/\lambda\rfloor$ with $h(n)+\lambda n\le E$.
It is at most $\binom{\lfloor E/\lambda\rfloor+s}{s}$. The heat trace
is at most $(1-e^{-\beta\lambda})^{-s}$. At $\lambda=0$ the obstruction
returns and negative $\lambda$ loses lower boundedness. With infinitely
many equal-cost modes, already $E=W+\lambda$ includes infinitely
many one-particle states. For diagonal mode costs $c_i$ replace the
penalty by $\sum_i c_i n_i$. A uniform positive floor and finitely
many modes below every finite threshold suffice. Only finitely many
modes can occur and each has bounded occupation. For nonnegative
costs, failure of local finiteness defeats this repair in the
one-particle sector, and a zero mode permits infinitely many particles
at bounded cost. These conditions characterize finiteness of all
windows in this diagonal bounded-perturbation model.

**Weights in the manuscript.** In units $E_*=1$ with primes
$p_j$ in increasing order and $w_{j,k}=2^{-j-k}$,
$h(n)=\sum_{j\ge1}2^{-j-v_{p_j}(n)}$ for $n>0$.
The record search in [filters.py](filters.py) avoids large denominators
by an exact dominance argument. If $i<j$ but $v_i<v_j$, swapping
the exponents reduces the integer and reduces its energy by
$(2^{-i}-2^{-j})(2^{-v_i}-2^{-v_j})>0$. Thus any record has contiguous
nonincreasing exponents. The first eight primes already have product
$9\,699\,690>10^6$, so the unused tail in the enumerated candidates is
exactly the geometric upper endpoint. The search recovers 25 records,
ending at $907200$ with $19/128$. The independent collision check
gives $h(4)=h(6)=5/8$.

**Conditioning.** For a density matrix with $\mu=\operatorname{Tr}N\rho$
and $p=\operatorname{Tr}Q_B\rho>0$, write $\rho_Q=Q_B\rho Q_B/p$.
The next admitted number after $M$ is $K=D(1+\lfloor M/D\rfloor)$.
Positivity and commutation imply

$$
t=\operatorname{Tr}((I-R_M)\rho_Q)
\le\min(1,\mu/(pK))\le\min(1,\mu/[p(M+1)]).
$$

If $t<1$ the normalized truncation has trace distance at most
$\sqrt t$ from $\rho_Q$. Apply the projector to a purification,
normalize and use overlap $\sqrt{1-t}$ followed by partial trace.
Any input reference can be included. If $t=1$ there is no normalized
comparison. The bound is sharp for $p=1$ on a vacuum/$K$ mixture.
For a general noncommuting filter one must bound the actual output
energy. It can inject arbitrary energy even from the vacuum. A rare
accepted state at 600 with mass $1/1000$, all other mass at 1,
passes period six only on the rare event. The original mean is
$1599/1000$ and the conditional tail above 6 is one. Conversely take
$n$ labels, mass $1/(100n^2)$ on each and put the remainder at zero.
A Schmidt purification has rank $n$ at mean below $1/200$.

## 3. Positive bosonic spectra

Let the one-particle costs be positive, locally finite with multiplicity
and bounded away from zero. Let $G(x)$ count costs $\le x$ and $d(E)$
count occupation vectors of total cost $\le E$, including the vacuum.
Assume $G(x)\le C x^p$ with $p>0$. An eventual bound extends globally
by the floor. For $t>0$, summing the integral of $te^{-tx}$ from
each cost to infinity gives

$$
S(t)=\sum_i e^{-tc_i}=t\int_0^\infty e^{-tx}G(x)\,dx
\le C\Gamma(p+1)t^{-p}.
$$

Expand $-\log(1-z)$ in the bosonic product, interchanging nonnegative
sums. With $A=C\Gamma(p+1)\zeta(p+1)$,

$$
\log Z(\beta)=\sum_{m\ge1}S(m\beta)/m\le A\beta^{-p},\qquad
\log d(E)\le\beta E+\log Z(\beta)
\le (p+1)(A/p^p)^{1/(p+1)}E^{p/(p+1)}
$$

where the last inequality uses $\beta=(pA/E)^{1/(p+1)}$ for $E>0$.
At zero there is just the vacuum. If also $G(x)\ge c x^p$ eventually,
choose $x=(E/C)^{1/(p+1)}$. Every zero/one assignment on those modes
costs at most $xG(x)\le E$. Hence $\log d(E)\ge G(x)\log 2$, giving
a matching order. This is an independent counting lemma. For the
[null-cone source](https://arxiv.org/abs/2611.34924v4) the **upper**
hypothesis with $C=C_\epsilon s^3$ and $p=3$ yields
$O_\epsilon((sQ_*)^{3/4})$ at budget $Q_*$, conditional on the stated
oscillators and bound. No corresponding gravity lower law is assumed.

### Toy coefficient and convergence

Use $j\ge0$, $k\ge1$, multiplicity $2j+1$ and
$c=\lceil k+j(j+1)/k\rceil$. At integer $n$ the exact rational and
ceiling costs have identical single-particle counts

$$
G(n)=\sum_{k=1}^n (1+J_k)^2,\qquad
J_k=\left\lfloor(\sqrt{1+4k(n-k)}-1)/2\right\rfloor.
$$

For $v=k(n-k)$, $J(J+1)\le v<(J+1)(J+2)$ so
$|(J+1)^2-v|\le J+1\le n/2+1$. Summing $v$ gives $(n^3-n)/6$.
In particular $G(n)=n^3/6+O(n^2)$, with $G(x)\le(9/4)x^3$ for
$x\ge1$ by $J\le n/2$. The same leading coefficient holds for real
$x$ by squeezing between adjacent integers. Floor rounding lies
between the counts at $x$ and $x+1$ up to integer endpoints. Omitting
finitely many fixed radial or angular labels changes only lower-order
terms. Doubling polarization doubles the coefficient. Rounding can
accumulate over particles, hence the finite many-body counts differ.

Here is a sharper **independent** asymptotic for the toy. Whenever
$G(x)\sim C x^p$, dominated convergence in the previous integral and
series gives $\log Z\sim A\beta^{-p}$ as $\beta\downarrow0$.
For $r=1,2$, integration by parts of $x^r e^{-tx}$ against $dG$,
then substitution $y=tx$, yields

$$
\sum_i c_i^r e^{-tc_i}\sim C p\Gamma(p+r)t^{-p-r}.
$$

Indeed the rescaled integrand is bounded by a constant times
$y^p |y^r-r y^{r-1}|e^{-y}$ for all $t$. This also bounds the rescaled
sum uniformly. Under independent geometric Gibbs occupations the
total cost $X$ has mean $\sum_{m,i} c_i e^{-m\beta c_i}$ and variance
$\sum_{m,i}m c_i^2 e^{-m\beta c_i}$ by geometric series. Dominating
the rescaled sums by multiples of $m^{-p-1}$ gives
$\mathbb E X\sim p A\beta^{-p-1}$ and
$\operatorname{Var}X\sim p(p+1)A\beta^{-p-2}$. These finite means
also ensure almost-sure finite total cost.

Take fixed $0<\eta<1/2$ and
$\beta=(pA/((1-\eta)E))^{1/(p+1)}$. Chebyshev puts probability
$1-o(1)$ in $[(1-2\eta)E,E]$ since the variance is $o(E^2)$.
Each such configuration has Gibbs weight at most
$e^{-\beta(1-2\eta)E}/Z$. Thus
$\log d(E)\ge\log Z+\beta(1-2\eta)E+o(1)$.
Let $\eta\downarrow0$ after taking the limit inferior, and use the
upper estimate with the asymptotic log partition function. It follows

$$
\lim_{E\to\infty}\frac{\log d(E)}{E^{p/(p+1)}}=
(p+1)(A/p^p)^{1/(p+1)} .
$$

Here $A=\zeta(4)$, yielding $1.789815627\ldots$. This constant is for
the toy conventions only.

### Discrete algorithms and failure modes

For shell multiplicities $g_c$, let $a_n$ count exact cost $n$.
The logarithmic derivative of $\prod_c(1-x^c)^{-g_c}$ gives
$a_0=1$ and $na_n=\sum_{k=1}^n a_{n-k}\sum_{c\mid k} c g_c$.
The independent DP convolves each shell with
$\binom{g_c+r-1}r$ at costs $rc$. Rational DP keeps exact fraction
keys. Floor rounding must include modes in the strip $(E,E+1)$.
The comparisons use cumulative sums. A zero-cost oscillator permits
unbounded occupation even at zero budget. Infinitely many costs
bounded above by $C$ give infinitely many states at $E=C$ even
restricting to zero or one particle in total. A finite upper bound
on the one-particle spectrum alone cannot justify truncation.

## 4. Spherical quotients and invariant tensors

Let $\phi^2=\phi+1$ with $\phi>0$. Work with **doubled**
quaternion coordinates. Take the eight signed axes of length two,
16 sign choices $(\pm1,\pm1,\pm1,\pm1)$ and all even permutations
of $(0,\pm1,\pm\phi,\pm(\phi-1))$ with independent signs. Each
undoubled vector has unit norm. [quotient.py](quotient.py) stores
coefficients as integer pairs, verifies the exact division by two in
each doubled product, checks the identity and conjugate inverses,
and looks up all $120^2$ products. This finite certificate uses no
input class sizes. The set is nonabelian and has maximum element order
10 from the traces below. Thus it cannot be cyclic or binary dihedral
of order 120 (the latter contains an element of order 60). By the
[classification of finite subgroups of SU(2)](https://www.math.stonybrook.edu/alumni/2013-Evan-Wright.pdf#page=20)
it is binary icosahedral. As a direct check, conjugating one trace-$\phi$
element yields 12 points. Relative to any one doubled imaginary vector
the dot products are $\pm(3-\phi)$ once each and $\pm(\phi-1)$ five
times each, hence normalized cosines $\pm1,\pm1/\sqrt5$.

The trace $x=2\operatorname{Re}q$ has counts

| $x$ | $2,-2$ | $0$ | $1,-1$ | $\phi,-\phi$ | $\phi-1,1-\phi$ |
|---|---:|---:|---:|---:|---:|
| per listed value | 1 | 30 | 20 | 12 | 12 |

If the eigenvalues are $z,z^{-1}$ the degree-$n$ symmetric-power
trace is $\sum_{a=0}^n z^{n-2a}$. Hence $\chi_0=1,\chi_1=x$ and
$\chi_{n+1}=x\chi_n-\chi_{n-1}$. Group averaging projects onto the
fixed subspace. Its generating function is

$$
\frac1{120}\sum_x \frac{m_x}{1-xq+q^2}
=\frac{1+q^{30}}{(1-q^{12})(1-q^{20})}.
$$

For a finite proof of the rational identity, multiply the difference
by the nine quadratic denominators and both binomials, all constant
term one. The resulting polynomial has degree at most
$\max(16+32,18+30)=48$. Equality of coefficients through degree 48
suffices. The exact recurrence and independent binomial expansion
agree through 1024, including all 49 necessary coefficients.
This finite proof relies only on integer arithmetic and the enumerated
distribution. It is separate from the Lean results.

For scalar harmonics of degree $n$ the multiplicity is
$(n+1)\dim(\operatorname{Sym}^n\mathbb C^2)^\Gamma$ on the left
quotient. Indeed the matrix coefficients of the spin-$n/2$
representation form the degree-$n$ space by the usual round
three-sphere harmonic decomposition, and only the left index is
restricted. The scalar eigenvalue is $n(n+2)/R^2$. As a normalization
check the invariant series multiplied by $(1-q)^2$ tends to $1/120$.
The trivial group, order-four cyclic axis, quaternion group
$Q_8=\mathrm{Dic}_2$ and 24 Hurwitz units are evaluated the same way.

**A contraction that stays invariant.** For the regular action on
both indices, invariant matrices have entries $A_{xy}=a(x^{-1}y)$.
Then $AB$ has coordinate $c(z)=\sum_y a(y)b(y^{-1}z)$ by a change of
variable. This is closed under composition. At order $n$ one needs
$n^2$ scalar products of entries instead of $n^3$ multiplications
for naive dense multiplication. Given promised invariant inputs,
take row one (identity first), gather a table for $b$, contract and
lift through the precomputed difference index. This still reads or
writes quadratic data and uses a quadratic lookup table. The explicit
projection baseline averages the dense product over simultaneous
left translations. For arbitrary inputs taking one row is invalid.
This benchmark concerns the regular action. General harmonic tensor
products would need compatible intertwiners and their costs.

## 5. Null fields and arithmetic limits

Let $\Gamma$ be any finite subgroup acting by left translations on
round $SU(2)$ of radius $R$. The action is free. The oriented
left-invariant orthonormal frame descends to $\Gamma\backslash SU(2)$.
With $[X_1,X_2]=2X_3/R$ cyclically, the dual coframe satisfies
$d\theta^1=-(2/R)\theta^2\wedge\theta^3$ cyclically. Thus
$\operatorname{curl} X_i=-2X_i/R$ and $\operatorname{div}X_i=0$
by $*d$ and $d*\theta^i=0$. In the static product spacetime write
$\alpha=2ct/R+\alpha_0$ and take any real amplitude $A$,

$$
E=A(X_1\cos\alpha+X_2\sin\alpha),\qquad
cB=A(X_1\sin\alpha-X_2\cos\alpha).
$$

Differentiation gives $\dot E=c^2\operatorname{curl}B$ and
$\dot B=-\operatorname{curl}E$. Both divergences vanish.
$E\cdot B=0$, $|E|^2=c^2|B|^2=A^2$ and
$E\times(cB)=-A^2X_3$. The energy is
$\epsilon_0 A^2\,2\pi^2R^3/|\Gamma|$. Rescaling $A$ leaves the
frequency and geometry fixed. No quantized amplitude or unique
topology follows. Even the generic circulation period depends on
the quotient. The right flow $q\exp(-cte_3/R)$ closes when the
exponential is in $q^{-1}\Gamma q$. For generic $q$ only central
elements meet that circle, giving $\pi R/c$ if $-1\in\Gamma$
and $2\pi R/c$ otherwise. Each noncentral element requires alignment
of its imaginary axis with the chosen conjugated axis, a measure-zero
condition. The field period itself is $\pi R/c$ for $A\ne0$.
The separately assumed cosmological fluid $p=-2u/3$ has trace
$-u+3p=-3u$, unlike a traceless classical Maxwell source at $u>0$.

For $p$ prime the centered character
$\Phi_{p^a}(z)=p^{-az/2}\sum_{j=0}^a(p^z)^j$ vanishes only at
nontrivial $(a+1)$st roots in the variable $p^z$. Therefore any
finite product $\Phi_n$ has zeros confined to the imaginary axis.
But $\cosh z+2$ vanishes at $\pm\operatorname{arcosh}2+i\pi$.
Even within the divisor family the positive sum
$\Phi_2(z)+4\Phi_1(z)$ has such off-axis zeros after scaling $z$
by $2/\log2$. Writing $n=de$ and separating the divisor double
series gives $\sum_n n^{-w}\Phi_n(2z)=\zeta(w-z)\zeta(w+z)$ for
$\Re w>1+|\Re z|$ by absolute convergence. Continuing the product
does not preserve a zero constraint from the summands. The equality
$\log\operatorname{lcm}(1,\ldots,N)=\sum_{p^a\le N}\log p$ is
immediate from the prime exponents. No RH-sized remainder estimate
or implication from a zero of the completed zeta function to unit
modulus of every $n^z$ has been established. RH remains open.
