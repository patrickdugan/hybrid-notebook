# TGB-05: clean modular multiply-accumulate with one fewer field register

## Objective for Astra 6.3 Max

Construct and prove a uniform family of reversible modular multiply-accumulate circuits that uses at most 5n+3 clean scratch qubits beyond its operand and accumulator registers, for odd prime p with n=bit_length(p)>=3. Integrate the construction into the existing CFS/RCB point arithmetic and demonstrate a complete order-17 phase oracle with at most 124 peak logical qubits.

The 5n+3 bound and the 124-qubit oracle are research targets. TGB-04 establishes 128 qubits for this fixture. This handoff includes a verified modular-adder ingredient and a conditional scheduler projection.

Work on CPU. Read applicable AGENTS.md instructions. Create an isolated research branch named research/tgb05-clean-mac-20261212 from the commit containing this handoff. Keep the TGB-04 subtree byte-for-byte unchanged, including its receipts and reproducibility archive. Put candidate arithmetic and minimal integration adapters in TGB-05. Focus this study on fused arithmetic; retain the curve formulas, projective representation, phase predicate and checkpoint sequence for the first comparison.

## Pinned starting point

Repository: https://github.com/patrickdugan/hybrid-notebook

Immutable TGB-04 baseline:
ec2013c1d8e8026cc686412d3e676856b0e8e820

Baseline study:
https://github.com/patrickdugan/hybrid-notebook/tree/ec2013c1d8e8026cc686412d3e676856b0e8e820/research/tensor_geometry/tg04_qpeak

Draft PR containing the research resources:
https://github.com/patrickdugan/hybrid-notebook/pull/79

Baseline validation: 67/67 unit tests, 264 native oracle replays, 202,752 padded scalar-input cases and all 66 nonzero toy keys passed. The isolated archive replay passed. The hosted cpu, quantum-offline and integrity jobs passed on the pinned baseline.

Hosted CPU receipt:
https://github.com/patrickdugan/hybrid-notebook/actions/runs/48601119260

Baseline archive:
research/tensor_geometry/tg04_qpeak/tgb04_cpu_repro.tar.gz

Archive SHA-256:
a13b1274e12bd123fcde2e14a7d3c3552f56858826ad0a7fb8bbe3671bf057f6

Start by reading, under research/tensor_geometry/tg04_qpeak:
- ARITHMETIC_NOTES.md and arithmetic.py, especially ripple_add, _reduce and compile_oracle.
- rcb_reversible.py, especially inplace_add, inplace_multiply_add and inplace_scale_add.
- circuit.py for native execution and wire allocation.
- SCHEDULING_PROOFS.md, scheduler.py and pipeline.py for the whole-oracle resource contract.
- results/native.json and results/summary.json for the immutable comparison.

Read the companion adder_seed.py, SEED_NOTES.md and results/adder_seed.json in this directory. RESOURCE_MANIFEST.json pins the supplied handoff files and baseline archive.

## The precise mathematical problem

For canonical residues 0<=a,b,t<p in disjoint n-bit registers, construct native X/CX/CCX circuits M_p and M_p^{-1} satisfying

    M_p |a,b,t,0^s> = |a,b,(t+a*b) mod p,0^s>
    M_p^{-1} |a,b,t,0^s> = |a,b,(t-a*b) mod p,0^s>

with s<=5n+3 and O(n^2) emitted gates. Give a uniform generator with polynomial public preprocessing in n.

The accumulator t may be any canonical residue, including nonzero values. Preserve both multiplicands and return every scratch wire to zero. Equal operand values in distinct registers are valid. An aliased square-accumulate operation needs its own contract and space accounting; the current CFS multiply-add calls have distinct operand registers.

Include a public-coefficient specialization

    M_{p,c} |a,t,0^s> = |a,(t+c*a) mod p,0^s>,

for every public c modulo p, under the same scratch ceiling. This specialization is part of the goal because the existing materialized scale-add can retain the previous peak after multiply-add improves.

State the arithmetic promise on canonical encodings. Establish the full native circuit as a permutation on its complete binary state space. A modular arithmetic claim outside the canonical domain requires an additional argument.

The existing field XOR kernels accept arbitrary binary targets. The CFS point macro computes into a fresh zero target and has an explicit inverse. The new MAC uses a canonical modular accumulator. Keep these contracts explicit at each call boundary.

## A checked starting lemma

The supplied adder emits

    |r,t,0^(n+5)> -> |r,(r+t) mod p,0^(n+5)>.

It passed 2,294 native basis cases with input preservation, zero scratch and exact inverse. Exhaustive domains are all canonical pairs for p=3,5,7,11,19,31; p=61,127,251 each have 256 fixed-seed pairs.

Its flag-erasure identity is

    S=r+t, R=S-p*[S>=p], 0<=r,t<p
    [S>=p] = [R<r].

Prove the identity and the gate-level implementation's invariants before using the seed. The scratch layout consists of an n-bit public modulus, a target high bit, a shared zero padding bit, a carry, a reduction flag and one controlled-gate scratch bit.

## Candidate construction to investigate

The existing multiplication substrate has a 5n+3-bit scratch allocation. It forms a 2n-bit product and retains n+1 quotient decisions while reducing modulo p. At the reduction boundary, the constant register and carry/control scratch are clean.

Use the reduced product directly as the source of the modular adder. Reuse only wires whose zero state has been established at that boundary. Preserve the residue and quotient data needed to reverse the reduction. After updating t, restore the original scratch layout and uncompute the reduction and multiplication.

A conservative lifetime calculation suggests

    product and quotient data: 3n+1 bits
    adder scratch: n+5 bits
    fused peak: max(5n+3, 4n+6) = 5n+3 for n>=3.

This calculation is a design hypothesis until an explicit native schedule realizes it. Prove the clean-state invariants at every reuse boundary and derive a complete qubit ledger. Charge controls, constant registers, carry bits and every temporary used by native decompositions.

For public scaling, a uniform 2n-bit product is a valid first design route. A narrower product of width w suggests max(3w-n+3,2w+6)<=5n+3 when n<=w<=2n. Constants 0,1,p-1 need explicit identity/add/subtract handling.

## Why this can lower the whole-oracle peak

Current nonidentity controlled point steps allocate

    (3n-1) selected-public-point bits
    + 8n CFS temporary bits
    + (6n+3) peak arithmetic scratch
    = 17n+2 extra qubits.

After proving that every CFS update fits within 5n+3 arithmetic scratch, the corresponding target is 16n+2. Audit every update, including public scale-add, before asserting this point-step bound.

The main fixture is

    E/F_11: y^2 = x^3 + 2x + 4
    P=(0,2), subgroup order q=17
    public display key Q=3P
    field width n=4, scalar width n_s=5.

Its recorded peak is

    10 scalar bits + 48 live point-checkpoint bits + 70 step-extra bits = 128.

Replacing 70 by 66 gives 124 on the same forward and cleanup schedules. The supplied counterfactual also checks the minimum width in the declared path model. Its gate costs are intentionally unspecified because the fused kernels have yet to be built.

The established display result has 2,242,840 arithmetic CCX gates and ideal Fourier recovery 288/289. These values are the comparison targets.

## Acceptance gates

1. Write a theorem with explicit domains, exact circuit contracts, a proof of clean uncomputation, the scratch bound and an O(n^2) gate derivation. Separate verified finite cases from the general construction argument.

2. Emit the native MAC and public-coefficient circuits. Exhaust all 1,331 canonical (a,b,t) triples for p=11 and check both signs, exact inverse, preserved inputs and every scratch bit. Cover small odd-prime moduli and seeded wider primes through p=251 using the existing arithmetic suite's conventions. Keep smaller widths outside the n>=3 theorem under an explicitly labelled fallback. Test coefficient boundary cases and register-overlap handling.

3. Integrate through an explicit candidate arithmetic policy while retaining the baseline. Preserve the CFS coordinate outputs and fresh-target inverse, including infinity and nontrivial projective gauges. Check all 16 nonzero public points on the order-17 curve. Verify every arithmetic call's canonical-input invariant.

4. Replay both phase variants for all 16 order-17 key fixtures and all 1,024 padded scalar pairs per fixture. Require allocator/scheduler agreement, complete cleanup, the unchanged public-point-verified decoder and ideal recovery 288/289. The native peak target is <=124. For Q=3P, aim to keep arithmetic CCX <=2,242,840. Report a qubit-only improvement separately if gates increase.

5. Run the original fixture regressions across all four curves and 66 nonzero keys. Preserve the original receipts. Record the candidate's full memory/gate frontier after the fixed-schedule comparison passes.

Curve enumeration and known scalars belong to the verifier. Circuit construction may use public p,c,P,Q and public doubling chains. Keep measurement, reset and postselection outside the exact coherent arithmetic contract. Count live borrowed wires and restore their states.

## Deliverables and stopping rule

Keep the candidate implementation under research/tensor_geometry/tg05_clean_mac. Use the frozen baseline through a minimal candidate adapter, and extend the TGB-05 workflow when the new tests are ready.

Deliver THEOREM.md, the native generator, deterministic correctness/resource receipts, a comparison report, and a reproducibility archive with source and payload hashes. Include a peak-allocation trace that identifies every live register at the maximum.

The primary success is a proved 5n+3-scratch construction plus a native <=124-qubit order-17 oracle through full cleanup. If a step fails, publish the exact failing input, residual scratch or liveness obstruction, with the code needed to reproduce it. A finite impossibility certificate must name its instruction grammar and gate/length budget. Search exhaustion applies to that declared model.

QPU budget is zero for this task. Fourier rotations, routing and fault-tolerance remain outside the existing arithmetic gate ledger. The fixture is a four-bit field; cryptographic-size resource claims require separate evidence.

Before handing off, commit and push source, proofs, receipts and the bundle to the research branch. Verify the fetched remote commit and archive hashes. Open a draft PR against the resource branch when useful. The final response must include the exact commit-pinned GitHub URI and test status, including useful partial or negative results.
