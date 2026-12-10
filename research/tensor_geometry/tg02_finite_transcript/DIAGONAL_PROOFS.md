# A finite classical transcript for diagonal instruments

TGB-02 extends the source-compression calculation in
[TGB-01](https://github.com/patrickdugan/hybrid-notebook/blob/fe253a30bb8fcd2f459677a21938d5fb2306b41f/research/tensor_geometry/tg01_boundary/MEMORY_PROOFS.md). The reference remains inaccessible,
the source spectrum is known, and fidelity means squared entanglement
fidelity. The unrestricted-classical optimum is attributed to Farber and Gour,
[Classical Communication Helps Single-Shot Quantum Compression](https://arxiv.org/abs/2610.14785),
Lemma 6 and Theorem 7.

This note parameterizes each recorded outcome by one diagonal Kraus operator.
There are at most `Z` outcomes, and every Kraus operator has rank at most `k`.
The Schur reduction in [GENERAL_PROOFS.md](GENERAL_PROOFS.md) proves that this
parameterization attains the optimum among all population-preserving Schur
protocols, including arbitrary mixed encoding and decoding branches, under
the same one-way resource contract. All computations here use CPUs.

## 1. The optimization with fixed supports

Let `p_i>0`, with `sum_i p_i=1`, and write the diagonal coefficient in branch
`z` as `v_zi`. The constraints and objective are

\[
\sum_z |v_{zi}|^2=1,\qquad
\#\{i:v_{zi}\ne0\}\le k,\qquad
F=\sum_z\left|\sum_i p_i v_{zi}\right|^2.
\]

Replacing coefficients by their magnitudes preserves completeness and support
and increases each branch's overlap. An optimum therefore has nonnegative
coefficients.

Fix support sets `S_z` and let `A_iz=1{i in S_z}`. Every source label must be
covered. Each row vector `v_i=(v_zi)_z` is a unit vector supported on the allowed
branches. Maximizing the norm of their weighted sum gives

\[
\begin{aligned}
\sqrt{F^*_{\{S_z\}}}
&=\max_{\|u\|_2=1,\ u\ge0}\sum_i p_i
\left(\sum_{z:i\in S_z}u_z^2\right)^{1/2}\\
&=\max_{x\ge0,\ \sum_z x_z=1}
\sum_i p_i\sqrt{(Ax)_i}.
\end{aligned}
\]

The first equality follows by maximizing the inner product with a unit vector
`u`, then optimizing every `v_i` independently. Substituting `x_z=u_z^2`
gives the second equality. This is maximization of a concave function on a
simplex, so convex optimization applies to each fixed support family.

For any positive diagonal vector `y` with

\[
\sum_{i\in S_z}\frac{p_i^2}{y_i}\le1\quad\text{for every }z,
\]

weighted Cauchy--Schwarz gives `F<=sum_i y_i`. This bound applies to every
allowed amplitude assignment on that support family.

### Exact certificates from a numerical proposal

The optimizer proposes positive rational branch weights `x`, normalized to
sum to one. Put `s_i=(Ax)_i` and set

\[
v_{zi}^2=\begin{cases}x_z/s_i&i\in S_z,\\0&\text{otherwise.}\end{cases}
\]

These rational squared coefficients satisfy completeness exactly. Integer
square roots enclose each `sqrt(v_zi^2)` between rational endpoints. Summing
and squaring the positive expressions gives a rigorous lower bound for the
attained fidelity.

For the dual, take any positive rational approximation `r_i` to `sqrt(s_i)`
and initially put `y_i=p_i r_i`. Rescale the whole vector by

\[
L=\max_z\sum_{i\in S_z}\frac{p_i^2}{y_i}.
\]

Every rescaled dual constraint is then at most one in exact Fraction
arithmetic. Its trace is an upper bound for the optimum on that support.
The bracket is valid independently of an optimizer's termination message.
The reported global bracket below replays frozen rational proposals and
performs every certificate check without invoking an optimizer.

## 2. Exact two-outcome optimum for every source

If `2k<R`, two diagonal supports cannot cover the source. For `R/2<=k<R`, put
`h=2k-R` and `u=R-k`. Sort `p` in descending order. Let `H` contain the largest
`h` entries, `U` the next `u`, and `V` the smallest `u`. Write their masses as
`P_H,P_U,P_V`.

**Proposition 1.** The optimal two-outcome squared fidelity is

\[
F^*_{Z\le2}(p,k)
=\left(P_H+\sqrt{P_U^2+P_V^2}\right)^2.
\]

**Proof.** Begin with any covering pair of supports. An exclusive label has
coefficient one in its branch. Each shared label contributes a first-quadrant
unit vector across the two branches. If the two exclusive masses are `a,b`
and the shared mass is `h_0`, the norm of the total contribution is at most
`sqrt(a^2+b^2)+h_0`, by the triangle inequality. Aligning every shared vector
with `(a,b)` attains that value.

Enlarging a support to capacity moves an exclusive label into the intersection
and improves this optimum. Thus both supports can be taken to have size `k`.
For fixed exclusive masses, the loss in root fidelity is
`a+b-sqrt(a^2+b^2)`, which increases with either positive argument. Exchanging
a larger exclusive population with a smaller shared population decreases that
loss. Therefore the intersection contains the largest `h` probabilities.
Among the remaining labels, the sum `a+b` is fixed; maximizing their imbalance
maximizes `sqrt(a^2+b^2)`. Taking the largest `u` remaining populations together
attains the greatest imbalance. QED.

The attaining shared squared coefficients are
`P_U^2/(P_U^2+P_V^2)` and `P_V^2/(P_U^2+P_V^2)`. The construction is exact for
rational populations. A flat source has

\[
F^*_{Z\le2}(R,k)
=\frac{\bigl(2k-R+\sqrt2(R-k)\bigr)^2}{R^2}.
\]

At `R=5,k=3`, this is `(9+4 sqrt(2))/25`. The CPU control enumerates every
covering pair of supports on the registered small sources and compares
algebraic values through exact rational operations.

## 3. A sharp frontier for quantum dimension two

For a flat source, attaining the unrestricted-classical value `2/R` requires
positive weights on two-element subsets whose incidence sums are equal.
In resolution notation,

\[
\sum_z c_z\mathbf1_{S_z}=\mathbf1,\qquad |S_z|=2.
\]

If a vertex has degree one, its sole edge has weight one. The adjacent vertex
then has no other positive incident edge, so this component is an isolated
pair. Every remaining component has minimum degree at least two and at least
as many edges as vertices.

For even `R`, a matching attains the optimum with `R/2` outcomes. For odd `R`,
the vertices outside isolated pairs number an odd `q>=3`, which requires at
least `(R-q)/2+q >= (R+3)/2` outcomes. A triangle with edge weights `1/2`,
together with a matching of weight-one edges, attains this lower bound.

The smallest feasible outcome budget for odd `R` is `(R+1)/2`. Its supports
contain at most `R+1` incidences. Covering the source allows exactly two shapes:
a singleton with a matching, or a three-vertex path with a matching. For a
flat source, the path uses coefficient `1/sqrt(2)` at its shared vertex and
coefficient one at its two leaves. This gives

\[
F^*_{Z=(R+1)/2}(R,2)=\frac{2R-3+2\sqrt2}{R^2}.
\]

The singleton alternative gives `(2R-1)/R^2`, a smaller value. One more
outcome permits the triangle construction and reaches `2/R`.

At `R=5`, the exact finite frontier is therefore infeasible at `Z<=2`,
`(7+2 sqrt(2))/25` at `Z=3`, and `2/5` at `Z>=4`.

For arbitrary populations at the smallest feasible odd-rank budget, a path
with leaf masses `a,c` and shared mass `b` contributes
`(b+sqrt(a^2+c^2))^2`. Its shared squared coefficients are
`a^2/(a^2+c^2)` and `c^2/(a^2+c^2)`. The remaining labels are paired in sorted
order to maximize their sum of squared block masses. Enumerating the possible
path labels and the singleton alternative gives an exact algorithm. The
registered exhaustive support-family checks include nonuniform sources.

## 4. Minimum outcomes at the Farber--Gour optimum

Use the threshold from TGB-01. Let `H` contain probabilities strictly above
`b`, with `m=|H|`, and put `ell=k-m`. Every remaining label has inclusion
probability

\[
\pi_i=p_i^2/b^2,\qquad 0<\pi_i\le1,\qquad\sum_i\pi_i=\ell.
\]

Equality in the positive dual bound forces each diagonal branch to contain
every head label and exactly `ell` tail labels. Its coefficients have the
form

\[
K_S=\sqrt{w_S}\left(I_H+\sum_{i\in S}\frac b{p_i}|i\rangle\langle i|\right).
\]

Completeness is equivalent to

\[
w_S>0,\qquad\sum_S w_S=1,\qquad
\sum_{S:i\in S}w_S=\pi_i.
\]

Thus the minimum number of recorded outcomes in this class equals the minimum
number of vertices needed to represent `pi` in the hypersimplex of
`ell`-element subsets. A coordinate equal to one belongs to every vertex.
Constructor weights `w_S` generally differ from measured branch probabilities;
their positive support counts coincide.

For rational `p`, the threshold square and all inclusion probabilities are
rational. The code checks every smaller support family by exact row reduction.
A representation of minimum positive support has independent incidence
columns: a linear dependence has coefficients summing to zero because every
column has the same positive cardinality. Moving along it until a weight
vanishes reduces the support. Consequently dependent families can be skipped
after the smaller levels have been excluded. The remaining systems have a
unique rational candidate, whose consistency and positivity are decided
exactly. Every exhaustion count and decision hash is retained.

For uniform `pi`, relabeling can fix the first subset to the first canonical
vertex. This reduces the exact search without changing feasibility. A
verified witness gives the upper limit; the algorithm exhausts every smaller
count. The study includes the following results:

| Flat rank | Quantum dimension | Minimum diagonal outcomes |
|---:|---:|---:|
| 3 | 2 | 3 |
| 4 | 2 | 2 |
| 5 | 2 | 4 |
| 7 | 2 | 5 |
| 5 | 3 | 4 |
| 6 | 3 | 2 |
| 7 | 3 | 5 |

For `R=7,k=3,Z=4`, if every resolution coefficient is below one, every vertex
must have degree at least two. Four triples supply twelve incidences, fewer
than fourteen. If a coefficient equals one, its triple is isolated; the
remaining four labels would need three triples. Their complementary singleton
incidence equations require all four triples. This excludes `Z=4`. A disjoint
triple of coefficient one and the four triples on the other four labels of
coefficient `1/3` attain `Z=5`. Exact enumeration separately checks all 6,580
anchored families at the smaller outcome counts.

## 5. A certified global gap at rank seven

The study also bounds the best fidelity at `R=7,k=3,Z<=4`, including protocols
that fall short of the unrestricted-classical optimum.

Every support can be enlarged to a triple by allowing zero coefficients.
Branches with the same triple can be merged by replacing their squared
coefficients with their sum. Minkowski's inequality shows that this preserves
completeness and increases fidelity. Additional zero branches can pad the
family to four distinct triples. A permutation of the uniform source fixes
one triple to `{0,1,2}`.

There are 5,984 such anchored families. Exactly 2,608 cover all source labels.
Permuting the first three labels and the last four labels gives a group of
144 permutations and 46 covering orbits. The executable constructs every
family and checks the complete orbit partition. Each representative has a
frozen rational amplitude proposal and an exact primal/dual certificate from
Section 1.

Taking the largest feasible lower bound and the largest dual upper bound
gives the global bracket

\[
0.4268336647334686\ \le\ F^*_{\mathrm{diag},Z\le4}(7,3)
\ \le\ 0.4268338818571726.
\]

These decimal endpoints round the exact rational bounds outward; the
certificate stores their exact numerators and denominators. In particular,
the optimum lies below `3/7` by at least `0.0017375467142561`. One attaining
lower-bound family has supports `{0,1,2}`, `{0,1,3}`, `{2,3,4}`, `{4,5,6}`.
The Schur reduction transfers this quantitative statement to all Schur
protocols under the declared one-way contract.

### A source whose optimum exceeds 99% fidelity

The same certification procedure applies to
`p=(99/100,1/700,...,1/700)`, with seven equal tail populations, quantum
dimension four and at most four recorded outcomes. The unrestricted-classical
optimum is

\[
\left(\frac{99}{100}+\frac1{100}\sqrt{\frac37}\right)^2.
\]

The diagonal search includes supports that omit the heavy head label. Since
some branch must cover that label, it can be mapped to the anchor
`{0,1,2,3}` by relabeling the seven equal tails. Enlarging and merging supports
as above reduces the search to four distinct four-element sets. There are
52,394 anchored families, with 30,626 that cover all eight labels. The full
tail-permutation group gives 269 anchored orbits. The executable exhausts
their coverage and checks frozen rational certificates for every orbit.

The resulting global restricted-class bracket, with outward decimal rounding,
is

\[
0.9930785200197951
\le F^*_{\mathrm{diag},Z\le4}
\le0.9930785344758077.
\]

The unrestricted-classical value exceeds this upper bound by more than
`0.0000264653470672`. The general projector instrument developed elsewhere in
TGB-02 attains that unrestricted value with four outcomes. Thus this source
has a quantitative finite-transcript separation above 99% fidelity.

At the exact target `99309/100000`, or 99.309% squared fidelity, the certified
four-outcome diagonal upper bound falls below the target. A five-outcome
instrument is obtained by adding the head to each branch of the rank-seven
tail construction. Its exact squared Kraus diagonals and a rational lower
fidelity bound above the target are saved. Therefore five is the minimum
diagonal outcome count at this finite target; the general four-outcome
projector construction passes it.

Candidate searches used the concave fixed-support objective. Some proposals
became poorly conditioned when an outcome omitted the heavy head. A second
search used positive weights parameterized by logarithms and L-BFGS.
The final source freezes the accepted rational weight vectors. Every reported
bound follows from the rational certificates, including complete-family
coverage, independently of either numerical optimizer.

## 6. A denominator obstruction and a rank-nine witness

For a minimum-support flat optimum, let the binary incidence matrix be `A`
and write `A c=1`. Its columns are independent by the support-reduction
argument. Select an invertible binary square minor `B` of order `Z`. Cramer's
rule makes every `det(B)c_z` an integer. Summing the incidence equations gives
`sum_z c_z=R/k`. Therefore the reduced denominator
`q=k/gcd(R,k)` divides `det(B)`.

Bordering `B` produces a sign matrix of order `Z+1` and determinant magnitude
`2^Z |det(B)|`. Hadamard's inequality gives the necessary condition

\[
q^2 4^Z\le(Z+1)^{Z+1}.
\]

At `R=9,k=4,Z=4`, the two sides are 4,096 and 3,125, so four outcomes cannot
attain the optimum. Five do: use supports

\[
0123,\quad4567,\quad4568,\quad0178,\quad2378
\]

with coefficients `(3/4,1/2,1/2,1/4,1/4)`. Each support has four labels and
every label receives total coefficient one. The exact five-outcome minimum
follows. The corresponding convex vertex weights are
`(1/3,2/9,2/9,1/9,1/9)`.

## Verification

The source and tests are [diagonal_frontier.py](diagonal_frontier.py) and
[test_diagonal_frontier.py](test_diagonal_frontier.py). Exact arithmetic decides
the support minima, compares the closed algebraic frontier values, checks all
instrument completeness equations, and verifies every dual inequality in the
global rank-seven bracket. The optional SLSQP routine searches for rational
candidate weights; solver termination supplies no optimality claim.

The protocol permits a free known source basis and ideal conditional encoding.
The study counts recorded outcomes within the specified instrument class.
It contains no hardware submissions or latency estimates.
