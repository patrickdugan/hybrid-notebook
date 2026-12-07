# IX-43q-R2: prospective attenuation confirmation

The two authorized Fez jobs completed. See the [hardware handoff](HARDWARE_RESULTS.md) and [raw receipts](results/). The preregistration follows.

R1 counts independently reproduce its registered intervals. The raw visibility multipliers are 0.8737 at 30/0 CZ and 0.8418 at 60/30 CZ. The two R1 replicate sets shared one executor chunk; do not infer their time order.

Use the exact R1 native templates and requested order, split into its two original 14-PUB groups. Each job uses 1024 shots per PUB (14,336 shots), 28,672 total. Previous timing model: 7.5176 s per job at a 350 us floor, 2 s overhead and 0.5 s contingency; conditional maximum 9 s per job, 18 s total. Last balance 122 s. Both jobs must be explicitly authorized before the first submission. Freeze both now, do not change job 2 in response to job 1, use fresh live compatibility and budget gates for each. Stop on ambiguity or failure; preserve partial receipts. No rerun of R1.

## Statistical plan

Use the same fixed eight-contrast simultaneous Hoeffding region as R1 on equal-weighted job means, conditional on independent bounded shot draws. The two jobs create separate execution windows, not proof of noise independence. Primary gate: upper endpoint of raw 60-minus-30 visibility change <0. Phase direction secondary from the same region. No equivalence declaration; ±10-degree interval containment is a planning diagnostic only. Per-job estimates descriptive. If either job is missing, do not report the registered pooled verdict. Do not combine with earlier jobs for confirmation. No mechanistic or causal claims.

| Model | Attenuation detection | Clockwise detection |
|---|---:|---:|
| r1 | 100.00% | 0.16% |
| ix43q | 100.00% | 0.00% |
| historical_rotation | 92.56% | 99.96% |
| weak_attenuation | 92.36% | 0.12% |
| null_increment | 0.00% | 0.00% |

12,500 synthetic trials, 2500 per model, seed 431209. Weak scenario has 0.10 raw visibility decrement. Independent shots with identical job means; real drift/correlation can reduce precision. Pilot means are planning alternatives only. R1 interval replay passed within 1e-12. No hardware work in CPU workflow.
