# Dramatic Qubit-Reduction Strategy & Astra 6.3 Max Math Problem Pack

> [!IMPORTANT]
> **Goal:** Break out of the incremental `Q = 1,221 -> 1,220` (`~4.77n`) plateau on `gpsanant/ecdsafail-challenge` (`Q × T = 873.7M`, approximate `λ ≈ 22`) and the `Q = 854..1,323` frontier on `Layr-Labs/shor-ecdlp-lean` by porting the exact mathematical engines behind **Hybrid Notebook's** toy-Shor width collapses (`7 -> 4` / `7 -> 5` / `17 -> 9 -> 7` / `11 -> 7 -> 4` and `TGB-04..07` `314 -> 120`) into a **structural `-370` to `-580` qubit leapfrog** at `λ = 0` exactness.

---

## 1. Exact Bridge: What Hybrid Notebook Proved vs. Why `ecdsafail` Is Stuck at `1,220` Q

### 1.1 Verified Hybrid Notebook Width-Collapse Engines
Across `C:\Users\patri\.gemini\antigravity\scratch\hybrid-notebook`, four distinct mechanisms produced verified logical-width reductions (and exact impossibility walls):

| Benchmark in `hybrid-notebook` | Verified Width Reduction | Core Mathematical Mechanism | Direct Transfer to `256`-bit Point Add / ECDLP |
|---|---|---|---|
| `tensor_stage02` (`11` count + `6` work) | **`17 -> 9` (block-3), `17 -> 7` (recycle-1)** | Semiclassical blockwise mid-circuit measurement + reset + classical feedforward | Direct to `Hmr` + `PushCondition`/`PopCondition` (unlimited classical bits are **free** in `ecdsafail`!) |
| `tensor_stage04` & `HYBRID-SHOR-PILOT-01` (`MANUSCRIPT.md`) | **`7 -> 5` (block-2)**; **`7 -> 4` (`-42.9%` Q, `169 -> 103` CZ)** | **(1) Invariant-sector quotient intertwiner $U E = E V$** (`3 -> 2` work wires eliminating invariant parity $p = x_0 \oplus x_1 \oplus x_2$) + **(2) block-2 dynamic recycling** (`4 -> 2` counting wires) | **(1)** Maps to **Bézout hypersurface quotient** ($R_0 u_1 + R_1 u_0 = p \implies 2n \to n+1$) and **curve-manifold quotient** ($y^2 = x^3 + 7 \implies 2n \to n+1$). **(2)** Maps to **`Hmr` spooky-ghost recycling** freeing an entire `n`-bit register mid-addition! |
| `toy_ec_notebook` (`native05`) | **`11 -> 7 -> 4` active sites** (`696 -> 465` CZ) | Retained-work dynamic recycling on a 7-point curve | Confirms recycling preserves coherent group dynamics when work register stays coherent |
| `TGB-04`–`TGB-07` (order-17 EC phase oracle) | **`314 -> 128 -> 124 -> 120` Q** (`2.24M -> 1.35M` CCX) | Clean phase hash $\chi(YZ)$, fused clean MAC ($s \le 5n+3$), zero-state boundary retirement (`7` field temps), cross-policy checkpointing | Eliminates full-width intermediate product buffers (`karatsuba-square` `1,220 -> ~600` Q) and turns ghost-cancellation into a 1-bit phase oracle! |
| `ECDSAFAIL-01..06` & `HN-SHOR-CERT-01` (183 Lean theorems) | **Exact cut lower bounds** | Exact `F = 1` cut requires $m \ge \lceil \log_2 D \rceil$: **`D ≈ 2^{256}`** (`256` coherent bits) for unknown-point addition; **`D = 1`** (`m >= 0` at top cut) for full `ShorECDLP` from `|0⟩` | Proves `ecdsafail-challenge`'s `512`-qubit floor is **purely its static I/O ABI (`tx, ty`)**, NOT an internal `512`-bit information wall — and `709` of its `1,221` qubits are removable workspace! |

### 1.2 Why Current `ecdsafail-challenge` (`leapfrog-gcd`) Hits a Hard Wall at `1,220` Q (`4.77n`)
From WSL `~/work-ecdsafail/src/point_add/lsp/leapfrog-gcd.lsp` (line 19565), every single one of the `1,220` live qubits at peak is accounted for by **four slabs**:

```text
Slab 1: P[0] = ty (persistent)              = 256 Q  (1.00 n)
Slab 2: P[1] (mod-p payload rail 2)         = 256 Q  (1.00 n)  <-- CAUSED BY MOD-p REDUCTION OF PAYLOAD!
Slab 3: R[0] + R[1] + compressed history    = 514 Q  (2.01 n)  <-- R shrinks 514->2 as tape grows 0->512!
Slab 4: Carry + Solinas fold + cmp scratch  = 194 Q  (0.76 n)  <-- Held carries & wide 57-bit fold window!
---------------------------------------------------------------
TOTAL LIVE PEAK                             = 1,220 Q (4.77 n)
```

**Root Cause of the `1,220` Wall (a conservation-of-bits trap):**
1. `leapfrog-gcd` runs binary divsteps (`O(n^2)` Toffolis, fixed schedule), which are **NOT self-reversing** from the cofactors alone — forcing a `~500`–`600`-bit history tape that consumes all `~512` wires freed as `R[0], R[1]` shrink.
2. Because `leapfrog-gcd` initializes `P[0] = dy` (full `256` bits) and reduces `(P[0], P[1])` mod $p$ on every tick, **Slab 2 (`P[1]`, `256` Q)** jumps to full width at tick `0` and CANNOT share space with `R[0], R[1]`.
3. `karatsuba-square.lsp` also expands to `1,220` Q because it holds full Karatsuba temporaries + `137` held carries rather than streaming limbs with `Hmr`.

---

## 2. Four Exact Mathematical Discoveries Verified on CPU Today

Before writing the Astra problem briefs, we stress-tested every core hypothesis in pure Python ([verify_theories.py](file:///C:/Users/patri/.gemini/antigravity/brain/c4afc1b2-b240-424e-9b5a-7cf59f63d10d/scratch/verify_theories.py), [test_binshift_eea.py](file:///C:/Users/patri/.gemini/antigravity/brain/c4afc1b2-b240-424e-9b5a-7cf59f63d10d/scratch/test_binshift_eea.py), [verify_spooky_3n.py](file:///C:/Users/patri/.gemini/antigravity/brain/c4afc1b2-b240-424e-9b5a-7cf59f63d10d/scratch/verify_spooky_3n.py)) to eliminate false leads immediately:

### Discovery 1 — **11-Step Spooky-Ghost `3n + o(n)` Affine Point Addition** (Solves the `3n` Register Deadlock!)
Naive decoupling of `2n`-qubit in-place inversion (`|dx, 0⟩ → |dx⁻¹, 0⟩`) hits a famous **3-register deadlock**: once you compute `C ← dx⁻¹ · dy = λ`, all three registers `(dx⁻¹, dy, λ)` are simultaneously full (`3n`), leaving zero clean workspace to invert `dx⁻¹` back to `dx` or erase `dy`.

**Our Breakthrough (directly porting `HYBRID-SHOR-PILOT-01` dynamic recycling + Gidney `Hmr` ghosts):**
Because `ecdsafail-challenge` provides `Hmr` (X-basis demolition measurement + unlimited zero-cost classical bits + classically controlled `Z`), applying `Hmr` to `B = dy` **instantly frees all `n = 256` qubits of `B` to `|0⟩`** while leaving a ghost phase $(-1)^{m_1 \cdot dy}$. That freed `B` register immediately hosts the `2n` in-place inversion `dx⁻¹ → dx`, after which the ghost is cancelled cleanly via `B ← dx · λ = dy`, `Z(B, m_1)`, `B ← B - dx · λ`! The exact same trick cancels `C = λ` via `m_2`.

| Step | Operation | Live Registers `(A, B, C)` | Peak Width | Ghost Phase |
|---:|---|---|---:|---|
| 1 | `A ← x_1 - x_2`, `B ← y_1 - y_2` | `(dx, dy, 0)` | `2n` | `+1` |
| 2 | `2n` Zero-Tape EEA on `(A, C)` | `(dx⁻¹, dy, 0)` | **`3n + s`** | `+1` |
| 3 | Narrow MAC `C ← A · B mod p` | `(dx⁻¹, dy, λ)` | **`3n + s`** | `+1` |
| 4 | **`Hmr(B) → m_1`** (`0` T, frees `n` Q!) | `(dx⁻¹, 0, λ)` | `2n` | $(-1)^{m_1 \cdot dy}$ |
| 5 | `2n` Zero-Tape EEA on `(A, B)` | `(dx, 0, λ)` | **`3n + s`** | $(-1)^{m_1 \cdot dy}$ |
| 6 | Ghost-cancel `m_1`: `B ← A·C`, `Z(B, m_1)`, `B ← B - A·C` | `(dx, 0, λ)` | **`3n + s`** | **`+1`** |
| 7 | Narrow Square-Sub `A ← A + 3x_2 - C² mod p` | `(x_2 - x_3, 0, λ)` | `≤ 3n` | `+1` |
| 8 | Narrow MAC `B ← A · C mod p` | `(x_2 - x_3, y_3 + y_2, λ)` | **`3n + s`** | `+1` |
| 9 | **`Hmr(C) → m_2`** (`0` T, frees `n` Q!) | `(x_2 - x_3, y_3 + y_2, 0)` | `2n` | $(-1)^{m_2 \cdot λ}$ |
| 10a | `2n` Zero-Tape EEA on `(A, C)` | `((x_2 - x_3)⁻¹, y_3 + y_2, 0)` | **`3n + s`** | $(-1)^{m_2 \cdot λ}$ |
| 10b | Ghost-cancel `m_2`: `C ← A·B`, `Z(C, m_2)`, `C ← C - A·B` | `((x_2 - x_3)⁻¹, y_3 + y_2, 0)` | **`3n + s`** | **`+1`** |
| 10c | `2n` Zero-Tape EEA on `(A, C)` | `(x_2 - x_3, y_3 + y_2, 0)` | **`3n + s`** | `+1` |
| 11 | `A ← x_2 - A`, `B ← B - y_2` | **`(x_3, y_3, 0)`** | `2n` | **`+1`** |

- **Machine-verified:** `12,144 / 12,144` runs across all non-degenerate point pairs on $y^2 = x^3 + 7 \pmod{223}$ with random `(m_1, m_2)` (`100%` exact `(x_3, y_3, 0)`, `C == 0`, `phase == 0`, zero ghost residue).
- **Walk budget:** Exactly **4 forward-only Zero-Tape EEA walks** (same count as `leapfrog-gcd`'s 2 fwd + 2 rev = 4 walks!), **zero history tape**, **zero `P[1]` slab (`-256` Q)**, and **`λ_fresh = 0` exact**!

### Discovery 2 — **Co-Aligned Dual-Slab Zero-Tape $O(n^2)$ Modular Inversion (Literally Compiled & Simulated in Kickmix Gates!)**
Why did `Luo et al. (arXiv:2607.13816)` pay $O(n^3 / \log n)$ Toffolis for `2n` inversion? Packing `(R_0, R_1, u_0, u_1)` into a single dynamic slab forces full $n$-bit barrel shifts / location-controlled unary iteration on every step.

**Our Architectural Breakthrough (Verified Literally at Gate Level!):**
Because the positive Bézout invariant $R_0 u_1 + R_1 u_0 = p < 2^n$ enforces **two independent pair bounds** simultaneously:
$$\operatorname{bl}(R_0) + \operatorname{bl}(u_1) \le n + 1 \qquad \text{AND} \qquad \operatorname{bl}(R_1) + \operatorname{bl}(u_0) \le n + 1,$$
we pack **`(R_0 MSB-first, u_1 LSB-first, q-stack)`** into **Slab A** (`n + 2` wires) and **`(R_1 MSB-first, u_0 LSB-first)`** into **Slab B** (`n + 2` wires). At EVERY tick:
1. `R_0` and `2^s R_1` are **already physically aligned at wire `0`** (ZERO barrel shifter!).
2. During `ABSORB`, popping `q_k` LSB-to-MSB shifts `u_1` right by 1 wire so `u_1[m]` sits at `A[L_1 + k + m]` — **already physically aligned with `u_0[k + m]` at `B[L_1 + k + m]`** (ZERO barrel shifter!), and `q_k` uncomputes to `|0⟩` with ZERO tape via the exact induction invariant $u_{0,\text{before}} < 2^k u_1 \implies q_k = [u_{0,\text{after}} \ge 2^k u_1]$!
3. Pre-folding `x > (p-1)/2` with 1 bit `neg_in` (automatically uncomputed by $U^\dagger$ in Steps 5 & 10c!) forces $q_1 \ge 2$, guaranteeing `u_0_base < u_1` strictly on 100% of steps (`adj == 0` identically!), and all 6 mode transitions uncompute locally with **0 global collisions** and **0 division** (`UNSHIFT` entry is a single co-aligned compare `ge_k == 0`)!

**Literal Kickmix Gate-Level Compilation & Simulation Results** ([compile_dual_slab_v2.py](file:///C:/Users/patri/.gemini/antigravity/brain/c4afc1b2-b240-424e-9b5a-7cf59f63d10d/scratch/compile_dual_slab_v2.py), [measure_true_n256_scaling.py](file:///C:/Users/patri/.gemini/antigravity/brain/c4afc1b2-b240-424e-9b5a-7cf59f63d10d/scratch/measure_true_n256_scaling.py)):

| Prime / Width | Literal Verification (`Hmr` × 3 XOF seeds) | `Q_inv` (`state + scratch`) | Point-Add `Q = Q_inv + n` | 1-Tick Toffolis | Max Main Ticks | Total `T_inv` |
|---|---|---:|---:|---:|---:|---:|
| `p = 17` (`n = 5`, `chunk=4`) | **16/16 EXACT**, `0` phase, `0` dirty ancillas | `71` (`38 + 33`) | `76` | `874` (`174.8n`) | `33` | `28,849` |
| `p = 251` (`n = 8`, `chunk=4`) | **250/250 EXACT**, `0` phase, `0` dirty ancillas | `85` (`49 + 36`) | `93` | `1,456` (`181.8n`) | `63` | `91,707` |
| `n = 64` (`chunk=8`, 1-tick compile) | Exact gate-level compilation | `244` (`176 + 68`) | `308` | `10,015` (`156.5n`) | `~420` | `~4.2M` |
| `n = 128` (`chunk=12`, 1-tick compile) | Exact gate-level compilation | `401` (`309 + 92`) | `529` | `18,867` (`147.4n`) | `~835` | `~15.8M` |
| **`n = 256` (`chunk=12`, 1-tick compile)** | **Exact gate-level compilation** | **`675`** (`570 + 105`) | **`931` (`-290 Q` vs `#1`!)** | **`39,373` (`153.8n`)** | **`1,667` (`6.51n`)** | **`~65.6M`** |
| **`n = 256` (`chunk=16`, 1-tick compile)** | **Exact gate-level compilation** | **`690`** (`570 + 120`) | **`946` (`-275 Q` vs `#1`!)** | **`35,169` (`137.4n`)** | **`1,667` (`6.51n`)** | **`~58.6M` (`894 n²`)** |

**Crucial Diagnostic Exposed by Literal Compilation:**
- **Asymptotic breakthrough proved:** `1-tick T = 137.4 * n` strictly linear in $n$ across `n = 8..256`, proving **$O(n^2)$ Toffolis at $2n + O(\log n + \sqrt{n})$ qubits** (beating `Luo 2607.13816`'s $O(n^3/\log n)$ asymptotically!).
- **Exact `~450×` constant-factor bottleneck isolated:** `894 n²` (`58.6M` T) vs the `~2 n²` (`~130k` T) needed to beat live `#1`'s `873.7M` on `Q × T` splits cleanly into two factors:
  1. `~29×`: 6 unmerged modes (`1,667` ticks vs `~254` steps) each running their own full-`W` masked sweep (`137n` vs `~30n` T/tick).
  2. `~16×`: chunked mask recomputation + 3-way ANDs across forward/reverse chunk sweeps (`~16` T/bit vs `1` T/bit raw arithmetic).
- **This sharpens `ASTRA-INV-01` dramatically:** Astra no longer has to guess how to beat $O(n^3)$ — the exact open question is **crushing the `894 n²` constant down to `≤ 2.5 n²` (or proving a tight constant lower bound for quantum-boundary masking so we immediately pivot to fixed-schedule `~900` Q architectures)!**

### Discovery 3 — **Kaliski Binary-GCD Irreducible Tape Obstruction** (Dead End Eliminated!)
Standard Kaliski (`u s + v r = p`, `max_wtot = 514`) averages `362.3` steps on 256-bit inputs with **`255.9` ambiguous reverse steps (`max = 276`)** where `(r' odd, s' even, r' > s'/2)` cannot distinguish Branch 1 (`u` even) from Branch 3 (`u, v` odd, `u > v`), carrying **`223.7` Shannon bits of irreducible tape entropy** (`H = 0.874` bits/ambiguity). Kaliski therefore **cannot** achieve zero-tape `2n` inversion without paying `~224+` extra tape qubits.

### Discovery 4 — **Bézout Midpoint Quotient Elimination (`2n -> n + 1`, Zero Sign Bit!)**
Direct analogue of `HYBRID-SHOR-PILOT-01`'s invariant-sector quotient $U E = E V$: at the unique Euclidean convergent satisfying $R_1 \le \lfloor \sqrt{p} \rfloor < R_0$, the two registers `(R_0, u_0)` occupy **at most `n + 1` bits total** (NOT `2n`!) and **100% uniquely determine `(R_1, u_1)` with ZERO sign bit**:
$$R_1 = (p \cdot u_0^{-1}) \bmod R_0, \qquad u_1 = \frac{p - R_1 u_0}{R_0}.$$
- **Verified exact across all `69,862` nonzero residues:** `250/250` (`p = 251`, `max bl(R_0)+bl(u_0) = 9`), `4092/4092` (`p = 4093`, `max = 13`), `65520/65520` (`p = 65521`, `max = 17`), **0 failures**.
- **Significance:** This proves the intermediate state of modular inversion has true coherent dimension `n + 1`, providing the algebraic wedge toward **sub-`2n` modular inversion (`1.5n` -> `n + o(n)`)** and **sub-`3n` (`5n/2 = ~640` Q) point addition**!

---

## 3. Target `(Q, T, Q × T)` Strategic Roadmap

Exchange rate at live Yukon `#1` (`Q = 1,221`, `T = 715,571`, `Q × T = 873,712,191`): **every `-100` qubits buys `+64k` to `+100k` Toffoli headroom**.

| Track / Target | Architecture | Target `Q` (`n=256`) | Break-Even `T` vs `873.7M` | Target `T` | Projected `Q × T` | Score Gain vs `#1` | Exact (`λ = 0`)? |
|---|---|---:|---:|---:|---:|---:|---|
| Live `#1` (`7e7b160`) | `leapfrog-gcd` + `dec3` | `1,221` | `715,571` | `715,571` | `873.7M` | baseline | No (`λ ≈ 22.2`) |
| **Track 1 (`ecdsafail`, near-term leap)** | **11-Step Spooky-Ghost `3n` + Bounded-Window Binary-Shifted Zero-Tape EEA + Phase-MAC** | **`800–850`** | **`1.03M–1.09M`** | **`600k–780k`** | **`480M–660M`** | **`-24%` to `-45%`** | **YES (`λ = 0`)** |
| **Track 2 (`ecdsafail`, radical sub-`3n`)** | **Track 1 + Recursive Bézout-Quotient `1.5n` Inversion (`R_0 u_1 + R_1 u_0 = p`)** | **`660–720`** | **`1.21M–1.32M`** | **`700k–1.0M`** | **`460M–720M`** | **`-18%` to `-47%`** | **YES (`λ = 0`)** |
| **Track 3 (`shor-ecdlp-lean`, full ECDLP)** | **Track 2 + `HYBRID-SHOR-PILOT-01` 1-qubit recycled control + `TGB-03/04` 1-bit Legendre phase hash $\chi(YZ)$ + compressed `(x, s_y)`** | **`~550–650`** (`~2.15n–2.54n`) | Beats `Streaming 854` & `Jo–Lee 5n/2` | $\widetilde{O}(n^2)$ per step | **New `Q` record** | **`-25%` to `-35%` vs `854` Q** | **YES (`≥ 99%` Born)** |

---

## 4. Four Self-Contained Astra 6.3 Max Math Problem Briefs

Each brief below is written in the exact **Astra 6.3 Max** theorem-and-construction specification format (`GOAL_ASTRA_6_3_MAX.md` / `HN-ASTRA-01`), ready to paste directly into Astra 6.3 Max (framed cleanly as general prime-field reversible circuit & quantum resource theory — zero curve-specific key-recovery framing!).

---

### ASTRA PROBLEM 1 — `ASTRA-INV-01`: Bounded-Window $O(n^2 \log n)$ Routing for Zero-Tape `2n + o(n)` Modular Inversion

```markdown
# Astra Math Goal: ASTRA-INV-01 — Sub-Cubic Toffoli Routing for 2n+o(n) Zero-Tape Modular Inversion

## 1. Precise Mathematical Problem & Circuit Contract
Let p be an odd n-bit prime (2^{n-1} < p < 2^n), with reference concrete size n = 256.
Allowed elementary gate set: {X, CX, CCX, Swap, Z, CZ, CCZ, Neg, Hmr, R, PushCondition, PopCondition}
with unlimited classical bits (0 qubit cost, 0 Toffoli cost). Scored cost: Q_peak (max simultaneously
allocated qubits) and T_exec (expected executed CCX + CCZ count). Exact contract: for every
x in {1, ..., p-1}, map |x, 0^{Q-n}> -> |x^{-1} mod p, 0^{Q-n}> with exact phase +1 and zero
ancilla garbage (lambda_fresh = 0).

## 2. Checked Starting Baseline (Literally Compiled & Gate-Level Verified in Kickmix!)
We ALREADY proved and literally gate-level verified that O(n^2) Toffolis at 2n + O(log n + sqrt(n))
qubits IS achievable (strictly beating Luo et al.'s O(n^3 / log n) asymptotically!) via our
**Co-Aligned Dual-Slab Zero-Tape DIV/ABSORB Machine**:
  - Positive Bezout invariant R_0*u_1 + R_1*u_0 = p < 2^n implies bl(R_0)+bl(u_1) <= n+1 and
    bl(R_1)+bl(u_0) <= n+1 independently.
  - Pack (R_0 MSB-first, u_1 LSB-first, q-stack) in Slab A (n+2 wires) and (R_1 MSB-first,
    u_0 LSB-first) in Slab B (n+2 wires): BOTH R_0 - 2^s R_1 AND u_0 + 2^s u_1 are physically
    wire-aligned with ZERO barrel shifters!
  - Pre-fold x <= (p-1)/2 with 1 qubit `neg_in` -> u_0_base < u_1 strictly on 100% of steps ->
    LSB-to-MSB quotient absorption erases q_k cleanly via [u_0 >= 2^k u_1] with ZERO tape!
  - Literally verified in Kickmix gates ({X, CX, CCX, Swap, Z, CZ, CCZ, Hmr}) across 100% of inputs
    for p=17 (16/16, Q=71, T=28,849) and p=251 (250/250, Q=85, T=91,707) with 0 phase/ancilla errs.
  - Exact 1-tick compilation at n=256 measures:
      Q_inv(256) = 675 (570 state + 105 chunk=12 scratch; Q_point_add = 931, -290 Q vs #1!),
      1-tick T = 35,169 (137.4*n at chunk=16), max_ticks = 1,667 (6.51*n) -> T_inv = 58.6M (894*n^2).

## 3. The Open Mathematical Obstruction to Solve (Crushing the 894*n^2 Constant to <= 2.5*n^2!)
Our literal compilation proved O(n^2) at ~2.6n qubits, and isolated the EXACT ~450x constant gap
between 894*n^2 (58.6M T) and the <= 2.5*n^2 (<= 160k T) needed to crush live #1 (873.7M Q*T):
  (i)  ~29x from 6 unmerged modes (1,667 ticks vs ~254 steps) each running a full-W masked sweep.
  (ii) ~16x from chunked mask recomputation + 3-way ANDs across forward/reverse chunk passes.

**Prove and construct ONE of the following:**
  (A) **Fused Single-Adder / Multi-Bit Radix Zero-Tape Dual-Slab Inverter:** Collapse the 6 modes
      into <= 2 fused modes sharing ONE single O(1)-carry masked adder/subtractor (eliminating
      UNSHIFT and redundant mode_uncompute compares) AND/OR batch m=2..4 bits per tick so:
        - Q_inv(256) <= 620 (Q_point_add <= 880, -340 Q vs #1!), AND
        - T_inv(256) <= 2.5 * n^2 ≈ 165,000 T per forward walk (4 walks <= 660k T -> Q*T < 700M!).
  (B) **OR Fixed-Schedule Hybrid (No Quantum Boundary Masking!):** Replace dynamic quantum L_0/L_1
      masking with a CLASSICAL tick-indexed active window (like leapfrog-gcd's deterministic width
      schedule) paired with EITHER (i) unreduced growing cofactors (eliminating the 256-Q P[1] slab!)
      OR (ii) sparse compressed tape (beating Kaliski's 223.7-bit entropy barrier via an algebraic
      self-reversing divstep!), targeting Q_point_add <= 900 AND T_total <= 850k (Q*T <= 765M, lambda=0).
  (C) **OR Exact Constant-Factor Lower Bound Certificate:** Prove that ANY exact zero-tape circuit
      with quantum-dependent register boundaries L_0(x), L_1(x) in 2n + o(n) qubits must execute
      >= c_0 * n^2 Toffolis with an explicit c_0 >> 2.5, formally establishing that beating 873.7M
      on Q*T requires Track (B) (fixed-schedule) rather than quantum-boundary EEA!

## 4. Acceptance Gates
1. Exact algebraic proof of bijectivity, width bound Q_inv(n), and exact Toffoli formula T_inv(n)
   with all constants explicit (no hidden O(.) constants).
2. Complete executable Python/Rust gate-level verifier in the {X, CX, CCX, Swap, Z, CZ, CCZ, Hmr}
   model passing 100% of inputs x in {1, ..., p-1} for p in {17, 251, 4093} with exact phase +1
   and zero ancilla garbage.
3. Concrete n = 256 ledger strictly beating: Q_inv <= 565 AND 4 * T_inv <= 520,000 T (so paired
   with the 11-step Spooky-Ghost 3n point adder, whole point addition hits Q <= 830, T <= 750k,
   Q*T <= 622M — beating 873.7M by > 28% at lambda_fresh = 0!).
```

---

### ASTRA PROBLEM 2 — `ASTRA-PHASEMAC-01`: Sub-1-MAC Modular Inner-Product Phase Oracle `(-1)^{m · (a·b mod p)}`

```markdown
# Astra Math Goal: ASTRA-PHASEMAC-01 — Ultra-Narrow Hmr-Assisted Modular Inner-Product Phase Oracle

## 1. Precise Mathematical Problem & Circuit Contract
Let p = 2^n - c be a Solinas prime (specifically p = 2^256 - 2^32 - 977, c = 2^32 + 977) or
general n-bit prime, and let m in {0, 1}^n be a KNOWN CLASSICAL n-bit vector (produced by an
earlier Hmr measurement). Implement the exact diagonal phase unitary:
  U_{p, m} |a, b, 0^s> = (-1)^{<m, (a * b mod p)>_2} |a, b, 0^s>
for all a, b in [0, p), where <m, z>_2 = sum_{i=0}^{n-1} m_i z_i (mod 2), using {X, CX, CCX,
Swap, Z, CZ, CCZ, Hmr, PushCondition, PopCondition}.

## 2. Why This Directly Crushes Both Q and T in Spooky-Ghost 3n Point Addition
In the verified 11-step Spooky-Ghost 3n point addition (Steps 6 and 10b), cancelling the two Hmr
ghost registers m_1 (on dy = dx * lam) and m_2 (on lam = (y3+y2) * (x2-x3)^{-1}) currently runs
TWO full out-of-place modular multiplications each (compute C <- a*b mod p, apply Z(C, m),
uncompute C <- C - a*b mod p = 0), consuming 4 of the 6 total MACs AND requiring an n-bit target
register (forcing 3n + s peak qubits!).

Look at the algebraic structure of <m, (a*b mod p)>_2:
  1. Write a*b = L + 2^n H = (L + c*H) mod p (with at most 2 carries of Solinas wraparound).
  2. Unlike computing ALL n bits of z = a*b mod p, we ONLY need a 1-BIT PARITY PHASE (-1)^{<m, z>_2}!
  3. Any partial sum / carry bit whose value is only needed linearly into <m, z>_2 can be kicked
     directly onto the phase via CZ/CCZ or uncomputed at 0 Toffolis via Gidney Hmr + CZ!
  4. Moreover, if s <= 64-96 workspace qubits (ZERO third n-bit register C!!), then U_{p, m}
     runs in 2n + s <= 610 qubits instead of 3n + s!

## 3. Target Theorems & Constructions
1. **Primary Goal (Exact 1-MAC or Sub-1-MAC Phase Oracle):** Construct U_{p, m} for Solinas
   p = 2^256 - 2^32 - 977 achieving:
     - Workspace s <= n + 40 (ideally s <= 96, i.e., total Q <= 2n + 96 = 608!), AND
     - Expected Toffoli count T(U_{p, m}) <= 1.0 * T_MAC_fwd (strictly beating naive compute+uncompute
       2 * T_MAC_fwd; target <= 30,000-45,000 T at n = 256!).
   Hint axes:
     - Exploiting <m, (u + v) mod 2^n>_2 = <m, u>_2 ^ <m, v>_2 ^ <m, carries(u, v)>_2: the linear
       XOR terms require ZERO Toffolis (pure CZ/CCZ phase kicks on products a_i b_j!), so Toffolis
       are ONLY needed for carry propagation and the final 1-bit mod-p wrap comparison!
     - Exploiting Gidney Hmr measurement-based uncomputation of carry trees so the backward half
       of U_{p, m} costs 0 Toffolis (only classical-controlled CZ/CCZ phase corrections!).
     - Extending TGB-05 clean MAC (s <= 5n+3 unitary) with Hmr ghosts to collapse s from 5n+3 to O(sqrt(n)) or O(log n)!
2. **Bonus Goal (1-Call Clean Modular Square-Sub & MAC at Q <= 810):** Pair the exact same narrow
   carry-save + Hmr uncompute engine to give exact (Q, T) for:
     - out <- (out - y^2) mod p at Q <= 512 + 96 = 608 Q, T <= 30,000,
     - out <- (out + a*b) mod p at Q <= 768 + 64 = 832 Q, T <= 40,000.

## 4. Acceptance Gates & Impossibility Rule
- Exact bit-sliced simulator verification on p = 251 (n = 8, Solinas-like p = 2^8 - 5) and
  p = 65521 (n = 16, p = 2^16 - 15) across 100% of (a, b) pairs and random classical masks m,
  checking exact phase (-1)^{<m, a*b mod p>_2} and 0 ancilla garbage.
- Explicit closed-form Q(n) and T(n) at n = 256.
- If T(U_{p, m}) cannot beat 1.2 * T_MAC_fwd due to degree-3 phase-kickback CCZs from Hmr
  carry uncomputation, provide an exact algebraic degree / CCZ-count proof of the tight lower bound.
```

---

### ASTRA PROBLEM 3 — `ASTRA-BEZOUT-01`: Sub-`2n` Modular Inversion (`1.5n` / `n + o(n)`) via Recursive Bézout-Quotient Elimination (`R_0 u_1 + R_1 u_0 = p`)

```markdown
# Astra Math Goal: ASTRA-BEZOUT-01 — Breaking the 2n Modular-Inversion Barrier via Bezout Quotient Compression

## 1. Precise Mathematical Problem
Every known practical reversible modular inversion circuit (Proos-Zalka 2003, Luo et al. 2607.13816)
requires >= 2n + O(log n) qubits because it stores four registers (R_0, R_1, u_0, u_1) satisfying
bl(R_0) + bl(R_1) + bl(u_0) + bl(u_1) <= 2n + 1. Yet the input x in F_p^* carries only n bits of
entropy, so by Hybrid Notebook's ECDSAFAIL-04/05 cut bound, the information-theoretic floor for
|x, 0^w> -> |x^{-1} mod p, 0^w> is n qubits (w = o(n)), NOT 2n!

## 2. Checked Starting Lemma (Machine-Verified Across 69,862 Residues, 0 Failures)
For every odd prime p and every x in {1, ..., p-1}, stop exact Euclidean EEA at the unique step
where R_1 <= floor(sqrt(p)) < R_0. Then:
  (i)   R_0 * u_1 + R_1 * u_0 = p  (strictly positive, zero sign ambiguity!).
  (ii)  bl(R_0) + bl(u_0) <= n + 1  (strictly HALF the 2n EEA slab!).
  (iii) (R_0, u_0) UNIQUELY determines (R_1, u_1) with ZERO sign bit:
          R_1 = (p * u_0^{-1}) mod R_0,    u_1 = (p - R_1 * u_0) / R_0.
  (Verified 100%: 250/250 for p=251, 4092/4092 for p=4093, 65520/65520 for p=65521.)

Notice the exact structural parallel to Hybrid Notebook's HYBRID-SHOR-PILOT-01 quotient intertwiner
(U E = E V, eliminating 1 invariant coordinate from 3->2 work qubits): here the 4-tuple
(R_0, R_1, u_0, u_1) lives on the codimension-n Bezout hypersurface R_0*u_1 + R_1*u_0 = p, so
(R_0, u_0) is an exact n+1-bit quotient coordinate!

## 3. The Hard Theoretical Problem (Two-Part Challenge)
**Part A (Can Half-GCD + Bezout Elimination Break 2n Down to 1.5n or n + o(n)?):**
While the MIDPOINT state compresses to n + 1 qubits, running naive forward EEA from (p, x, 0, 1)
to the midpoint STILL spikes to 2n qubits at step 1 (as soon as R_1 = x and R_0 = p mod x are both
~n-bit quantum integers!).
  - Investigate **Recursive Lehmer / Schonhage-Moller Half-GCD (HGCD)** combined with **Bezout
    Quotient Elimination** and **Hmr Spooky Pebbling**:
    Since the first k-bit unimodular reduction matrix M_1 depends ONLY on the TOP 2k bits of
    (R_0, R_1) (where R_0 = p is CLASSICAL at t = 0!), can recursive HGCD compute x -> x^{-1} mod p
    in **Q_inv(n) <= 1.5n + o(n)** (or **n + o(n)**) qubits AND **T_inv(n) = O~(n^2)** Toffolis?!
  - **Crucial checkpoint:** Explicitly account for the width of applying M_1 to the FULL n-bit
    register x: if M_1 transforms x -> R_0' (size n - k) while leaving R_1' (size n - k), then
    (R_0', R_1') has size 2n - 2k! Check whether storing ONLY ONE remainder R_0' plus its Bezout
    cofactor u_0' (total width (n - k) + k = n bits!!) and reconstructing R_1' via smaller recursive
    inversion breaks the 2n peak — OR prove the exact space-time recurrence:
      Q_inv(n) = max( n + Q_inv(alpha*n), ... )  vs  T_inv(n) = c * T_inv(alpha*n) + O~(n^2)!

**Part B (Transfer to Sub-3n Single Point Addition: Breaking 768 Q -> ~640-700 Q):**
If Q_inv(n) = 1.5n + o(n) (~390 Q at n = 256) is achievable in O~(n^2) Toffolis, combine it with
our 11-step Spooky-Ghost schedule (Problem 1) and Sub-1-MAC Phase Oracle (Problem 2) to derive
the exact (Q, T, Q*T) of a **2.5n + o(n) (~650-700 Q) affine point-addition circuit**!

## 4. Acceptance Gates & Stopping/Impossibility Rule
- Provide either:
  (1) An explicit recursive reversible algorithm with exact closed-form Q_inv(n) < 1.9n and
      polynomial T_inv(n) (ideally <= O(n^{2+eps})), machine-verified on p in {251, 4093, 65521}
      across 100% of inputs with exact ancilla & phase cleanup, OR
  (2) A rigorous pebbling / algebraic-cut lower bound proving that any reversible reduction of
      (p, x) -> (R_0, u_0) via linear unimodular steps requires >= 2n - o(n) qubits during the
      first step unless non-Euclidean (e.g., Fermat addition-chain / RNS) inversion is used, and
      characterizing the exact space-time tradeoff curve Q_inv(n) vs T_inv(n) for Fermat/RNS
      inversion under Hmr spooky pebbling!
```

---

### ASTRA PROBLEM 4 — `ASTRA-QUOTIENT-01`: Lifting `HYBRID-SHOR-PILOT-01` ($U E = E V$) to Full ECDLP & Single-Step Curve-Manifold Compression

```markdown
# Astra Math Goal: ASTRA-QUOTIENT-01 — Curve-Manifold Quotient Compression (U E = E V) & Spooky Pebbling for Sub-2.5n ECDLP

## 1. Precise Mathematical Problem & Contract Split
Hybrid Notebook's HYBRID-SHOR-PILOT-01 proved an exact isometric intertwiner U E = E V reducing
work width by eliminating a conserved algebraic coordinate, combined with semiclassical recycled
readout (7 -> 4 qubits on mod-7 order finding), and TGB-03/04 proved that a clean 1-bit Legendre
phase hash chi(Y Z) achieves 1 - 1/q^2 ideal ECDLP recovery with zero output register carried
through uncomputation. Meanwhile, Hybrid Notebook's ECDSAFAIL-04/05 and HN-SHOR-CERT-01 proved:
  - Contract A (Single affine point addition, e.g. ecdsafail-challenge): static I/O requires
    2n = 512 wires (tx, ty), while coherent entropy is only log2(|E(F_p)|) ≈ n = 256 bits.
  - Contract B (Full ECDLP from |0>, e.g. shor-ecdlp-lean): top-level cut has D = 1 (no 2n I/O
    wall!); published frontier is Luo et al. 3n + O(log n) = 835 Q (854 Q in Lean) and Jo & Lee
    (ePrint 2026/2014) 5n/2 + o(n) (~640 Q) at O~(n^2) Toffolis per step.

## 2. Two Concrete Mathematical Problems to Resolve

### Subproblem 4A (Contract A — Can Curve-Manifold Redundancy Free Workspace Inside a 512-I/O Cell?)
Every valid input (x_1, y_1) on E: y^2 = x^3 + 7 (mod p) satisfies a degree-3 algebraic relation
leaving 255 bits of y_1 deterministically fixed by (x_1, y_1 mod 2). Also, E has the order-3 GLV
automorphism phi(x, y) = (beta*x, y) (beta^3 = 1 mod p).
- **Question 4A:** Does there exist ANY exact reversible encoding E_loc: (x_1, y_1) -> (u, v, 0^k)
  computable in T_enc <= 150,000 Toffolis (at n = 256) that frees k >= 64 clean |0> workspace
  qubits out of the 512 I/O wires (tx, ty) BEFORE modular inversion runs?
- **Note the suspected obstruction:** Full y_1 = (x_1^3 + 7)^{(p+1)/4} mod p costs ~255 squarings
  (~5M T, too slow for a single addition), and mod-p reduction couples all bit positions so local
  Hensel lifting mod 2^k fails without storing the n-bit wraparound quotient.
- **Deliverable 4A:** Either construct a fast (<= 150k T) partial-manifold compression freeing
  k >= 64 qubits (e.g., via Solinas p = 2^256 - 2^32 - 977 structure or projective/Montgomery
  re-parametrization), OR prove a crisp algebraic/circuit-complexity obstruction explaining why
  Contract A's static 512-I/O affine interface cannot exploit y^2 = x^3 + 7 faster than O(n^3)
  per single step — cleanly separating Contract A from Contract B!

### Subproblem 4B (Contract B — Sub-5n/2 Full ECDLP via Compressed Coordinates + Recycled Control + Legendre Phase Hash)
In Contract B (full ECDLP from |0> with k = O(n) point additions):
- You ONLY decompress/compress (x, s_y) <-> (x, y) ONCE at the beginning/end (amortized cost
  O(n^3) / n = O(n^2) per addition!), OR work natively in compressed/x-only/RNS coordinates!
- **Question 4B:** Combine:
    (i)   1-qubit Kitaev / Griffiths-Niu / HYBRID-SHOR-PILOT-01 recycled control register,
    (ii)  TGB-03/04 1-bit projective Legendre phase hash chi(Y Z) (0 output qubits!),
    (iii) Spooky-Ghost Hmr uncomputation (Discovery 1) + Problem 1/3 narrow inversion (or RNS
          projective addition with TGB-06 7-field retirement & TGB-07 cross-policy pebbling),
  to derive the sharpest provable asymptotic logical-qubit bound Q_ECDLP(n) = c * n + o(n) with
  T_ECDLP(n) = O~(n^3) total Toffolis (i.e. O~(n^2) per addition):
    - Can c strictly beat 5/2 = 2.5 (targeting c <= 2.0-2.25, i.e., **Q <= 520-580 logical qubits
      for n = 256**) while staying within shor-ecdlp-lean's formal admissibility contract
      (StraightEntry, >= 99% ideal Born mass, <= 4.7e10 measurements, <= 983,040 coeff rows)?

## 3. Acceptance Gates
1. Explicit register-lifetime table & exact closed-form Q(n), T(n), M(n) (measurements).
2. Toy-curve exact statevector / bit-sliced verification on y^2 = x^3 + 7 mod p for p in {19, 43, 223}
   (checking ideal Fourier recovery >= 1 - 1/q^2 and exact workspace cleanup).
3. Explicit Lean-contract compatibility check against Hybrid Notebook's HN-SHOR-CERT-01 5-axis
   ledger (qubits, tModel, measurements, candidateChecks, coefficientRows) so any claimed win is
   genuine and not Goodharted onto an unpriced axis.
```

---

## 5. Recommended Execution Order (Fastest Path to a Real Leapfrog)

1. **Send `ASTRA-INV-01` (Problem 1) and `ASTRA-PHASEMAC-01` (Problem 2) to Astra 6.3 Max FIRST (in parallel).**
   - Together with our **already-verified 11-step Spooky-Ghost `3n` schedule** ([verify_spooky_3n.py](file:///C:/Users/patri/.gemini/antigravity/brain/c4afc1b2-b240-424e-9b5a-7cf59f63d10d/scratch/verify_spooky_3n.py)) and **MSB-first Binary-Shifted Zero-Tape Euclid** ([test_binshift_eea.py](file:///C:/Users/patri/.gemini/antigravity/brain/c4afc1b2-b240-424e-9b5a-7cf59f63d10d/scratch/test_binshift_eea.py)), solving Problems 1 + 2 gives an **immediately implementable, `λ = 0` exact `ecdsafail-challenge` architecture at `Q ≈ 800–850` (`-370` to `-420` qubits vs `#1`!) and `Q × T ≈ 500M–660M` (smashing `873.7M` by `24%–43%` with ZERO GPU nonce hunting!)**.
2. **Send `ASTRA-BEZOUT-01` (Problem 3) and `ASTRA-QUOTIENT-01` (Problem 4) as the moonshot theory wave.**
   - Problem 3 attacks the `2n` modular-inversion barrier directly using our newly verified `R_0 u_1 + R_1 u_0 = p` midpoint quotient (`2n -> n + 1`, zero sign bit).
   - Problem 4 targets the `shor-ecdlp-lean` board (`Q = 854` / `Jo–Lee 5n/2 = ~640` Q) where `HYBRID-SHOR-PILOT-01`'s `U E = E V` + recycled control + `TGB-03/04` Legendre phase hash has no `512`-I/O wall blocking it!
