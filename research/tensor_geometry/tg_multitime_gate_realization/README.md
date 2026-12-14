# TGB-MT11: Exact causal gate realization of the MT10 separation

Parent: [MT10](https://github.com/patrickdugan/hybrid-notebook/tree/915b1842d6f4b8e7037142306f019f6858e36abe/research/tensor_geometry/tg_multitime_four_cuts). Scope: the same ideal deferred Bell-reference acceptance test, with six ports A,J of dimension 3 and B,C,G,I of dimension 2. Their positive-duration cut caps are (8,4,4,8). The parent certified the coordinate optimum 48/144=1/3 and a non-diagonal witness 99/288=11/32, with an unrestricted upper bound 7/18.

## Result

The MT10 witness has a 91-amplitude normalized sparse tensor and a seven-nonzero central core. Exact algebraic right-canonicalization produces twelve event isometries. Including every input-arrival and output-delivery event separately, their boundary ranks are

    1, 3, 6, 8, 3, 4, 3, 4, 3, 8, 6, 3, 1.

The four positive-duration cuts have ranks (8,4,4,8), giving widths (3,2,2,3). The exact squared Bell overlap is 11/32. There are 278 exact isometry inner-product checks and 52 exact two-level unitary operations in the core synthesis. The generic Gray-path compiler realizes these cores using 1,360 RY and 1,360 CX gates (arbitrary-angle logical gate model).

An incoming reference leg is implemented by preparing the corresponding event isometry's dummy output and Bell-projecting it with the arriving input, rather than physically accessing the verifier's reference. For a d-dimensional input, the inverse Fourier plus modular subtraction measurement has d^2 outcomes (u,v). The conditional external reference leg is transformed by |x> -> omega^(-v x)|x+u>, with the conjugate transformation applied to the matching delivered leg. All arithmetic on the valid subspace is modulo d. Exact Fourier orthogonality gives a complete instrument, and on a fresh independent Bell input each outcome has probability 1/d^2. Every full branch is a paired local-unitary orbit of the same normalized tensor, with no postselection. Therefore all 144^2=20,736 histories have probability 1/20,736 and conditional acceptance 11/32. The probability sum is one. This is an explicit specialization of MT06's universal causal realization.

The compiler encodes qutrits into the first three basis states of two qubits, extends the modular permutations to the padded basis, and synthesizes F3 inverse using real rotations and phases. The exact two-level descriptions and the Fourier/teleportation identities define the ideal circuit. Generated elementary angle lists are floating-point approximations and their replay checks are numerical, not interval-certified hardware error bounds.

## Sharp maximum in the two-angle witness family

Fix the MT10 outer Gram operators X=diag(2,3,0,3), Y=diag(2,0,3,3). On the left use the middle projection spanned by the coordinate vectors with indices 3,6,7 and sqrt(p)|1>+sqrt(1-p)|2>. On the right use indices 3,6,7 and sqrt(1-q)|2>+sqrt(q)|4>, with indices zero-based in BCG and CGI order. Here p,q are in [0,1]. The two CG marginals have diagonal entries (0,2p,6-3p,6) and (0,6-3q,2q,6). The only off-diagonal pair is the 01/10 pair, of respective magnitudes sqrt(6p(1-p)) and sqrt(6q(1-q)). Relative phases can only decrease their trace pairing from its phase-aligned value.

Consequently the retained numerator in this family is bounded by

    36 + 12[p + q - pq + sqrt(p(1-p)q(1-q))].

At fixed p, the q-dependent terms after subtracting p are the Rayleigh quotient of a real 2x2 symmetric matrix with diagonal (1-p,0) and off-diagonal sqrt(p(1-p))/2. Its largest eigenvalue is ((1-p)+sqrt(1-p))/2. Setting u=sqrt(1-p), the resulting normalized bracket is at most

    (1+p+sqrt(1-p))/2 = 9/8 - (u-1/2)^2/2.

Thus the exact maximum numerator in this restricted family is 99/2, attained at p=q=3/4 with aligned phases. This proves the MT10 witness's sharpness in the specified family. It does not establish the global optimum of the unrestricted four-cut problem.

## Explicit serial execution ledger

Assume all inputs of an event group are available at its beginning, outgoing systems are released immediately after their correction, fresh zeros and wire release are free, and every RY, RZ, CX, single-wire measurement and single-wire reset costs one serial tick. Global phases are free. Count pending input wires, dummy legs, and compressed memory during processing. Keep one additional idle tick at each of the four cuts. No verifier private reference/output wires are charged to the device.

- Peak device allocation, including endpoint processing: 8 wires.
- Ideal inter-event residence volume: 10 qubit-ticks.
- Endpoint base before outcome-conditioned corrections: 3,240 ticks; 18,767 qubit-ticks.
- Base counts: 1,468 RY, 1,592 CX, 148 RZ, 16 measurements, 16 resets.
- Mean correction cost: 130/3 ticks; worst correction cost: 68 ticks.
- Total mean serial time with idle ticks: 9,862/3 ticks; worst: 3,312.
- Total mean serial volume: 56,795/3 qubit-ticks; worst: 19,021.

These are constructive counts for the supplied generic all-to-all logical-gate compiler, not minimal gate counts, physical seconds, Clifford+T synthesis, or hardware costs. The serial execution changes the endpoint timing contract relative to MT10's instantaneous endpoints. In particular the 8-wire peak is not a claim that the original 3/2/2/3 caps hold during every finite-time processing event. No comparison of gate-priced non-diagonal versus gate-priced coordinate protocols has been established.

## Replay and provenance

The source archive `mt11_source_repro.tar.gz` contains verify.py, teleport.py and both original receipts. SHA-256:

    8787ccb1f78af4c953c79e7ddc84975d6f0d43b2dbbaab109dfbc13eb7aa4ab0

Clean extraction and replay under Python 3.13.5, NumPy 2.3.5, SymPy 1.14.0, OPENBLAS_NUM_THREADS=1 reproduced the two receipts and all three generated JSONs byte-for-byte.

    tar -xzf mt11_source_repro.tar.gz
    OPENBLAS_NUM_THREADS=1 python verify.py --outdir . > replay.json
    OPENBLAS_NUM_THREADS=1 python teleport.py > teleport_replay.json
    cmp receipt.json replay.json
    cmp teleport_receipt.json teleport_replay.json

The generated files are circuit.json (event cores, exact two-level operations and elementary gate lists), tensor.json (sparse exact tensor), and teleport_circuits.json (Bell measurements, all corrections, event ledger).

Generated SHA-256 in the tested environment:
- circuit.json: 1835f08564c4e3a07d8a80f1fbf9679d9a4d8f4e3bc18d01cb529dc4de089634
- tensor.json: d008393d3508efd6d798978c104ecf4f0fb9da0f5156da20f45d79df834e3fed
- teleport_circuits.json: ba873f16312058d85498639457be8adac8762a27a793ab0a4dbc3c706b09a7b5

The exact tensor and Givens reconstruction use symbolic algebra. Numerical core matrix replay maximum error is 1.51e-14. Bell measurement/correction primitive matrices are independently replayed; all 20,736 outcome phase histories are checked, plus 16 full dense event-by-event branch contractions using the elementary matrices. Maximum dense conditional acceptance error is 3.33e-16, maximum dense probability error 4.07e-19. No GPU or QPU was used. NumPy-dependent last digits can vary outside the tested environment.

## Remaining gates

The unrestricted optimal acceptance remains bounded by 11/32 <= f_max <= 7/18. General three-cut optimality, global optimality of the separating witness, exact finite-time cap-constrained compilation, optimal primitive costs, and independent formal proof verification remain open.
