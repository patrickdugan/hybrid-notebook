# CHS-03: Blind Discovery of 4-Qubit ($2\times 2\times 2\times 2$) Entanglement Invariants & Noise-Tolerance Limits of Exact Vanishing-Ideal Synthesis

**Status:** Passed (`CHS03_AUDIT_PASS`, `CHS03_FORMAL_CORE_PASS`, `CHS03_MANIFEST_PASS`).
**Base:** `research/compactness-height-synthesis-02` (`a26bb4ebbbac28935227db658de78e9ff3d90b61`). CPU-only (zero GPU/QPU); reuses CHS-02's pure-`BigInt` multi-prime CRT + exact `M·v = 0` nullspace engine, adds condition-preserving Householder QR / SVD + empirical CP rank-2 optimization benchmarks, and mechanizes the 4-qubit formal core in pure Lean 4.34.1 (no Mathlib).

CHS-02 demonstrated exact blind vanishing-ideal synthesis on clean algebraic witness streams up to $\mathbb{Q}^{10}$ (715 monomials) and chart-normalized $\mathbb{Q}^{18}$ (171 monomials). **CHS-03 pushes blind algebraic synthesis along two complementary frontiers**:
1. **16-variable 4-qubit ($2\times 2\times 2\times 2$) entanglement & secant invariants** ([four_qubit.js](four_qubit.js)) — blind discovery of Luque–Thibon's degree-2 invariant $H(T)$ across all 136 quadratic monomials, the defective secant-3 obstruction space $\operatorname{span}\{L, M\}$ and complete 3-dimensional quartic $SL_2^{\otimes 4}$ invariant ring $\operatorname{span}\{H^2, L, M\}$ inside the exact 60-monomial torus weight-0 slice of $\binom{19}{4} = 3{,}876$ quartics, exact syzygy $L - M + N = 0$, and an explicit rank-4 lower-bound witness $T_4$.
2. **Real numerical & CP-optimization noise-tolerance limits** ([noisy_discovery.js](noisy_discovery.js)) — an honest head-to-head stress test of three recovery regimes across controlled noise $\epsilon \in \{0, 10^{-12}, 10^{-8}, 10^{-5}, 10^{-3}, 10^{-2}\}$, irrational unit-sphere witnesses, and **actual floating-point CP rank-2 optimization trajectories** (ALS and Levenberg–Marquardt stagnating near $V(\Delta)$ and $V(\operatorname{Det})$), quantifying the sharp operational boundary between numerical SVD discovery and exact algebraic certification.

---

## 1. Formal Core in Lean 4.34.1 (55 Theorems)

[FourQubitInvariants.lean](FourQubitInvariants.lean) compiles cleanly under official Lean **4.34.1** (`5045d0056413266e57c625dcd7c365b10e377c52`, SHA-256 `c05cc1ec48d58f749f09d0418a41f6059c4040c5c32c051963848c873aeb48a9`) with **55 theorems**, zero `sorry`/`admit`, and only standard axioms (`Classical.choice`, `Quot.sound`, `propext`), audited deterministically by [formal-audit.py](formal-audit.py) ([formal-receipt.json](formal-receipt.json), [formal-axioms.txt](formal-axioms.txt)).

| Group | Count | Principal Theorems (`CHS03.*`) |
|---|---:|---|
| Luque–Thibon $H_4$: $GL_2^{\otimes 4}$ / $SL_2^{\otimes 4}$ invariance & rank-1/biseparable/$W_4$ vanishing | 24 | `h4_scale`, `h4_gl2_mode1..4`, `h4_gl2_local4`, `h4_sl2_mode1..4`, `h4_sl2_local4`, `h4_rank1_zero`, `h4_bisep_mode1..4_zero`, `h4_w4_zero`, `h4_gl2_orbit_w4_zero`, `h4_ghz4_one`, `ghz4_not_rank1_scaled`, `ghz4_not_bisep_mode1_scaled`, `ghz4_not_in_w4_gl2_orbit`, `h4_rank2_det_product`, `h4_bisep12_34_formula` |
| Exact $4\times 4$ determinant multilinearity & 3-generator span vanishing | 16 | `det4_row0..3_add`, `det4_row0..3_scale`, `det4_same_rows_01..23`, `det4_pick3_zero`, `det4_span3_zero` |
| Quartic flattening invariants $L_4, M_4, N_4$, syzygy, universal secant-3 vanishing & rank-4 bounds | 13 | `l4_scale`, `m4_scale`, `n4_scale`, `l4_m4_n4_syzygy`, `l4_rank3_zero`, `m4_rank3_zero`, `n4_rank3_zero`, `witnessT4_is_rank4`, `witnessT4_invariants`, `w4_and_ghz4_quartics_zero`, `bell_products_invariants`, `witnessT4_not_rank3_scaled`, `bell12_34_not_rank3_scaled` |
| Farey denominator separation & unique bounded-denominator snap soundness | 2 | `farey_distinct_gap`, `farey_unique_snap_within_half_gap` |

### Key Mathematical Results Mechanized

1. **$GL_2^{\otimes 4}$ / $SL_2^{\otimes 4}$ Invariance & Exact Rank-2 Factorization of $H_4$:** `h4_gl2_local4` proves for every $g_1, g_2, g_3, g_4 \in M_2(\mathbb{Z})$ and $T \in \mathbb{Z}^{16}$,
   $$H_4((g_1\otimes g_2\otimes g_3\otimes g_4)\cdot T) = \det(g_1)\det(g_2)\det(g_3)\det(g_4)\, H_4(T).$$
   Using `h4_gl2_local4` together with `h4_ghz4_one` ($H_4(GHZ_4) = 1$), `h4_rank2_det_product` proves in three steps without polynomial blowup that every rank-2 4-qubit tensor satisfies
   $$H_4(T_1 + T_2) = \det(u_1, u_2)\det(v_1, v_2)\det(w_1, w_2)\det(z_1, z_2).$$
   Meanwhile $H_4$ vanishes identically on all rank-1 tensors (`h4_rank1_zero`), all four 1-vs-3 biseparable splits (`h4_bisep_mode1..4_zero`), and every $GL_2^{\otimes 4}$-orbit of $W_4$ (`h4_gl2_orbit_w4_zero`), while `h4_bisep12_34_formula` proves $H_4(A_{(12)}\otimes B_{(34)}) = 2\det(A)\det(B)$. Hence no nonzero scaling of $GHZ_4$ is rank-1, 1-vs-3 biseparable, or $GL_2^{\otimes 4}$-equivalent to $W_4$.
2. **Universal Secant-3 Obstruction & Exact Syzygy $L_4 - M_4 + N_4 = 0$:** Via exact $4\times 4$ row-multilinearity and pigeonhole duplication on $3^4$ generator tuples (`det4_pick3_zero`, `det4_span3_zero`), `l4_rank3_zero`, `m4_rank3_zero`, and `n4_rank3_zero` prove universally over $\mathbb{Z}$ (hence $\mathbb{Q}$) that EVERY rank-$\le 3$ 4-qubit tensor annihilates all three $4\times 4$ flattening determinants:
   $$L_4(T) = \det(T_{(12)(34)}) = 0, \qquad M_4(T) = \det(T_{(13)(24)}) = 0, \qquad N_4(T) = \det(T_{(14)(23)}) = 0,$$
   with `l4_m4_n4_syzygy` proving $L_4(T) - M_4(T) + N_4(T) = 0$ identically for all $T \in \mathbb{Z}^{16}$.
3. **Strict Rank-4 Lower Bounds:** For the explicit 4-term $\{0, 1, -1\}$ rank-4 witness `witnessT4` (`witnessT4_is_rank4`), `witnessT4_invariants` verifies $(H_4, L_4, M_4, N_4) = (-1, -1, 1, 2)$ (all three flattenings simultaneously invertible), and `witnessT4_not_rank3_scaled` proves $\operatorname{rank}_{\mathbb{Q}}(T_4) = 4$ strictly; `bell12_34_not_rank3_scaled` similarly certifies $\operatorname{rank}_{\mathbb{Q}}(\mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}) = 4$ via $M_4 = 1 \ne 0$ even though $L_4 = 0$.
4. **Farey Snap Separation:** `farey_distinct_gap` and `farey_unique_snap_within_half_gap` formalize that whenever a perturbed rational observation lies strictly within the Farey half-gap $1/(2 q_1 Q)$ of $p_1/q_1$, no distinct rational $p_2/q_2$ with $1 \le q_2 \le Q$ can be closer — directly explaining Regime 2's sharp noise cutoff in Experiment 2.

---

## 2. Experiment 1: Blind Discovery of 4-Qubit ($2\times 2\times 2\times 2$) Entanglement & Secant Invariants

Executed deterministically by [four_qubit.js](four_qubit.js) and verified in [audit.js](audit.js) ([receipt.json](receipt.json), full suite runtime ~8.9 s).

### 2.1 Blind Discovery Summary

| Target Variety / Space | Ambient Space | Degree Escalation (`d: rank/cols -> kerDim`) | Discovered Ideal | Symbolic Match | Held-Out & Properness Checks |
|---|---|---|---|---|---|
| **1A: Luque–Thibon $H(T)$** ($GL_2^{\otimes 4}\cdot W_4$ + rank-1) | $\mathbb{Q}^{16}$ (full, zero priors) | `1: 16/16->0`, **`2: 135/136->1`** | Unique deg-2 hypersurface (8 nonzero terms, $\ell^1$ weight 8) | **136/136 exact** | `100/100` $W_4$, `100/100` 1-vs-3 bisep, `50/50` rank-1 zero; $H(GHZ_4)=1$, $H(\mathrm{Bell}^2)=2$, $H(T_4)=-1$ |
| **1A': 1-vs-3 Biseparable Union** ($1|234 \cup \dots \cup 4|123$) | $\mathbb{Q}^{16}$ (full deg-2) | Single split $1|234$: `108/136->28`; **4-split union: `135/136->1`** | Unique deg-2 hypersurface $\langle H(T) \rangle$ | **136/136 exact** | Confirms $SL_2^{\otimes 4}$ irrep decomposition $136 = 81 + 6\cdot 9 + 1$ ($3\cdot 9 + 1 = 28$ per split) |
| **1B: Secant-3 $\sigma_3((\mathbb{P}^1)^4)$** (rank-$\le 3$ tensors) | $\mathbb{Q}^{16}$ $\to$ torus weight-0 ($60$ of $3{,}876$ deg-4) | `1: 16/16->0`, `2: 136/136->0`, `3 (w0): 0/0`, `3 (full): 816/816->0` (mod 32749), **`4 (w0): 58/60->2`** | Exact 2-dim quartic flattening-det space $\operatorname{span}\{L, M\}$ (24 terms each) | **Exact $\mathbb{Q}$-span match** | `100/100` rank-3 zero; exact syzygy $L - M + N = 0$ on all 60 monomials & `50/50` generic $T$ |
| **1B': Quartic Invariant Ring** $\mathbb{Q}[T]_4^{SL_2^{\otimes 4}}$ | Torus weight-0 deg-4 (60 mons) | Group-diff $f(g\cdot T)-f(T)=0$: **`57/60->3`**; intersect $f(GHZ_4)=0$: **`2`** | Exact 3-dim ring $\operatorname{span}\{H^2, L, M\}$ splitting into $\operatorname{span}\{H^2\} \oplus \operatorname{span}\{L, M\}$ | **Exact $\mathbb{Q}$-span match** | $H^2$ (36 terms) evaluates to $1$ on $GHZ_4$; $L, M$ (24 terms each) vanish on $GHZ_4$ |

Additional exact checks in Experiment 1:
- **Exact recovered Luque–Thibon $H(T)$:** $a_{0000}a_{1111} - a_{0001}a_{1110} - a_{0010}a_{1101} + a_{0011}a_{1100} - a_{0100}a_{1011} + a_{0101}a_{1010} + a_{0110}a_{1001} - a_{0111}a_{1000}$.
- **Active CEGIS undersampling refinement:**
  - *Full $d=2$ ($H$, 136 mons):* `90 -> 110 -> 130 -> 150` witnesses collapses spurious `kernelDim: 46 -> 26 -> 6 -> 1`, stabilizing on exact $H(T)$ with `0/100` held-out violations.
  - *Weight-0 $d=4$ ($\sigma_3$, 60 mons):* `35 -> 50 -> 65` witnesses collapses spurious `kernelDim: 26 -> 11 -> 2`, stabilizing on exact $\operatorname{span}\{L, M\}$ with `0/60` held-out violations.
- **Canonical state & explicit rank-4 witness fingerprints** (all satisfy $L - M + N = 0$):
  - $W_4$: $(H, L, M, N) = (0, 0, 0, 0)$
  - $GHZ_4$: $(1, 0, 0, 0)$ (rank 2; separated from $W_4$/biseparable by $H$, lies in $\sigma_3$)
  - $\mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}$: $(2, 0, 1, 1)$; $\mathrm{Bell}_{13}\otimes \mathrm{Bell}_{24}$: $(2, 1, 0, -1)$; $\mathrm{Bell}_{14}\otimes \mathrm{Bell}_{23}$: $(2, -1, -1, 0)$
  - Explicit 4-term $\{0,1,-1\}$ rank-4 witness $T_4$: **`(-1, -1, 1, 2)`** (all three $4\times 4$ flattenings simultaneously invertible, certifying $\operatorname{rank}_{\mathbb{Q}}(T_4) = 4$!).
- **Secant-2 separation:** rank-$\le 2$ tensors have full rank `136/136 -> kerDim = 0` at degree 2, vanish on all $3\times 3$ flattening minors (`50/50`), and are separated from rank-3 by an explicit rank-3 witness that breaks $3\times 3$ minors while satisfying $L = M = N = 0$.

---

## 3. Experiment 2: Noisy Discovery & Empirical CP-Optimization Stagnation Stress Test

Executed deterministically by [noisy_discovery.js](noisy_discovery.js). All three recovery regimes are tested head-to-head:
1. **Regime 1 (Exact BigInt Macaulay kernel, CHS-02)** on raw quantized floating-point witnesses.
2. **Regime 2 (Continued-fraction coordinate snap $Q_{\max} = 200$ + Exact BigInt kernel)** — worst-case Farey half-gap $1/(2 Q_{\max}^2) = 1.25\times 10^{-5}$ (and $1/(2 \cdot 8 \cdot 200) = 3.125\times 10^{-4}$ for denominator-8 targets).
3. **Regime 3 (Condition-preserving Householder QR + SVD smallest right-singular vector + CF coefficient snap $Q_{\text{coeff}} = 50$ + CHS-02 exact BigInt algebraic post-certification)** — never forms $M^T M$, preserving full $10^{-16}$ singular-value accuracy and rejecting every uncertified high-noise candidate (**0 false positives across all runs**).

### 3.1 Controlled Noise-Breakdown Curve ($\epsilon \in \{0, 10^{-12}, 10^{-8}, 10^{-5}, 10^{-3}, 10^{-2}\}$)

#### Binary Cubic Discriminant $\Delta$ ($\mathbb{R}^4$, 35 monomials, 80 witnesses, 10 trials/$\epsilon$, coeff height ratio $27:1$)

| Noise $\epsilon$ | Regime 1 (Exact BigInt) | Regime 2 (Coord CF $Q=200$) | Regime 3 Mean $\sigma_{\min}$ | Regime 3 Mean $\sigma_{-2}$ | Singular Gap $\sigma_{\min}/\sigma_{-2}$ | Regime 3 Certified Recovery | False Positives |
|---:|---:|---:|---:|---:|---:|---:|---:|
| `0` | **10/10** | **10/10** | `3.43e-17` | `2.59e-3` | `1.33e-14` | **10/10** | 0 |
| `1e-12` | `0/10` (`ker=0`) | **10/10** | `1.29e-12` | `2.59e-3` | `4.98e-10` | **10/10** | 0 |
| `1e-8` | `0/10` (`ker=0`) | **10/10** | `1.19e-8` | `2.59e-3` | `4.60e-6` | **10/10** | 0 |
| `1e-5` | `0/10` (`ker=0`) | **10/10** | `9.94e-6` | `2.59e-3` | `3.85e-3` | **10/10** | 0 |
| `1e-3` | `0/10` (`ker=0`) | `0/10` (`ker=0`) | `1.38e-3` | `3.08e-3` | `0.453` | `0/10` | 0 |
| `1e-2` | `0/10` (`ker=0`) | `0/10` (`ker=0`) | `7.45e-3` | `1.14e-2` | `0.652` | `0/10` | 0 |
| **Irrational $S^3$ ($\epsilon=0$)** | `0/1` (`ker=0`) | `0/1` (`ker=0`) | `3.86e-17` | `2.59e-3` | `1.49e-14` | **1/1** | 0 |

#### Cayley $2\times 2\times 2$ Hyperdeterminant $\operatorname{Det}$ ($\mathbb{R}^8$, 330 monomials, 360 witnesses, 3 trials/$\epsilon$, coeff height ratio $4:1$)

| Noise $\epsilon$ | Regime 1 (Exact BigInt) | Regime 2 (Coord CF $Q=200$) | Regime 3 Mean $\sigma_{\min}$ | Regime 3 Mean $\sigma_{-2}$ | Singular Gap $\sigma_{\min}/\sigma_{-2}$ | Regime 3 Certified Recovery | False Positives |
|---:|---:|---:|---:|---:|---:|---:|---:|
| `0` | **3/3** | **3/3** | `5.56e-17` | `1.63e-3` | `3.40e-14` | **3/3** | 0 |
| `1e-12` | `0/3` (`ker=0`) | **3/3** | `5.16e-14` | `1.63e-3` | `3.16e-11` | **3/3** | 0 |
| `1e-8` | `0/3` (`ker=0`) | **3/3** | `4.31e-10` | `1.63e-3` | `2.64e-7` | **3/3** | 0 |
| `1e-5` | `0/3` (`ker=0`) | **3/3** | `5.11e-7` | `1.63e-3` | `3.13e-4` | **3/3** | 0 |
| `1e-3` | `0/3` (`ker=0`) | `0/3` (`ker=0`) | `5.38e-5` | `1.64e-3` | `0.0327` | **1/3** (cliff!) | 0 |
| `1e-2` | `0/3` (`ker=0`) | `0/3` (`ker=0`) | `5.87e-4` | `1.75e-3` | `0.344` | `0/3` | 0 |
| **Irrational $S^7$ ($\epsilon=0$)** | `0/1` (`ker=0`) | `0/1` (`ker=0`) | `4.72e-17` | `1.63e-3` | `2.89e-14` | **1/1** | 0 |

**Key quantitative findings:**
- **Zero noise tolerance of raw exact nullspaces (Regime 1):** Any perturbation $\epsilon \ge 10^{-12}$ (or even IEEE-754 float normalization to $S^{N-1}$) immediately drives $\operatorname{rank}(M_d) = C$ and collapses $\ker(M_d)$ to $\{0\}$.
- **Dual fragility of coordinate snapping (Regime 2):** Succeeds below the Farey denominator gap ($\epsilon \le 10^{-5}$), shatters sharply at $\epsilon = 10^{-3}$, and fails **even at $\epsilon = 0$** on generic irrational unit-sphere witnesses because coordinates themselves need not be small rationals.
- **Wedin $\sin\Theta$ vs polynomial-height breakdown law (Regime 3):** Despite spanning nearly $10\times$ more monomials ($330$ vs $35$), Cayley $\operatorname{Det}$ tolerates higher noise (reaching the $\epsilon = 10^{-3}$ phase cliff at gap $0.0327$, `1/3` certified, `0` false positives) than Binary Cubic $\Delta$ (`0/10` at $\epsilon = 10^{-3}$, gap $0.453$), governed by both the singular gap ratio and the polynomial's coefficient dynamic range ($4:1$ for $\operatorname{Det}$ vs $27:1$ for $\Delta$, whose $1/27 \approx 0.037$ ratio is destroyed once singular-vector rotation exceeds $\sim 0.015$).

### 3.2 Real Empirical CP Rank-2 Optimization Stagnation Trajectories

Instead of synthetic noise, actual floating-point rank-2 optimizers are run toward generic real targets on $V(\Delta)$ ($70$ tangent binary cubics) and $V(\operatorname{Det})$ ($360$ $GL_2^3$-orbits of $W_3$), feeding the **actual stagnant optimizer output tensors** into all three regimes:

| Target & Optimizer | Iters | Median Rel. Residual | Median Factor-Norm Blowup | Regime 1 (Exact) | Regime 2 (Coord CF) | Regime 3 Singular Gap | Regime 3 Post-Certified Recovery |
|---|---:|---:|---:|---|---|---:|---|
| Binary Cubic — `Waring2_LM` | 8 | `1.52e-1` | `1.01x` | Fail (`ker=0`) | Fail (`ker=0`) | `0.738` | Fail (rejected) |
| Binary Cubic — `Waring2_LM` | 25 | `4.18e-3` | `5.25x` | Fail (`ker=0`) | Fail (`ker=0`) | `0.168` | Fail (rejected) |
| Binary Cubic — `Waring2_LM` | 80 | `7.40e-6` | **`46.8x`** | Fail (`ker=0`) | Fail (`ker=0`) | `2.85e-3` | **Exact $\Delta$ (35/35, certified)** |
| Binary Cubic — `Waring2_LM` | 220 | `6.67e-6` | **`49.8x`** | Fail (`ker=0`) | Fail (`ker=0`) | `4.24e-4` | **Exact $\Delta$ (35/35, certified)** |
| Cayley $2\times 2\times 2$ — `CP2_ALS` | 40 | `1.66e-2` | `1.23x` | Fail (`ker=0`) | Fail (`ker=0`) | `0.324` | Fail (ALS swamp) |
| Cayley $2\times 2\times 2$ — `CP2_ALS` | 300 | `5.63e-3` | `1.62x` | Fail (`ker=0`) | Fail (`ker=0`) | `0.110` | Fail (ALS swamp) |
| Cayley $2\times 2\times 2$ — `CP2_LM` | 20 | `6.99e-3` | `1.59x` | Fail (`ker=0`) | Fail (`ker=0`) | `0.099` | Fail (rejected) |
| Cayley $2\times 2\times 2$ — `CP2_LM` | 70 | `7.46e-4` | **`2.88x`** | Fail (`ker=0`) | Fail (`ker=0`) | `0.0140` | **Exact $\operatorname{Det}$ (330/330, certified)** |

This exposes the exact practical division of labor: raw first-order `CP2_ALS` remains trapped in the de Silva–Lim border-rank swamp (`5.63e-3` residual even after 300 iterations, gap `0.110`), outside even Regime 3's recovery window; second-order damped Gauss–Newton (`Waring2_LM` / `CP2_LM`) drives trajectories deep enough along the diverging factor-norm swamp (`46.8x` / `2.88x` blowup) to drop the singular gap below the coefficient-height threshold, enabling **Regime 3 to recover exact symbolic $\Delta$ (35/35) and $\operatorname{Det}$ (330/330) directly from floating-point iterates** while Regimes 1 and 2 fail completely (`kerDim = 0`) at every iteration budget.

---

## 4. Scope Boundaries & Limitations

- **Formal vs executable boundary (explicit in [formal-receipt.json](formal-receipt.json)):** `FourQubitInvariants.lean` formally proves the algebraic properties of $H_4, L_4, M_4, N_4$, universal rank-$\le 3$ vanishing, the exact syzygy $L_4 - M_4 + N_4 = 0$, strict rank-4 lower bounds, and exact Farey rational-snap separation over `Int`. It does **not** formally verify `four_qubit.js`, `noisy_discovery.js`, floating-point QR/SVD rounding error, or Wedin's $\sin\Theta$ perturbation theorem.
- **Weight-space restriction at degree 4 on $\mathbb{Q}^{16}$:** Full dense degree-4 Macaulay elimination on $\binom{19}{4} = 3{,}876$ monomials is $O(3876^3) \approx 5.8\times 10^{10}$ operations; Experiment 1B scans the full ambient space at degrees 1, 2, and 3 (`16`, `136`, and `816` monomials) and exploits the exact torus weight-0 decomposition (`60` monomials) at degree 4 to recover $\operatorname{span}\{L, M\}$ and $\operatorname{span}\{H^2, L, M\}$ in milliseconds.
- **Post-certification dependency in Regime 3:** Exact post-certification requires either clean symbolic verification orbits or a symbolic checker; without exact algebraic post-certification, noisy SVD candidates near the breakdown cliff cannot be trusted on their own.

---

## 5. Exact Reproduction Commands

From `research/compactness_height_synthesis_03` (Node 22+, Python 3.10+, Lean 4.34.1):

```sh
python3 manifest.py
node audit.js > /tmp/chs03-receipt.json && diff -u receipt.json /tmp/chs03-receipt.json
python3 formal-audit.py > /tmp/chs03-formal.json && diff -u formal-receipt.json /tmp/chs03-formal.json
```
