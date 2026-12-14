# ECDSAFAIL-02: protected certificate to coherent semantics

Status: ECDSAFAIL03_CANDIDATE_SUBMITTED_FOR_PINNED_LEAN_REPLAY.
The original 16-declaration stage is retained below as historical context. The continuation extends it to 42 targets and addresses both its compiler diagnostics and the supplied-encoding/memory-model gaps.
The source below is a candidate pending a successful compile and complete
axiom report. No result in this directory is a new machine-verified theorem
until the independent gate passes.

## Important scope correction to ECDSAFAIL-01

The protected challenge certificate itself is a signed-basis theorem. Its
PROOF_SCOPE.md explicitly excludes a quantum-channel theorem in that contract.
At the same pinned upstream commit, the broader repository already contains
finite complex quantum semantics and the generic all-record bridge:

- [RecordedQuantum.lean](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Framework/RecordedQuantum.lean)
  (blob eebc3a566863b9187c8d639bb73ee859d99c9b04) defines typed circuits, their
  ideal linear isometries, primitive amplitudes and a coherent kernel.
- [RecordedPaths.lean](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Framework/RecordedPaths.lean)
  (blob 5e5ddf7837481c1ac09dc18dce0a18518e291a9b) proves
  Circuit.kernel_final, Circuit.scale_count, actual_basis, basis_of_recorded,
  and uniform_scale_norm. These already formalize the essential full-history
  argument in the previous audit.
- [EncodedBudget.lean](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Framework/EncodedBudget.lean)
  (blob e2ea91f8501d88d5943d03be7bff1147ff06f59f) provides encoded permutations
  and all-record agreement on a clean subspace, with an optional error budget.
- [ConditionalPointAgreement.lean](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Arithmetic/ConditionalPointAgreement.lean)
  and [PointInputEncoding.lean](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Arithmetic/PointInputEncoding.lean)
  already give a quantum-budget consumer and canonical encoding for a
  particular conditional arithmetic layout.

We therefore reuse the actual upstream semantics. Novelty is confined to
the proposed adapter from the protected Challenge.Certificate, exact
code-supported reference extension and record-mass statements, and
intermediate branch Gram / memory-cut results. No claim of novelty is made
for the already existing final-tape theorem. This is source inspection,
not an independent rebuild of upstream's entrant.

## Proposed declarations (16 axiom-report targets)

CertificateBridge.lean imports the protected contract, register injectivity,
and EncodedBudget. No upstream source is changed. No new axioms or admitted
proofs are intentionally present.

1. encodes_unique: postconditions pin all bits, using register value
   injectivity and the complete fixed interface (0 control, 1 finite flag,
   2..257 x, 258..513 y, all remaining bits zero).
2. translation: independent permutation with subtraction inverse.
3. realize_certificate: physical validity plus a finite index-support bound
   realizes the submitted program as an upstream typed ideal circuit with
   the exact measurement count.
4. agreement_of_certificate: the signed-basis certificate entails
   RecordedAgreement with empty bad set on a supplied correct encoding.
5. certificate_basis, codeVector, certificate_code_vector: coherent
   actual/ideal equality for all encoded complex superpositions.
6. certificate_reference: equality extends to arbitrary finite reference
   spaces, with explicit clean-code support of each reference slice.
7. certificate_record_factor, certificate_record_mass: each record slice
   factors into the same permuted coherent output times the common scalar.
   For normalized clean-code input, 2^M times its Born mass equals 1.
8. run_basis_congr, prefix_label_injective, prefix_result_injective:
   collision in a fixed prefix cannot be repaired by a suffix with injective
   final labels; finite support makes this a statement about the actual
   typed prefix circuit's resultBits.
9. prefix_branch_gram: directly sums actual complex branch amplitudes.
   It targets the matrix identity
      sum_y conj(A_h(y,i)) A_h(y,j) = delta_ij |scale|^2.
   It uses upstream actual_basis; it does not define the branch by its
   desired result or posit its orthogonality.
10. certificate_prefix_injective: specialize collision exclusion to
    the protected certificate for any exact instruction split.
11. prefix_memory_card: for a faithful finite memory alphabet of m bits,
    dim(code) <= 2^m. Faithfulness is explicit. This label-count lemma
    does not yet formalize arbitrary quantum encodings or a continuous
    memory-time inequality.

## Remaining hypotheses and acceptance

A finite embedding of the protected Bool x Point code must be supplied,
with proof that it satisfies the exact protected encodes predicate.
The uniqueness direction is included; construction for this specific
514-wire layout and a finite instance for Point remain to be integrated.
The generic typed-circuit realization also takes an index bound n. A large
wire index is not a physical width bound. The analytic no-bypass quantum
memory claim from ECDSAFAIL-01 is broader than the finite faithful-label
cardinality lemma here. No full Shor algorithm, practical resource
conversion, circuit optimization or device experiment is performed.

The prior exact toy bundle and its remote replay passed; PR #134's earlier
offline replay also finished successfully. A new, separately named workflow
compiles the companion against upstream 7040f80fddec92401c34587050963fea21e8788f,
Lean 4.28.0, and its locked mathlib. The new status is pending until its
16 axiom reports are present and all dependencies are on the allowlist
{propext, Classical.choice, Quot.sound}. Existing upstream reported
leaderboard acceptance and independent kernel replay of the record entrant
remain separate.

## Reproduction

From a checkout of this research branch:

    git init /tmp/ecdsafail-upstream
    git -C /tmp/ecdsafail-upstream remote add origin https://github.com/Layr-Labs/ecdsafail-lean.git
    git -C /tmp/ecdsafail-upstream fetch --depth=1 origin 7040f80fddec92401c34587050963fea21e8788f
    git -C /tmp/ecdsafail-upstream checkout --detach FETCH_HEAD
    (cd /tmp/ecdsafail-upstream && lake exe cache get)
    bash research/ecdsafail02/verify.sh /tmp/ecdsafail-upstream

The runner refuses the wrong commit, a dirty upstream checkout or changed
protected source blobs, uses the pinned upstream build, then checks the
exact complete list of axiom reports. It does not copy the companion into
the upstream source tree. The workflow runs on read-only permissions and
requires no secrets.

The complete accepted entrant is much larger than the framework build. For
independent replay, reproduce the evaluator-owned protected environment
and clean external circuit-source pin identified by upstream
docs/CHALLENGE_RUNNER.md. The existing judge should be replayed on sealed
entrant artifacts with that trusted source and toolchain. This companion CI
is not a replacement for the evaluator's isolation contract.

Local container blocker: neither Lean nor Lake is installed, and direct Git
access returns "Could not resolve host: github.com". The connector can read
and write the repository and trigger Actions. Compilation evidence must
come from the actual hosted run; it is never inferred from the successful
file push.

## ECDSAFAIL-03 continuation (2026-12-14)

The first independent Lean run built all 2,551 upstream dependency jobs,
including RecordedPaths and EncodedBudget. The companion failed on
arithmetic witnesses in encodes_unique and an unused simp argument. Its
failure was genuine: the erroneous proof generated sorryAx downstream.
The follow-up fixed the simp diagnostic but still failed in the range
witness. We replaced those omega calls on Wire with explicit Nat
inequalities and subtraction cancellation. The strict gate remains enabled.
See the [first failing run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49205604780)
and [second failing run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49206640973).

The companion now targets 42 public axiom reports. In particular:

- **Concrete code.** layoutBits packs the control, finite flag, and two
  little-endian 256-bit coordinates. regValue_of_bits uses the upstream
  register bit theorem to recover the encoded natural exactly. pointDatum
  represents infinity and finite points separately. The proposed proofs
  establish canonical readback, zero workspace, injection, and equality
  with extend after restriction to any n >= 514. protectedPointFintype is
  constructed via injection, without assuming the numeric group order.
  canonical_certificate_code_vector supplies the encoding to the earlier
  conditional theorem.
- **Arbitrary linear memory.** branchLinear represents the actual complex
  branch matrix. If its Gram matrix is a nonzero scalar identity, summing
  against its adjoint gives a scalar multiple of the input. Hence it is
  injective. For any complex-linear factorization A = D E through memory
  with basis M, E must be injective. The finite-dimensional rank inequality
  gives card(X) <= card(M). Applying this to a certified prefix and
  M = Bits m yields the proposed theorem
  canonical_certificate_prefix_linear_memory:
  2 * card(Point) <= 2^m.
  The arbitrary maps E and D may be nonunitary. They may depend on the
  fully refined classical history. The hypothesis is an explicit exact
  linear no-bypass factorization; it is not a claim that a particular
  physical architecture satisfies it.

The latter proof does not require recovering classical basis labels from
the memory. A general complex change of basis can carry the same rank.
For a complete branch with an injective ideal endpoint, one can also use
linear_factor_card directly if its operator factors through the cut.
A general open-system channel must first justify such a fully refined
linear factorization, including the fate of quantum side information and
any preshared entanglement. Time coverage and a hardware clock remain
separate obligations.

### Exact independent regression

    node research/ecdsafail02/encoding_memory_regression.mjs > /tmp/encoding-memory.json
    diff -u research/ecdsafail02/encoding_memory_receipt.json /tmp/encoding-memory.json

This tests 3,168 synthetic layout cases, 2,174,304 wire positions, three
dense complex factorization examples, 84 Gram entries and 11
insufficient-dimension negative controls. It uses BigInt/Gaussian-integer
arithmetic and tests arbitrary coordinate fields rather than executing
the curve arithmetic or evaluating a cryptographic entrant.
These finite checks are independent evidence for the layout and matrix
identities, not Lean acceptance. The 42-declaration candidate remains
pending until the current pinned compile and axiom audit finish cleanly.

## Verified checkpoint

The corrected companion passed the independent [Lean workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49207664672)
at commit f6f8dc73bb006de5cf871f814937d9a543d872cc. All 42 targeted
declarations compiled with warnings as errors. Every axiom report contained
only members of the allowlist. The complete extracted machine-readable
[receipt](lean_receipt.json) includes the source and verifier blob pins,
exact workflow identity, and declaration-by-declaration axiom sets.

The last fixes addressed equality orientation, kernel conversion depth for
the large fixed lists, an Option readback reduction, and a lint diagnostic.
No theorem hypotheses or statements were weakened. The upstream dependency
build completed 2,551 jobs, the exact layout/memory regression and the
original toy regression passed, and the earlier offline workflow passed.

This discharges the canonical clean-code embedding and exact complex-linear
memory-factorization obligations in the stated model. The protected
entrant's independent full judge replay and actual physical timing
contract remain outside the verified gate. The approximate-channel and
fixed-interval memory-time extension is developed separately in
[PR #136](https://github.com/patrickdugan/hybrid-notebook/pull/136);
that extension is an analytic proof with finite exact regression and
does not inherit the 42-declaration Lean acceptance.
