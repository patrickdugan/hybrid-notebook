# CHS-01: Compactness-Guided Height & Exceptional-Locus Synthesis

**Status:** Passed (`CHS01_AUDIT_PASS`, `CHS01_FORMAL_CORE_PASS`, `CHS01_MANIFEST_PASS`).
**Base:** `hybrid-notebook` `main` (`b9b49778be334b817085ff445ef5102b12f4e96e`). CPU-only; exact BigInt rational/polynomial arithmetic and pure Lean 4.34.1 (no Mathlib, no floating point, no GPU/QPU).

This campaign returns directly to the original compactness-guided bound synthesis mechanism (motivated by OpenAI's December 11, 2026 Vojta / Strong Bombieri–Lang proof-search lemma): synthesizing certified `(exceptional locus Z, height bound B)` pairs over **genuinely infinite algebraic domains** using directed finite joins `(Z₁ ∪ Z₂, max(B₁, B₂))`, uniform algebraic obstructions, and Lean-verified formal cores.

---

## 1. Formal Core in Lean 4.34.1 (42 Theorems)

[CompactnessHeight.lean](CompactnessHeight.lean) compiles cleanly under official Lean **4.34.1** (`5045d0056413266e57c625dcd7c365b10e377c52`, SHA-256 `93887e2d51fd00ea9a39942e984b47d8d59f65896c00f3e19605c74b5e96ace3`) with **42 theorems**, zero `sorry`/`admit`, and only standard axioms (`propext`, `Classical.choice`, `Quot.sound`), audited deterministically by [formal-audit.py](formal-audit.py) ([formal-receipt.json](formal-receipt.json), [formal-axioms.txt](formal-axioms.txt)).

| Group | Count | Principal Theorems (`CHS01.*`) |
|---|---:|---|
| Directed `(Z, B)` lattice & join properness | 4 | `join_common_witness`, `join_list_common_witness`, `domain_proper_join`, `reducible_variety_join_fails` |
| Compactness-to-termination metatheorem | 3 | `compactness_search_terminates`, `dovetailed_enumeration_halts`, `standard_truth_insufficient` |
| Function-field truncated Vojta / Wronskian | 16 | `brownawell_masser_truncated_vojta`, `mason_stothers_abc`, `brownawell_masser_radical_bound`, `wronskian_sum_zero_invariant`, `subsum_escape_unbounded`, `char_p_frobenius_deriv_zero` (+ 10 multiplicity/sum lemmas) |
| $2\times 2\times 2$ Cayley hyperdeterminant & tensor obstructions | 19 | `hyperdet_gl2_u`, `hyperdet_gl2_v`, `hyperdet_gl2_w`, `rank2_eq_orbit_ghz`, `rank1_hyperdet_zero`, `rank2_hyperdet_formula`, `rank2_hyperdet_nonneg`, `w_tensor_not_rank2_scaled`, `border_rank2_tangent_family`, `neg_det_not_rank2_scaled` (+ 9 symmetry/minor/base lemmas) |

### Key Mathematical Results Mechanized

1. **Abstract Compactness-to-Termination Metatheorem:** Given a sound and complete proof system (`Provable e ↔ ∀ M, ModelsT M → ∀ x, ¬ Fails M e x`), directed finite joins of candidates `(Z, B)`, model-theoretic compactness, and a uniform all-model obstruction (`¬ ∃ M, ModelsT M ∧ ∃ c, ∀ e, Fails M e c`), `compactness_search_terminates` and `dovetailed_enumeration_halts` prove that dovetailed `(candidate, proof)` enumeration terminates and returns a candidate valid in the intended model `M₀`. Conversely, `standard_truth_insufficient` proves that any nonstandard model witness defeating all standard candidates makes every standard candidate unprovable in `T`.
2. **Integral-Domain Join Properness vs Reducible Failure:** `domain_proper_join` proves `V(f₁) ∪ V(f₂) = V(f₁·f₂)` remains proper over any integral domain; `reducible_variety_join_fails` constructs the explicit negative control on `V(xy) ⊂ ℤ²` where `V(x)` and `V(y)` are each proper yet `V(x) ∪ V(y) = V(xy)` covers the entire ambient variety.
3. **General $r$-Term Function-Field Truncated Vojta (Brownawell–Masser):** For coprime $(f_0, \dots, f_r)$ summing to $0$ with nonzero $r \times r$ Wronskian $W$, `brownawell_masser_truncated_vojta` proves for **all degrees** $d_k \in \mathbb{N}$:
   \[
   d_k + \binom{r}{2} \;\le\; \sum_{i=0}^r N^{(r-1)}(f_i) \;\le\; (r - 1)\sum_{i=0}^r N^{(1)}(f_i),
   \]
   specializing at $r = 2$ to exact Mason–Stothers polynomial ABC (`mason_stothers_abc`: $d_k + 1 \le N^{(1)}(f_0 f_1 f_2)$).
4. **Cayley Hyperdeterminant & W-State Rank-2 Impossibility:** Via `GL₂ × GL₂ × GL₂` relative invariance (`hyperdet_gl2_u/v/w`), `rank2_hyperdet_formula` proves for every rank-2 tensor $T = u_1\otimes v_1\otimes w_1 + u_2\otimes v_2\otimes w_2$:
   \[
   \operatorname{Det}(T) = \det(u_1, u_2)^2 \cdot \det(v_1, v_2)^2 \cdot \det(w_1, w_2)^2 \ge 0.
   \]
   Combining this with the three $2 \times 4$ flattening minors yields `w_tensor_not_rank2_scaled` (no nonzero scaling of the W-state $T_W = e_{001} + e_{010} + e_{100}$ on $V(\operatorname{Det})$ has rank $\le 2$ over $\mathbb{Z}$ or $\mathbb{Q}$) and `neg_det_not_rank2_scaled` ($\operatorname{Det} < 0$ excludes rank 2 over $\mathbb{Z}, \mathbb{Q}, \mathbb{R}$), while `border_rank2_tangent_family` exhibits the explicit rank-2 curve $T_M = (M e_0 + e_1)^{\otimes 3} - (M e_0)^{\otimes 3}$ approaching $T_W \in V(\operatorname{Det})$ with $\operatorname{Det}(T_M / M^2) = 1/M^2 \to 0$ and diverging factor height.

---

## 2. Executable Infinite-Domain `(Z, B)` Synthesis Results

All computations in [engine.js](engine.js) and [audit.js](audit.js) use exact arbitrary-precision `BigInt` rational and polynomial arithmetic over $\mathbb{Q}[t]$ and $\mathbb{F}_p[t]$ ([receipt.json](receipt.json)).

### 2.1 Domain A: Function-Field Truncated Vojta ($r = 2, 3, 4, 5$)

Comparing blind dovetailed enumeration against obstruction-guided `(Z, B)` join refinement over the infinite space of coprime $(r+1)$-tuples in $\mathbb{Q}[t]$:

| Rank $r$ | Truncation $t = r-1$ | Sharp offset $-\binom{r}{2}$ | Naive dovetail trials | Guided join trials | Trial reduction | Certified locus |
|---:|---:|---:|---:|---:|---:|---|
| 2 | 1 | `-1` | 32 | 4 | **-87.50%** | `['const']` ($= V(W)$ for coprime triples) |
| 3 | 2 | `-3` | 148 | 6 | **-95.95%** | `['const', 'pair_subsum', 'wronskian']` |
| 4 | 3 | `-6` | 196 | 6 | **-96.94%** | `['const', 'pair_subsum', 'wronskian']` |
| 5 | 4 | `-10` | 260 | 6 | **-97.69%** | `['const', 'pair_subsum', 'wronskian']` |

Exact polynomial verification across the stress and sharpness suites:
- **12/12 Chebyshev extremal triples** $T_d(t)^2 - (t^2-1)U_{d-1}(t)^2 = 1$ ($d = 1 \dots 12$, degree $2d = 2 \dots 24$) pass exact Wronskian divisibility and attain **exact Mason–Stothers equality** $2d + 1 = 2d + 1$, refuting any tighter offset (`-2`).
- **60/60 multi-term non-degenerate coprime sums** across $r = 2, 3, 4, 5$ pass exact polynomial divisibility $\prod_i E_{r-1}(f_i) \mid W(f_0, \dots, f_{r-1})$ in $\mathbb{Q}[t]$ and the Brownawell–Masser bound.

### 2.2 Domain B: $2 \times 2 \times 2$ Cayley Hyperdeterminant Exceptional Locus

- **Locus synthesis:** Obstruction-guided refinement discovers $Z = V(\operatorname{Det})$ in **2 trials** (refuted at `empty` by the W-state tangent tensor $T_W$, extracting $\operatorname{Det}(T_W) = 0$) vs **5 trials** for naive enumeration.
- **Exact rational rank-2 decompositions:** **64/64** integer rank-2 tensors (including singular front-slice $\alpha = 0$ and $\alpha = \gamma = 0$ cases) decompose via the exact slice-pencil discriminant $\beta^2 - 4\alpha\gamma = \operatorname{Det}(T) = s^2$, passing exact entrywise reconstruction and the Cayley identity $\operatorname{Det}(T) = \det(u)^2\det(v)^2\det(w)^2$.
- **Border-rank-2 height divergence on $V(\operatorname{Det})$:** Across **11/11** points $M \in \{1, 2, 4, \dots, 1024\}$ on $T_M = (M e_0 + e_1)^{\otimes 3} - (M e_0)^{\otimes 3}$, $\operatorname{Det}(T_M) = M^6$, approximation error to $T_W$ shrinks as $1/M$, scaled hyperdeterminant vanishes as $1/M^2$, and exact rational factor height diverges to $1{,}048{,}576$ at $M = 1024$.
- **Rational rank-2 obstructions verified (4/4):** W-state ($\operatorname{Det} = 0$), real rank-3 tensor ($\operatorname{Det} = -4 < 0$), and two positive non-square tensors ($\operatorname{Det} = 5, 8$ — rank 2 over $\mathbb{R}$ but rank 3 over $\mathbb{Q}$ since $\sqrt{\operatorname{Det}} \notin \mathbb{Q}$).

### 2.3 Adversarial & Mathematical Negative Controls (12/12 Rejected)

1. **Reducible variety join failure:** $V(x)$ and $V(y)$ are each proper in $V(xy)$, yet $V(x) \cup V(y) = V(xy)$ is rejected as improper.
2. **Characteristic-$p$ Frobenius escape ($p \in \{2, 3, 5, 7\}$, $k \in \{1, 2\}$):** $(t^{p^k}, 1, -(t+1)^{p^k})$ over $\mathbb{F}_p[t]$ has $W(a,b) \equiv 0 \pmod p$ despite non-constant unbounded degree $p^k$ and fixed radical degree 2.
3. **Missing subsum exceptional locus ($r = 3, 4, 5$):** Excluding only constants is refuted at unbounded degree by $(t^n, -t^n, 1, \dots)$.
4. **Sharpness boundary:** Tightening Mason–Stothers offset to `-2` is refuted by Chebyshev extremal triples.
5. **Certificate verifier rejections (8/8):** Rejects `empty`, `const`-only ($r \ge 3$), `pair_subsum`-only, `proper_subsum`-only, `slope = 0`, and sub-sharp offsets (`-2` for $r=2$, `-4` for $r=3$, `-11` for $r=5$).

---

## 3. Scope Boundaries & Limitations

- **Formal vs executable boundary (explicit in [formal-receipt.json](formal-receipt.json)):** `CompactnessHeight.lean` mechanizes the directed join lattice, abstract compactness-to-termination metatheorem (taking model-theoretic compactness as an explicit hypothesis of `SearchSystem`, rather than building first-order ultraproducts from scratch), the Brownawell–Masser multiplicity core (assuming splitting-field root multiplicities rather than formalizing algebraic closure), and the exact Cayley hyperdeterminant / W-state / negative-determinant theorems over `Int`. It does **not** formally verify `engine.js`.
- **Function-field vs number-field Vojta:** Domain A operates over $\mathbb{Q}[t]$ where Wronskian differentiation yields an elementary exact obstruction; integer/number-field ABC/Vojta lacks a Wronskian and requires deep Diophantine / arithmetic-tensor obstructions (as in the OpenAI Dec 11 manuscript).
- **Guided synthesizer scope:** Candidate loci are drawn from a finite algebraic invariant vocabulary (`const`, `pair_subsum`, `proper_subsum`, `wronskian`, `cayley_hyperdet`); discovering wholly new symbolic invariants from raw polynomials remains the target for CHS-02.

---

## 4. Exact Reproduction Commands

From `research/compactness_height_synthesis_01` (Node 22+, Python 3.10+, Lean 4.34.1):

```sh
python3 manifest.py
node audit.js > /tmp/chs01-receipt.json && diff -u receipt.json /tmp/chs01-receipt.json
python3 formal-audit.py > /tmp/chs01-formal.json && diff -u formal-receipt.json /tmp/chs01-formal.json
```
