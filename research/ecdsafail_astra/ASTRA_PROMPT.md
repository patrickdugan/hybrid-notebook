# Astra task: HN-ASTRA-01

You are leading a bounded mathematical research run for the public
ECDSA.fail Lean controlled-point-addition benchmark. The goal is a
substantive, exact, formally certified arithmetic improvement or a
well-supported obstruction explaining why the chosen transfer fails.
Use Hybrid Notebook's existing proofs as research inputs and
independent validation, with their premises and proof status intact.
Use only the public synthetic benchmark and public mathematical
sources. Keep the work separate from any real keys, wallets, accounts,
or key-recovery activity.

## Source packet

Open source_pins.json and README.md from the pinned
research/ecdsafail-astra-preflight checkpoint. Inspect the official
challenge page at https://www.yukon.org/ecdsafail-lean and the official
rules. The preparation snapshot is the promoted entrant

    Layr-Labs/ecdsafail-lean @ 5289f893ab3417c5c2c13ac1fe4710528181b444

with bounds Q=1518, T=2023508, M=1514570, slots=72000000,
Q*T=3071685144. Treat this as the fixed comparison snapshot.
If the public record has moved, record both snapshots and use the
currently eligible public starting point for any future submission.

The three accepted Hybrid Notebook source pins total 90 verified
declarations. Read their reports and receipts before relying on
them. The ECDSAFAIL-07 complete gate has not passed; its source is
a research lead only. Check the listed TGB-07, finite-transcript,
carry-tensor and arithmetic-tensor/RAM sources. Their individual
models and toolchains differ from the protected challenge.

## G0. Reproducibility and scope

Read AGENTS.md in every applicable directory. Establish a clean,
isolated challenge workspace with the pinned Lean/Mathlib and
protected source checks. Run the packet's read-only preflight and
the documented official Lean-track local evaluator. Record the
actual result, command, wall time, peak RAM if measured, source
identity and score. For a failed or unavailable baseline, give the
exact blocker and continue only with explicitly labeled source
inspection or generic toy proof work.

Preserve the evaluator's immutable boundary. All entrant edits must
be within ECDSAAdd/Submission/Entrant/. The required exported
definitions remain entry, bounds, and certificate of the original
protected types. Use the unchanged checker and standard axiom
allowlist. Preserve all input cases, both controls, incoming sign,
all records, physical wire validity, and total workspace cleanup.
The proof and resource bounds refer to the very same program.
Use only permitted public source artifacts and respect attribution.
Do not use private evaluation artifacts or secrets, modify the
trusted harness, or attempt a submission without review.

## G1. Resource-model reconciliation

Build an evidence table with the official static Q and T, M and
syntax slots, and separately justified secondary metrics.
Distinguish the official uniform maxima from sampled counts,
actual live width, coherent dimension, total memory-time and
wall-clock time. Identify what the exact certificate entails and
what the ideal-instrument lifting assumes. The protected score is
the acceptance metric; any physical scheduling model remains an
explicit secondary ledger.

For the target primitive, locate the actual protected certificate
and its component obligations at the pinned source. Record the
dependence of each proof and bound. Establish a clean baseline
before attributing any gains.

## G2. Mathematical transfer test

Use a certificate-first approach. For each proposed mathematical
transfer, state the source theorem precisely, identify the exact
interface that would make it applicable, and try to disprove the
transfer on a reduced finite model before expanding its scale.

Consider the following lenses:

- Hybrid Notebook's signed-basis/ideal-instrument bridge, prefix
  Gram identities and arbitrary complex-linear memory bounds.
  These supply independent checks on coherence and information
  preservation and a way to reject unjustified workspace claims.
- The public-allocation-state scheduling studies: exact resource
  accounting for the same operations under different feasible
  allocation schedules, with a clear distinction between static
  wire support and live allocations.
- Arithmetic tensor geometry and signed RAM witness accounting:
  unique witnesses, exact local contraction identities, and
  cancellation checks. Use finite algebraic witnesses and
  independently verified counterexamples to test a proposed
  identity. A tensor-rank claim needs a proof connecting it to
  the circuit's exact legal semantics and official cost.
- Carry-tensor and transcript research: check when a special
  low-dimensional invariant survives composition; include negative
  examples where a rank or transcript shortcut fails.
- The proof-search methods from our recent mathematics survey:
  enumerate concrete candidate bounds and finite certificate
  obligations, use exact computation to find countermodels, and
  formalize the surviving argument. Do not infer existence of an
  effective finite search bound from completeness alone or rely
  on unverified conjecture-proof announcements.

Maintain a ledger of hypotheses, required lemmas, counterexamples,
and which conclusions are machine-checked. An approximate
compression, fidelity, expected stopping-time, or probabilistic
statement cannot discharge an exact all-record challenge obligation.

## G3. Bounded research pass

Select a single promising, well-scoped exact arithmetic/certificate
question based on G1/G2. Establish a local proof and reproducible
generic tests, including failure cases. Document the provenance
and semantics of the proposed change. Count its resource effects
in the official model only after connecting its actual program
to the protected counter definitions. No predicted score counts
as an accepted score.

First-pass budget: one baseline qualification, at most two small
prototype investigations, one complete candidate qualification
if earned by the evidence. Respect the official 120-minute
hosted evaluator limit. Do not burn compute chasing a whole
repository rebuild when a small lemma has already failed.
If the environment only provides text access, deliver the precise
mathematical obligations and a reproducible experiment specification,
clearly distinguishing work done from proposed execution.

## G4. Qualification and handoff

For any candidate, run the local preflight in candidate mode and
the official evaluator. Report exact changed paths, formal theorem
coverage, counts, permitted axioms, and complete reproducibility
commands. A claimed improvement requires the same exact contract
and a strictly lower accepted score than the comparison point.
Keep partial/negative results, proof errors and counterexamples.
Preserve a separate secondary resource audit; avoid equating
point-addition savings with full Shor execution or physical
fault-tolerant cost.

Use a dedicated research branch for the report, proofs and
reproducibility bundle. Commit and push shareable work to the
authorized repository; verify the remote commit and bundle. Keep
credentials and protected data out of Git. Open a draft PR when
useful. Provide commit-pinned links and actual test/CI status.
If an upstream write is unavailable, use the authorized research
repository and report the exact blocker; do not create a public
challenge submission.

Return: (1) the best supported mathematical result and its exact
scope, (2) source/score and proof ledger, (3) tested counterexamples
and failed paths, (4) the verified artifacts and test statuses,
and (5) one concrete next gate.
