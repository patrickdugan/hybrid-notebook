# HN-SHOR-NEXT handoff — substantial qubit reduction for the Yukon ShorECDLP Lean entrant

Branch: `research/hn-shor-next-handoff-01` (based on `origin/main`).
Goal thread: find a strategy to make a substantial reduction in the number of qubits to factor Shor to
recover private keys, and submit to the Yukon contest according to their Shor ECDSL (ShorECDLP) spec.

**Do not delegate the math to model workers** (Astra 6.3 Max 404s on the inference gateway; sibling
session hit 402 balance). Do the math inline.

## 1. Contest facts (verified today from https://www.yukon.org/shorecdlp and Layr-Labs/shor-ecdlp-lean @ 8d04e35)

- Score = `Q x T` = `bounds.qubits * bounds.tModel` (CCX=7, P=1). Lower wins. Leaderboard record
  `181,098,999,266` QxT @ Q=1322, T=136,988,653 (sean-regents, Dec 27). patrickdugan #2
  `181,121,843,426` QxT @ Q=1322, T=137,005,933 (my round-2 submission `0d9a2d38-471e-4280-9cb7-a41f2b6ddb94`,
  branch `submissions/0d9a2d38-471e-4280-9cb7-a41f2b6ddb94`, commit `18588bb2041e966143e3791d98a4cadd80f14d78`).
- Naive baseline 206,624 Q. Streaming reference (arXiv:2607.13816) 854 Q legacy claim, **not challenge-certified**.
- Certificate contract `ShorECDLP/Challenge/Contract.lean`: `Certificate officialLimits layout entry bounds` fields
  gateBudget (gateSlots<=4e15), recordBudget (finalCursor<=47,471,340,504 measurements), tableBudget
  (coefficients<=983,040), candidateBudget (trials*decoderCandidateLimit<=budget55=56*(2^49+2)),
  wellFormed, resources (qubits/tModel/measurements <= bounds for EVERY Q), success
  `99/100 <= bornMass((instantiate Q).run.filter verifiedCandidate.isSome) ket zeroBasisState` for every nonzero Q=d*G.
- Editable boundary: ONLY `ShorECDLP/Submission/Entrant/`. Locked everything else; entrant MAY import trusted
  modules incl. `ShorECDLP.Submission.«2607_13816».*` (Paper2607_13816 namespace) — the round-2 entrant already does.
- StraightEntry language: gates X,H,CX,CCX,P(dir,k), X-basis measure-and-reset; optional gates only via
  `whenBit` (constant field bit) or `recordGate` (one earlier measurement bit); no branching except the
  measure two-continuation; decoder menu protected `nearestPair`/`wrappedShift` (256/208 => per-trial bound
  2^49+2, <=56 trials); coefficient table [(a,b)] each < order, judge exposes x,y,infinity,negX,negY,tripleX fields.
- Axioms only {propext, Classical.choice, Quot.sound}; zero sorry/admit; `leanchecker` kernel replay per prefix <=600s;
  CI verifier ceiling 120 min blacksmith-32vcpu; RSS slicing strategy from round-2 note (SkyCertV2 slices ~4.2GiB).
- Submission plumbing: Participate flow = Supabase GitHub sign-in on yukon.org; `yukon-autoresearch[bot]` opens
  `Validate submission <uuid> by <solver>` PRs on Layr-Labs/shor-ecdlp-lean under `refs/heads/submissions/<uuid>`.
  Could not complete sign-in from REPL without browser — plan for the site step at submit time.
- Local judge repro sequence (round-2 note §6): `lake --wfail build ShorECDLP.Submission.Entrant.Main`;
  `sha256sum -c .lake/trusted-oleans.sha256`; `python3 scripts/challenge/gate.py --source-only`;
  `python3 scripts/check-source.py`; `python3 scripts/challenge/stage-entrant.py --candidate . --overlay <empty dir outside candidate> --trusted-lib <trusted>`;
  `lake env lean --run scripts/challenge/judge.lean <overlay>`.

## 2. Where the qubits are (round-2 entrant, Q=1322)

Q=1322 = 532 state/bank/sign (pointX wires 263..518, pointY 580..835, banks/root/guard/spare) + **790 clean ancilla
pool hard-required by the `SQCSTRKOpt` squaring core** (`sqcStrkCoreSubOpt g yReg view pool`, pool>=790, yReg 256,
view 256; leafSeq35TreeProg 791 pool wires at g=26; 32,415 Toffolis @ g=26). Round-2 note §4.2: "Q<1322 infeasible
under the current SQCSTRKOpt squaring core". 27-window schedule27-1322, S=439 walk, t16=5,009,016 / t17=5,446,984.

## 3. Surgery route A (lowest-risk big cut): streaming narrow cores, reuse locked 2607_13816 pieces

- `ShorECDLP/Submission/2607_13816/Arithmetic/Square.lean` `squareAdd input acc correction p q copied c r t f`:
  per-bit copy + controlledModularAdd; wires ~ input+acc+6 — replaces the 790-pool tree squarer.
- `Arithmetic/HornerMul.lean` `hornerMul controls input acc corrections q c r t f w` MSB-first doubling/add,
  reuses addend as dirty workspace.
- `Challenge/Outer.lean`: `OuterPlan.entry (coefficients) (p) : StraightEntry` = <coefficients, 56*stride, repeat 56 0>;
  `standardOuterPlan` fixes Fourier bank wires 870..855, toggles wire 836 per round, 16 left + 13 right windows +
  reset list; `OuterPlan.assembly` turns WindowsWellFormed + resource bounds hr + success hs into `StreamingAssembly`.
- `Challenge/WindowBody.lean`: `actualBatchedWindow (w : OddWindow) : OuterWindow 983040` (batchedWindowPrepared w 0,
  relabelStraight windowAddressPerm 855), `actualFirstWindow`; run theorems exist (`actualBatchedWindow_run` etc.).
- `Challenge/ExceptionalFields.lean`: exceptional-point math (exceptionFieldCoordinates, protectedExceptionPairs...).
- `Challenge/CertificateAssembly.lean`: `StreamingAssembly.certificate` assembles the protected Certificate given
  StreamingAssembly + limits checks (gateSlots/finalCursor/coefficients/budget55).
- `docs/STREAMING_OUTER_RESOURCES.md`: whole-entry bounds `56*(29*S+54634)` gate slots, `56*(29*T+54168)` T,
  `56*(29*M+464+reset.length)` measurements, physical qubits `support.toFinset.card`; `OuterBudget` producer interface
  (S,T,M, shared support, uniform proofs; `OuterBudget.resources` proves Bounds; `OuterBudget.assembly` fills StreamingAssembly resource fields).
- MISSING (the work): no `StreamingCertificate` producer exists; wire assignment (854) proven nowhere; window physical
  validity + protected decoder 99% success event are separate hypotheses; total point-add circuit exceptional cases
  missing (docs/ARITHMETIC.md:1880). OrderFinding/ has no 99% theorem yet.

## 4. Moonshot Contract B (fallback/parallel): width-collapse port

STRATEGY_DOC.md §4 briefs 3-4 (ASTRA-BEZOUT-01, ASTRA-QUOTIENT-01) target sub-2.5n ECDLP Q<=520-580 at c<=2.25n.
Engines re-verified today on CPU (scripts included here):
- `verify_spooky_3n.py` -> 11-step spooky-ghost 3n affine point add 12144/12144 exact (phase==0, C==0).
- `test_binshift_eea.py` -> MSB-first binary-shifted zero-tape Euclid bijective 250/250 (p=251), 4092/4092 (p=4093),
  secp256k1 2000/2000, steps max 254=0.99n, max_wtot=2n+1=513.
StraightEntry lacks PushCondition/PopCondition: classical feedforward via measurement bits + recordGate Z/CZ corrections.

## 5. Immediate next steps

1. Clone Layr-Labs/shor-ecdlp-lean, checkout `submissions/0d9a2d38-471e-4280-9cb7-a41f2b6ddb94` (round-2 base),
   `lake exe cache get`, build `ShorECDLP.Submission.Entrant.Main`, run judge repro (sequence §1) to reproduce
   Q=1322/T=137,005,933/score 181121843426 locally before touching anything.
2. Inventory `2607_13816` window bodies: which of 16 left + 13 right windows can reuse `actualBatchedWindow`/
   `batchedWindowPrepared` verbatim; find OddWindow def and batchedWindowPrepared dependencies.
3. Draft `OuterBudget` instance + `StreamingAssembly` skeleton in Entrant namespace importing Paper2607_13816.ChallengeMigration.
4. Fill obligations in slices; kernel-replay per prefix; watch RSS (slice like SkyCertV2: 15 AJ0 slices etc.).
