# APP01B / APP05B: producer-side exact transfer and finite arithmetic comparator

**Disposition:** summary-only paced transport benefits from the certified rank interface; the combined warm target fails. Cold overhead passes. Prefix arithmetic improves on the earlier permutation-add arithmetic for toy N=15 and N=21 but remains more expensive than the optimized in-place finite permutation. Hosted replay and native compilation are registered as separate checks. No new QPU work or change to the manuscript's earlier measured results.

Parent [APP01–06](https://github.com/patrickdugan/hybrid-notebook/tree/a96b39812f82ae89b77569c8549423c223bf2a10/paper/finite_order_finding/application_benchmarks/six_stage). The prospective protocol and followup.py (SHA256 9ef59fbbbda3833644ba4dcf2684b0a242c112e6e2125db9310bda5c5d91439b) were committed before execution. Parent source/inputs verified by the runner; all recorded timing and replay bytes are pinned in pins.json. Applicable AGENTS.md checked at the repository and ancestor paths; none found. Public finite toy order-finding histograms and synthetic arithmetic controls only.

## APP01B: exact compressed producer/consumer interface

The receiver's requested linear summary has Q.bit_length()-1 = m counting bits, total T, accepted count, each bit marginal, and the four counts of the top two bits. Retain the total, acceptance, m bit marginals and prefix00. For top-bit marginals A and B and prefix00=p, the other three prefix counts are T-A-p, T-B-p, A+B-T+p, in prefix01,10,11 order. The exact row identities and selected basis agree with the parent's rational elimination for every tested instance. The declared profile determines what is transferred; full-bin profiles transmit the entire histogram. No arbitrary later query after discarded inputs, no folded-TV substitution or QPU shot savings. The finite rank count is a field-coordinate result, not an optimal binary code.

The actual Python implementation uses a Unix socketpair with one receiver thread and a single allowed CPU shared by both threads. It charges producer matrix multiplication, range validation, matched little-endian unsigned 16/32-bit encoding, the 24-byte header, thread/socket setup, receiver decode/reconstruction and checks, one ACK per batch and teardown. Full responses are compared to independent direct integer multiplication outside the clock. The rank arm uses a predeclared closed-form decoder, with plan setup in the clock; exact rational audit is outside timing. Each solve has four batches of 64 histograms; batch 2 (zero-based) deliberately scales counts by 40 to exercise 32-bit fallback. Other batches use 16-bit. Original N7/Q16 PUB counts are included in each cohort, remainder fresh seeded asymmetric synthetic histograms. Two cohorts; N=7/15/21, Q=16/32/64, three profiles accept/summary/mixed, unpaced or software send pacing at 2,000,000 bytes/s, three arms and five shuffled repeats = 1620 solves. Software sleeps precede local socket sends. This models a serialized link charge, not network throughput or WAN latency. No real remote service or separate-host concurrency claim.

Sum of case median total elapsed milliseconds:

| Profile | Unpaced raw | Unpaced direct | Unpaced rank | Paced raw | Paced direct | Paced rank |
|---|---:|---:|---:|---:|---:|---:|
| Acceptance |11.190|8.704|8.952|236.757|28.267|28.494|
| Summary |11.168|10.507|11.089|238.227|83.113|66.640|
| Mixed |11.077|10.389|10.803|238.041|134.718|127.919|
| All |33.435|29.601|30.844|713.025|246.098|223.053|

Summary-only rank/direct paced 0.80181, unpaced 1.0553. All-profile paced ratio 0.90636, unpaced 1.0420. Mixed paced ratio 0.9495. The wire byte sums (one deterministic case record each, either rate) are:

| Profile | Raw | Direct | Rank |
|---|---:|---:|---:|
| Acceptance |431880|24840|24840|
| Summary |431880|128520|93960|
| Mixed |431880|229128|215304|
| All |1295640|382488|334104|

The 26.89% summary byte reduction vs direct summaries produces a 19.82% time reduction at the specified pace. The warm target includes summary and mixed: 157852319 / 174624466 ns = 0.903953052 (threshold <=0.85, FAIL). Cold target uses the sum of per-case medians of paired `wall_ns-warm_ns`: 11486932 / 11459820 = 1.002365831 (<=1.05, PASS). Because wording of protocol's median subtraction could also mean subtracting separately aggregated medians, report that alternative: 1.010385248, same gate decision. No timing retuning. The transport process wall 9.13s, user 3.49s, peak RSS 145552 KiB; this is process peak, not per-arm memory. Only array payload and frame bytes accounted; Python allocator, temporary arrays and object overhead not a memory equality claim.

## APP05B: finite reversible prefix arithmetic

Comparator `less` toggles a flag using disjoint lexicographic prefix conditions. Constant addition uses suffix increments modulo 2^w. On the extended scratch register y<N, add c, toggle wrap flag iff y+c>=N, conditionally subtract N, erase the flag by testing reduced y<c. The invariant follows because the wrapped result is in [0,c) and the nonwrapped result in [c,N). Reverse gate order gives inverse addition. Controlled compute additions into extended clean scratch, swap the low w bits with original work, inverse-product uncompute and valid flag cleanup yields the specified complete finite map. Control off and out-of-range inputs leave work unchanged. No order supplied to the generator; public repeated squaring gives the multiplier powers. Gates are phase-free controlled X, with explicit positive/negative controls; clean-scratch full basis equality therefore also establishes relative phases for this logical permutation. Constant-add and comparator primitive gate-list constructions use polynomially many logical controlled operations in width, with growing control arity; no scalable native resource claim.

Q64 total controlled multiplication logical gates (Fourier gates excluded), maximum logical width including control and scratch:

| N | Optimized generic | Structural | Prior arithmetic, identity elided | Prefix arithmetic | Prior/prefix width |
|---|---:|---:|---:|---:|---:|
|7|72|36|510|702|8/10|
|15|64|15|704|416|10/12|
|21|273|273|4074|1530|12/14|

Prefix arithmetic reduces N15 gates by 40.91%, N21 by 62.44%, increases N7 by 37.65%. Maximum control arity rises from 4/5/6 to 6/7/8 respectively. Logical compile median sums (ms) prior/prefix at Q64: .9853/.6643, 1.4700/.3618, 9.3372/1.4530. This is gate-list generation time, not native compile or execution. Generic/structural in-place routes are cheaper for these finite instances, and N21 structure is identical to generic. New comparator is stronger than the previous arithmetic only in selected logical metrics; still no matched optimized native arithmetic resource advantage. Arithmetic process 2.83s elapsed, 143628 KiB RSS.

## Exact replay, archive and native gate

Each arithmetic campaign passes 11120 comparator checks, 21760 forward/inverse constant-add checks, 2860 forward/inverse modular-add checks, and 6720 complete controlled basis checks (42460 total). Transport verifies 4296960 output integers over timed solves plus 859392 over the two independent 162-solve audit rosters = 5156352. Both audit rosters reject 1782 malformed frame mutations and check 3840 row-coordinate identities. All 162 deterministic case-arm ledgers and SHA256 output digests match original and both replay runs, ignoring time and CPU index. Exact equality precedes the digest. Arithmetic timing and replay records agree after stripping compile timing samples. Replay JSON is not byte-identical because elapsed fields remain. Audit process elapsed 3.29 and 2.49 s; original environment Python 3.13.5, NumPy 2.3.5, SciPy 1.17.0. No independent physical-host timing conclusion.

From followup:

    python verify_followup.py
    python followup.py --audit --out /tmp/app-followup-audit.json
    python verify_followup.py --fresh /tmp/app-followup-audit.json
    python followup.py --only transport --out /tmp/app-followup-transport.json
    python followup.py --only arithmetic --out /tmp/app-followup-arithmetic.json

All original raw JSON bytes archived losslessly in .json.gz.b64 files, logs and pins. The new workflow `shor-app-offline-audit.yml` executes both parent CPU audit runners, followup audit, exact receipt checks and toleranced parent cross-host comparisons (integer fields exact; floating results within 1e-10 relative or absolute); separate job uses Qiskit 2.6.2 to translate the archived logical operation lists, compile 102 templates against the historical local topology with two frozen seeds, check measurement distributions, recursive native operations and QPY roundtrips. This is an offline candidate audit, not the actual live provider target/scheduler, not an independent QASM text parser test, and does not native-compile the wider APP05B arithmetic arms. Synthetic phase bindings are for logical verification only. The local Qiskit/IBM Runtime installation and live credentials are absent, and qTPU checkout fails DNS. No provider calls or new shots. Hosted job status is reported separately based on actual run results. The archived 66s balance and 64s reserve remain historical; real APP02/03/04 execution requires live schedule, allocation, calibration, confirmation and authorization gates. No change to PR38's measured evidence or the failed original recycling decision.
