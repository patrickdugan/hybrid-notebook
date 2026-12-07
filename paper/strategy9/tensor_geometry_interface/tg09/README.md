# TG-09: Exact multiresolution rank and progressive integer observable interfaces

**Verdict: EXACT_HIERARCHY_AND_TRANSLATION_RANK_LAW.** This is a mathematical and exact CPU audit with structural payload ledgers, not a native timing or live distributed experiment.

Parent [TG-08](https://github.com/patrickdugan/hybrid-notebook/tree/b980bd073d6a173e140d38bf95f74ec407aa4759/paper/strategy9/tensor_geometry_interface/tg08). [Frozen protocol and source](https://github.com/patrickdugan/hybrid-notebook/tree/173ad30501890458bdfd076856df9af991911251/paper/strategy9/tensor_geometry_interface/tg09) committed before execution. No applicable AGENTS.md found at the ancestor paths. Generic synthetic integer incidence operators only. No QPU/GPU, cryptographic workload, general quantum simulation or complexity-class claim.

## 1. Aligned equal-square interface rank

Let N>=1, m divide N, k=N/m, and x,y range over Z_N. Define the generic point observable
    f(x,y)=c_x[x]+c_y[y]+c_s[x+y mod N]+c_d[x-y mod N].
Let T(a,b) be the sum over the k-by-k aligned tile at (ka,kb), for a,b in Z_m. For every coefficient vector there exist four length-m line arrays x,y,s,d such that
    T(a,b)=x[a]+y[b]+s[a+b mod m]+d[a-b mod m].
Their entries are translated sums of the original coefficient blocks using the square's projection profiles. An axis profile is k on k consecutive points. The sum profile is triangular, supported on 0..2k-2, with peak k at k-1; the difference profile is supported on -(k-1)..k-1, with peak k at 0. For m>=2, within each block the m profiles translated by multiples of k are independent: sample each translated peak (axis: block start), where the other m-1 profiles vanish. Thus each line array can be supplied independently over Q by the original coefficients; the projection map onto the 4m line-array coordinates is surjective. For m=1 the single total observable is nonzero, hence rank 1.

Over C the column span of the line-array-to-tile map is the union of four Fourier lines in Z_m^2, (t,0),(0,t),(t,t),(t,-t). Each line has m characters; all intersect at zero, with one further diagonal intersection (m/2,m/2) when m is even. Distinct characters are independent. Hence over Q (rank unchanged by field extension) the tile incidence matrix and all its tile unions have rank
    r(m)=4m-3 (odd m), 4m-4 (even m).
Tile singleton queries attain the rank; arbitrary unions are row sums.

### An explicit integral minimal-coordinate representation

Let q=1 if m is odd, 2 if even. For raw arrays x,y,s,d, define a=x[0], b=y[0], and c_i=s[i] for i=0..q-1. Normalize
    x'[i]=x[i]-a, y'[i]=y[i]-b,
    s'[i]=s[i]-c_(i mod q), d'[i]=d[i]+a+b+c_(i mod q).
For q=2, a+b and a-b have identical parity modulo even m (here a,b denote tile indices, not the offsets in the normalization formula). Thus the tile map is invariant under this gauge. The normalized representation fixes x'[0]=y'[0]=0 and s'[0..q-1]=0; the remaining 4m-2-q entries are exactly r(m). The restriction of the tile map to this normalized coordinate subspace is bijective onto the observable image: it remains surjective by normalization and its dimension equals the rank. All encoder and decoder maps are integral; no divisions for a single-resolution interface. An individual tile evaluation is a sum of at most four values; arbitrary tile unions may still require reading many tiles.

Apply the same map to arbitrary integer coefficient centers and nonnegative coefficient radius bounds. Normalized radius coordinates may be signed. Final tile radius is exactly the original nonnegative incidence row dot radius, so dependent coordinates are not treated as independent interval uncertainty sources. Arbitrary union radii add exactly. Bound each raw line coordinate by k^2 times the input component magnitude. Normalization enlarges absolute magnitude by at most 4; on frozen N<=64 and |center|<=1e9 all payload coordinates are safely inside signed int64, even for m=1. The proof gives a rank-optimal number of linear field coordinates, not a globally optimal binary codec or wall-time advantage.

## 2. Progressive dyadic refinement

For even m>=2, use normalized fine arrays of length 2m. A coarse tile sums four children, so the coarse *raw* arrays before applying the same gauge are
    X_i = 2(x_(2i)+x_(2i+1)),
    Y_i = 2(y_(2i)+y_(2i+1)),
    S_i = s_(2i)+2s_(2i+1)+s_(2i+2),
    D_i = d_(2i-1)+2d_(2i)+d_(2i+1).
Fine subscripts wrap mod 2m. The formulas hold for any fine representation because the 2x2 child sum gives these coefficients exactly; gauge normalize afterwards.

Send the following additional fine coordinates:
- all m odd-index x values and all m odd-index y values;
- the m-1 nonzero-index even s values, plus s_3 (m values);
- all m odd-index d values.
Total 4m. Fine x_0=y_0=s_0=s_1=0 by gauge. Let X',Y',S',D' be the already known normalized coarse arrays. Recover even x_(2i)=X'_i/2+x_1-x_(2i+1) for i>=1, and analogously y. Coarse raw normalization offsets are X_0=2x_1,Y_0=2y_1,S_0=s_2,S_1=s_2+2s_3+s_(4 mod 2m). Let C_i be S_0 or S_1 according to parity i. For i>=2 recover s_(2i+1)=(S'_i+C_i-s_(2i)-s_(2i+2))/2. For all i recover d_(2i)=(D'_i-X_0-Y_0-C_i-d_(2i-1)-d_(2i+1))/2. These recover every unknown fine coordinate, with exact division on valid integer inputs. The refinement map is a rational inverse, not a claim that the coarse-plus-detail integer lattice is unconstrained: parity must be checked. The script rejects an intentionally inconsistent parity fixture.

The row spaces of nested aligned partitions are nested. Any linear message, when the receiver already has the coarse interface, must convey at least r(2m)-r(m)=4m additional field coordinates to determine the fine interface for arbitrary input. Proof: the coarse map restricted to the fine image has kernel dimension r(2m)-r(m); the new message must distinguish every element of this kernel, so its restriction has rank at least that dimension. The explicit detail map attains the bound. Repeated refinement from m=2 to 2^L uses exactly r(2^L) coordinates in total, even if the finer levels arrive in multiple requests. Jumps can send the intermediate detail blocks together. Coarse requests after refinement are derived locally without further payload; coefficient/operator changes invalidate earlier values. This theorem is a linear side-information bound over Q, not a lower bound on arbitrary variable-length codes for finite integer distributions.

## 3. All translations of a fixed square

Let k divide N. All translated k-square sums are the convolution of the point field with the square indicator. On the four Fourier lines of the underlying Z_N^2, the convolution multiplier is a product of length-k one-dimensional geometric sums. On an axis line one factor is k; on a diagonal line both factors have the same zeros (including the negative-frequency factor on the difference line). For nonzero frequency t, the length-k sum is zero exactly when N divides kt. There are k-1 such nonzero frequencies since k divides N. Each line therefore retains N-k+1 characters, including zero. The four lines share DC, and for even N the two diagonal lines meet again at t=N/2; this frequency survives precisely for odd k. The point observable map spans all four lines independently except for their intersections, so the convolution image has exactly
    R_N(k)=4(N-k)+1 - indicator(N even and k odd)
dimensions. Rank over Q equals rank over C. This includes k=N (rank 1) and k=1 (rank of the full point field).

At N=64:

| m | k | Aligned rank | All translated squares rank |
|---:|---:|---:|---:|
| 4 | 16 | 12 | 193 |
| 8 | 8 | 28 | 225 |
| 16 | 4 | 60 | 241 |
| 32 | 2 | 124 | 249 |
| 64 | 1 | 252 | 252 |

This sharp gap shows that a fixed aligned partition contract cannot be silently extended to arbitrary translated windows. For the placed bipartite tensor spectral price of TG-01, these ranks can be substituted into ell*log2(rank) under the same two-site hypotheses. The larger translated query family costs additional independent information. It does not in itself prescribe an efficient shifted-window integer encoder or runtime.

## 4. Executed exact CPU audit

Frozen source tg09.py, Python 3.13.5 standard library. 23 (N,m) pairs with N in {12,15,16,24,32,64}; include odd partitions and degenerate m=1. For each aligned and all-translations contract, a deterministic shuffled incidence-row subset is reduced by modular sparse elimination over F_65537 until reaching the analytic rank. 46 rank lower witnesses reach the target. Since a nonzero minor mod p is also nonzero over Q, these verify matching lower bounds to the analytic upper bounds. They are not exhaustive elimination of all rows; counts of rows examined and available are in receipt.json. The incidence profiles for these witnesses are obtained by counting actual square points.

Refinement identity checked on every canonical coordinate basis vector at fine m=4,8,16,32,64, including artificial fine arrays not obtained by evaluating the sampled coefficient vectors. Since the rational maps are linear, this also gives a finite independent inversion check for each frozen size. Additional independent direct pointwise tile sums for N=16,32,64, four seeded pairs of arbitrary signed center/nonnegative radius coefficient vectors per N at each dyadic level, and odd/degenerate cases. Signed int64 little-endian round-trip checks include all transmitted packed coordinates and refinement details. Random union checks use the direct tile reference; they are redundant after equality of all tiles, retained for the query contract. Counters count component equalities per successful vector check (including known fixed zeros), and union scalar equalities, not all assertions or independent samples.

| Recorded checks | Count |
|---|---:|
| Canonical-basis refinement component comparisons | 85,312 |
| Pointwise-reference tile components | 57,850 |
| Pack/unpack normalized components | 7,192 |
| Little-endian wire scalar comparisons | 10,170 |
| Coarsen component comparisons | 3,392 |
| Progressive refine component comparisons | 6,784 |
| Union scalar comparisons | 3,840 |
| Total | 174,540 |

One invalid parity fixture rejected. All final tested radius tiles nonnegative. Largest observed absolute transmitted scalar 588649059232. No elapsed-time performance claim. Initial audit process wall 2.20 s, user 2.24 s, max RSS 97936 KiB. Second full replay 2.15 s, user 2.19 s, max RSS 97932 KiB; receipt byte-identical. These are execution resources for the audit only. No Lean formalization, sanitizer run, native benchmark or hosted CI.

## 5. Structural payload model

All five arms keep the finest received resolution within an epoch and derive coarser queries locally. Full-tile replacement sends m^2 pairs at each new maximum. Progressive tile transfer is a stronger baseline: given each parent tile total, send any three of its four children and recover the fourth, so the total telescopes to the finest m^2. Rank replacement sends r(m) pairs at each new maximum. Progressive rank sends the initial r(m0), followed by rank differences; eager finest rank sends r(N) once per epoch with any request. All use matched 16-byte pairs of signed 64-bit components for the ledger, even if a tighter bound or integer encoding might fit fewer bytes. No headers, metadata, planning, encoding work, memory costs or latency in this model. It is a simulated deterministic ledger separate from the coefficient-fixture arithmetic audit, not a live RPC measurement.

Eight epochs for each stream at N=64:

| Stream | Full tile replacement pairs | Progressive tile pairs | Rank replacement pairs | Progressive rank pairs | Eager finest rank pairs |
|---|---:|---:|---:|---:|---:|
| Ascending | 43680 | 32768 | 3840 | 2016 | 2016 |
| Jumps/revisit | 33312 | 32768 | 2272 | 2016 | 2016 |
| Short lived | 152 | 140 | 100 | 88 | 2016 |
| Mixed | 12436 | 12392 | 852 | 816 | 2016 |

For ascending to m=64, progressive rank uses 252 vs 480 rank-replacement pairs per epoch (47.5% less) and 252 vs 4096 progressive tile pairs (93.84765625% less), corresponding to 4032 vs 7680 and 65536 payload bytes. Eager finest ties progressive when every epoch reaches the finest resolution, but wastes payload when stopping early. Producer may need to compute new fine arrays or preserve geometry plans; no computation-saving guarantee follows. The simple audit encoder enumerates square profiles repeatedly. An optimized direct encoder can construct triangular/axis profiles in O(k) and evaluate the 4m shifted sparse rows in O(mk)=O(N) arithmetic terms per requested scale, then normalize in O(m). This is a proposed implementation bound, not a measured native result. Query service may expand m^2 tile values or use other exact methods; that expansion and memory are uncharged in the ledger.

## Reproduction

From the tg09 directory:
    python3 tg09.py > /tmp/tg09-replay.json
    cmp receipt.json /tmp/tg09-replay.json

Source SHA-256 87993f831d396c4cf4fbdaf6ec41e913146c774512c2b117de8d3508fca282e4; receipt SHA-256 13b45ba933eaf548809c7a90c4ae7118cfbcf44636756e47e6ece3e2e6fb3828. Remote Git blobs source 23ccf96b088e256ffee352afa7a038bb1d5ad974 and receipt b11ade4b3a0541b13499e807743939c425533be6 match local. Source and protocol frozen before both audit executions.

## TG-10 proposed

Implement a native progressive message format with grid size, level, epoch and operator identity, explicit refinement requests and exact parity/range/consistency checks. Freeze an on-demand versus eager roster with frequent early stops, skipped levels, invalidation, aligned/shifted requests, and matched independent rank replacement and progressive full-tile controls. Charge producer computation, geometry discovery, receiver expansion/service, actual frames and acknowledgments, and total memory; measure unpaced TCP plus explicitly paced forward controls. Separately construct an efficient integer encoder for all shifted windows or a declared finite offset set. The rank formula identifies a possible admission boundary; a generalized shifted-interface runtime advantage has not been established. No QPU run warranted by this audit.
