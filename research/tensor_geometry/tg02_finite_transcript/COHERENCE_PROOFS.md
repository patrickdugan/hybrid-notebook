# Coherence support at optimal fidelity with a finite diagonal transcript

The source is the flat maximally entangled state `|Phi_R>`. Each recorded outcome has one diagonal Kraus operator of rank at most `k`, and the receiver can decode that branch from a quantum register of dimension `k`. This note determines which correlated density-matrix entries can remain nonzero when the channel attains squared fidelity `k/R`.

The outcome budget `Z` means **at most Z nonzero recorded branches**. Identical supports can be merged by adding their weights. Splitting one such weight creates additional records while preserving the channel, so a budget does not require all records to have distinct supports.

## 1. Equality in the fidelity bound gives weighted subset covers

For a diagonal instrument `{K_z}` satisfying `sum_z K_z^dagger K_z=I`,

\[
F=\frac1{R^2}\sum_z|\operatorname{Tr}K_z|^2
 \leq\frac{k}{R^2}\sum_z\|K_z\|_F^2=\frac kR.
\]

Equality requires every nonzero branch to have exactly `k` supported diagonal entries with the same complex value. A branch-wide phase cancels from its channel. Hence every maximizing instrument has the form

\[
K_z=\sqrt{w_z}\,P_{S_z},\qquad
|S_z|=k,\quad w_z>0,\quad
\sum_{z:i\in S_z}w_z=1\quad\text{for every }i.
\]

Conversely these conditions define a trace-preserving instrument with `F=k/R`. They also imply `sum_z w_z=R/k`.

Let `A` be the point-by-subset incidence matrix. The remaining feasibility question is exactly `Aw=1` with strictly positive weights. Its output is

\[
\rho=\frac1R\sum_{i,j}C_{ij}|i\rangle\langle j|\otimes|i\rangle\langle j|,
\qquad
C_{ij}=\sum_z w_z\mathbf1_{i\in S_z}\mathbf1_{j\in S_z}.
\]

Since every weight is positive, `C_ij` is nonzero precisely when some selected subset contains both labels. Local matrix units give

\[
\boxed{\operatorname{OSR}(\rho)=R+2P,}
\]

where `P` counts covered unordered pairs. The general counting ceiling is

\[
P\leq\min\left\{\binom R2,\ Z\binom k2\right\}.
\]

Population balance can lower the attainable value. The finite frontiers below quantify that effect.

For full pair support, each label needs at least `ceil((R-1)/(k-1))` incident subsets. Summing those degrees sharpens the pair-count lower bound to

\[
Z\geq\left\lceil\frac Rk
 \left\lceil\frac{R-1}{k-1}\right\rceil\right\rceil.
\]

For `R=6,k=3`, this gives six outcomes, while counting all pairs together gives five. Weighted-incidence feasibility can impose a further restriction, as the `R=4,k=3` case demonstrates.

## 2. Complete k=2 frontier

A two-label support is an edge. The equality condition asks for a graph with positive edge weights whose weighted degree is one at every vertex.

A degree-one vertex forces its edge weight to one. Its neighbor can then have no other positive edge, so the two vertices form an isolated edge. Every component that remains has minimum degree at least two.

For odd `R`, an odd number `h>=3` of vertices must lie outside the isolated edges. Such components have at least `h` edges. Therefore

\[
Z\geq\frac{R-h}{2}+h\geq\frac{R+3}{2}.
\]

A triangle with weights `1/2`, together with isolated unit-weight edges, attains the bound. For even `R`, a perfect matching gives the minimum `R/2`. Any additional component uses at least four vertices, so the count `R/2+1` is impossible.

The complete set of feasible **distinct-edge counts** is:

| Source rank | Feasible distinct-edge counts m |
|---|---|
| `R=2` | `1` |
| `R=4` | `2,4,6` |
| Odd `R>=3` | Every integer from `(R+3)/2` through `R(R-1)/2` |
| Even `R>=6` | `R/2`, and every integer from `R/2+2` through `R(R-1)/2` |

For an outcome budget `Z`, choose the largest listed `m<=Z`; the maximal operator Schmidt rank is `R+2m`. Below the first feasible count, fidelity `2/R` cannot be attained.

### Constructing every listed count

A cycle on `h` vertices with edge weights `1/2`, together with a matching on the remaining vertices, has `(R+h)/2` edges. Odd cycle lengths `3,5,...,R` supply all counts through `R` for odd source rank. Even cycle lengths `4,6,...,R` supply the corresponding range for even rank.

For larger edge counts, use a spanning odd cycle when `R` is odd. When `R>=6` is even, use disjoint odd cycles of lengths three and `R-3`. Their point-edge incidence matrix is square and invertible. Every inverse entry inside an odd-cycle block is `+1/2` or `-1/2`.

Add any desired set of missing edges with common weight

\[
\epsilon=\frac1{4R(R-1)}.
\]

Solve the remaining weighted-degree equations on the original cycles. Each original weight changes by at most `epsilon R(R-1)/2=1/8`, so it stays at least `3/8`. This produces a strictly positive exact rational cover for every larger count.

For `R=4`, a five-edge graph is the complete graph with one missing edge. If the missing edge joins labels `0,1`, summing their degree equations and subtracting the equations for labels `2,3` forces the opposite edge `(2,3)` to have weight zero. Hence five positive supports are impossible. The full six-edge graph uses weight `1/3` on every edge.

The CPU study constructs **65 exact witnesses** across `R=2,...,8` and records the maximum for **84 outcome budgets**. For example, at `R=8`, budgets four and five both give maximal OSR 16; each budget from six through 28 gives OSR `8+2Z`.

## 3. Exact k=3 frontiers through rank seven

| R | Outcome budget Z | Maximum covered pairs | Maximum OSR | Fidelity |
|---:|---:|---:|---:|---:|
| 3 | 1 or more | 3 | 9 | 1 |
| 4 | 4 or more | 6 | 16 | 3/4 |
| 5 | 4 or more | 10 | 25 | 3/5 |
| 6 | 2–3 | 6 | 18 | 1/2 |
| 6 | 4–5 | 12 | 30 | 1/2 |
| 6 | 6 or more | 15 | 36 | 1/2 |
| 7 | 5–6 | 15 | 37 | 3/7 |
| 7 | 7 or more | 21 | 49 | 3/7 |

Each row's first feasible budget is minimal. Smaller budgets cannot attain fidelity `3/R` under this instrument contract.

For `R=4`, every triple omits one label. The total branch weight is `4/3`, so every omitted label needs weight `1/3`; all four triples are required.

For `R=5`, three triples have only nine point incidences. Some covered point would have degree one, forcing an isolated triple. The two remaining points cannot support another triple. Four outcomes suffice: use `(0,1,2)` with weight `2/3`, and `(0,3,4),(1,3,4),(2,3,4)` with weight `1/3` each. These cover all ten pairs.

At `R=6`, two disjoint triples attain the minimum. Three distinct positive triples are impossible: nine incidences force a degree-one point, whose isolated triple leaves exactly one further possible distinct triple. Four outcomes attain twelve pairs via

\[
012,\quad034,\quad135,\quad245,
\]

all with weight `1/2`. No pair repeats. At six outcomes the supports

\[
012,\quad013,\quad045,\quad145,\quad234,\quad235
\]

with weights `1/3` cover every pair. The five-outcome plateau is certified by the exhaustive exact exclusion in Section 4.

For `R=7`, four triples have twelve incidences across seven labels, so a degree-one point would force an isolated triple. The remaining four labels require four further triples, giving at least five outcomes. A five-outcome witness with maximal pair coverage is

\[
\begin{array}{c|ccccc}
S_z&123&456&014&025&036\\
\hline
w_z&2/3&2/3&1/3&1/3&1/3.
\end{array}
\]

Every label has total incidence weight one. All fifteen covered pairs are distinct, attaining the pair-count ceiling at this budget. The exact six-outcome exclusion in Section 4 proves the next plateau. Seven Fano-plane lines with weights `1/3` cover every pair and attain OSR 49.

The minimum-outcome arguments also appear in the companion diagonal-fidelity study. Its smaller-budget fidelity calculations and the support maximization here address different parts of the finite-transcript problem.

## 4. Exact certificates for the two plateaus

The exclusions cover every five-triple family on six labels with more than twelve covered pairs, and every six-triple family on seven labels with more than fifteen covered pairs.

### A uniform positive-weight floor

Let a selected family contain `m` supports. If `Aw=1` has a strictly positive solution, it has one satisfying

\[
w_j\geq\delta=\frac1{mD},\qquad
D=\left\lceil\sqrt{k^R}\right\rceil.
\]

To prove this, maximize each coordinate separately over the nonnegative incidence polytope. This polytope is bounded because every column is nonempty. Strict positivity ensures each maximization has a positive optimum, attained at a basic feasible solution. Its positive coordinates are rational. Cramer's rule bounds their denominators by a nonsingular incidence minor. Hadamard's inequality bounds such a minor by `k^(r/2)<=k^(R/2)`, where `r` is the matrix rank, so each positive basic coordinate is at least `1/D`. Averaging the `m` selected basic solutions gives the stated floor simultaneously for every coordinate.

### Rational Farkas verification

Write `w=delta 1+u`, with `u>=0`. A vector `y` satisfying

\[
A^Ty\geq0,\qquad
 y^T(\mathbf1-\delta A\mathbf1)<0
\]

certifies impossibility: the shifted incidence equation would make the second expression equal to `(A^Ty)^T u>=0`.

The initial CPU search used linear programming to find such vectors. All 59 retained witnesses were converted to primitive integer vectors and embedded in `coherence_frontier.py`. The replay verifies their inequalities with Python `Fraction`. It makes no solver call for the published exclusions. A generic discovery helper remains available for new cases.

For example, the rank-six family

\[
012,\quad013,\quad024,\quad145,\quad235
\]

covers thirteen pairs. The vector `y=(0,1,1,-1,-1,0)` has nonnegative inner product with every incidence column. At `delta=1/135`, its shifted right-hand-side inner product is `-2/135`, which excludes positive weights exactly.

### Exhaustive enumeration and symmetry

Every nonempty support family can be relabeled so that it contains the first triple `(0,1,2)`. Enumerating the remaining supports exhausts `binom(19,4)=3,876` anchored families in the rank-six case and `binom(34,5)=278,256` in the rank-seven case.

A family leaving a vertex uncovered is infeasible. A degree-one point forces its sole block to have weight one; any overlap with another selected block then excludes positivity. All other above-ceiling families are grouped under permutations preserving the fixed first triple. Those groups have sizes 36 and 144 respectively. Relabeling preserves both weighted feasibility and pair coverage, so one exact separating vector excludes its complete orbit.

| Case | Anchored families | Above pair ceiling | Degree-one conflicts | Remaining candidates | Exact Farkas representatives |
|---|---:|---:|---:|---:|---:|
| `R=6,k=3,m=5`, ceiling 12 | 3,876 | 135 | 0 | 135 | 6 |
| `R=7,k=3,m=6`, ceiling 15 | 278,256 | 7,164 | 1,296 | 5,868 | 53 |

The rank-six remaining candidates all cover thirteen pairs. The rank-seven remainder contains 5,400 families with sixteen pairs, 432 with seventeen, and 36 with eighteen. Every candidate receives an exact exclusion through its recorded representative. Lower support counts already obey the claimed ceiling by pair counting and the preceding constructions, which completes the at-most-budget frontiers.

## 5. Larger exact points from the affine construction

The [TG01 affine instrument](https://github.com/patrickdugan/hybrid-notebook/blob/fe253a30bb8fcd2f459677a21938d5fb2306b41f/research/tensor_geometry/tg01_boundary/AFFINE_PROOFS.md) gives `R=q^2`, `k=q` and `Z=q(q+1)`. Uniform line incidence supplies optimal fidelity `1/q`, and every pair lies on one line. Thus its exact OSR is `q^4`.

| R | k | Outcomes for full support | OSR | Fidelity |
|---:|---:|---:|---:|---:|
| 4 | 2 | 6 | 16 | 1/2 |
| 16 | 4 | 20 | 256 | 1/4 |
| 64 | 8 | 72 | 4,096 | 1/8 |
| 256 | 16 | 272 | 65,536 | 1/16 |

These attain the full-support outcome lower bound within the diagonal single-Kraus-per-record contract. Their incidence construction and exact finite-field replay remain in TG01. The TG02 receipt includes them as referenced checkpoints.

## 6. Verification and scope

Run from the repository root:

```sh
python research/tensor_geometry/tg02_finite_transcript/coherence_frontier.py
python -m unittest discover -s research/tensor_geometry/tg02_finite_transcript -p 'test_coherence_frontier.py' -v
```

The replay verifies 73 positive covers through 479 exact point-incidence equations, reports 84 `k=2` budget cells, enumerates 282,132 support families, and checks 59 frozen rational separation certificates. Six unit tests passed. A dense rank-seven state independently reproduces fidelity `3/7` and operator Schmidt rank 37; another test disables the LP solver during the rank-six exclusion replay.

The frontiers apply to diagonal branches with one Kraus operator per recorded outcome and squared fidelity to a flat maximally entangled target. General local instruments may use projections with different ranges and can have different outcome requirements. Finite-shot acquisition and hardware compilation are outside this calculation. QPU consumption is zero.
