# G0 Source Ledger, Dependency Map, and Quantifier Audit

**Study:** `ARITH-RAM-DIAGONAL-01`
**Gate:** G0 (Source pinning, predecessor audit, theorem dependency map, uniform quantifier & obstruction audit)
**Parent study:** [`ARITH-TENSOR-01`](../arith_tensor_01/README.md) (commit `1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f`, unchanged)
**Starting preflight commit:** `938b0fbc330b48817e65bdbd14536bc5629a17f4` (Draft PR #97)

---

## 1. Pinned External Manuscripts and Local Baseline

Neither external manuscript is stored inside the offline reproducibility bundle; both are pinned by exact repository commit, Git blob SHA-1, and raw-byte SHA-256 in [`SOURCES.json`](SOURCES.json).

| Artifact | Origin / Pin | Blob SHA-1 | SHA-256 / Size |
|---|---|---|---|
| **Primary manuscript** (*Arithmetic tensor geometry*, OpenAI, folder Dec 11, 2026; internal `\date{December 9, 2026}`) | `openai/math` @ `2c4c41bc28c6b9ea621a8ca587988cfff55c269c`, `build/main.tex` | `0a77d073455e0aad605714aed0fc009598b633a6` | `e2535996d9b9d318fd527f56fff8e0480a20027220c37a196bc02f98a44dee23` (428,909 B, 8,156 lines) |
| Primary PDF (`paper.pdf`) | Same commit | `cb65493f4f15f8bfd72137a14c37a96dae2e2c3e` | 1,113,805 B |
| **Predecessor manuscript** (`\cite{OGeometry}`, *Euclidean geometry in the asymptotic spectrum of tensors*, OpenAI, Nov 24, 2026) | `openai/math` @ `2c4c41bc28c6b9ea621a8ca587988cfff55c269c`, `paper.pdf` & `build/` tree `c24275f97e55d8f09b2a84044e51368839bb3376` | `454c78cb02f90e80dd10cfa59c3e46ea16a5b818` (`paper.pdf`) | 18 modular `.tex` files hashed in `SOURCES.json` (incl. `diagonal.tex`, `exact.tex`, `compressor.tex`, `protocol.tex`, `descent.tex`) |
| **Preflight baseline** (`preflight.js`, `PREFLIGHT.json`, `BUNDLE.json`, `BUNDLE.sha256`) | `patrickdugan/hybrid-notebook` @ `938b0fbc330b48817e65bdbd14536bc5629a17f4` | — | Byte-exact Node v24.19.0 replay verified (`1603 B` exact match, 27/27 tests pass) |
| **Parent study audit** (`arith_tensor_01/ASSUMPTIONS.md`, `SOURCES.json`, `Capacity.lean`, `AXIOMS.txt`) | `patrickdugan/hybrid-notebook` @ `1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f` | — | Audited and left unmodified |

---

## 2. Parent `ARITH-TENSOR-01` Assumptions Read & Carried Forward

Reading [`../arith_tensor_01/ASSUMPTIONS.md`](../arith_tensor_01/ASSUMPTIONS.md) establishes the epistemic discipline carried into `ARITH-RAM-DIAGONAL-01`:

1. **Strict classification of claims:** Separate *kernel-verified* (Lean 4 with pinned compiler and printed axiom list, no `sorry`/`admit`/`axiom`/`unsafe`/`native_decide`), *independently proved/checked on finite models*, *conditional on external manuscript geometry*, and *unsupported/unresolved*.
2. **No unwarranted asymptotic or complexity extrapolation:** Finite RAM verifiers, exact trivalent tensor contractions, and rational diagonal ledger checks do **not** establish $P \ne NP$, ECDLP algorithms, RH, or the full CAT(0)/ultralimit modular-flat existence theorem (`modular:thm:flat`). Signed witness-preserving compilation preserves exact signed counts but does **not** give an efficient algorithm to compute signed sums.
3. **Offline provenance hygiene:** External manuscripts are referenced by commit/blob/SHA-256 without redistributing them inside the reproducibility bundle; preflight files (`preflight.js`, `PREFLIGHT.json`, `BUNDLE.json`, `BUNDLE.sha256`) remain byte-identical.

---

## 3. Theorem Dependency Graph (Lower-Bound Side & §§9–15 Diagonal Induction)

```mermaid
flowchart TD
    D1["§5 Def modorder (L938-949)"] --> L1["§5 Lem modorder (L959-1045)"]
    L1 --> L2["§5 Lem strict / Strassen (L1057-1094)"]
    D1 --> L3["§5 Lem radix (L1101-1118)"]
    L2 --> L4["§5 Lem insert (L1144-1217)"]
    L4 --> P1["§5 Prop geometry / cube exclusion (L1235-1272)"]
    L2 --> T1["§5 Lem templates (L1344-1412)"]
    T1 --> C1["§5 Cor batch-templates (L1420-1436)"]
    C1 --> Ldig["§9 Lem digits (L2776-2856)"]

    D1 --> Ldl["§6 Lem diagonal-lift (L1571-1698)"]
    Ldl --> Tdiag["§6 Thm diagonals (L1483-1569)"]
    Tdiag --> Lflux["§7 Lem flux (L1741-1998)"]
    Lflux --> Thyper["§8 Thm modular-hyper (L2030-2371)"]
    Thyper --> Cbar["§8 Cor coordinate-barrier (L2500-2523)"]
    Rcut["§2 Thm robust-cut-rank (L457-518)"] -. "k=1 substitute" .-> Cbar

    P1 --> Lcomp["§10 Lem compressor (L2935-3814)"]
    Ldig --> Lcomp
    Lcomp --> Lspd["§11 Lem speed / Tag(g0,w) (L3910-4082)"]
    Lsort["§10 Lem sort-lifting (L3843-3855)"] --> Lspd
    P1 --> Tact["§12 Thm activation / Bregman (L4253-4361)"]
    Tact --> Lrt["§13 Lem routing (L4390-4776)"]
    Ldig --> Lrt
    Lcmp["§10 Lem compaction (L3825-3833)"] --> Lrt
    Lsort --> Lrt
    Lspd --> Ldes["§14 Lem descent (L4794-5042)"]
    Lrt --> Ldes
    Lcmp --> Ldes
    Ldes --> Tacc["§9/§14 Thm accelerate (L2675-2704, L5044-5100)"]

    Tacc --> S15["§15 Controller Z(u)=I+F(u) (L5102-5533)"]
    Lcomp --> S15
    Cbar --> S15
    S15 --> Tflat["§5 Thm flat: modular (k+1)-flat exists (L1279-1281)"]
    Tflat --> Tgeom["§1 Thm geometric-cost (L234-268, L5539-5555)"]
```

---

## 4. Section-by-Section Theorem, Hypothesis, and Quantifier Ledger

### 4.1 Lower-Bound Side (§2 and §§5–8)

| Locator | Lines (Proof) | Core Statement & Exact Hypotheses | Quantifiers & Critical Conditions | Status / Gate |
|---|---|---|---|---|
| `thm:robust-cut-rank` (§2) | L457–473 (L475–518) | $Y = Z + G + E$, $Z \in 2^{-b}\mathbb{Z}$, $G \in 2^q\mathbb{Z}$, $\|E\|_F \le \epsilon\|Y\|_F$, $b \ge 0, q \ge 1, 0 \le \epsilon < 1 \implies R \ge (1-\epsilon^2)r \frac{q - \log_2(1 + \epsilon/\sqrt{1-\epsilon^2})}{q+b}$. | Elementary linear algebra + minor multilinearity; $k=1$ barrier substitute (L2556–2566). | Independently auditable / G5, G6 |
| `modular:def:modorder` & `lem:modorder` (§5) | L938–1045 | $X \preceq_{\mathrm{M}} Y$ if $\forall \epsilon>0, \forall c \in \mathbb{Z}_{>0}, \forall^{\infty} n$, $\le 2^{\epsilon n}$ direct copies of $Y^n$ approximate $X^n$ up to $G_n \in 2^{cn}\mathbb{Z}$ and $\|L_n\|_\infty \le 2^{-cn}$ with dyadic map height $O_{X,Y,c,\epsilon}(n)$. | Height bound is linear in $n$ for fixed $(X,Y,c,\epsilon)$; rate $c$ can be raised arbitrarily before fixing outer maps. | Definition & audited quantifiers / G0, G5 |
| `modular:lem:strict` & `lem:insert` & `prop:geometry` (§5) | L1057–1272 | Modular spectrum via Strassen; geodesic segment insertion; cube filling; if no modular $(k+1)$-flat exists, $2^{k+1}$-point distance matrices stay uniformly bounded away from the unit $(k+1)$-cube in $\ell_\infty$. | Uses compactness, CAT(0) completion, and pointed ultralimits. | External geometry (`UNVERIFIED_EXTERNAL_GEOMETRY`) / G0 |
| `modular:lem:templates` & `cor:batch-templates` (§5) | L1344–1436 | Wire template decomposition $X^m = Z + G + L$ with *separate* precision rates $c_L, c_H$ and structural constant $M$ **independent of $c_L, c_H$**; batch product drops excessive $L$-width first (grouping $Z+G=X^m-L$) and excessive $G$-width second. | $M$ fixed *before* $c_L, c_H$; threshold for $m$ may depend on $c_L, c_H$. | Algebraic truncation order auditable / G5, G6 |
| `modular:thm:diagonals` & `lem:diagonal-lift` (§6) | L1483–1698 | High-precision lower bound with denominator price: $c_m + \Delta(S)\log_2(2+h_m) \ge w_m - o(m)$ when $D^{h_m}N_m \in \mathbb{Z}$ and $\lambda_m \to \infty$. | Sharpness example (L1506–1511): $A_{ij} = L^{i-j}$ is rank-1 with $h_m = m^2(2^m-1)$, where $\log_2(2+h_m) \sim m$ absorbs the entire bound. | Conditional on $k$-flat; sharpness tested in G5 |
| `modular:lem:flux` (§7) | L1741–1998 | Boundary flux lower bound $M \ge F_B - o(N)$ for $0,\pm 1$ tensors whose support projects bijectively onto $I_g$ in every chamber, using exterior algebra $D_j L_i + L_i D_j = \mathbf{1}_{i=j} I$ and Vandermonde zero-tests. | Requires Kirszbraun extension in CAT(0) (`AKP` Thm 5.4) and $\log_2(2+h_N) = o(N)$. | External geometry / G0 |
| `modular:thm:modular-hyper` (§8) | L2030–2371 | Assuming a modular $k$-flat, $\theta(w - \mathcal{P}_k(Z)) \le \alpha K_L + \beta K_G + \Delta(S)\mathsf{h}(\theta,\alpha,\beta)$ whenever $\theta = 1 - \alpha - \beta > 0$, with $\alpha = \log_2(1+3\epsilon)$, $\beta = B/(B+Q)$, and $K_A \le \chi$. | Valid only for $\theta > 0$; $K_A$ can vanish when $\chi = 0$ (origin lies on every wire segment). | Conditional on $k$-flat; algebra audited in G5, G6 |
| `modular:cor:coordinate-barrier` (§8) | L2500–2523 | On opposite terminals $\pm e_j \in \mathbb{R}^k$ ($\chi=0$), $W$ of $E$ binary wires, $Z \in 2^{-B}\mathbb{Z}$, $G \in 2^{4E}\mathbb{Z}$, $\|L\|_\infty \le 2^{-4E}$, $\log_2(B+1)=o(E) \implies \mathcal{P}_k(Z) \ge 2E - O_k(1 + \log_2(1+B/E))$. | Crucial improvement over $\log_2 3$ bound: keeping $\mathsf{h}(\theta,\alpha,\beta)/\theta$ turns $O(1+B/E)$ into $O(1+\log_2(1+B/E))$, allowing $B \le E^{1+o(1)}$ (specifically $E h^{O(1)}$ with $E = 2^{h+o(h)}$). | Conditional on $k$-flat; exact arithmetic & counterexamples in G5, G6 |

### 4.2 Upper-Bound, Signed RAM, Compression, Routing & Diagonal Side (§§9–15)

| Locator | Lines (Proof) | Core Statement & Exact Hypotheses | Quantifiers & Critical Conditions | Status / Gate |
|---|---|---|---|---|
| `modular:thm:accelerate` (§9, §14) | L2675–2704 (L5044–5100) | Under modular $k$-flat + no $(k+1)$-flat: for $V=2^h, T=2^{(\log h)^4}, H=h^K, P=V/h^A, e=TP, E=kpT$, any $T$-fold elementary factor $R$ admits SIMD dyadic sum $\widehat{R}$ of size $\le e h^\epsilon$ with $R - \widehat{R} = C + G + L$, $\mathcal{P}_k(C) \le (2-d_*)E$, $C \in 2^{-e h^{O(1)}}\mathbb{Z}$, $G \in 2^{1000E}\mathbb{Z}$, $\|L\|_\infty \le 2^{-1000E}$, $|j(\theta)| \le V^3$, descriptor & circuit sizes $V^{o(1)}$. | **Uniformity:** $d_*$ and error constants are uniform in the elementary factor, $h$, and nonrail pin assignments. Order: fix $\epsilon>0$, take $0<\kappa<\min(a/10,\epsilon/8)$, then $K$ large (independently of $A$), then $A\ge 1$, then $h$ large. Hardware/descriptor circuits *may* depend on the elementary factor, so the universal factor is fixed *before* choosing $u$. | Conditional on external geometry; quantifier & premises audited in G0, G5 |
| Signed RAM Verifier (§9) | L2727–2764 | Bounded-step signed RAM on binary words; value = signed sum of accepting paths; chronological access records with explicit fetches, pre/post values, timestamps; Batcher bitonic sorting network ($O(N\log^2 2N)$ comparators) checks memory consistency; canonical terminal padding guarantees unique accepting trace per run. | **Witness multiplicity:** Every unused guess, post-halt padding step, and deterministic check must have *exact* cardinality 1 on accepting paths and 0 on rejecting paths. | Independently implemented & verified in G1, G2, G3, G6 |
| `modular:lem:digits` (§9) | L2776–2856 | Substitution at level $z \le bU$: discard exponents outside $[-z-(b+2)U, z)$, then drop excessive $L$-width ($>\delta U$) *before* expanding $Z+G$ to drop excessive $G$-width ($>\delta U$). Requires $c_L \delta/q_* \ge 5b+1$ and $c_H \delta/q_* \ge (c_L+M)b + 3b + 2$. | **Order-of-choices dependency:** $b$ (bounding integer path weight sum $2^{bU}$) must be independent of $c_L, c_H$; $c_L$ is fixed *before* $c_H$; $c_H$ grows to beat denominator loss $(c_L+M)bU$. | Independently audited + counterexamples in G5, G6 |
| `modular:lem:compressor` (§10) | L2935–3814 | Compresses $H$-replicated graph blocks ($s_i \ge V^{0.9}, S \le V^{1.2}$) through $N \le a\log h$ halving rounds ($X_* = 2^{-N} C_S S$, $a < 0.001$) into bounded tasks on $O(\log h)$-bit words with common $V^{o(1)}$-bit dictionary, keeping $Q$-bit open intervals intact and error in $2^z\mathbb{Z} + [-2^{-z}, 2^{-z}]$, $|j'| \le Sh$. | Uses 6-point substitution ($J=31/16$, two placements keeping $\le 1/2$ energy) + cube-exclusion port graphs (`OGeometry` Prop 11.2, Grassmannian gap) + XOR/shear repacking + digit-plane expansion ($T = \sum 2^d T_d$). Overhead exponents are *basic* (independent of $K, A$, precision). | External geometry + structural bounds audited in G0, G4, G5 |
| `modular:lem:compaction` & `lem:sort-lifting` (§10) | L3825–3855 | Sparse compaction of $\le \lfloor m/2 \rfloor$ active inputs among $n \le Cm$ into $m$ slots in $O_C(m)$ work; Leighton columnsort lifting an $N$-sorter to length $L \ge N$ in $CL(1+\log L/\log N)^{C_0}$ slots. | Cited directly from `OGeometry` (`compaction.tex` L11, `exact.tex` L37). | Cited predecessor; sorting cost audited in G3 |
| `modular:lem:speed` (§11) | L3910–4082 | Compresses trivalent stage of size $Y$ into exact `Tag(g_0, w(g_0))` stage of size $(Yh^{-a}+e)h^\kappa(\log h)^{O(1)}$ via packet packing ($\Theta(h/\log h)$ short records per $O(h)$-bit word, Batcher bitonic intra/inter-packet layers) and cyclic load balancing across $I_s/d_b$ blocks; error $2^{2048E}\mathbb{Z} + [-2^{-2048E}, 2^{-2048E}]$. | $K$ chosen large independently of $A$; $g_0 = h - (A+10)\log h$, $w(g) = \lceil g^{1+\kappa}\rceil$; extra word bits pinned to 0 on both sides of `Tag`. | Conditional on `lem:compressor`; packet/tag accounting audited in G2, G3 |
| `modular:thm:activation` (§12) | L4253–4361 | On layered routing core graph with catalysts of length $2M$, positive excess of $f(x)$ forces probe installation with $\liminf (\frac{s}{2}\mathcal{D}_f(x', x) - P) > 0$, using local Euclidean coordinates from cube exclusion and sampler chains. | Adapts `OGeometry` §9.1–9.5 from exact finite-field prices to modular spectral metrics. | External geometry / G0 |
| `modular:lem:routing` (§13) | L4390–4776 | Decomposes $(\mathrm{Tag}(g,w) \otimes I_c)^{\otimes rm} = G + L + \sum_\zeta 2^{a(\zeta)} \bigotimes_i D_i(\zeta)$ into discarded terms ($\sum H_i(D_i) \le 2rmN_c - U/(2M)$ when $C_{\mathrm{cross}} < 2MrmN_c - U$) and retained terms (switchable height-$g'$ children of enabled volume $\le 100U$, nonswitchable height-$l$ delayed calls of volume $o(mR)$). | **Structural independence:** $N_c = O(R)$, physical height-$g'$ volume, and cut-call path-count exponent $B$ MUST be independent of precision $c$. **Reverse delayed call uniqueness (L4744–4751):** dummy suffix addresses forced strictly increasing so witness extension is unique. | Conditional on `thm:activation`; path/truncation/uniqueness logic audited in G0, G5 |
| `modular:lem:descent` (§14) | L4794–5042 | Iterates `lem:routing` over $J \le 1 + \log h/\log(1/t)$ descending heights until $g_J < (\log h)^2$, splices catalyst identities along original rails (length excess $O_k(E/L_0^2)$ beaten by catalyst saving $\Omega(E/L_0)$), evaluates bottom calls via exact Batcher bitonic sort, yielding size $\le (Yh^{-a}+e)h^{4\kappa}$ and denominators $\le 2^{e h^{O(1)}}$, error $2^{1800E}\mathbb{Z} + [-2^{-1800E}, 2^{-1800E}]$. | Single precision $c > C_1 + 5000$ chosen *after* structural path bound $C_1$; exponent window $[-2048E-(C_1+2)\mathcal{W}_i, 2048E)$ preserves both error levels; Beneš network in proof of `thm:accelerate` (L5069–5099) absorbs variable factor permutations inside one fixed SIMD topology. | Conditional on `lem:speed`, `lem:routing`; error/denominator accounting in G5 |
| `modular:sec:controller` (§15) | L5102–5533 | Universal signed RAM elementary factor ($128h$-bit words, $h^2$-bit program pin, cap $L_{\mathrm{fac}}=\lfloor V/h^{c_0}\rfloor$); deterministic controller $u$ with read-only self-input $u$ and advice $Y$ ($\le D$ bits, independent of $u$); router (superconcentrator + Beneš) + compressed $\widehat{Z}(u) \to F(u)$ ($j' \in [-30E, 20E)$) + tiled side-trace bitonic verifier + balanced factor allocation + two-copy message $w$. Branch 0 emits $I$, branch 1 emits $F(u) \implies Z(u) = I + F(u)$ exactly. | **Exact non-circularity (L5480–5495):** $u$ copies its own read-only padded bits into initializer checks without executing them; universal factor, accelerator, advice $Y$, and budgets $D,B,m,L_{\mathrm{fac}}$ are fixed *before* fixing $u$. **Distinct descriptor multiplicity (L5310–5312, L5506–5510):** distinct $(d,\theta)$ producing identical $b_{u,d,\theta}$ must be counted separately. **Final contradiction (L5516–5532):** $I - C \in 2^{20E}\mathbb{Z} + [-2^{-18E}, 2^{-18E}]$, $B \le E h^{O(1)} \implies \log_2(1+B/E) = O(\log h)$, contradicting $\mathcal{P}_k(C) \le 2E - d_* E/2$. | Self-application, multiplicity & rational contradiction audited in G4, G5, G6 |

---

## 5. Key Differences Between Predecessor `OGeometry` and `Arithmetic tensor geometry`

Auditing the pinned `OGeometry` modules (`diagonal.tex`, `exact.tex`, `compressor.tex`, `protocol.tex`, `descent.tex`) against §§9–15 of `Arithmetic tensor geometry` identifies five structural upgrades where new failure modes can arise:

1. **Exact finite-field identities $\to$ Dyadic two-error expansions ($Z + G + L$):** `OGeometry` works over a fixed finite field $F$ with exact contractions and exact wire templates (`Theorem 12.1`). Here, every template substitution introduces a scalar power $2^j$, a high-divisibility error $G \in 2^{c_H m}\mathbb{Z}$ (with **unbounded magnitude**), and a low absolute error $|L| \le 2^{-c_L m}$ (with **no divisibility**), forcing exponent windowing and low-before-high truncation (`lem:digits`, `lem:compressor`, `lem:routing`, `lem:descent`).
2. **Unsigned/finite-field weights $\to$ Signed $\{0,1,-1\}$ integer contractions + dyadic powers $2^j$:** Signed cancellation means witness multiplicity errors do not merely inflate positive counts — they silently break exact cancellation identities like $Z(u) = I + F(u)$.
3. **Dyadic denominator height tracking:** `OGeometry` has no denominator barrier; here, `cor:coordinate-barrier` collapses if the clearing exponent $B$ of $C$ exceeds $E^{1+o(1)}$ (specifically $\log_2(B+1) = o(E)$ and $\log_2(1+B/E) = o(E)$). Every exponent window truncation (`[-30E, 20E)` in §15, `[-2048E-(C_1+2)W_i, 2048E)` in §14) must keep $B \le E h^{O(1)}$ while keeping both error precisions $\ge 4E$.
4. **Uniformity across elementary factors & pin assignments:** Because `thm:accelerate` replaces the exact $T$-fold elementary factor $R$ by a dyadic sum $\widehat{R}$ whose hardware depends on the universal elementary factor (not on $u$), all constants $d_*, c_0, C_1, M, B$ must remain independent of $u$, nonrail pin assignments, and precision $c$.
5. **Two-copy internal message $w$ & distinct descriptor pairs in §15:** Unlike `OGeometry`'s `lem:trace` (where shared final wire bits $t$ are passed in the selector itself since $L(h) = o(\ell)$), here the internal message length $\lambda = \sigma e$ exceeds $X_*$, so $w \in \{0,1\}^\ell$ is summed *inside* the main graph using two zero-padded copies checked for equality, while distinct $(d,\theta)$ pairs with identical pin vectors $b_{u,d,\theta}$ are preserved by the side trace.

---

## 6. Counterexample & Falsification Targets for Gates G1–G6

Every gate explicitly constructs adversarial controls/counterexamples targeting the failure modes exposed in this audit:

- **G1 (Bounded Signed RAM):** Stale reads, write/timestamp/initializer mutations, extra/missing accesses, unconstrained unused guesses, non-canonical post-halt padding, out-of-bounds PC/address/program-write, invalid opcodes, cap exhaustion, and signed cancellation.
- **G2 (Trivalent Signed Tensor Compiler):** Unconstrained auxiliary bit deliberately doubling witness counts (2x corruption) vs exact unique-extension compilation; exact tensor contraction verified against independent RAM counts across $\ge 20$ programs/inputs.
- **G3 (Scaling & Bitonic Accounting):** Exact Batcher comparator count $n\log_2 n(\log_2 n + 1)/4$ for power-of-two $n \in [16, 65536]$ and word widths $8, 16, 32, 64$, explicitly charging padding, address/timestamp width growth, and input/output checks (showing where fixed word width overflows timestamp/address capacity).
- **G4 (Self-Application & Selector Mechanics):** Code-substitution attacks on the read-only self-initializer, malformed padding, duplicated descriptor pairs collapsing vs preserved multiplicity, signed cancellation across descriptors, and explicit finite resource budgets verifying non-circularity.
- **G5 (Exact Rational Two-Error Ledger & Conditional Diagonal):** Breaking each hypothesis of `cor:coordinate-barrier`, `thm:robust-cut-rank`, `lem:digits`, and §15's diagonal independently:
  1. Exponential denominator counterexample ($A_{ij} = L^{i-j}$, rank 1 approximating $I_J$ with $h_m = m^2(2^m-1)$);
  2. Naive high-before-low truncation failure when $|G|$ is huge;
  3. Insufficient congruence precision ($Q \le B$ causing $\beta \ge 1/2$ or $\alpha + \beta \ge 1$);
  4. Non-uniform / $u$-dependent advice or gap $d_* \to 0$ breaking the diagonal margin;
  5. Witness-multiplicity factor $2$ breaking $Z(u) = I + F(u)$ into $Z(u) = I + 2F(u)$.
- **G6 (Lean 4 Formal Companion):** Machine-checked Lean 4.35.0 proofs (audited axioms only, zero `sorry`/`admit`/`unsafe`/`native_decide`) of finite memory consistency (sorted vs chronological equivalence), witness bijection & signed sum preservation, initializer copy soundness/rejection, selector identity $Z = I + F$, two-error truncation algebra, and the elementary diagonal contradiction with explicit finite bounds.
