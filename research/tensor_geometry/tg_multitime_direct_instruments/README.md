# TGB-MT13: Direct cyclic instruments and cheaper non-diagonal execution

**Result.** The MT10 witness has a partially direct causal realization preserving the exact ideal joint Bell acceptance 11/32 and hard residence widths (3,2,2,3). Five of its six arrival events can dispense with the dummy-leg Bell measurement, reducing the complete histories from 20,736 to 288. The same logical event-window cost model as MT12 gives mean endpoint qubit-time 10454/3 instead of 48926/3, a 78.63% reduction, and peak six wires instead of eight. The rigorous sufficient equal-target threshold against every coordinate-support protocol drops from 51,105 to 10,923 idle ticks per residence segment.

This is a direct compiler result and a general local instrument identity. The unrestricted quantum optimum and globally minimum-cost realization remain open.

## 1. Model and parent

Keep MT10–12's six ports A,B,C,G,I,J of dimensions (3,2,2,2,2,3), total dimension 144. Their independent Bell references are private; outputs are delivered at fixed event boundaries and never reused. The joint all-pass Bell observable is measured after all deliveries, with every branch included. The four positive-duration residence cuts have hard widths (3,2,2,3). Endpoint operations have finite serial duration in the MT12 event-window model: each RY, RZ, CX, single-wire measurement and single-wire reset takes one tick; classical records, relabeling, fresh zeros, release and global phase are free. Qutrits occupy two padded binary wires. Count pending inputs and all endpoint memory/scratch while a gate executes. Each intervening idle interval is L ticks. Protocols may take different endpoint-window durations; this is not a common absolute wall-clock deadline or a physical pulse model. The proof assumes ideal exact rotations; floating elementary replay is a diagnostic.

MT11's exact normalized sparse external tensor psi has Bell overlap squared 11/32 and chronological ranks (1,3,6,8,3,4,3,4,3,8,6,3,1). Its right-canonical event cores are isometries. MT11/12 used a dummy leg and full Weyl Bell measurement at each incoming event. We retain psi and its canonical ranks, changing only its causal realization and primitive compiler.

## 2. General cyclic-arrival theorem

Let an incoming event core V be an isometry from an old memory H to an external reference leg of dimension d and a new memory K. Write

    V = sum_y |y> tensor A_y,      sum_y A_y^* A_y = I_H,

with labels in Z_d and A_y:H->K. Define a family of d Kraus operators on memory and fresh input:

    K_z(|m> tensor |x>) = A_(x-z)|m>,   z in Z_d.

Then this family is a complete instrument if and only if its nonzero cyclic autocorrelations vanish:

    sum_y A_y^* A_(y+h) = 0  for h != 0 mod d.                  (1)

Proof: the (x,x') input block of sum_z K_z^*K_z is sum_z A_(x-z)^* A_(x'-z). Substitute y=x-z. Diagonal blocks equal I_H by isometry; the remaining blocks give (1). This is an exact necessary and sufficient condition for this particular cyclic-only construction, not a criterion for all possible arrival instruments.

On the incoming independent normalized Bell pair, the unnormalized state after outcome z is (S_z tensor I)V/sqrt(d) applied to the old memory, where S_z|y>=|y+z>. This follows by substituting x=y+z in the reference-input sum. Since V is isometric, every outcome has probability 1/d conditional on the previous history, even for memory entangled with private references. Apply S_z at the corresponding output. The resulting paired shifts preserve the Bell vector because S_z is a real permutation, and all other legs and temporal ranks are unchanged. The argument uses no access to the private reference and no postselection.

A particularly useful sufficient condition for (1) is mutually orthogonal ranges of A_y. Choose a basis of K grouped by those ranges (extend any unused part). There is a classical function y(k) on valid memory basis labels such that a matrix entry of V can be nonzero only at (y(k),k). Put T[k,m]=A_(y(k))[k,m]. Then T^*T=I, since summing over the orthogonal row supports gives the original isometry identity. Implement T directly in the next-memory register, with the actual input x still present. Reversibly subtract y(k) modulo d from x, measure the resulting z and reset/release the input register. This implements K_z exactly on valid subspaces. The fresh wires for the T isometry are just the next-memory expansion; there is no separately prepared dummy reference leg. At delivery, use the original output isometry followed by the cyclic correction. Other arrival events can continue using MT11's full Weyl instrument. Every combination of outcomes is included.

This criterion permits coherent superpositions in T, including non-diagonal encodings. The cyclic-only criterion can also hold through cancellation in (1) without disjoint ranges; the above subtraction compiler is only proved for the disjoint-range case (or after an appropriate memory basis choice).

## 3. Exact specialization

Recompute the parent 91-amplitude tensor and canonical cores symbolically. In the actual parent memory bases, the direct-support test holds at RA,RB,RC,RI,RJ. The compiler verifies all 306 scalar cyclic completeness entries at these five arrivals. Their respective label functions on valid next-memory coordinates are

    RA: 0,1,2
    RB: 0,1,0,1,0,1
    RC: 0,1,1,0,1,1,1,1
    RI: 0,1,0,1
    RJ: 0,1,2,0,1,0,1,2

For RG the cyclic-only completeness condition fails in the existing core: the h=1 autocorrelation is a three-dimensional matrix whose only nonzero entries are (0,1) and (1,0), both 1/3. The direct shortcut is therefore deliberately rejected at that event. Retain its full Weyl Bell instrument. This proves failure of the particular cyclic-only construction on RG; it does not preclude another direct instrument or a different tensor realizing the same fidelity.

Each direct qutrit has three outcomes; each direct qubit has two. RG has four. Thus the six local counts are (3,2,2,4,2,3), giving 288 full histories with probability 1/288 each. In every history the external tensor is a paired local-unitary orbit of psi. Its conditional acceptance is 11/32 exactly, and the unconditional acceptance equals 11/32. The positive-duration cut ranks remain 8,4,4,8. The reduction in outcome count is by a factor 72 relative to the six full Bell measurements in MT11/12.

## 4. Compiler and serial ledger

Reuse the parent's symbolic Givens and sparse-pivot routes. For the direct arrival isometries compile the smaller T, rather than V. For the label-subtraction permutation, synthesize controlled Boolean X operations via candidate Walsh/multiplexed phase and rotation constructions, Boolean algebraic normal forms and small reversible primitives. Choose padded memory label extensions by a finite search; invalid padded inputs are not part of the audit and valid input columns have no leakage in the ideal construction. All accepted permutation/rotation lists are replayed on the relevant matrix columns.

Pure coordinate output cores are candidates for bounded reversible-macro searches on up to four binary wires, using X, CX and CCX priced by their declared logical decompositions. The four-wire search combines beam exploration and a depth-four-from-each-side meet-in-the-middle search over partial permutations. It is heuristic: retaining one cost incumbent per partial state does not certify global optimality. Every accepted path is replayed. The selected OA and OG output isometries cost 51 and 38 primitive ticks, replacing the respective MT12 costs of 336 and 384. Direct cyclic corrections need only the appropriate modular permutation; RG retains its phase corrections.

| Quantity | MT12 optimized quantum | MT13 direct/hybrid |
|---|---:|---:|
| Exact acceptance | 11/32 | 11/32 |
| Residence widths | 3,2,2,3 | 3,2,2,3 |
| Full histories | 20736 | 288 |
| Mean endpoint ticks | 8422/3 | 4475/6 |
| Mean endpoint volume | 48926/3 | 10454/3 |
| Worst endpoint ticks | 2832 | 753 |
| Worst endpoint volume | 16398 | 3512 |
| Overall endpoint peak | 8 | 6 |
| Base RY | 1195 | 158 |
| Base CX | 1357 | 343 |
| Base RZ | 180 | 217 |
| Base measurements | 16 | 9 |
| Base resets | 16 | 9 |

The base counts exclude outcome-dependent corrections, while all reported time and volume figures include their exact averages or per-event worst cases. Uniform joint histories allow each worst correction to occur in the same complete history, so the worst sums are achievable for this compiled ledger. Allocate the T output register and incoming input jointly, count the other pending arrivals, and release measured inputs at each event; outgoing wires are released after correction. MT12's endpoint-clock rules are unchanged. The mean duration is 4475/6+4L and mean volume is 10454/3+10L. Relative to MT12, endpoint volume drops by 38472/48926=78.63% and duration drops by about 73.43%. The direct coordinate comparator still costs 1291/6 endpoint qubit-ticks, about sixteen times less than this non-diagonal witness. RJ alone contributes 1280 endpoint qubit-ticks; further optimization of its qutrit label subtraction and memory basis is a clear target.

## 5. Strict finite-time comparison

MT12 proved every coordinate-support protocol achieving acceptance at least 1/3 with the hard caps has residence volume at least 10L. Retain the same randomized policy: choose the MT13 witness with probability 94/97 and complete dephasing with 3/97. Its unconditional acceptance remains exactly 1/3; both branches fit the caps and overall peak <=6. The complete dephasing branch has endpoint volume 245/6. The expected total volume is

    V_Q(L) = (940/97)L + 1966087/582.

Therefore it is strictly cheaper than every coordinate-support protocol under the same hard caps, even allowing free coordinate endpoints, whenever

    L > 1966087/180,

or for every integer L>=10923. Against the direct compiled coordinate comparator 10L+1291/6, the threshold is L>=10228. These are sufficient crossovers for the exhibited circuit, not necessary thresholds for all quantum implementations. MT12's universal-class crossover was 51105, so the improved circuit reduces that sufficient integer threshold by 78.63%. The asymptotic residence slope difference is still 30/97 because the underlying witness and mixing probabilities are unchanged. The relaxed-cap coordinate mixtures from MT12 still dominate this particular unmixed non-diagonal witness at target 11/32: their slopes are smaller and their endpoint intercepts are smaller than 10454/3. We have not shown a finite-time advantage after relaxing the original hard caps.

## 6. Verification and reproducibility

Parent MT12: 0ffb067761f6abd6f3c1e8b894230f9263010a4e. Parent push and PR offline replay workflows completed successfully. This directory contains the new source archive with direct.py and mt13_receipt.json; the source and receipt are independent of the previous generated circuit files. Reconstruct from the pinned parent archives:

    mkdir replay
    tar -xzf ../tg_multitime_gate_realization/mt11_source_repro.tar.gz -C replay
    tar -xzf ../tg_multitime_gate_pricing/mt12_source_repro.tar.gz -C replay
    tar -xzf mt13_source_repro.tar.gz -C replay
    cd replay
    OPENBLAS_NUM_THREADS=1 python direct.py --outdir generated > replay.json
    cmp mt13_receipt.json replay.json

The downloadable full bundle mt13_repro.tar.gz contains the pinned parent verify.py, teleport.py, study.py, new source, receipt and generated direct_circuits.json. Fresh extraction and execution on Python 3.13.5, NumPy 2.3.5 and SymPy 1.14.0 reproduced both receipt and generated gates byte for byte. The manifest pins the source archives and generated output hashes. Symbolic checks include exact tensor contraction, 278 inner products, 306 scalar direct completeness entries, support identification, and the RG obstruction. For each of all 288 possible histories, independently contract the replayed elementary matrices event by event, including the direct Kraus slices and corrections; compare to the normalized tensor orbit, branch probability and Bell acceptance. Maximum absolute errors: local 2.220446049250313e-15, probability 2.168404344971009e-17, conditional acceptance 3.885780586188048e-16, orbit amplitude 5.892626231559695e-17. These numerical checks supplement the analytic exact ideal-instrument argument; they are not certified hardware rotation-error bounds. The independent JS ledger checker uses the copied receipt's rows to recompute exact time, volume, mixing and crossovers; it does not simulate the quantum circuit.

No GPU/QPU, Lean, Clifford+T, routing/noise-aware compilation, or original ECDLP gate replay was used. A first local run failed because the cached scalar simplifier was applied to a mutable SymPy matrix; it was repaired by entrywise simplification before the completed test. An early one-sided permutation beam did not improve OA/OG; the bounded two-sided search found cheaper verified candidates. No external priority claim is made. General four-cut optimality (including the exact unrestricted optimum in [11/32,7/18]), full direct elimination of RG's Bell fallback, absolute-deadline scheduling, error budgeting, and reversible arithmetic workspace remain open.
