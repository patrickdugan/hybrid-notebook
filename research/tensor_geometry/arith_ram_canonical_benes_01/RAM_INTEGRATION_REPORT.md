# Full signed RAM integration and cut-sensitive precision accounting

## Results and decisions

The unscaled telescoping sorter now runs inside a full finite bounded-RAM trivalent compiler. The implementation is a JavaScript port of the pinned Python G2 verifier, with the seven memory slots per step, explicit instruction fetches, all fifteen opcodes, signed terminals, read-only input/code checks, canonical padding, and sorted memory consistency preserved. The original Python compiler and its receipts are untouched. The port reproduces the parent MUX-bitonic physical gate count, wire count, and per-primitive gate histogram for all eleven G2 programs. All 31 pinned program/input results agree.

Two one-step full signed tensor contractions were evaluated exactly by enumerating every nonzero-capable source assignment, using proven ROM/padding and routing support restrictions. A two-step canceling computation was checked by exhaustive original trace-source enumeration and an independent exact routing support sum; the complete physical graph was also evaluated on positive/negative routing terms and malformed traces. Larger corpus results use the proven pointwise sorter identity plus exhaustive legal guess paths and physical canonical-section checks, rather than a generic all-source contraction.

The precision audit proves a conservative raw path bound after arbitrary internal edge cuts in a deterministic-source trivalent graph. The new unscaled compiler improves this bound and removes the dyadic denominator relative to the previous dyadic compiler. Deterministic bitonic still has a substantially better free-source precision budget. No improvement to the asymptotic exponent, spectral gap, or actual constants of the arithmetic tensor geometry induction is established.

Pinned parent campaign: https://github.com/patrickdugan/hybrid-notebook/blob/27e3ac6ee3b37507c572bd306ea588130e063bc5/research/tensor_geometry/arith_ram_diagonal_01/REPORT.md

Pinned preceding telescope theorem: https://github.com/patrickdugan/hybrid-notebook/blob/9b96d9e1763bb4743b6e19a129874823514f0055/research/tensor_geometry/arith_ram_canonical_benes_01/TELESCOPING_REPORT.md

Pinned manuscript: https://github.com/openai/math/blob/2c4c41bc28c6b9ea621a8ca587988cfff55c269c/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex (in particular lines 2600–2618, 2727–2764, 2776–2856, and 5050–5100). We inspected the TeX source at that commit, including the trivalent program definition, unique auxiliary witness requirement, bounded-computation verifier, Lemma digits, and the SIMD permutation-network construction. The numerical examples below are derived here; the manuscript does not supply these particular finite budget values.

New code and receipts are pinned at a53b38a5bbe9995e2a7c2a325f92e4bf59d5ec7b. All tests are CPU-only. The local container's Node 22.16.0 cannot fetch GitHub (git ls-remote exited 128, "Could not resolve host: github.com"); Lean was unavailable. The executed tests use the GitHub-connected V8 environment. The Python parent compiler was not re-executed. Its stored exact contraction and structural receipts are the independent baseline.

## 1. Integrated signed RAM compiler

Files:
- full_signed_ram.js: complete finite compiler and independent operational trace enumerator.
- ram_sort_fragment.js: the routing API extracted from the preceding pinned telescoping_normalizer.js, through its route() definition, with only a small export wrapper appended. No changes to the archived previous source or algorithms.
- RAM_G2_FIXTURE.json: eleven G2 program specifications transcribed from the pinned g2_run.py, and expected results and per-gate statistics copied from the pinned G2 receipt.

The finite port uses W-bit words (4 <= W <= 6, with tested fixtures at W=4), memory of size 2^W, and a fixed cap. Program words and declared input words are read-only. Open inputs are the same LSB-first word layout as G2. The port deliberately retains the parent's explicit initial-memory MUX tables, so it is a faithful finite reference compiler, not an assertion that those tables cost poly(W) for arbitrary W. An all-read-only address space with ro_end=2^W is handled explicitly, avoiding W-bit wraparound.

Each step has eight free source words in the fixed order

    guess, fetch0, fetch1, fetch2, fetch3, read1, read2, write-before.

Seven record slots are generated: four instruction reads, two data reads, one write. The fetched words must equal initial ROM values; every unused guess/read/write-before word is forced to zero. After halt all source words are zero. In the graph, each record has key (time, address, pad) in LSB-first order and payload (write, before, after). The unique fixed slot timestamp preserves the order of all real accesses, even when two records address the same word. Pad records have canonical zero address, write flag and values; their distinct timestamps place them in a unique order after all real records. The record count is padded to a power of two.

The compiler first checks every processor transition, including the PC bound, legal opcode/arguments and guess-width constraints. The sorting block then operates on the actual record wires. The memory checker enforces the read-only boundary and read equality, and matches the before word to either initial memory or the preceding after word at the same address. Terminal SIGN_2BIT contributes +1, -1, or 0, with cap exhaustion/rejection zero. It is the parent's arity-two integer table [0,1,-1,0]. All other raw factors are deterministic generators or constraint/phase tensors from the prior builder. Every physical graph is checked for at most three legs and degree-two internal edges.

The four matched arms differ only in sorting: original MUX Batcher, XOR Batcher, telescoping with two-wire direct base, and telescoping with direct inverse-elimination bottom cutoff 16. The two deterministic bitonic arms require no strict-order constraint, since their fixed network sorts correctly. The signed arm includes strict sorted-key pins, which force one permutation thanks to unique timestamps. Copy3 trees and all free sources are charged.

### Pointwise replacement theorem

For a fixed assignment to original trace-source words and open input pins, all generated chronological records and the terminal state are determined. The required output order is a unique permutation. By the preceding telescoping theorem the sum over every internal sorter witness giving that order is exactly one, for arbitrary payload bits. Every other permutation violates strict ordering. The downstream memory/terminal factors depend only on the sorted records and the original terminal state. Thus summing the new auxiliary sources gives the same integer factor on every original trace assignment as the old deterministic sorter. This includes invalid traces: their downstream or processor factors vanish independently of routing.

For the original trace relation, fix the program's sequence of legal guesses. Induction through the chronological trace determines the actual fetch/read/before values. Sorted memory consistency is equivalent to the chronological last-write relation because the permutation preserves every record and strictly orders by address and unique time. All unused and post-halt source words are pinned. Therefore the original source fiber of a legal computation remains one trace, and illegal or rejecting computations contribute zero. The new sorter preserves its signed *weight* exactly; it generally gives multiple physical auxiliary assignments, some with negative signs. Consequently this theorem preserves the contracted tensor, not the literal one-witness property used in the manuscript's description of deterministic auxiliary checks.

### Pinned parent comparisons

All 11/11 parent total gate/wire counts and all 11/11 primitive histograms reproduce exactly. Results for representative three-step and two-step programs:

| Program | Parent MUX | Matched XOR bitonic | Pure signed | Cutoff-16 hybrid |
|---|---:|---:|---:|---:|
| guess2_add_open_sign | 102443 | 83723 | 62403 | 61121 |
| guess2_sub_cmplt_cancel | 102443 | 83723 | 62403 | 61121 |
| indirect_load_sign | 39288 | 33368 | 27668 | 27027 |
| indirect_store_then_sign | 39284 | 33364 | 27664 | 27023 |
| branch_jz_halt | 39288 | 33368 | 27668 | 27027 |
| explicit_reject_halt0 | 39292 | 33372 | 27672 | 27031 |
| sub_wraparound_sign | 39284 | 33364 | 27664 | 27023 |

For the three-step ADD program, the actual complete hybrid graph contains 61,121 physical trivalent factors, versus 83,723 for matched XOR bitonic: 27.00% fewer. Versus the original MUX graph, the reduction is 40.34%. For the two-step LOAD program, the full hybrid (all direct at 16 padded slots) contains 27,027 factors versus 33,368 for XOR bitonic. These are literal full graph counts, not the large G7 composite estimate or a runtime speedup.

The 31 program/input cases cover guesses, add/subtract, XOR/AND, compare, load/store, conditional/unconditional jumps, shifts, terminal signs, rejection and cap exhaustion. The independent operational enumeration matches all stored G2 values. Across four complete graph arms, 288 canonical-section physical assignments reproduce the individual legal path signs. The two cancellation cases remain exactly zero. The 86 negative controls include stale reads, wrong write-before, ROM fetch changes, forbidden guess bits, post-halt padding, illegal writes, and invalid programs. Some broad invalid-program tests also end with zero terminal sign; the isolated ablations below are stronger evidence of the specified predicates.

## 2. Complete and factorized exact contractions

The small exact-contraction procedure first eliminates original source assignments that are provably zero by the ROM equality and unused-source pins. For each remaining trace assignment, compute its actual record keys from the chronological prefix. Enumerate all switch vectors realizing the demanded sort permutation: enumerate the outer orientation mask, require bijective child permutations, derive last switches, enumerate every permitted common component label, and recurse. Below a direct cutoff the canonical switch vector is unique. The local sign in this independent support enumerator is the product of (-1)^r over components. Assignments outside this enumerated support have zero weight by the strict-order and label constraints, not by sampling.

For the two cap-one programs, evaluate every enumerated free-source vector against the full compiled physical graph, including the actual memory and terminal tensors. This is exact contraction with support pruning; deterministic generated wires are assigned uniquely, and every physical factor is multiplied.

| Program | Original source candidates | Evaluated routing/source assignments | Positive | Negative | Zero | Exact contraction |
|---|---:|---:|---:|---:|---:|---:|
| halt_positive | 1 | 945 | 473 | 472 | 0 | 1 |
| sign_reads_code | 16 | 336 | 10 | 11 | 315 | -1 |

The one-step positive HALT has 945 nonzero signed physical assignments (473 positive, 472 negative). This is an explicit complete-RAM counterexample to treating the new sorter as an existential one-witness verifier. For SIGN reading the instruction word at address zero, the 16 possible read-source words are all tested; the incorrect reads fail sorted memory consistency.

For the two-step GUESS-one-bit then SIGN program, all 512 original trace candidates remaining after ROM and padding pins were evaluated in three complete graphs: XOR bitonic, direct canonical, and signed hybrid (cutoff 8). The only variable original words are the one-bit guess, the 4-bit write-before and the 4-bit subsequent read. Exactly two candidates survive, with signs +1 and -1. All 510 other assignments reject. The sorting permutation is fixed for all candidates. The independent routing support enumerator evaluates 20475 assignments for that permutation, 10238 positive and 10237 negative, with net one. The full graph agrees on 512 sampled actual signed terms across valid and stale-source paths. By the pointwise replacement theorem this is an exact factorized contraction of zero. We did not enumerate the full Cartesian product of all original and routing source bits.

### Predicate isolation

The test-only graph copy replaces the indicated implication sinks by a two-leg all-ones table, preserving every other wire, table, and source value. The crafted complete traces otherwise terminate with +1. Each becomes accepted after exactly its indicated class of predicates is disabled:

| Program | Predicate ablated | Original | Ablated |
|---|---|---:|---:|
| all_rom_write_then_halt | read_only | 0 | 1 |
| illegal_opcode_then_halt | opcode | 0 | 1 |
| illegal_shift_then_halt | shift | 0 | 1 |
| illegal_guess_width_then_halt | guess_width | 0 | 1 |
| pc_outside_program | pc | 0 | 1 |

The existing G2 asymmetric-free-bit negative control was reproduced in the full signed compiler. The balanced signed program has value zero. A free bit only on positive paths changes it to +2; pinning the bit restores zero. This confirms that signed preservation has not eliminated the need for careful source-fiber accounting.

## 3. Precision under cuts: a deterministic-source lemma

The manuscript's Lemma digits (lines 2776–2856) asks for the sum of absolute integer path weights over all settings and all free cut indices *before* applying each dyadic scalar. The exact maximum absolute mass for an uncut fixed permutation is not generally a bound after cuts. Cutting both ends of a wire removes its equality constraint.

Consider a finite trivalent graph with fixed open inputs and F free binary source bits. Logical generators have exactly one output bit for each input pattern, unit weight, and topological ordering. Every logical signal's physical incidences form a connected COPY3 tree oriented away from its unique source. Other factors are sinks (including sign factors) of absolute value at most one. The graph may have terminal ONE sinks; they add no free source. Cut any C distinct internal binary edges, treating the two cut ends as independent indices.

**Lemma (raw absolute path bound).** The sum over all internal assignments and both ends of the C cuts of the absolute path weights is at most 2^(F+C).

Proof. Orient the generator DAG and all COPY3 trees from their drivers. The upstream half of a cut edge remains a forced output of its source or copy generator; the downstream half is one new independent binary input. For any assignment of the F original free sources and these C downstream cut bits, propagate in the existing topological order, copying along intact pieces of each tree. Every uncut internal bit and every upstream cut end is determined uniquely. Constraint and signed sinks can reject or assign an absolute weight at most one. Thus at most 2^(F+C) assignments have nonzero weight, each of magnitude at most one. The argument counts arbitrary settings of both cut ends; it does not assume the cut tensors are nearly equal, retain their old support, or respect the required permutation. If there are extra unfixed external pins, free descriptor bits or original trace sources, add them to F as appropriate, or account for the number of settings separately. A uniform bound may use the total internal edge count for C. This is independent of the requested approximation rates when the graph/size budget is fixed.

The audit inspects the actual graph: every logical signal has exactly one driver; generators have unique outputs and are ordered; the physical COPY3 incidence forest is connected and acyclic with w=2c+1 physical wires per logical signal's c copy factors. In the exact oriented contraction, each wire input reads its closest downstream cut bit if cut on the path from its driver, and otherwise the propagated source value. An independent brute-force physical-edge contraction, splitting both endpoints at each cut, verifies the oriented sum on all cuts of size at most two in three small graphs, for both input assignments (174 checks). A two-factor deterministic example has uncut absolute mass 1 and cut mass 2, attaining the bound. An actual four-record signed sorter was tested on 123 cut cases (including three uncut controls), and the same structural conditions were checked on 6 complete RAM graphs.

| Fixed permutation | Uncut absolute mass | Maximum observed cut mass | Cut cases exceeding uncut mass |
|---|---:|---:|---:|
| 0,1,2,3 | 3 | 12 | 26 |
| 0,2,1,3 | 1 | 8 | 18 |
| 3,2,1,0 | 3 | 12 | 20 |

These are finite examples of the distinction between raw cut-path weights and final normalized tensor entries. They justify using the raw bound in a substitution ledger rather than the earlier exact uncut maximum. The larger RAM graphs were structurally audited, not contracted across all cut sets.

## 4. Quantitative comparison at the previous G7 scale

The following ledger uses the matched 16,384-access sorter models from the prior receipts. It concerns the normalizer block with fixed input pins and excludes the common original RAM trace and any additional descriptor/settings budget. Source counts for the dyadic arm are reconstructed from its actual fixed per-level hybrid coefficient choice. Every ordinary binary switch contributes one free bit. The former dyadic upper levels add the fixed component labels and Catalan/finite-difference sources; lower direct subtrees add only switch bits. The new telescope needs no coefficient bits. The parsimonious upper levels carry root and rank words. The original deterministic Batcher arm has no free sorting sources.

| Sorter model | Composite gates | Free source bits F | External denominator exponent B | log2 exact uncut scaled absolute maximum |
|---|---:|---:|---:|---:|
| deterministic_bitonic | 889880332 | 0 | 0 | 0.000 |
| inverse_parsimonious_cut64 | 407774732 | 1466368 | 0 | 0.000 |
| inverse_dyadic_cut32 | 316491344 | 1132443 | 146945 | 761480.539 |
| telescoping_cut16 | 306588400 | 917504 | 0 | 660563.358 |
| telescoping_cut32 | 306751216 | 884736 | 0 | 631167.839 |

For a single replacement error tensor on the C cut wires, let its entries be multiples of 2^Q (high error) or have absolute magnitude at most 2^-q (low error). If the block has an external scalar 2^-B, the resulting high error is divisible by 2^(Q-B); the absolute low error is at most 2^(F+C-B-q). To achieve target high divisibility 2^z and low bound 2^-z it therefore suffices to have

    Q >= z+B,
    q >= z+F+C-B.

The statement presumes integer remaining factors and a single stated dyadic scalar; multiple substituted factors require the full two-error expansion and the denominator height of all other factors. For equal cut counts, the cutoff-16 signed compiler removes 146945 extra high-precision bits and saves 214939 raw path-budget bits or 67994 sufficient low-precision bits after accounting for the previous scalar. The bitonic arm still has much lower conservative raw and low error budgets. Its uncut exact mass is one. The prior parsimonious arm also has exact uncut mass one, despite its large worst-case conservative cut bound. A larger conservative bound is not a proof that a corresponding amount of precision is necessary.

At C=16,384, for illustration:

| Sorter model | Raw cut-path log2 upper | Required extra high bits | Sufficient extra low bits |
|---|---:|---:|---:|
| deterministic_bitonic | 16384 | 0 | 16384 |
| inverse_parsimonious_cut64 | 1482752 | 0 | 1482752 |
| inverse_dyadic_cut32 | 1148827 | 146945 | 1001882 |
| telescoping_cut16 | 933888 | 0 | 933888 |
| telescoping_cut32 | 901120 | 0 | 901120 |

## 5. Lemma digits: conditional finite instantiation and scope

The source manuscript sets a bound 2^(b U) on the absolute remaining integer paths (before scalar restoration), with total substituted multiplicity at most b U and 1<=z<=b U. Its sufficient rates in the stated order are

    c_L delta/q_* >= 5b+1,
    c_H delta/q_* >= (c_L+M)b+3b+2.

Use the preceding raw source/cut bound to choose b without referring to c_L or c_H. As a deliberately finite illustration take U=z=C=16,384, q_*=1, delta=1/8, assume total substituted multiplicity <=C and no other free sources or descriptor multiplicity. M remains the manuscript's unknown template constant, rather than being assigned an invented value. Taking the ceiling of max(F+C,C,z)/U gives the following sufficient rates:

| Sorter model | b | c_L | Sufficient c_H |
|---|---:|---:|---:|
| deterministic_bitonic | 1 | 48 | 424 + 8 M |
| inverse_parsimonious_cut64 | 91 | 3648 | 2657944 + 728 M |
| inverse_dyadic_cut32 | 71 | 2848 | 1619384 + 568 M |
| telescoping_cut16 | 57 | 2288 | 1044712 + 456 M |
| telescoping_cut32 | 55 | 2208 | 972856 + 440 M |

This exercise respects the low-before-high order of the manuscript and illustrates the reduction relative to the dyadic arm. It is not an evaluation of the manuscript's actual U, z, delta, M, cut sizes, or full descriptor space. In particular U=n in this finite table would not generally make b uniform as n tends to infinity. To apply the asymptotic lemma, the actual full program/descriptor/cut budgets must make b independent of the requested precision (and appropriate for the theorem's uniform limit). Extra original trace-source bits and settings must be charged. A trivial graph-size bound F+C=O(size) remains available if U controls that size, but this does not establish the paper's particular compression hypotheses or constants.

The unscaled signed block is a legitimate integer trivalent tensor, so pointwise exact signed equality suffices wherever a downstream lemma depends only on its contracted tensor. The paper explicitly chooses deterministic auxiliary checks with unique physical extensions; wherever the proof uses that stronger property, or the absolute weights of partially cut paths, substituting the new signed sorter requires a new audit. Its extra source mass can worsen a precision estimate versus the deterministic original even when its gate count is smaller. We have not changed the geometric acceleration theorem, SIMD descriptor construction, cube-exclusion gap, or final denominator bound on the low-spectral tensor C. Neither the source's proof nor a new asymptotic improvement follows from these finite tests. The total O(n log^2 n) bit-gate target is still open.

## 6. Verification and replay

| Check | Result |
|---|---:|
| Parent complete graph gate/wire/histogram matches | 11/11 |
| Pinned program/input results | 31/31 |
| Physical canonical-section path controls | 288 |
| Full-RAM negative source controls | 86 |
| Exact cap-one complete graph support assignments | 1281 |
| Two-step original candidates, each checked in three graph arms | 512 |
| Independent two-step routing support assignments | 20475 |
| Integrated signed support samples | 512 |
| Isolated predicate ablations | 5 |
| Oriented vs brute-force physical edge cut comparisons | 174 |
| Actual four-record sorter cut cases | 123 |
| Complete RAM structural cut-bound audits | 6 |

The parent G2 receipts include independent Python generic exact contraction for the original eleven programs. This turn reproduces their structural statistics exactly and matches their signed values via the finite port, with the particular complete/factorized enumerations described above. No new generic Python contraction, Lean kernel proof, large G7 physical graph, or garbled-circuit timing was performed. AGENTS.md was absent in the repository root and inspected ancestor directories.

Replay in a directory containing the verified parent and new payload files, Node.js 18+:

    node full_signed_ram.js > replay-full.json
    diff -u FULL_RAM_RECEIPT.json replay-full.json
    node ram_fiber_audit.js > replay-fiber.json
    diff -u RAM_FIBER_RECEIPT.json replay-fiber.json
    node cut_precision_audit.js > replay-cut.json
    diff -u CUT_PRECISION_RECEIPT.json replay-cut.json

The next useful gate is a literal-multiplicity compiler versus unscaled signed compiler tradeoff under the manuscript's actual substitution motifs, with an independently audited map from full SIMD program size and cut-index budgets to bU and descriptor height. Where possible, group intact normalized modules before cutting; any grouping claim must preserve the required locality/description budgets. A general O(n log^2 n) total bit-gate checker remains a separate research target.
