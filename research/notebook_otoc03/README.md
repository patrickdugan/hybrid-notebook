# NOTEBOOK-OTOC-03: Exact adaptive region merging

Status: finite CPU exactness and structural resource audit. Parent: [OTOC-02](https://github.com/patrickdugan/hybrid-notebook/tree/f46cb63ed90218f11dcc36247d03d537ffedf921/research/notebook_otoc02). No hardware submission or reproduction of the authors' circuit archive.

## State-independent rule

Start with a partition into four-site regions, each with a fixed known charge. Maintain allowed charge sets S_R and the basis of all bitstrings in region R with charge in S_R. A region has D_R = sum_(q in S_R) binomial(|R|,q) states, encoded in ceil(log2(D_R)) wires. The total register is the product of these encodings; all padding has zero amplitude.

When a two-site conserving gate spans two regions A,B, replace them with the union, with charge support S_A+S_B (Minkowski sum). Each product-basis label maps injectively to a unique union-basis label by taking its bitwise union. Before butterfly X_B, replace the affected region's charge set by the union of its adjacent valid charge sectors. The map is the basis permutation induced by X_B. Both transformations extend to a permutation on max(old local width,new local width) wires, adding zero wires when required and releasing high zero wires on shrink. Existing regions remain entangled; no measurement of charge or amplitudes is performed. For this ideal rank-index construction, any unused basis states are completed with fixed points and path-closing arcs, giving a total bijection.

Inductive invariant: the full state is in the image of the current product encoding. Within-region conserving gates act as closed one- and two-dimensional blocks. At a merge or butterfly, the injection preserves every amplitude, including its complex phase. The middle Z and product local charge phase sign are exact diagonal operations. The half-difference of normal and phase-toggled settings therefore reproduces the coherent residual. This proof removes the state-dependent amplitude oracle of OTOC-02 at the cost of potentially large support expansions. No demotion policy is tested. A circuit-independent physical advantage does not follow.

## Protocol and test scope

The original larger sweep including 16-site circuits hit the execution time limit before committing. The completed amplitude pilot uses (N,block width)=(8,4),(12,4), depths 3 and 7, seeds 101/202 (matched subset of OTOC-02) and 303/404 (disjoint-seed checks of the fixed rule), and local/sparse/mixed gate schedules from the OTOC-02 generator. One hole per initial region. Butterfly B=0; M=1 on odd seeds, M=N-2 on even seeds. No tuning. Disjoint seeds use the same synthetic family, not an independent experimental dataset. Local remote-readout fixtures can be trivial.

Each case has adaptive and static global arms, each with normal and phase-toggled settings. The reference uses full-vector scatter, the encoded simulation uses in-place block updates. Checkpoints include initialization, all four full traversals, both butterfly recodings, intermediate Z, and phase toggle when present: 1,632 checkpoints across 48 cases. All checks pass at 1e-9 tolerance, including norm, padding, charge support, local permutation injection, and coherence. Numerical maximum full-state L2 discrepancy 1.4804479694714612e-15; maximum observable discrepancy 8.881784197001252e-16. The structural audit independently reconstructs all 48 static global cost counts and adds a stronger static component comparator. A separate 18-fixture 64-site audit uses exact integer binomial counts, no amplitudes.

## Results

| Split | Topology | Exact | Saved wires | Adaptive/global primitive cost | Adaptive/static components primitive cost | Full-region merges |
|---|---|---:|---:|---:|---:|---:|
| replay | local | 8/8 | 3-5 | 0.007256 | 1.000000 | 0/8 |
| replay | sparse | 8/8 | 1-3 | 0.696916 | 0.955035 | 6/8 |
| replay | mixed | 8/8 | 1-2 | 0.999362 | 0.999362 | 8/8 |
| confirmation | local | 8/8 | 3-5 | 0.006773 | 1.000000 | 0/8 |
| confirmation | sparse | 8/8 | 1-3 | 0.700456 | 0.955543 | 6/8 |
| confirmation | mixed | 8/8 | 1-2 | 0.996175 | 0.996175 | 8/8 |

All 48 adaptive cases save at least one ideal logical data wire compared to the original circuit; 20/48 beat global peak width, 28/48 tie. Mixed fixtures all converge to global encoding. All 48 peak widths also equal the static final-component comparator (a precomputed union of initial regions under the entire gate graph, not an optimized site-level partition). On the disjoint seeds, sparse adaptive cost is 95.5543% of this comparator, 8/8 improvements; mixed adaptive cost 99.6175%, 6/8 improvements and 2/8 regressions. Independent regions tie exactly. Across both splits, mixed adaptive beats this comparator in 8/16 cases.

Constructive primitive counts include both settings, local conserving gate Gray-path blocks, permutation recodings, intermediate Z and phase-toggle diagonal terms. They exclude computational-basis preparation/final readout, physical wire movement, routing, native decomposition and compiler scratch. A width-step is the active data-register width at an original conserving gate, summed across both settings; this excludes recoding duration and is not physical qubit-time. The recoding permutation table entry count is an explicit construction resource; it is not a lower bound for implicit rank/unrank arithmetic, and the receipt does not price full CPU time or all simulator allocations. The proof of a no-extra-logical-data-wire permutation does not establish that hardware compilation needs no extra ancillas.

## 64-site structural audit

Synthetic N=64, initial q=50, 14 holes in the first 14 of 16 four-site regions. Seeds 303/404, depths 3/7/37; all local, sparse and mixed schedules; three arms per fixture. The global peak is 49 for every case. No statevector, native circuit or published circuit is evaluated at this size. The mixed schedules reach one region by original conserving gate 18-23, before the first butterfly.

Representative depth 37, seed 303:

| Topology | Adaptive peak | Static components peak | Global peak | Regions remaining | Largest adaptive explicit permutation table |
|---|---:|---:|---:|---:|---:|
| local | 29 | 29 | 49 | 16 | 8 |
| sparse | 45 | 45 | 49 | 4 | 8796093022208 |
| mixed | 49 | 49 | 49 | 1 | 562949953421312 |

The mixed 64-site arm enumerates 1798413901726370310 diagonal/pair block terms across both settings under the explicit construction; Gray upper bound for those gate traversals is 40601984927130656838. These are constructive counts, not lower bounds on other circuit synthesis methods. The largest permutation has 2^49 entries, around 4 PiB at eight bytes per entry, before additional tables. This construction is unsuitable for direct physical realization at the headline width. We have not obtained or verified the paper's published circuits.

## Replay

Node.js, no dependencies. From repository root:

    node research/notebook_otoc03/otoc03.mjs > /tmp/otoc03.json
    node research/notebook_otoc03/structural.mjs > /tmp/otoc03-structural.json
    diff -u research/notebook_otoc03/receipt.json /tmp/otoc03.json
    diff -u research/notebook_otoc03/structural_receipt.json /tmp/otoc03-structural.json

The structural script reads the committed amplitude receipt. Both functions executed in the available JavaScript runtime and all assertions passed. Last-digit floating variation is possible; compare integer/count fields exactly and numeric errors at the stated 1e-9 tolerance. No standalone Node subprocess or hosted CI result was obtained in this handoff.

## Next gate (OTOC-04)

Before further scaling, implement implicit combinatorial rank/unrank and local reversible updates. Use a native gate compiler or an explicit reversible arithmetic gate-count model, with scratch included. Benchmark against unencoded conserving gates, static connected-component encoding, and the OTOC-03 exact global comparator. Separately explore butterfly causal-cone pruning and low-rank coherent contractions only under exact or independently bounded error. Freeze candidates and evaluate correlator and coherent residual on disjoint seeds. Obtain and hash the public archive before claiming an external replication. If scratch erases the wire saving, record the negative result. No QPU time without separate authorization.

Verdict: EXACT_ADMISSION_PASS / MIXED_MERGE_ADVANTAGE_SMALL / NATIVE_RESOURCE_GATE_PENDING.
