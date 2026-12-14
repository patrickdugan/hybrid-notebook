# TGB-MT01: Multitime spectral pricing with reference audits

**Status:** exact ideal-model theorems for one port and sequential independent ports; rigorous cut lower bounds for overlapping ports, and an exact two-crossing-qubit frontier. CPU-only. No hardware claim.

This independent follow-up to *From tensor price to coherent qubit-time* (13 Dec 2026, order-17 note) uses a trusted reference-assisted interface. The note's two-time rank argument is extended to multiple ports with deadlines and a shared acceptance event. The original TGB-12 name already denotes the arithmetic cut project; this study uses TGB-MT01 to avoid a collision.

## 1. Contract

At time s_i a trusted verifier independently prepares |Phi_d> = sum_x |x,x>/sqrt(d), retains R_i and sends the other system to the device. By t_i the device returns an output of dimension d_i. The verifier may apply the known inverse target unitary and test the maximally entangled projector on R_i and the output. The device cannot access R_i. Quantum information crossing every temporal cut must pass through the counted live memory, including quantum communication, reused environment systems and ancillas; no free entangled links or further access to an input. Classical history is unlimited. Count expected integral of live binary qubits; delay lengths are prescribed. Finite adaptive instruments, all outcomes included. Ideal encoders, decoders and endpoint operations take zero time, so the achievability claims apply to an abstract delay model. A real gate implementation requires separate charges. The terminal requirement is all tests pass with probability at least f, equivalent to joint binary TV <= 1-f against certain acceptance.

## 2. Single-port exact frontier, including non-power-of-two dimensions

Let d>=2, L>0, B=ceil(log2 d). A fully refined history has Kraus map K_h and its normalized reference-output Choi vector has Schmidt rank r_h=rank(K_h). Each intermediate cut factors the branch through the counted memory; thus the volume is at least L ceil(log2 r_h). If the branch has rank r, its acceptance is at most r/d: write the overlap as |Tr K|^2/(d Tr K^*K) and use |Tr K|<=||K||_1<=sqrt(r)||K||_F. A fixed binary width b yields acceptance at most min(2^b,d)/d.

Every width point is attainable. For k=min(2^b,d), take all k-element subsets S of the d labels and K_S=P_S/sqrt(binomial(d-1,k-1)), with P_S the corresponding coordinate projector. The completeness sum is identity. Each branch has rank k and conditional acceptance k/d. Store the subset classically, isometrically encode its k-dimensional range in b qubits, wait L, and decode. A known target unitary may be applied at delivery. Randomized width choices give the lower convex envelope of points

    (p_b,c_b) = (min(2^b,d)/d, b L),  b=0,...,B.

The optimal cost for an acceptance threshold f is zero up through 1/d, then the piecewise-linear lower envelope evaluated at f. The fixed dimension is max(1,ceil(d f)); the fixed binary width is its ceiling logarithm. For d=2^n, the convexity chord removes the intermediate widths, giving exactly

    C_d,L(f) = n L max(0,(d f - 1)/(d - 1)).

For arbitrary dimensions the shortcut can fail. At d=257 the intermediate point (256/257,8L) is essential; at d=289 the 0-to-9 chord is exact. These are rational checks in verify.js. The distinction matters for logical subspaces inside padded registers.

## 3. Exact sequential frontier with classical pass feedback

The m independent verifier ports are used sequentially with disjoint prescribed intervals of lengths L_i. The verifier performs each Bell test at delivery, reveals its pass bit, and terminates upon failure. Each next input is fresh and independent of all earlier systems; no free quantum side channel crosses the timed interval. Prior quantum memory can be counted but supplies no correlation with the new private reference. Let x_i be the probability of passing the first i tests, with x_0=1. Given survival to stage i, conditional acceptance is s_i=x_i/x_(i-1). Section 2 bounds the conditional cost by C_i(s_i); multiply by x_(i-1). The exact optimization is

    min sum_i x_(i-1) C_i(x_i/x_(i-1))
    subject to 1=x_0>=x_1>=...>=x_m>=f.

A zero-survival summand is zero. These are perspectives of convex piecewise-linear functions, so the problem is a linear program in the survival probabilities and cost epigraphs. To attain any feasible point, independently mix the width instruments at each surviving stage, conditional on the prior pass event. For s_i<1/d_i, mix zero-cost basis dephasing with deliberate failure (a shifted basis output); the cost remains zero. The fresh reference supplies the same single-port bound conditional on any history.

Equivalently, a deterministic width policy b_i used only after preceding passes gives

    P = product_i p_i,
    C = sum_i b_i L_i product_(j<i) p_j,
    p_i = min(2^b_i,d_i)/d_i.

Take the lower convex envelope of all such policy points. A policy with a deliberate failure has zero terminal success and nonnegative cost, dominated for a threshold by dephasing every stage. Conditional mixing can be pre-sampled as a distribution over action sequences, and any such distribution can be used at the start. This proves the policy hull and the LP are equal. It also permits an exact backward algorithm: prepend one stage to every tail-frontier point via (p,c) -> (p_i p, b_i L_i + p_i c), then take the lower hull. Positive affine maps preserve convex combinations and dominance, so pruning the tail hull is sound.

For m identical ports with d=2^n, delay L, a=1/d, c=nL, only perfect transmission and dephasing are required by Section 2. Among policies protecting k ports, dephase the earliest m-k and protect the latest k. Moving dephasing before an adjacent protected port decreases expected cost while keeping terminal success fixed. The exact frontier vertices are

    (a^(m-k), k c a^(m-k)), k=0,...,m.

Successive slopes c(k-1+1/(1-a)) increase strictly. For two qubit ports of length one, vertices are (1/4,0), (1/2,1/2), (1,2). At f=3/4 the global optimum is 5/4 qubit-ticks. The separate cut relaxation gives only 1: each stage has unconditional pass mass at least 3/4 and reach probability at most one, so the isolated chord yields at least 1/2 per stage. A single all-pass constraint plus causal survival accounting strengthens the price by 25%. Three equal ports give vertices (1/8,0), (1/4,1/4), (1/2,1), (1,3).

This exact result requires the revealed pass bit and early termination. For fixed clock runs, hidden feedback, or dependent inputs, this frontier is not an achievability result.

## 4. Overlapping ports: temporal tensor cuts

Now ports can overlap and the verifier defers its measurements, with no test feedback to the device. For a cut t let A(t) be the ports whose input has arrived and output has yet to return, and D(t)=product of their d_i. Assign each reference leg to its input time and each output leg to its delivery time. Refine all internal discarded systems and outcomes locally to pure histories. The resulting branch tensor across a temporal cut factors through the counted live memory, giving rank <=2^Q_h(t). Each reference/returned-output pair in A(t) has one leg on each side; inactive ports have both on one side. Trace out inactive systems locally on the two sides. The remaining mixed state has Schmidt number <=2^Q_h(t), because local partial traces can be refined into local projections that preserve the rank bound. The product of the active Bell projectors is a single maximally entangled projector of dimension D(t), and its conditional success is at most min(1,2^Q_h(t)/D(t)). The unconditional acceptance of all active tests is at least the all-port acceptance f. Applying Section 2's convex width envelope pointwise and integrating gives

    E[V] >= integral C_(D(t),1)(f) dt.

One may substitute measured active-subset acceptance f_A(t) for f. The same all-pass event implies every subset event, so no separate error budget is spent at each cut. Cuts outside active intervals carry only the trivial zero bound. The cut prices in this statement are integrated over disjoint time segments; do not also add a second resource price on the same wires without a valid joint inequality.

At exact acceptance and power-of-two port dimensions the lower bound is attained by storing all active inputs independently. At imperfect acceptance the bound need not be tight. An explicit upper bound uses one common random bit: transmit everything perfectly with probability lambda, otherwise dephase every port. Its success is lambda+(1-lambda)/product_i d_i and its volume is lambda sum_i L_i ceil(log2 d_i). For two qubits with intervals [0,2] and [1,3], at f=3/4 the pointwise lower bound is 7/3 and this upper bound is 8/3 qubit-ticks. At f=1 both equal 4. A joint rank-vector argument closes this particular gap exactly.

### Exact crossing-port theorem

Order the external legs of the normalized pure branch tensor as R1,R2,B1,B2. Let (r_1,r_2,r_3) be its flattening ranks across the three successive cuts and set b_j=ceil(log2 r_j). The first and last cut separate one qubit, and the middle separates two, so b_1,b_3 <=1 and b_2<=2. The branch volume is at least b_1+b_2+b_3, as the cuts each correspond to a unit-duration interval. Let q be its global two-Bell acceptance.

The ordinary rank witness bounds q by min(2^b_1/2,2^b_2/4,2^b_3/2,1). There is also a joint constraint. If b_1=b_3=0, the normalized pure branch tensor must factor as u_R1 tensor w_R2,B1 tensor v_B2. Contract the two-Bell target against the unit exterior vectors u and v. The resulting vector on the middle legs has norm 1/2; hence q<=1/4 regardless of the middle rank. The proof uses pure refined histories, and averaging gives the mixed-state result without treating classical records as qubits.

If q>1/4, at least one exterior rank must exceed one and the middle rank must exceed one, requiring at least two qubit-ticks. If q>1/2, both exterior ranks must exceed one and the middle rank must exceed two, requiring at least four. These cases imply the branchwise affine bound

    V_h >= (16/3) (q_h - 1/4).

It also holds trivially for q_h<=1/4. Average over the same branch ensemble at every cut to obtain

    E[V] >= 4 max(0,(4 f - 1)/3).

The all-or-nothing construction above attains this for every f. Thus the exact optimum at f=3/4 is 8/3, strengthening the independently integrated cut bound 7/3 by one third of a qubit-tick. At f=1/2 the exact cost is 4/3. The terminal two-Bell event is shared throughout; no additional witness tests or feedback are required. This proof closes the special two-port unit-interval example only. Arbitrary dimensions, interval lengths and many crossing ports still require a globally compatible rank-vector analysis.

A related spatial cut follows from the same factorization: with no free entangled resource across the partition, the branch Schmidt rank is at most the product of the dimensions of all quantum systems crossing the cut (including initially distributed entanglement, if permitted and charged). Thus log rank bounds the sum of log dimensions transmitted. This is a communication count, not a time volume; a combined objective needs a calibrated wire ledger and a proof that charges do not overlap.

## 5. Order-17 application and hardware-facing statistic

The source note reports the Fourier-distribution task with basis preservation: dimension 68, seven fixed qubits at TV 0.001, and 25,605,335 qubit-ticks under the 128-wire graph's compulsory 3,657,905 serial ticks. It reports a graph optimum of 406,475,474. The actual arithmetic phase channel on the 289 valid labels is unitary. A stronger verifier supplies half of a 289-dimensional entangled state, retains the reference, and applies the inverse ideal phase oracle at delivery before its Bell test. This is a changed task. At f=0.999, the minimum ideal fixed width is 9, and minimum mean rate is exactly 287711/32000 = 8.99096875. If the same duration is independently imposed, the fixed floor is 32,921,145 and the mean floor is 210483901091/6400 qubit-ticks. The new bound still lies below the old implementation's ten reserved scalar wires; it gives no new universal arithmetic gate lower bound. The old graph volume and duration are transcribed from the source note, not recomputed here. This audit verifies an entire input-output channel via entanglement fidelity, with one observable; it is stronger than checking only a public Fourier output law.

For a stationary i.i.d. pass/fail audit, N consecutive passes give the exact one-sided 95% binomial lower confidence bound 0.05^(1/N). N=2995 is the smallest all-pass sample size certifying acceptance >=0.999 (verify the integer inequalities at 2994 and 2995). This calculation excludes state-preparation/readout errors, drift, multiple testing and adversarial temporal dependence. It does not estimate the separate hidden-basis-audit TV tolerance in the original note. Implementing the reference and its inverse oracle on real hardware has a cost outside this ideal model.

## 6. Reproduce and limitations

From this directory, using Node.js 18 or newer:

    node verify.js > replay.json
    cmp replay.json receipt.json

The code runs 62 exact rational assertions, including 20 equal-port closed-form checks, 25 comparisons of exhaustive and backward policy hulls, the overlapping-cut example and its joint rank-vector closure, the nonbinary dimension counterexample, order-17 arithmetic and the exact confidence threshold. All frontier coordinates and comparisons use BigInt fractions. The same source was executed in a V8 isolate before publication; no quantum simulator, gate replay, Lean compiler, GPU or QPU was used. Local Node CLI and repository CI have not been run by this study. The code verifies finite scalar frontiers, not a mechanized proof of the quantum tensor-factorization assumptions.

Prior work already establishes Schmidt-number witnesses and global memory costs for quantum strategies. The contributions here are the ideal expected qubit-time specialization, an exact sequential survival frontier, an exact crossing-qubit frontier, and the explicit multitime reference-audit comparison; no priority claim is made. General causal comb memory optimization, tight imperfect-overlap frontiers for general port schedules, verified reversible arithmetic intermediate interfaces, and calibrated physical routing remain open.

References:
- Terhal and Horodecki, *Schmidt number for density matrices*, Phys. Rev. A 61, 040301(R) (2000), https://doi.org/10.1103/PhysRevA.61.040301
- Bisio, D'Ariano, Perinotti and Sedlak, *Memory cost of quantum protocols*, Phys. Rev. A 85, 032333 (2012), https://doi.org/10.1103/PhysRevA.85.032333
- Source note: *From tensor price to coherent qubit-time*, 13 Dec 2026, supplied PDF, pp. 2-3, 7-9; reported local commit 8b3ba26 (not independently available).
- Related repository baseline TGB-10 through TGB-13, recovered branch pin 7f40c52d9a1e7a757e645dd31d0a3a5efdc50786; see SOURCE_PINS.json.
