# IX-48: Lifetime-aware adjoint admission

Stacked on IX-47 (42817c585c971244db79c5419b26c4fd9313f68f), both parent hosted checks passed. Generic synthetic signed-shift scalar contractions only. No cryptographic workload, recovery data, QPU use, or paid inference.

## Policy and guarantees

Use the inherited structural quotes F (forward), G (cached service), B (full build). Rent waits until accumulated positive rent max(F-G,0), including the current batch, reaches B. The capped version additionally requires 4(A+B+G)<=5(L+F), where A is charged modeled work and L is the forward ledger before the batch. The two new policies impose age>=2, measured in batches since the last exact operator change. Lifetime2 additionally considers the last eight completed operator lifetimes; among samples at least as long as the current age, compute the lower median residual life inclusive of the arriving batch. With at least three eligible observations, require this residual multiplied by current positive rent to reach B. With fewer observations, use the minimum-tenure rule. No future operator lifespan or workload labels are used by admission. The generator alone knows upcoming changes. Caches are fully invalidated on exact supplied changes. The current incomplete lifetime is never recorded as completed. The same post-acquisition fast path as IX-47 is used.

Both new policies satisfy the modeled 1.25x forward prefix bound by the same induction as capped rent: forward adds equal cost to both ledgers, acquisition obeys the guard, and cached service is at most forward. This bound excludes controller overhead and timing variability. Minimum tenure ensures no purchases on one-batch operators. It destroys a general constant competitive ratio against the offline optimum: for one batch, B=1, F=M, G=0, the delayed policy pays M while offline pays 1; M can be arbitrarily large. No factor-two excess guarantee for the delayed or capped policies. The empirical lifetime median has no distribution-free predictive guarantee.

## Executed benchmark

21 seeded cases, dimensions 128,512,1024, seven shapes (one-batch churn, alternating, geometric, regime switch, fixed dense, fixed sparse, proportional). Three repetitions per case/arm, 441 sequential fresh processes, deterministic randomized ordering by dimension. The lifetime RNG is separate from coefficient/query RNG; seed and schedule are fixed. Horizon 24 batches except fixed cases at 40; the arrival contract exposes only current batch. Proportional grouping preserves exact forward radii; full adjoint uses the inherited enclosing normalized scalar radius. The denominator is a synthetic scalar normalization, not an acceptance probability. All preparation, generation, planning, contraction, invalidation and output retention charged; process wall includes startup and serialization. No timing calibration. High dimension measured in two bounded chunks (70+77), all workers completed. Initial launch attempt failed before executing any worker; ordinary invocations succeeded. Node v22.16.0, Linux AMD EPYC 9V74, affinity 5 CPUs, quota 4 CPUs, memory limit 4 GiB, 512 MiB Node heap option (not an RSS cap). Peak observed RSS 108044 KiB, elapsed worker chunks 58.448 s.

| Arm | Wins/21 | Solve wall | CPU | Process wall |
|---|---:|---:|---:|---:|
| Forward | 0 | 1.0000 | 1.0000 | 1.0000 |
| Proportional | 3 | 1.1767 | 1.3354 | 1.1311 |
| Eager | 12 | 1.1515 | 1.1179 | 1.1230 |
| Rent | 9 | 1.1161 | 1.1463 | 1.0810 |
| Capped | 8 | 1.1208 | 1.1347 | 1.0803 |
| Tenure2 | 9 | 1.1209 | 1.1706 | 1.0921 |
| Lifetime2 | 9 | 1.1032 | 1.1565 | 1.0747 |

Ratios of sums of case medians; lower is better. No aggregate cache advantage. Both delayed policies reduce build count to 48 (versus capped 126, rent 141, eager 182), and one-batch builds to zero (versus rent/capped 36, eager 72). One-batch family wall ratios: capped 1.7766, tenure2 0.9937, lifetime2 0.9640. The difference between the delayed policies here is timing variability; both execute forward throughout. Alternating and geometric families get slower under delayed acquisition. Fixed dense lifetime2 0.5630 versus rent 0.4959, while proportional grouping 0.5439 on its intended family. The lifetime-aware filter rejects only six otherwise threshold-eligible batches, all in the proportional family, and both delayed policies have identical build totals and cached-batch totals. No demonstrated predictive advantage from the lifetime estimator. Three repeats on one host, descriptive results, no confidence intervals. New workload mix differs from IX-47.

## Verification and archive

192080 abstract policy/price/history sequences, 1536640 modeled checks. 73458 integrated arithmetic and prefix/ledger checks over 2544 queries. Raw analyzer checked all 228960 paired interval comparisons and 55692 counter/prefix-record checks. Repository receipt contains case medians and source, audit and raw hashes; full archive contains all 441 worker logs, per-prefix records, exact integer outputs, all audits and analyzer. No new Lean proof or manuscript change.

    node lifetime.js abstract
    node lifetime.js audit 0
    python3 verify_repo.py
    python3 benchmark.py /tmp/ix48-lo --dim 128 --limit 147

Use a fresh directory for a new benchmark. For 512 and 1024 dimensions use separate paths and repeated bounded --limit chunks. Hosted exact replay verifies historical summary arithmetic; it does not reproduce historical timings. Next: assess stopping-risk bounds with heterogeneous batch sizes and reuse-specific workload contracts before spending more effort on adaptive policy tuning. Keep forward as default under unknown lifetimes.

Separate full archive IX48_full_receipts.zip SHA-256: 6ea245cfd90c287019a2921b425407ce0c42ccbbf3ea96f02095241ad0d7f460.
