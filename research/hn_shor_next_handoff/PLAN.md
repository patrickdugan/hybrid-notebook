# HN-SHOR-NEXT: substantial qubit reduction for ShorECDLP entrant (session 01a2ba9f)

Baseline (round-2 submission 0d9a2d38, branch submissions/0d9a2d38-471e-4280-9cb7-a41f2b6ddb94, commit 18588bb):
Q=1322 = 532 state/bank/sign (pointX 263..518 256w, pointY 580..835 256w, banks/root/guard/spare ~20) + 790 clean ancilla pool of sqcStrkCoreSubOpt squarer (yReg 256 + view 256 + pool>=790).
T=137,005,933; measurements 7.9e9; score Q*T=181,121,843,426 (#2 leaderboard).
Record: sean-regents 181,098,999,266 Q*T @ Q=1322,T=136,988,653.

Goal cuts ranked:
1. Shrink squarer pool 790 -> ~384 (limb-streaming leaf squarer reusing buffer): Q ~916 (-31%).
   Risks: leafSeq35TreeProg proofs tied to pool partition; rewrite proofs large but localized to SQCSTRKOpt/SQCSTRK.
2. Spooky-ghost recycled point-add (11-step verified 12144/12144 on toy curve; needs StraightEntry recordGate/measure ports, PushCondition unavailable) eliminating pointY register reuse: Q ~1066 before squarer cut; combined ~850.
3. Streaming producer assembly via Submission.«2607_13816».Challenge pieces + CertificateAssembly.StreamingAssembly.certificate: Q=854 legacy claim, proofs unfinished organizer-side; producer obligations in entrant namespace allowed (imports trusted).
4. Moonshot Contract B (brief 4B): compressed (x,s_y) + recycled control + Legendre phase hash chi(YZ): target Q 520-580 at c<=2.25n.

Verifier ceiling: 120 min CI, 600s per-prefix leanchecker replay, RSS ~4.2GiB slices strategy from round-2 note §4.3.
Limits: gateSlots<=4e15 (proved <=1e12 now), measurements<=47.47e9 (7.9e9 used), candidateChecks budget55 (31.5e15, decoder 256/207 1 run/28 offsets), coefficientRows<=983040 (983040 used + compiled G-rows).

Next: reproduce baseline judge locally in /home/ubuntu/work-shor-next (build running), then surgery #1 with Python gate-level simulation first.


## Surgery route A (streaming-core reuse, lowest-risk big cut)
Locked-but-importable trusted modules in Submission.«2607_13816» provide NARROW arithmetic:
- Arithmetic/Square.lean squareAdd input acc correction p q copied c r t f : per-bit copy + controlledModularAdd; wires ~ input+acc+6.
- Arithmetic/HornerMul.lean hornerMul controls input acc corrections q c r t f w (MSB-first doubling/add schedule, reuses addend as dirty workspace).
- Challenge/Outer.lean OuterPlan.entry (coefficients) (p) : StraightEntry already builds a StraightEntry from coefficient table + plan; OuterPlan.round/repeat with control wire 836, resetProgram.
- Challenge/OuterResources.lean: outerAxis_slots_le, outerAxis_t_le resource bounds.
Missing organizer-side: StreamingCertificate producer (StreamingAssembly instance) — per docs/STREAMING_CERTIFICATE_HANDOFF.md obligations: same actual circuit, fixed-shape exceptional handling, uniform resource bounds incl. wires, actual decoder 99% success event with record positions.
Entrant CAN import these namespaces (trusted deps) and assemble certificate in Entrant namespace: CertificateAssembly.StreamingAssembly.certificate takes StreamingAssembly layout entry bounds + limits checks (gateSlots/finalCursor/coefficients/budget55) => Certificate.
Wire assignment "854" NOT yet proven anywhere -> producer obligation; my job: prove wires <= bound (target <=900, T within limits) inside Entrant using OuterResources-style lemmas.

## Order
1. baseline judge repro (running build)
2. inventory streaming Batch*/Outer* wire pools by reading defs (Python scan range' per module)
3. draft StreamingAssembly instance skeleton in Entrant scratch module (not committed) importing Paper2607_13816.ChallengeMigration
4. fill obligations one by one; kernel-replay per prefix <=600s; slices strategy from round-2 note §4.3 for RSS
