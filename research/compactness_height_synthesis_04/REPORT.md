# CHS-04: Asymptotic Tensor Spectrum & GHZ/Bell-Wire Simulation Bridge (`constantterm/gln` ↔ 4-Qubit Entanglement Invariants)

**Status:** Passed (`CHS04_AUDIT_PASS`, `CHS04_FORMAL_CORE_PASS`, `CHS04_MANIFEST_PASS`).
**Base:** `research/compactness-height-synthesis-03` (`d57e156c66930ce2b4d7101df4ca54e9ecbfc981`). CPU-only (`0 MiB` GPU VRAM); formal core mechanized in pure Lean **4.34.1** (`Init` only, no Mathlib, standard axioms only), paired with a deterministic Python 3 stdlib computational bridge and exhaustive factorized-box obstruction audit.

CHS-03 established blind vanishing-ideal synthesis and a 55-theorem Lean 4.34.1 core for 4-qubit ($2\times 2\times 2\times 2$) entanglement invariants ($H_4, L_4, M_4, N_4$), universal secant-3 obstructions, strict rank-4 lower bounds, and Farey bounded-denominator snap separation. **CHS-04 bridges that invariant theory directly to the Strassen-style asymptotic tensor spectrum framework in `constantterm/gln`** (commit `9924a353b`, `ForMathlib/AsymptoticSpectrum/Tensor/{Image,Classes,Mass,Scalars,RealPowers}.lean`):
1. **Pure Lean 4.34.1 mechanization of `gln`'s combinatorial tensor simulation & mass calculus** ([AsymptoticTensorBridge.lean](AsymptoticTensorBridge.lean), **81 theorems**, 0 `sorry`, 0 `admit`, standard axioms only) — partition systems, box closure, pushforward, Kronecker product, `IsSimulatedBy` preorder, `WeightedSamples`, `ghz`, `edgeWire`, the Bell-wire routing triangle inequality (`wire_le_wire_add_wire`), 4-party GHZ synthesis from Bell trees/stars, single-ebit party relocation, exact-integer `LogMassLE` (`MassBound`), and `height_dotProduct_le`.
2. **Universal box-factorization bridge to CHS-03 invariants & strict non-simulation certificates** — proving `box_bit4_factorization`, mutual simulation equivalences (`≈ₛ`) between abstract `WeightedSamples` and concrete `Tensor4` states, **10 strict non-simulation obstruction theorems** in `WeightedSamples Party4` (including strict incomparability of $\mathrm{GHZ}_4$ and $\mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}$), exact tight mass-to-invariant height bounds ($4|H_4(T)| \le B^2$ and $256|L_4(T)|, 256|M_4(T)|, 256|N_4(T)| \le B^4$), and Farey unique-snap soundness under Kronecker powers (`mass_kronPow_farey_snap_sound`).
3. **Executable witness, exhaustive box-spectrum, & Kronecker-power Farey bridge** ([chs04_bridge.py](chs04_bridge.py), [audit.py](audit.py), [receipt.json](receipt.json)) — verifying 12 routing/relocation witnesses, 3 mutual equivalences, 96 exact `isBox_hull` amplitude lifts, all **200,704** factorized boxes across `edgeWire(p1,p2)`, `GHZ4`, `W4`, and `Bell12_34`, and exact Kronecker powers $n = 1\dots 4$ up to mass $8^4 = 4{,}096$ with 480 dot-product height checks and `179/179` certified Farey recoveries vs `179/179` sharp beyond-mediant breakdowns.

---

## 1. Exact Correspondence with `constantterm/gln`

| `constantterm/gln` Source (`9924a353b`) | `gln` Definition / Theorem | CHS-04 Pure Lean 4.34.1 Counterpart (`AsymptoticTensorBridge.lean`) |
|---|---|---|
| `ForMathlib/AsymptoticSpectrum/Tensor/Image.lean` | `Tensor.Partitions`, `push`, `prod`, `IsBox`, `IsBox.preimage`, `isBox_hull` | `CHS04.Partitions`, `Partitions.push`, `Partitions.prod`, `Partitions.IsBox`, `Partitions.isBox_preimage`, `Partitions.isBox_hull` |
| `Image.lean` | `kron` (`⊠`), `fibreSum`, `images`, `images_push`, `images_prod` | `CHS04.kron` (`⊠`), `CHS04.fibreSum`, `CHS04.images`, `images_push`, `images_prod` |
| `Image.lean` | `IsSimulatedBy`, `of_sum_fiber`, `of_injective`, `of_eq`, `of_equiv`, `graph`, `push`, `prod_left` | `CHS04.IsSimulatedBy`, `isSimulatedBy_of_sum_fiber`, `isSimulatedBy_of_injective`, `isSimulatedBy_of_eq`, `isSimulatedBy_of_equiv`, `isSimulatedBy_graph`, `isSimulatedBy_push`, `isSimulatedBy_prod_left` |
| `ForMathlib/AsymptoticSpectrum/Tensor/Classes.lean` | `WeightedSamples`, `WeightedSamples.kron`, `kron_mono`, `greenbergerHorneZeilinger`, `edge`, `boolEdgeWire` | `CHS04.WeightedSamples`, `WeightedSamples.kron`, `sim_kron_mono`, `WeightedSamples.ghz`, `WeightedSamples.edge`, `WeightedSamples.edgeWire` |
| `Classes.lean` | `push_edge`, `nsmul_greenbergerHorneZeilinger`, `push_ghz_le_of_card_le` | `push_edgeWire_eq`, `ghz_kron_sim`, `ghz_sim_kron`, `push_ghz_le_of_inj` |
| `Classes.lean` | **`Classes.wire_le_wire_add_wire`** | **`CHS04.wire_le_wire_add_wire`** (proved via `isSimulatedBy_graph` at relay `q`) + `wire_symm`, `wire_chain_3`, `edgeWire_le_ghz4`, `ghz4_le_bell_tree`, `ghz4_le_bell_star` |
| `Classes.lean` | `Classes.exists_push_le_push_add_sum_boolEdgeWire` | `CHS04.push_relocate_one_bit` (exact 1-ebit party relocation whenever party `v₀` has a Boolean partition invariant) |
| `ForMathlib/AsymptoticSpectrum/Tensor/Mass.lean` | `LogMassLE`, `LogMassLE.kron`, `push_mem_logMassBounds`, `LogMassLE.height_dotProduct_le` | Exact-integer multiplicative form (`B = exp h`, `height z = z.natAbs`): `totalMass`, `MassBound`, `totalMass_kron`, `massBound_kron`, `massBound_push`, `massBound_kronPow`, **`massBound_height_dotProduct_le`**, `massBound_image_entry_le` |
| `Scalars.lean`, `RealPowers.lean` | `ValuedDomainWithHeight`, `NormedDomain` (`height a = ‖a‖`, `abv = .trivial`), `ValuedPoint` | Specialization to exact integer `NormedDomain`-style `natAbs` height (nonarchimedean `ValuedPoint` extensions explicitly out of scope; see Section 4) |

---

## 2. Formal Core in Pure Lean 4.34.1 (81 Theorems)

[AsymptoticTensorBridge.lean](AsymptoticTensorBridge.lean) compiles cleanly under official Lean **4.34.1** (`5045d0056413266e57c625dcd7c365b10e377c52`, SHA-256 `c0a200de2515a3c0adf3616a664c9fcb504866c38d5266f0a4baf7de99133660`) with **81 public theorems**, zero `sorry`, zero `admit`, zero warnings, zero Mathlib dependencies, and only standard Lean axioms (`Classical.choice`, `Quot.sound`, `propext`), audited deterministically by [formal-audit.py](formal-audit.py) ([formal-receipt.json](formal-receipt.json), [formal-axioms.txt](formal-axioms.txt)).

| Group | Count | Principal Theorems (`CHS04.*`) |
|---|---:|---|
| 1. Partition systems, box closure, `images`, & `IsSimulatedBy` core | 20 | `Partitions.{push_apply, prod_apply, ext, push_id, push_push, isBox_preimage, isBox_hull}`, `images_push`, `images_prod`, `isSimulatedBy_{refl, trans, of_sum_fiber, of_injective, of_eq, of_equiv, graph, push, prod_left, kron_comm, kron_mono}` |
| 2. `WeightedSamples`, GHZ, Bell-wire routing, & teleportation relocation | 15 | `sim_{refl, trans, kron_mono, push_mono}`, `push_edgeWire_eq`, `ghz_kron_sim`, `ghz_sim_kron`, `push_ghz_le_of_inj`, **`wire_le_wire_add_wire`**, `wire_symm`, `wire_chain_3`, `edgeWire_le_ghz4`, `ghz4_le_bell_tree`, `ghz4_le_bell_star`, `push_relocate_one_bit` |
| 3. Exact-integer `LogMassLE` (`MassBound`) & fibre-sum dot-product bounds | 9 | `totalMass_kron`, `massBound_{one, scale, kron, push, kron_sample, kronPow}`, **`massBound_height_dotProduct_le`**, `massBound_image_entry_le` |
| 4. CHS-03 4-qubit invariants, universal box factorization, mutual equivalences, & strict non-simulation certificates | 29 | **`box_bit4_factorization`**, `h4_{gl2_local4, w4_orbit_zero, bisep_mode3_zero, bisep12_34_formula}`, `l4_bisep12_34_zero`, `l4_m4_n4_syzygy`, `{l4,m4,n4}_rank3_zero`, `tensor_in_own_images`, `ghzSample_equiv_tensorSample_GHZ4`, `bell12_34_wires_equiv_tensorSample`, `w4Sample_equiv_tensorSample_W4`, `image_{edgeWire12_h4_zero, w4Sample_h4_zero, ghz4_fin3_quartics_zero, ghz4_quartics_zero, bell12_34_bisep_obstructions}`, 10 strict non-simulation theorems (`not_*_sim_*`) |
| 5. Tight mass-to-invariant height inequalities & Kronecker-power Farey bridge | 8 | `canonical_states_totalMass`, **`h4_height_le_mass_sq`**, **`l4_height_le_mass_pow4`**, **`m4_height_le_mass_pow4`**, **`n4_height_le_mass_pow4`**, `farey_distinct_gap`, `farey_unique_snap_within_half_gap`, **`mass_kronPow_farey_snap_sound`** |

### Key Mathematical Results Mechanized

1. **Bell-Wire Routing Triangle Inequality & 4-Party GHZ Synthesis:**
   - `wire_le_wire_add_wire` proves $\mathrm{edgeWire}(p, r) \lesssim \mathrm{edgeWire}(p, q) \otimes \mathrm{edgeWire}(q, r)$ via `isSimulatedBy_graph` with $c = \mathrm{id}$ at the relay vertex $q$ (entanglement swapping).
   - `edgeWire_le_ghz4` proves $\mathrm{edgeWire}(p, q) \lesssim \mathrm{GHZ}_4$ for all $p, q \in \mathrm{Party}_4$, while `ghz4_le_bell_tree` and `ghz4_le_bell_star` prove $\mathrm{GHZ}_4 \lesssim \mathrm{wire}(1,2)\otimes \mathrm{wire}(2,3)\otimes \mathrm{wire}(3,4)$ and $\mathrm{GHZ}_4 \lesssim \mathrm{wire}(1,2)\otimes \mathrm{wire}(1,3)\otimes \mathrm{wire}(1,4)$ via the diagonal injection $b \mapsto ((b, b), b)$.
   - `push_relocate_one_bit` mechanizes a concrete 1-ebit relocation theorem (exact specialization of `gln`'s `exists_push_le_push_add_sum_boolEdgeWire`): whenever party $v_0$'s partition is decided by a single Boolean function $\mathrm{word} : \Omega \to \mathrm{Bool}$, relocating $y(v_0) \mapsto y'(v_0)$ costs strictly one `edgeWire` rather than $|\Omega|$ wires.
2. **Universal Box Factorization & Strict Obstruction Certificates in `WeightedSamples Party4`:**
   - `box_bit4_factorization` proves that every `stdPart4.prod κ`-box $E \subseteq \{0,1\}^4 \times \Omega$ factors identically as $E((b_1, b_2, b_3, b_4), s) \iff A_1(b_1, s) \land A_2(b_2, s) \land A_3(b_3, s) \land A_4(b_4, s)$ where each $A_m(b_m, s)$ respects $(\kappa\, p_m)$.
   - Combining `box_bit4_factorization` with CHS-03's invariants and mutual equivalences (`ghzSample ≈ₛ tensorSample GHZ4`, `wire(1,2)⊗wire(3,4) ≈ₛ tensorSample bell12_34`, `w4Sample ≈ₛ tensorSample W4`) yields **10 formal non-simulation proofs**:
     - **Strict dominance over a single wire:** $\mathrm{edgeWire}(1,2) \lesssim \mathrm{GHZ}_4$ (`edgeWire_le_ghz4`) and $\mathrm{GHZ}_4 \not\lesssim \mathrm{edgeWire}(1,2)$ (`not_ghz4_sim_edgeWire12`, certified by `image_edgeWire12_h4_zero` vs $H_4(\mathrm{GHZ}_4)=1$).
     - **Strict separation from $W_4$:** every 4-qubit box image of `w4Sample` lies in $GL_2^{\otimes 4}\cdot W_4$, hence annihilates $H_4$ (`image_w4Sample_h4_zero`), certifying $\mathrm{GHZ}_4 \not\lesssim W_4$, $\mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34} \not\lesssim W_4$, and $T_4 \not\lesssim W_4$.
     - **Strict incomparability of $\mathrm{GHZ}_4$ and $\mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}$:** every 4-qubit box image of $\mathrm{GHZ}_4$ (and even 3-level $\mathrm{GHZ}_4(\mathrm{Fin}\,3)$) is a sum of $\le 3$ rank-1 tensors, forcing $L_4 = M_4 = N_4 = 0$ (`image_ghz4_fin3_quartics_zero`), certifying $\mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34} \not\lesssim \mathrm{GHZ}_4(\mathrm{Fin}\,3)$ (via $M_4 = 1$) and $T_4 \not\lesssim \mathrm{GHZ}_4(\mathrm{Fin}\,3)$ (via $L_4 = -1$). Conversely, every 4-qubit box image of $\mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}$ factors as `bisep12_34 A B`, forcing $L_4 = 0$, $a_{0000}a_{1111} = a_{0011}a_{1100}$, and $H_4 = 2\det(A)\det(B)$ even (`image_bell12_34_bisep_obstructions`), certifying $\mathrm{GHZ}_4 \not\lesssim \mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}$, $\mathrm{Bell}_{13}\otimes \mathrm{Bell}_{24} \not\lesssim \mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}$, and $T_4 \not\lesssim \mathrm{Bell}_{12}\otimes \mathrm{Bell}_{34}$.
3. **Exact Tight Mass-to-Invariant Height Inequalities & Farey Soundness:**
   - For every $T \in \mathbb{Z}^{16}$ with exact $\ell^1$ mass bound $\sum_b |T_b| \le B$:
     $$4\,|H_4(T)| \le B^2, \qquad 256\,|L_4(T)| \le B^4, \qquad 256\,|M_4(T)| \le B^4, \qquad 256\,|N_4(T)| \le B^4.$$
     Both constants ($4$ and $256$) are **exact and sharp**: $\mathrm{GHZ}_4$ ($B = 2, |H_4| = 1$) saturates $4\cdot 1 = 2^2$, and the three Bell-pair products ($B = 4, |\det| = 1$) saturate $256\cdot 1 = 4^4$.
   - `massBound_kronPow` proves $\mathrm{MassBound}((S^{\otimes n}).\mathrm{weight}, B^n)$, and `mass_kronPow_farey_snap_sound` proves that any rational target $p_1/q_1$ with $1 \le q_1 \le \mathrm{totalMass}(S^{\otimes n}) \le B^n$ is uniquely snapped among all rationals with denominator $\le Q$ whenever the perturbation $\varepsilon = \mathrm{err}/D$ satisfies $\varepsilon < 1/(2 Q B^n)$.

---

## 3. Computational Bridge, Exhaustive Box Audit, & Kronecker-Power Farey Scaling

Executed deterministically by [chs04_bridge.py](chs04_bridge.py) and audited by [audit.py](audit.py) (**116/116 assertions passed**, [receipt.json](receipt.json), runtime ~2.0 s CPU).

### 3.1 Canonical 4-Qubit Fingerprints, Tight Mass Ratios, & Exhaustive Box Spectra (200,704 Boxes)

| State / Model | $(H_4, L_4, M_4, N_4)$ | Mass $B$ ($\ln B$) | Tightness $4|H_4|/B^2$ | Max Tightness $256|\det|/B^4$ | All Factorized Boxes Audited | Exhaustive Certified Invariant Spectrum |
|---|---:|---:|---:|---:|---:|---|
| `edgeWire(p1,p2)` | — | `2` (`0.6931`) | — | — | `4,096` | `4,096/4,096` have $H_4 = 0$ ($\max |H_4| = 0$) |
| `GHZ4` | `(1, 0, 0, 0)` | `2` (`0.6931`) | **`1.0000`** | `0.0000` | `65,536` | `65,536/65,536` have $L_4=M_4=N_4=0$; $H_4 \in \{-1, 0, 1\}$ |
| `Bell12_34` | `(2, 0, 1, 1)` | `4` (`1.3863`) | `0.5000` | **`1.0000`** ($M_4, N_4$) | `65,536` | `65,536/65,536` have $L_4=0$, $H_4 \in \{-2, 0, 2\}$ (even), corner minor $= 0$; $M_4 \in \{0, 1\}$ |
| `Bell13_24` | `(2, 1, 0, -1)` | `4` (`1.3863`) | `0.5000` | **`1.0000`** ($L_4, N_4$) | — | Certified `Bell13_24 ⋠ Bell12_34` via $L_4 = 1 \ne 0$ |
| `Bell14_23` | `(2, -1, -1, 0)` | `4` (`1.3863`) | `0.5000` | **`1.0000`** ($L_4, M_4$) | — | Syzygy $L_4 - M_4 + N_4 = 0$ exact |
| `W4` | `(0, 0, 0, 0)` | `4` (`1.3863`) | `0.0000` | `0.0000` | `65,536` | `65,536/65,536` have $H_4=L_4=M_4=N_4=0$ |
| `T4` (`witnessT4`) | `(-1, -1, 1, 2)` | `8` (`2.0794`) | `0.0625` | `0.1250` ($N_4$) | — | Certified rank-4 witness: $T_4 \not\lesssim \mathrm{GHZ}_4(\mathrm{Fin}\,3)$, $\mathrm{Bell}_{12}\otimes\mathrm{Bell}_{34}$, $W_4$ |

All **12** routing/relocation witnesses (`wire_le_wire_add_wire`, `wire_chain_3`, `ghz4_le_bell_tree`, `ghz4_le_bell_star`, all 6 `edgeWire(p,q) ≲ GHZ4`, and 1-ebit relocations of $W_4$ and $\mathrm{GHZ}_4$ from `p4` to `p5`) and **3** bidirectional `sample ↔ tensorSample` equivalences pass exhaustive hypothesis checks, with **96/96** exact 16-amplitude `isBox_hull` box-lift verifications.

### 3.2 Kronecker Powers ($n = 1\dots 4$): `LogMassLE`, `height_dotProduct_le`, & Farey Threshold Scaling

For each state $S$ and Kronecker power $S^{\otimes n}$, `chs04_bridge.py` computes exact `totalMass` $= B^n$, tests `height_dotProduct_le` on 30 deterministic $(\varphi, E)$ trials per $(S, n)$ (**480/480 within bound**), and tests bounded-denominator continued-fraction snapping with $Q_{\text{eff}} = \max(200, B^n)$ (matching CHS-03 Regime 2's $Q_{\max} = 200$ baseline whenever $B^n \le 200$):

| State ($B$) | $n$ | $|\operatorname{supp}|$ | Exact Mass $B^n$ | $\ln(B^n)$ | Sign-Aligned Peak Dot Ratio | $Q_{\text{eff}}$ (Fits $Q=200$?) | Certified Half-Gap $\frac{1}{2 B^n Q_{\text{eff}}}$ | Safe Snap Recoveries | Beyond-Mediant Breakdowns |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `GHZ4` (2) | 1 | 2 | 2 | `0.6931` | `1.0` | 200 (yes) | `1/800` (`1.25e-3`) | `1/1` | `1/1` |
| `GHZ4` (2) | 2 | 4 | 4 | `1.3863` | `1.0` | 200 (yes) | `1/1600` (`6.25e-4`) | `2/2` | `2/2` |
| `GHZ4` (2) | 3 | 8 | 8 | `2.0794` | `1.0` | 200 (yes) | `1/3200` (`3.13e-4`) | `4/4` | `4/4` |
| `GHZ4` (2) | 4 | 16 | 16 | `2.7726` | `1.0` | 200 (yes) | `1/6400` (`1.56e-4`) | `8/8` | `8/8` |
| `Bell12_34` (4) | 1 | 4 | 4 | `1.3863` | `1.0` | 200 (yes) | `1/1600` (`6.25e-4`) | `2/2` | `2/2` |
| `Bell12_34` (4) | 2 | 16 | 16 | `2.7726` | `1.0` | 200 (yes) | `1/6400` (`1.56e-4`) | `8/8` | `8/8` |
| `Bell12_34` (4) | 3 | 64 | 64 | `4.1589` | `1.0` | 200 (yes) | `1/25600` (`3.91e-5`) | `20/20` | `20/20` |
| `Bell12_34` (4) | 4 | 256 | 256 | `5.5452` | `1.0` | **256 (no)** | `1/131072` (`7.63e-6`) | `20/20` | `20/20` |
| `W4` (4) | 1 | 4 | 4 | `1.3863` | `1.0` | 200 (yes) | `1/1600` (`6.25e-4`) | `2/2` | `2/2` |
| `W4` (4) | 2 | 16 | 16 | `2.7726` | `1.0` | 200 (yes) | `1/6400` (`1.56e-4`) | `8/8` | `8/8` |
| `W4` (4) | 3 | 64 | 64 | `4.1589` | `1.0` | 200 (yes) | `1/25600` (`3.91e-5`) | `20/20` | `20/20` |
| `W4` (4) | 4 | 256 | 256 | `5.5452` | `1.0` | **256 (no)** | `1/131072` (`7.63e-6`) | `20/20` | `20/20` |
| `T4` (8) | 1 | 7 | 8 | `2.0794` | `0.5` | 200 (yes) | `1/3200` (`3.13e-4`) | `4/4` | `4/4` |
| `T4` (8) | 2 | 49 | 64 | `4.1589` | `0.5` | 200 (yes) | `1/25600` (`3.91e-5`) | `20/20` | `20/20` |
| `T4` (8) | 3 | 343 | 512 | `6.2383` | `0.5` | **512 (no)** | `1/524288` (`1.91e-6`) | `20/20` | `20/20` |
| `T4` (8) | 4 | 2401 | 4096 | `8.3178` | `0.5` | **4096 (no)** | `1/33554432` (`2.98e-8`) | `20/20` | `20/20` |

**Quantitative takeaways:**
- **Exponential Farey-window contraction under Kronecker powers:** Once $B^n$ exceeds a fixed snap cap $Q_0$ (at $n = 4$ for `Bell12_34`/`W4` and $n = 3$ for `T4` against CHS-03's $Q_0 = 200$), $Q_{\text{eff}}$ must itself grow as $B^n$, collapsing the certified Farey half-gap quadratically in mass ($1 / (2 B^{2n})$) — down to `2.98e-8` at $T_4^{\otimes 4}$ — while every perturbation strictly inside $0.9\times$ the certified half-gap recovers `179/179` exact targets and every perturbation at $0.6\times$ the closest Farey-neighbor gap breaks `179/179`.
- **Signed cancellation in `height_dotProduct_le`:** Nonnegative states (`GHZ4`, `Bell12_34`, `W4`) achieve exact saturation (`1.0`) under sign-aligned box masks, whereas `T4` has balanced signed mass ($+4$ positive, $-4$ negative, total $8$), capping every $\{0,1\}$-box fibre sum at $0.5\times B^n$ (`4, 32, 256, 2048`).

---

## 4. Scope Boundaries & Honest Limitations

- **Combinatorial simulation (`WeightedSamples`) vs general SLOCC / algebraic tensor restriction:** `gln`'s `IsSimulatedBy` models box-masked fibre sums (diagonal / $\{0,1\}$-local-matrix restrictions on weighted partition systems), which is strictly stronger than arbitrary continuous $GL_2(\mathbb{C})^{\otimes 4}$ / SLOCC degeneration (for instance, `box_bit4_factorization` produces $\{0,1\}$-entry local maps over $\mathbb{Z}$, though `h4_gl2_local4`, `l4_rank3_zero`, `m4_rank3_zero`, and `n4_rank3_zero` hold universally over $\mathbb{Z}$ and $\mathbb{Q}$). Thus our non-simulation theorems prove impossibility under `gln`'s exact `IsSimulatedBy` preorder (and for `H4`/`L4`/`M4`/`N4` vanishing, also forbid the corresponding algebraic $GL_2^{\otimes 4}$ / rank-$\le 3$ restrictions over $\mathbb{Q}$).
- **Exact-integer `MassBound` vs real-exponential `LogMassLE` and nonarchimedean `ValuedPoint`s:** To stay pure Lean 4.34.1 without Mathlib (`Real.exp`, `AbsoluteValue`, `Valuation`, `FractionRing K[ℝ]`), `AsymptoticTensorBridge.lean` mechanizes `LogMassLE` in its exact-integer multiplicative form `totalMass μ ≤ B` (corresponding to `B = exp h` for `NormedDomain`-style `natAbs` height) and omits `gln`'s `RealPowers.lean` (`ValuedPoint`, `exists_valuedPoint_abv_eq_valuation`) and `Hull.lean` (`ImagesInHull`).
- **Generic party-relocation bound (`exists_push_le_push_add_sum_boolEdgeWire`) vs 1-ebit theorem:** `AsymptoticTensorBridge.lean` mechanizes the sharp 1-ebit single-party relocation theorem `push_relocate_one_bit` (which directly covers qubit-party partitions with $\le 2$ classes such as `GHZ4` and `W4`) rather than the arbitrary-`Finset` multi-party `Classes` quotient version from `Classes.lean:204`.
- **Formal vs executable boundary (explicit in [formal-receipt.json](formal-receipt.json)):** `AsymptoticTensorBridge.lean` formally proves the 81 theorems over `Int`/`Nat` and abstract `WeightedSamples`; it does not formally verify `chs04_bridge.py` or `audit.py`.

---

## 5. Exact Reproduction Commands

From `research/compactness_height_synthesis_04` (Python 3.10+, Lean 4.34.1):

```sh
python3 manifest.py
python3 audit.py > /tmp/chs04-receipt.json && diff -u receipt.json /tmp/chs04-receipt.json
python3 formal-audit.py > /tmp/chs04-formal.json && diff -u formal-receipt.json /tmp/chs04-formal.json
```
