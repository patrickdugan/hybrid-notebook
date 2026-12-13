# TGB-19 · Where the sampler beats Qiskit level 3

**CPU study · 13 December 2026 · 0 QPU runs**

The most reliable improvement came from recognizing when two Toffoli gates could share a phase correction. **Rewriting the input and keeping Qiskit's router reduced both native CZ count and modeled parallel duration in all 196 matched comparisons.** Across 40 subcircuits, the worst tested seed after rewriting beat the best native seed on each measure. This also held against Qiskit given the TGB-18 local cancellations.

A custom router helped on the two largest arithmetic regions after rewriting. On the original expanded circuits it improved both measures in **0 of 196** trials. Use the rewrite with Qiskit by default. For the point step and central readout, try the second router as well and compare actual compiled schedules. This recommendation comes from these fixtures and needs validation on new workloads.

## Results

Each cell gives the median **CZ count / parallel microseconds** across seeds. Medians for the two columns are calculated separately. Both candidates use Qiskit level 3 for native gate optimization.

| Sampler subcircuit | Native Qiskit | Rewrite + Qiskit routing | Rewrite + custom routing |
|---|---:|---:|---:|
| Complete 100-wire point step | 702,287 / 50,486.544 | 417,834 / 23,691.256 | **381,773 / 21,528.632** |
| 120-wire central phase readout | 213,101 / 15,330.908 | 111,589 / 6,262.448 | **100,710 / 5,606.360** |
| 20-wire modular adder | 1,682 / 131.984 | 889 / 66.652 | 1,042 / 66.076 |
| 26-wire measured probe | 1,708 / 132.052 | 913 / 67.060 | 1,060 / 72.704 |
| 12-wire range check | 258 / 25.080 | 105 / 11.944 | 110 / 11.520 |
| 19-wire truth-table phase control | 54,830 / 4,028.412 | 32,612 / 2,086.720 | 32,161 / 2,102.940 |

The point step saved **45.64% of CZs and 57.36% of modeled time** using the custom router after rewriting. The central phase readout saved **52.74% and 63.43%**. These percentages compare medians in the table. The two regions each used three seeds. On the point step the combined method ranged from 381,571 to 387,326 CZs, below the lowest native count of 701,110.

The other 34 cases comprise all 17 randomized reflections and all 17 measured row filters. With the rewrite and Qiskit routing, median paired reductions were 28.79% CZ and 28.69% time for the reflections, and 43.69% CZ and 49.02% time for the filters. Every one of the 85 pairs in each family improved on both measures. The filters share substantial code, so these observations should not be treated as independent samples of general quantum circuits.

## Which change matters?

A win requires a strict improvement on **both** measures for the same case and seed. A loss on both is counted separately. The remaining trials include tradeoffs and ties. Reductions here use the median of the paired percentage changes. Negative values indicate regressions.

| Candidate vs control | Wins | Losses | Median CZ reduction | Median time reduction |
|---|---:|---:|---:|---:|
| Rewrite + Qiskit vs native | 196/196 | 0 | 42.01% | 48.05% |
| Rewrite + Qiskit vs TGB-18 cancellation + Qiskit | 196/196 | 0 | 26.91% | 31.31% |
| Rewrite + custom routing vs native | 186/196 | 1 | 37.04% | 46.90% |
| Custom vs Qiskit routing on the same expanded original | 0/196 | 191 | −15.88% | −14.99% |
| Custom vs Qiskit routing on the same expanded rewrite | 10/196 | 135 | −10.91% | −3.09% |

**Routing depends on the gate stream.** On identical expanded rewrites the custom router beat Qiskit on all six large-region trials. It won only four of the other 190. The adder illustrates the tradeoff. Relative to the rewrite with native routing, custom routing added 153 median CZs while shaving just 0.576 µs off median time.

**Cross-module fusion adds a smaller, measurable gain.** Qiskit could optimize the entire coherent stream in both arms. Only the scope of the preceding rewrite changed.

| Region | Local rewrite CZ / µs | Joint rewrite CZ / µs | Reduction in median CZ / time | Pairs spanning calls |
|---|---:|---:|---:|---:|
| Point step, 88 calls | 422,845 / 24,039.848 | 417,834 / 23,691.256 | 1.19% / 1.45% | 128 |
| Central readout, 9 calls | 126,997 / 7,147.948 | 111,589 / 6,262.448 | 12.13% / 12.39% | 147 |

Each region improved for every seed. All 85 row-filter comparisons tied. Fences at Hadamards, measurements and resets prevent unsafe matches. Cross-call cancellation can erase complete pairs, so the number of surviving pairs alone does not measure total savings. For example, the readout's expanded CX count fell from 37,648 to 32,854.

**Parallelism matters even for the same output circuit.** In the point step, median summed native duration and median parallel makespan were 80.576 and 50.487 ms for native Qiskit, and 44.837 and 21.529 ms for the combined method. Both arms get the same scheduling rule. This experiment establishes a gain under that rule. It does not claim superiority over a separate Qiskit scheduler.

**Charging the interfaces preserves the large-region result.** When the caller fixes both port orders, prepend a permutation to enter the chosen placement and restore identity at exit. The conservative implementation sorts tokens along a breadth-first tree, settling leaves in reverse order. Each adjacent SWAP costs three CXs, each realized by H–CZ–H, with the H scalar retained. We serialize these transitions and charge 3 CZs and 348 ns per SWAP. This is a feasible upper bound on conversion cost. It allows neither overlap nor cancellation with the core.

| Fixed ports | Native median CZ / ms | Rewrite + custom median CZ / ms |
|---|---:|---:|
| Point step | 708,992 / 51.241 | 388,486 / 22.307 |
| Central readout | 222,512 / 16.409 | 109,989 / 6.695 |

Both rewritten methods still improved both metrics against native in all 16 paired trials with coherent external ports. The fixed-port calculation covers the adder, point, readout and truth-table phase. It excludes measured instruments, which deliver classical outputs.

## Experimental contract

The source is [TGB-18 at 856b4ac](https://github.com/patrickdugan/hybrid-notebook/tree/856b4ac025d2f9e7bf0f3c12f62e448435dad495/research/tensor_geometry/tg18_physical_cost_geometry). The study regenerated its order-17 gates and wire maps. The first complete point step occupies zero-based calls [4, 92). The extra central readout occupies [1292, 1301), between point operations 14 and 15, including the Z at 1296. The latter is a coherent phase calculation. No measurement takes place there. The 19-wire algebraic-normal-form phase is the same exponential truth-table control in every arm. Its smaller interface earns no credit against the 120-wire arithmetic.

All methods use the same induced Fez graph for each case, taking the first n sites of TGB-18's breadth-first traversal from 143. Layout entries index that list. Both directions are available for CZ. The graph is from the frozen Fez configuration. Single-qubit RZ is virtual, X and SX take 24 ns, CZ takes 68 ns and measurement takes 1,660 ns in the available calibration sample. Applying these uniform durations to all edges and assigning reset 1,660 ns are modeling assumptions. There is no feedback decision inside the selected windows. The five remote reflection wires stay locked and are read in parallel at the terminal fence. Their readouts and reserved width are charged.

Every route has a free input placement and a tracked output permutation in the main comparison. No fresh placement occurs at a call boundary. Dynamic permutations persist through all calls, including resets. Classical bit i records the ith local measurement. The other five reflection results keep their original order. Native schedules obey the emitted order on each wire and synchronize at full measurement fences. Each gate starts at the latest availability of its operands. This is the earliest feasible schedule for those dependencies, by induction on the instruction order. The model ignores crosstalk, alignment, controller delays beyond the specified gates, noise and failures. All wires remain reserved for the full makespan.

The backend is Qiskit 2.6.2 using [preset optimization level 3](https://quantum.cloud.ibm.com/docs/en/qiskit/set-optimization), basis `rz sx x cz`, approximation degree 1 and `qubits_initially_zero=False`. This keeps open coherent ports valid. Seeds 1901–1903 cover the two large cases, and 1901–1905 cover the other 38. The 1,463 compilations use the following method keys.

| Key | Input to native optimization | Placement and routing |
|---|---|---|
| raw | Original sampler CCX stream | Qiskit |
| clean | TGB-18 per-call cancellations | Qiskit |
| local | Phase-aware rewrite within each call | Qiskit |
| joint | Phase-aware rewrite across calls | Qiskit |
| expanded | Original, explicitly expanded into one-qubit gates and CX | Qiskit |
| route | Same expansion as expanded | Custom |
| lowered | Joint rewrite, explicitly expanded | Qiskit |
| both | Same expansion as lowered | Custom |

The local arm is run only for multi-call inputs. The custom router refines a seeded initial placement with two forward and backward passes over up to 1,024 CXs. It brings each CX's endpoints together by shortest-path swaps. To break choices it minimizes weighted distances of the next 12 CXs, using weights 9 through 1 followed by three more ones. A seed resolves ties. The explicit swaps enter Qiskit as three adjacent CXs with routing disabled and identity layout. All emitted CZs were checked against the graph.

## Why the relative phase cancels

On computational basis bits a, b, t, let u = t XOR (a AND b). The relative-phase Toffoli used here has the same permutation as CCX and contributes an extra factor of i raised to

```text
p(a,b,t) = ab + 2at  (mod 4).
```

A lone substitution changes coherent behavior. For instance, input 011 in Qiskit's high-to-low ordering picks up i and maps to 111. For the same ordered controls and target value u at a later gate, the second contribution is p(a,b,u). Their sum is 2ab + 2a(t + u), which is zero modulo four because t + u equals ab modulo two. Reversing the two controls can break this identity. The implementation restores their symbolic order when necessary.

Within a region of computational-basis permutations and diagonal gates, each input has one basis trajectory. A replacement leaves that trajectory unchanged. All extra phases on it are scalars, so even interleaved pairs cancel. Linearity extends the equality to arbitrary superpositions and spectators. Identical maps on each side of a measurement or reset preserve its instrument. [Phase.lean](Phase.lean) proves the arithmetic, reordering of paired contributions and an incorrect-control-order counterexample. Its scope is the phase lemma. Matching, routing and numerical synthesis are checked separately.

The matcher represents each wire as an XOR of symbolic atoms. Inputs get unique atoms. X toggles the constant, CX takes symmetric difference and CCX toggles a shared atom for the unordered pair of control expressions. Identical expressions therefore denote equal functions by induction. A fresh opaque atom replaces expressions longer than 1,024 terms, conservatively losing opportunities. A pair requires identical controls and exchanged before/after target expressions. Inverse cancellation separately requires disjoint intervening supports. Both passes stop at H, measurement and reset.

## Checks and limits

* Exact bit-sliced comparisons checked all input bits and phase exponents in every changed permutation-and-phase section through 21 active wires. This includes the adder's 1,048,576 possible input words. Hadamards, probe phase rotations, measurements and resets were compared as boundaries.
* Each large region was tested on 4,096 arbitrary bit patterns and all 1,024 padded inputs at its actual position in the arithmetic. The original tape replay checked 33,132 scratch releases. The rewrite is checked at region exits, where its external state must agree. The reference phase SHA-256 is `74c778500eb3cd5204c607c240d0182f48affcc48862bb4be2da1d584eaab33c`.
* Independent parsing of 392 custom routes verified 1,408,455 SWAPs, endpoint maps and every original expanded operation before native optimization.
* For the 17 reflections and range check, 126 native statevector comparisons used a seeded complex input over all local wires, seed 1901 for compilation and all seven applicable methods. They included initial and final permutations, retained global phase and checked terminal readout destinations. Maximum vector error was below 4.45 × 10⁻¹². These are numerical checks on selected states. Large native circuits still rely on Qiskit's synthesis correctness.
* These are CPU resource projections for specific sampler subcircuits. The entire 2,593-call phase tape and adaptive transcript were not routed end to end. No physical latency, fidelity, global optimum, full-sampler speedup or advantage over all Qiskit configurations is established.

See the [reproduction instructions](README.md), [raw runs](results/runs.csv), [case summaries](results/summary.csv) and [paired comparisons](results/pairs.csv).
