# QTP-05 · Can a phase schedule preserve two compass predictions?

**Mathematical review and proposed CPU experiment**  
Source: *TranscendgramReals: Computational Regimes, Typed Neural Compilers, and Phase-Grid Ablation*, supplied six-page PDF, and QTP-04 at `a9899e6d4308117a1ac16a7e4a68a4d123870e67`.

**Verdict.** The report offers useful ways to separate transport, memory and readout. Its proposed constants do not establish universal computational boundaries. The strongest experiment is to change the phase schedule while keeping the stored information and trained readout fixed. A repeat in the phase code, a failure to recover a state, and a wrong token are three different outcomes.

**Status.** The inputs and grid definitions are frozen for this draft. The checks below cover geometry, numerical identities and data separation. No QTP-05 confirmation predictions have been scored. This is a proposed protocol, with no external preregistration or hardware work.

## 1 · Mathematical assessment of the supplied report

### Arithmetic and dynamics, pages 1–2

* **Unitary transport.** For real time and self-adjoint H, the spectral theorem gives a unitary group exp(−itH). For unbounded H, differentiating trajectories requires the appropriate domain. The scalar exp(it) has unit magnitude, and multiplication preserves the vector's initial norm. A general H need not have a common period. For example, frequencies 1 and √2 cannot both complete a whole number of turns at any common positive time. The number i is algebraic.
* **Automatic sequences.** Adamczewski and Bugeaud's 2007 complexity theorem gives p(n)/n → ∞ for the base-b expansion of an algebraic irrational, whereas a fixed-base automatic word has p(n) = O(n). The separation is sound. A two-state Thue–Morse automaton reads the digits of the index supplied to it. A closed deterministic finite-state generator without that input eventually cycles. The theorem gives no general lower bound on the carry tape of a neural network. Linear complexity also does not identify automaticity. A Sturmian word has p(n) = n+1, and one of irrational letter frequency cannot be automatic in an integer base.
* **The scope of the constants.** The report names eight additional constants if √2 and φ count individually. Binary Champernowne normality concerns limiting block frequencies in base two. Normality can coexist with a short generating procedure. For a specified universal prefix-free machine, its halting probability Ω is uncomputable and algorithmically random. A finite lookup or computable proxy can test a compressor, but cannot certify that property. The irrationality of γ and the stated Feigenbaum constant remains open. γ is a specific harmonic-sum correction, with no general status as the price of sparse projection.
* **Golden-ratio rigidity.** Hurwitz's sharp asymptotic rational-approximation constant is 1/√5. The golden ratio is extremal in that sense, along with its continued-fraction equivalents. This gives no universal ordering of torus breakdown. KAM results require specific dynamics, regularity, small perturbations, nondegeneracy and quantitative frequency conditions. For a vector of phases one must examine integer combinations of frequencies modulo 2π. A golden-ratio term in each coordinate does not establish a useful simultaneous bound. A single real multiplier crossing −1 can indicate a flip bifurcation under additional hypotheses. It does not establish a cascade, chaos or Feigenbaum universality.

### Compiler contracts, pages 3–4

**A concrete counterexample to the transport contract.** Consider two-token attention whose rows both equal (0.9, 0.1). Such rows can arise from softmax with finite logits. Even with identity value and output matrices, the token-mixing matrix has rank one and largest singular value √1.64 ≈ 1.281. It erases one direction and amplifies another. Rotary coordinates, orthogonal weights and spectral constraints on separate projections cannot certify the complete attention update. For a claimed unitary linear map test the defect of U*U from identity. For the nonlinear recurrent core measure derivatives of the whole state update, including the tape, residual and gates. Hard support switches require finite perturbation tests too.

**Information accounting.** An exactly k-active support among F possibilities carries at most log₂ binomial(F,k) bits about the indices. The bound omits real amplitudes, values on the tape and the dense residual path. A probe's entropy drop is neither the logical information irreversibly discarded nor a direct heat measurement. The familiar kBT ln 2 bound concerns ideal erasure of an unbiased bit under standard thermodynamic assumptions. Call the proposed probe score a diagnostic until an explicit physical model relates it to dissipation.

**Stability and mechanism.** For a fixed block rR(ω), the singular values of its t-th power are rᵗ. Its maximal finite-time Lyapunov exponent per step equals log r for r > 0, independent of ω. At r = 0.94 this is about −0.06188 for every grid. A rotation by π has eigenvalue −1 with no growth. Eigenvalue proximity to −1 cannot diagnose chaos here. For nonlinear transport, use the largest singular value of the ordered Jacobian product, with the trajectory, norm and time window specified. A finite transition match of 98% measures predictive fidelity. It cannot certify exact automaton equivalence. A necessity test can also miss redundant mechanisms. The proposed numerical cutoffs need validation against negative and positive controls.

### Calibration and certification, pages 4–5

The report's 16 test passes, audit and fixes are author-reported. I checked the arguments and numerical implications in the PDF. I did not independently run the TranscendgramReals implementation or inspect its cited audit commit.

* A 4,096-symbol match is a regression test. No finite prefix establishes normality, a limiting growth rate, noncomputability or global finite-state complexity. A score of 0.008 for π cannot decide whether its continued-fraction coefficients are bounded. The reported index values require a definition and finite search budget.
* The arithmetic for the period-doubling estimate is consistent. The relative difference between 4.6563 and 4.6692 is about 0.276%. A logistic-map calibration does not transfer that universality class to a trained recurrent map.
* An enclosing Euler–Maclaurin bracket for the harmonic correction is mathematically plausible with a signed remainder theorem and consistent indexing. Outward rounding must cover input conversion and all operations. Promoting float32 to float64 only preserves the rounded input. It cannot recover lost digits. An interval can certify a property even if it does not represent an exact point.
* The displayed Möbius inversion is valid for the corresponding continued-fraction indices when the denominator is nonzero. Interval division requires an enclosure excluding zero. Refine an ambiguous floor or return unknown on budget exhaustion. An exact rational boundary may require a separate equality proof. Keep exact arithmetic, certified enclosures and numerical estimates distinct.

### Phase-grid experiment, page 6

A uniform grid with ωⱼ = 2πj/N returns to identity at N **in phase**. With common damping, Qᴺ = rᴺI. For r = 0.94 the remaining amplitude is 0.138 at 32 steps and 0.019 at 64. Neither phase closure nor attenuation establishes a task failure. The proposed lags 0, 1, 4 and 8 alone miss longer periods. Include the actual closure, its neighbors and every intervening gap. The two identity controls need distinct interventions or should be merged. Report both absolute shifts behind any selectivity ratio and define its behavior when the denominator is near zero.

A further issue is invariance. If a fixed native projector P commutes with Q, then (I−P)QᵗP is zero at every lag, including exact closure. If they do not commute, measured leakage also depends on subspace choice. Keep the projector fixed, measure this commutator and test a known invariant subspace. Low transfer at one step has several possible causes, including weak readout and poor alignment. The PDF gives a proposed test without Phase 2 task results.

## 2 · What QTP-04 actually tells us

QTP-04 evaluated a single two-qubit readout of an already computed four-coordinate state. It supplied neither a recurrent quantum memory nor multiple transport frequencies. Its results therefore motivate a new intervention but cannot establish which frequency schedule is best.

| Paired QTP-04 comparison | Mean difference, points | 95% paired interval |
|---|---:|---:|
| Full phase minus local refit | +0.765 | −0.139 to +1.770 |
| Full phase minus frozen deletion | +2.903 | +0.325 to +6.811 |
| Full phase minus classical sine | +0.145 | −0.888 to +1.156 |

The largest apparent loss came from deleting a fitted operation. Three starts accounted for 2,563 of 2,854 net lost hits. Since RZZ(π) = −i Z ⊗ Z, deletion can remove useful local phase changes. Preserving just the nearest product gate reduced the loss to **0.397 points** in an exploratory check. Replacing the joint readout distribution with the product of its own marginals changed 317 of 98,304 choices. That control still depends on the full circuit.

**Implication for QTP-05.** Freeze the local-only readouts and change how two states are transported. Use the full and classical sine heads as checks on dependence on the decoder. Test a recovery procedure separately. This distinguishes a useful choice of coordinates from a fundamental information advantage.

## 3 · QTP-05 protocol

**Question.** When two frozen compass states share a memory, does the report's detuned schedule preserve the correct token more often than the uniform schedule at long delays, including delays away from exact uniform repeats?

This is a controlled adaptation of the report's phase-grid idea. It does not implement the proposed transformer, ATG/BPD swaps or a hardware experiment. There is no training on the new cases. The selected grid parameters, decision threshold and controlled memory below are design choices for this experiment.

### Observations and frozen heads

Use the QTP-04 synthetic compass recurrence and four-way teacher, including scaling by (4, 4, 128, 128), class order east, north, south, west and the original tie rule. Compute each target on the original state only. Never pass labels, teacher scores or pristine states to a tested memory decoder. Use the clean states only for writing, ground truth and reference checks.

All four seventh steps have already appeared for each of the 1,536 eligible held-out roots. Each root has 11 unused eight-token prefixes. NumPy seed 517007 shuffles the roots into three disjoint panels of 512. For each root, permute the 256 possible length-four suffixes and take the first two with distinct seventh steps, unused eight-token prefixes and globally unused final states. The resulting 3,072 length-ten sequences have no eight-token prefix or final state in common with the 10,240 historical examples. These are new continuations of reused held-out roots. The population is conditional on that design.

Use all 32 QTP-04 local refits, seeds 3001–3032, as the primary readouts. Replay the archived 31-parameter phase and 31-parameter sine fits for secondary contrasts on A, B and C. Preserve each model's clean score as a baseline. Do not refit, tune an offset, select a seed or substitute a grid after scoring.

### One memory, two queries

Write state x into all eight complex channels, advance g steps, then add state y. Each channel is a complex four-vector. Storage is 64 real scalars in total. Store no separate copies of x and y in the tested memory. The query gives the write position and gap, never the token.

    zⱼ = rᵍ exp(i g ωⱼ) x + y
    K(g) = meanⱼ cos(g ωⱼ)
    a = meanⱼ Re[exp(−i g ωⱼ) zⱼ] / rᵍ = x + r⁻ᵍ K(g) y
    b = meanⱼ Re[zⱼ]                    = y + rᵍ K(g) x

Feed a to the frozen head for the older token and b for the newer token. Write both orders (x,y) and (y,x) and average both query positions in each order. At r = 1 the reversed order duplicates the two results, so count the pair once. The formula exhibits the contaminating term exactly. Use complex128 for the direct path and cross-check against the real formula before any shortcut. Do not clip or renormalize contaminated states. Record out-of-range coordinates. Keep all examples, including teacher ties.

### Phase schedules

Use m = 8, j = 1,…,8, N = 32, angular band [π/16, π/2], nominal horizon 16 and all integer gaps 1 through 64. The grid file fixes the actual angles. The nominal horizon serves as a reference window, with no training horizon for this memory.

| Arm | Fixed schedule |
|---|---|
| A · Uniform | ωⱼ = 2πj/32 |
| B · Geometric | ωⱼ = (π/16) 8^((j−1)/7) |
| C · Detuned | ωⱼ = (π/16) [1 + 7 frac(j/φ + 0.01 frac(√pⱼ))], α₀ = 0, first eight primes |
| D · Random reference | 32 fixed independent eight-frequency draws uniform in the same band, NumPy seed 518008. Average the accuracies across grids. No best-grid selection. |
| Identity | All frequencies zero. At unit damping both queries give the sum. |

The grids use a common permitted band. They differ in spacing and realized endpoints. Any superiority here concerns the specified schedules. It does not isolate a number-theoretic cause. Varying α₀ or the prime perturbation after observing results would require a new test.

### Controls that can falsify the explanation

1. **Clean and single-write controls.** With the other write zero, each addressed state must be recovered within 1e−10 absolute error. Verify predictions against the clean path and report any numerical ties. Include two directly stored four-vectors as an exact, cheaper eight-real-scalar baseline.
2. **Deliberate collision.** For A at g = 32 or 64 and r = 1, both reads equal x+y. On pairs with different true labels, the same deterministic head must score at most 50% across the two queries. Failure of this check indicates leakage or a numerical implementation error. Enforce the exact identity at known full turns. For equal labels the bound does not apply.
3. **Fixed linear recovery.** For distinct phase codes, recover both inputs from the same two reads, with no fitted weights.

       x* = (a − r⁻ᵍ K b) / (1−K²)
       y* = (b − rᵍ K a) / (1−K²)

   Flag 1−|K| ≤ 1e−10 as unresolved. Report failure counts and the raw matched-read score as fallback. Never skip failures in the aggregate. For nonsingular cases check maximum state error and clean-token agreement. At r = 1 the Gram condition number is (1+|K|)/(1−|K|). If predictions recover after inversion, the loss was interference under the fixed read rule. Singular linear mixtures need not imply impossibility for an arbitrary decoder with a restricted discrete prior.
4. **Damping stress.** Use r = 1 for the primary comparison and r = 0.94 as a secondary stress test for A, B, C and identity. Report older and newer queries separately. Compensating for decay amplifies the unwanted write by a factor of about 52.5 at gap 64. Attribute this to the write/read model, with no inference about chaos.

### Outcomes and decision rule

Use top-1 accuracy on original teacher labels. Within a root, average both queries, both write orders and the specified gaps equally. Then average over roots, panels and paired starts. Work in percentage points. Record first-choice disagreements, true-class probability minus strongest rival on disagreements, clean-to-memory changes, state reconstruction errors and per-gap signed overlap. Show the complete gap curve. Report teacher-discordant pairs separately as a diagnostic only.

**Primary contrast.** C minus A, unit damping, local head, gaps 17–64 excluding 32 and 64 (46 gaps). This is the test of performance beyond the two exact collisions. Predeclare a practically meaningful gain of 0.50 percentage points for this draft. This threshold is a design choice, not a power calculation.

* Support a useful gain only if the pooled two-sided 95% lower endpoint exceeds +0.50 points, each panel mean is positive and the mean over all 48 long gaps is also positive.
* If the upper endpoint is below +0.50 points, rule out a gain of the proposed size for this protocol. An upper endpoint below zero additionally supports harm. Otherwise call the result unresolved. Report a mixed panel or all-gap result even if the interval clears the threshold.
* Report the complete long window, gaps 32 and 64 alone, short window, C versus B and the mean of D, decoder changes and recovery controls separately. A win confined to exact collisions is a schedule-specific aliasing result. If random schedules perform similarly, the experiment gives little basis for privileging the golden-ratio construction. Treat these secondary analyses as descriptive. Gap 59 was noticed in the design check and has no separate confirmatory status.

Use 10,000 crossed percentile bootstrap draws (NumPy seed 53091). Independently resample 32 starts and 512 roots within each panel with replacement. Share the start draw across panels and the root draws across all starts and arms. Keep all gaps, both queries, both write orders and both siblings together. Use the 2.5th and 97.5th percentiles. Include paired seed wins/ties/losses and a seed-only t interval. The analysis conditions on the fixed grids and training set. There are 32 starts and 1,536 held-out root clusters. Repeated gaps add no independent roots.

**Cost.** CPU only, zero shots and no backend calls. Time an interleaved single-pair path for A, B, C, identity, direct storage and the exact teacher, separately from vectorized accuracy scoring. Include both recurrent states, scaling, writes, g explicit rotations, both reads, optional inverse, all four scores per token and argmax. Report median and p95 per pair, memory and setup costs. Report closed-form jump timing separately. The exact teacher evaluates all four scores. The larger memory and known write times preclude a decoding speedup claim from accuracy alone.

## 4 · Design checks before scoring

![Absolute memory overlap on the three fixed phase schedules](geometry.png)

| Grid | K(32) | K(64) | RMS overlap on 46 primary gaps | Largest absolute overlap there |
|---|---:|---:|---:|---:|
| A | 1.000 | 1.000 | 0.181 | 0.572 at 33 |
| B | 0.095 | 0.247 | 0.225 | 0.572 at 62 |
| C | −0.123 | −0.091 | 0.275 | 0.895 at 59 |

The detuned schedule avoids both exact uniform repeats, yet its largest off-period overlap is higher in this example. At gap 59 the unit-damping condition number is about 18.0. This is a near-collision for a specific finite grid and read rule. It is neither a universal theorem about detuning nor a token-accuracy result. The check uses the chosen offset and grid size, which the PDF did not fix.

The supplied checker regenerated the inputs, verified digests and tested 4,608 schedule–gap–damping combinations using independent artificial vectors. It detected 132 singular combinations, as expected from the identity arm and the uniform grid's two exact repeats. All remaining two-write inversions recovered both vectors to within 1e−10. These tests do not establish the accuracy hypothesis.

## 5 · Materials and scope

The package includes this review, a chart, an input generator, a preflight checker, the actual pairs and grids, and a subset of the MIT-licensed QTP source with historical CSVs and fits. The source is pinned to the QTP-04 report commit. The supplied PDF itself is not redistributed. Its SHA-256 is `e200c46e8290509f4e5c1aa61e1cc328510c101a28f4bc16690b5d59de6544da`.

Run the following from the extracted package in a Python 3.12 environment with NumPy 2.5.4 for the preflight. The optional plot uses Matplotlib. The checker does not run a prediction benchmark.

    python check.py

Mathematical reference points include Adamczewski and Bugeaud, *On the complexity of algebraic numbers I. Expansions in integer bases*, Annals of Mathematics 165 (2007), 547–565, [DOI 10.4007/annals.2007.165.547](https://doi.org/10.4007/annals.2007.165.547), and Allouche and Shallit, *Automatic Sequences* (2003). The transport identities above follow directly from the displayed two-write model.
