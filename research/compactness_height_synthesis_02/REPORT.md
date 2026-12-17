# CHS-02: Automatic Vanishing-Ideal & Secant-Invariant Discovery

**Status:** Passed (`CHS02_AUDIT_PASS`, `CHS02_FORMAL_CORE_PASS`, `CHS02_MANIFEST_PASS`).
**Base:** `research/compactness-height-synthesis-01` (`f689c9d619f413b693bcff44e6982a8058407a3c`). CPU-only; exact arbitrary-precision `BigInt` rational/CRT linear algebra (zero floating-point arithmetic) and pure Lean 4.34.1 (no Mathlib, no GPU/QPU).

CHS-01 synthesized certified `(exceptional locus Z, height bound B)` pairs from a fixed invariant vocabulary (`const`, `pair_subsum`, `wronskian`, `cayley_hyperdet`). **CHS-02 removes the hardcoded locus menu**: given only finite collections of escaping counterexample witnesses $W \subset \mathbb{Q}^N$, the exact Vandermonde / Macaulay nullspace engine ([discover.js](discover.js)) automatically escalates polynomial degree, eliminates undersampled false loci via active counterexample refinement, and blindly rediscovers exact symbolic defining equations $Z = V(g)$ across four algebraic secant/discriminant varieties and function-field Vojta linear-dependence loci.

---

## 1. Formal Core in Lean 4.34.1 (46 Theorems)

[IdealDiscovery.lean](IdealDiscovery.lean) compiles cleanly under official Lean **4.34.1** (`5045d0056413266e57c625dcd7c365b10e377c52`, SHA-256 `a87c8a02e796463a9da8bfc1d63b84c619d7f9a6272f2fb36bc8b12236c30782`) with **46 theorems**, zero `sorry`/`admit`, and only standard axioms (`propext`, `Classical.choice`, `Quot.sound`), audited deterministically by [formal-audit.py](formal-audit.py) ([formal-receipt.json](formal-receipt.json), [formal-axioms.txt](formal-axioms.txt)).

| Group | Count | Principal Theorems (`CHS02.*`) |
|---|---:|---|
| Macaulay kernel soundness, CEGIS refinement & $p$-adic modular rank | 11 | `kernel_sound_on_witnesses`, `kernel_proper_of_ambient_witness`, `kernel_monotone_witness_add`, `false_locus_eliminated_by_counterexample`, `discovered_product_join_proper`, `mod_full_rank_implies_int_kernel_zero` (+ 5 subspace/dot-product lemmas) |
| Binary cubic discriminant $\Delta$, Waring rank & Cayley bridge | 11 | `binary_cubic_waring2_disc`, `binary_cubic_waring2_disc_nonpos`, `binary_cubic_tangent_disc_zero`, `binary_cubic_x2y_not_waring2_scaled`, `binary_cubic_pos_disc_not_waring2_scaled`, `binary_cubic_border_waring2_family`, `symmetric_hyperdet_eq_binary_cubic_disc` (+ 4 auxiliary lemmas) |
| Strassen $3 \times 3 \times 3$ secant commutator & rank-4 witness | 20 | `strassen_rank3_commutator_zero`, `strassen_comm_homog4`, `strassen_rank4_witness_is_rank4`, `strassen_rank4_witness_comm_nonzero`, `strassen_rank4_witness_not_rank3_scaled`, `strassen_rank4_witness_full_flattening_ranks` (+ 14 exact `Mat3` adjugate/diagonal lemmas) |
| Vojta linear-dependence Wronskian & Aronhold Hesse pencil | 4 | `linear_dep_forces_wronskian3_zero`, `pair_subsum_forces_wronskian3_zero`, `aronhold_hesse_pencil_formula`, `aronhold_fermat_zero_and_hesse_proper` |

### Key Mathematical Results Mechanized

1. **Exact Kernel Interpolation & Modular Full-Rank Soundness:** `kernel_proper_of_ambient_witness` and `false_locus_eliminated_by_counterexample` formalize vanishing-ideal soundness, properness certification, and active elimination of undersampled false loci. Via strong $p$-adic descent on `maxAbs`, `mod_full_rank_implies_int_kernel_zero` proves that if $M \cdot v \equiv 0 \pmod p \implies v \equiv 0 \pmod p$ for any $p \ge 2$, then $\ker_{\mathbb{Z}}(M) = \{0\}$ (formally certifying every degree-too-low 0-kernel certificate in [discover.js](discover.js)).
2. **Binary Cubic Discriminant & Exact Waring Rank-3 Obstructions:** `binary_cubic_waring2_disc` proves for every Waring rank-2 binary cubic $f = k_1(u_1 x + v_1 y)^3 + k_2(u_2 x + v_2 y)^3$:
   $$\Delta(f) = -27\,k_1^2 k_2^2 (u_1 v_2 - v_1 u_2)^6 \le 0.$$
   Combined with the catalecticant minor $b^2 - 3ac$, `binary_cubic_x2y_not_waring2_scaled` proves that no nonzero scaling of the tangent form $x^2 y \in V(\Delta)$ has Waring rank $\le 2$ over $\mathbb{Z}$ or $\mathbb{Q}$, while `binary_cubic_pos_disc_not_waring2_scaled` proves $x^3 - xy^2$ ($\Delta = 4 > 0$) has no Waring rank-2 decomposition over $\mathbb{Z}, \mathbb{Q}, \mathbb{R}$. `symmetric_hyperdet_eq_binary_cubic_disc` proves the exact bridge to CHS-01:
   $$27 \cdot \operatorname{Det}(T_{\mathrm{sym}}(t_0, t_1, t_2, t_3)) = -\Delta(t_0, 3t_1, 3t_2, t_3).$$
3. **Universal Strassen $3 \times 3 \times 3$ Secant Commutator Obstruction:** Without assuming $\det(A_0) \ne 0$, `strassen_rank3_commutator_zero` proves via exact $3 \times 3$ adjugate identities (`mat3_adj_mul`, `mat3_mul_adj`, `mat3_adj_diag`) that EVERY rank-$\le 3$ tensor $T = (A_0, A_1, A_2)$ over $\mathbb{Z}$ satisfies the homogeneous degree-4 identity
   $$C(T) := A_1 \operatorname{adj}(A_0) A_2 - A_2 \operatorname{adj}(A_0) A_1 = 0.$$
   For the concrete rank-4 witness `strassenWitnessT4` (`strassen_rank4_witness_is_rank4`), `strassen_rank4_witness_full_flattening_ranks` proves all three $3 \times 9$ flattenings contain a $3 \times 3$ minor of determinant $1$ (full flattening rank 3), while `strassen_rank4_witness_not_rank3_scaled` proves $(C(T_4))_{0,2} = 1 \implies \operatorname{rank}_{\mathbb{Q}}(T_4) = 4$ exactly.
4. **Vojta Subsum-to-Wronskian & Aronhold Hesse Pencil:** `linear_dep_forces_wronskian3_zero` proves any discovered nontrivial constant-coefficient linear relation forces the $3 \times 3$ Wronskian to vanish; `aronhold_hesse_pencil_formula` proves Aronhold's 25-term degree-4 invariant evaluates on the Hesse pencil $x^3 + y^3 + z^3 + 6 m x y z$ to $1296(m^4 - m)$.

---

## 2. Executable Blind Vanishing-Ideal Discovery Results

All executable computations in [discover.js](discover.js), [engine.js](engine.js), and [audit.js](audit.js) run in pure `BigInt` arithmetic (direct exact rational RREF over $\mathbb{Q}$ and certified multi-prime CRT nullspace + Wang rational reconstruction + exact $\mathbb{Z}$-verification $M \cdot v = 0$; [receipt.json](receipt.json)).

### 2.1 Blind Secant & Discriminant Hypersurface / Ideal Rediscovery

| Benchmark | Ambient Space | Degree Escalation (`d: rank/cols -> kerDim`) | Discovered Ideal | Symbolic Match | Held-Out Check | Properness Witness |
|---|---|---|---|---|---|---|
| **Test 1: Cayley $2\times 2\times 2$ $\operatorname{Det}$** | $\mathbb{Q}^8$ | `1: 8/8->0`, `2: 36/36->0`, `3: 120/120->0`, **`4: 329/330->1`** | Unique deg-4 hypersurface (12 nonzero monomials, $\ell^1$ weight 24) | **330/330 exact** | **100/100** zero | GHZ $\operatorname{Det}=+1$, neg-det $-4$, $\mathbb{Q}$-rank-3 $+5$ |
| **Test 2A: Binary Cubic $\Delta$** | $\mathbb{Q}^4$ | `1: 4/4->0`, `2: 10/10->0`, `3: 20/20->0`, **`4: 34/35->1`** (direct $\mathbb{Q}$-RREF) | Unique deg-4 hypersurface (5 nonzero monomials) | **35/35 exact** | **60/60** zero | $x^3+y^3$ ($\Delta=-27$), $x^3-xy^2$ ($\Delta=+4$) |
| **Test 2B: Strassen $3\times 3\times 3$ Chart** | $\mathbb{Q}^{18}$ ($A_0$-chart) | `1: 18/18->0`, **`2: 163/171->8`** | Exact 8-dim quadratic commutator ideal $[B_1, B_2] = 0$ | **Exact $\mathbb{Q}$-span match** | 50/50 rank-3 ($C=0$, incl. 10 singular $A_0$) | Rank-4 $T_4$ ($C_{0,2}=1$, all 3 flattenings rank 3) |
| **Test 2C: Aronhold $S$ (Ternary Cubics)** | $\mathbb{Q}^{10}$ | `1: 10/10->0`, `2: 55/55->0`, `3: 220/220->0`, **`4: 714/715->1`** | Unique deg-4 hypersurface $\sigma_3(v_3(\mathbb{P}^2))$ (25 nonzero monomials) | **715/715 exact** | **50/50** zero | Hesse $m=2$: $S = 18{,}144 = 1296(2^4 - 2)$ |

Additional exact verifications in Test 2:
- **Symmetric $2\times 2\times 2$ Cayley bridge:** **25/25** random symmetric tensors satisfy $27 \operatorname{Det}(T_{\mathrm{sym}}) = -\Delta(t_0, 3t_1, 3t_2, t_3)$ identically, and **10/10** border-Waring-rank-2 points $(Mx+y)^3 - (Mx)^3$ ($M = 1 \dots 512$) verify $\Delta = -27 M^6$.
- **Strassen degree-9 hypersurface $F_9(T) = \det(C(T)) / \det(A_0)$:** vanishes on **25/25** rank-4 $3 \times 3 \times 3$ tensors (24/25 with $C(T) \ne 0$ certifying rank 4), is nonzero on **10/10** rank-5 tensors with **10/10** exact integer divisibility $\det(A_0) \mid \det(C(T))$ (e.g., $T_5$: $\det(A_0)=2$, $\det(C)=-16$, $F_9=-8$).
- **Aronhold Hesse pencil:** exact match $S(x^3+y^3+z^3+6mxyz) = 1296(m^4 - m)$ across all 6 tested fibers $m \in \{-2,-1,0,1,2,3\}$ ($0$ at $m=0, 1$; nonzero at $m=-2,-1,2,3$ certifying Waring rank $\ge 4$).

### 2.2 Test 3: Blind Linear-Dependence / Subsum Ideal Discovery in Function-Field Vojta

Without hardcoding `pair_subsum` or `proper_subsum`, direct pure-BigInt rational RREF on polynomial evaluation matrices $E(F)$ at $t = 0, \dots, \max \deg + 1$ automatically extracts minimal-support proper linear relations (modulo the ambient sum $\sum f_i = 0$), verifies each relation symbolically in $\mathbb{Q}[t]$ and for properness on a generic non-degenerate tuple, joins $Z \leftarrow Z \cup V(g)$, and certifies convergence to the exact Brownawell–Masser bound $d_k + \binom{r}{2} \le \sum N^{(r-1)}(f_i)$:

| Rank $r$ | Sharp Offset | Escaping Witnesses Fed | Blindly Discovered Proper Relations | All $W \equiv 0$ | Non-Degenerate Suite |
|---:|---:|---:|---|---|---|
| **3** | `-3` | 3 distinct pair-partition escapes ($\deg 14$) | `f0 + f1 = 0`, `f2 + f3 = 0`, `f0 + f2 = 0`, `f1 + f3 = 0`, `f1 + f2 = 0`, `f0 + f3 = 0` (6) | Yes (`3/3`) | **15/15** pass |
| **4** | `-6` | pair escape, 3-term subsum escape, weighted 3-term escape ($\deg 16\text{–}20$) | `f0 + f1 = 0`, `f3 + f4 = 0`, `2*f0 - f1 = 0`, `3*f0 + f2 = 0` (4, incl. non-subsum weighted relations) | Yes (`3/3`) | **15/15** pass |

### 2.3 Adversarial & Negative Controls (10/10 Rejected / Verified Honestly)

1. **Undersampling false-locus rejection (3 controls):**
   - *Cayley $d = 2$ (20 witnesses $< 36$ monomials):* initial exact integer kernel has **16 spurious quadratic false loci**; all 16 are falsified by escaping witnesses in 1 round, collapsing `kernelDim: 16 -> 0` (certified rank `36/36`).
   - *Cayley $d = 4$ (240 witnesses $< 330$ monomials):* initial spurious `kernelDim = 90` actively collapses `90 -> 60 -> 30 -> 1` across 4 CEGIS rounds (`240 -> 330` witnesses), stabilizing on exact Cayley $\operatorname{Det}$ with `0/100` held-out violations.
   - *Binary Cubic $d = 4$ (15 witnesses $< 35$ monomials):* initial exact direct-RREF spurious `kernelDim = 21` collapses `21 -> 13 -> 6 -> 1` (`15 -> 39` witnesses), stabilizing on exact $\Delta$ with `0/60` held-out violations.
2. **Degree-too-low certified 0-kernel controls (4 controls):** Certified `kernelDim = 0` at $d \in \{1, 2, 3\}$ for Cayley ($\mathbb{Q}^8$), Binary Cubic ($\mathbb{Q}^4$), and Aronhold $S$ ($\mathbb{Q}^{10}$), and at $d = 1$ for Strassen ($\mathbb{Q}^{18}$).
3. **Non-algebraic / transcendental locus negative control (1 control):** Affine sequence $(n, 2^n)$ for $n = 0 \dots 34$ in $\mathbb{Q}^2$ yields certified `kernelDim = 0` at EVERY degree $d = 1 \dots 6$ (full rank `3, 6, 10, 15, 21, 28`), honestly reporting no algebraic hypersurface rather than hallucinating a locus.
4. **Reducible ambient variety $X = V(xy)$ join failure (1 control):** Blind degree-1 discovery recovers `x` on branch 1 and `y` on branch 2 (each proper on $X$), yet their product join `x*y` vanishes identically on all ambient points of $X$ and is rejected as improper.
5. **Characteristic-$p$ Frobenius escape (1 control):** $(t^{p^k}, 1, -(t+1)^{p^k})$ over $\mathbb{F}_p[t]$ ($p \in \{2,3,5,7\}, k \in \{1,2\}$) annihilates the Wronskian despite escaping degree $p^k$.

---

## 3. Scope Boundaries & Limitations

- **Formal vs executable boundary (explicit in [formal-receipt.json](formal-receipt.json)):** `IdealDiscovery.lean` formally proves kernel interpolation soundness, active counterexample falsification, $p$-adic modular full-rank descent, binary cubic Waring rank obstructions and the Cayley symmetric bridge, universal Strassen $3 \times 3 \times 3$ rank-3 commutator vanishing and exact rank-4 certification with full flattening ranks, Vojta linear-dependence Wronskian vanishing, and Aronhold's Hesse-pencil formula over `Int`. It does **not** formally verify `discover.js` or `engine.js`, nor does it formalize Hilbert's Nullstellensatz in full generality.
- **High-dimensional Macaulay scaling:** Dense degree-$d$ monomial bases grow as $\binom{N+d-1}{d}$. Test 2B handles $3 \times 3 \times 3$ tensors (27 variables) by discovering the exact 8-dimensional quadratic commutator ideal on the $GL_3^2$-normalized 18-variable chart ($\binom{19}{2}=171$ monomials) before lifting homogeneously to degree-4 $C(T)$ on all 27 variables; scaling blind dense interpolation beyond $\sim 10^3$ monomials requires symmetry/weight-space decomposition (representation-theoretic isotypic blocks) or sparse/block-Wiedemann nullspace solvers.

---

## 4. Exact Reproduction Commands

From `research/compactness_height_synthesis_02` (Node 22+, Python 3.10+, Lean 4.34.1):

```sh
python3 manifest.py
node audit.js > /tmp/chs02-receipt.json && diff -u receipt.json /tmp/chs02-receipt.json
python3 formal-audit.py > /tmp/chs02-formal.json && diff -u formal-receipt.json /tmp/chs02-formal.json
```
