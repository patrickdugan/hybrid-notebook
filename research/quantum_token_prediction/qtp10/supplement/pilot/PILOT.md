# Selective hybrid pilot on prior QTP-09 books

**Exploratory routing comparison**. The six books were all used by QTP-09. This independent pilot can inform a new experiment on fresh books. It cannot serve as fresh confirmation.

The first two books, Austen's *Persuasion* and Blake's *Poems*, set each rule's threshold to route 24,070 of 240,704 dev tokens, the nearest integer to 10%. A fixed threshold and independent uniform tie-break key were saved in pilot_freeze.json before scoring four other books by Bryant, Burgess, Carroll and Chesterton. Each route uses only its prefix's frozen table output. No weights or counts changed.

The default expert is the QTP-09 full single-temperature table. The second expert is its late hybrid with the same full table, evaluated separately for frozen starts 8101, 8102 and 8103. When selected, use the second expert's entire probability vector. Every expert's per-block bits and hits were checked against the QTP-09 archive. We precomputed both experts on every prefix for a quality-only replay. The call rate counts selected prefixes. This pilot does not measure selective inference time.

## Four check books

Baseline loss was 2.486794 bits per byte for suffix only and 2.389523 for always-on hybrid. Each book and each checkpoint contributes equally. Call rates pool the 396,032 check targets. Retention is the ratio of mean bits saved to mean always-on savings. Random masks select exactly as many tokens as the corresponding gate within each book and use the same mask across starts. Results average 64 seeded draws without replacement.

| Gate | Calls | Bits/byte | Matched random | Gain retained | Top-1 vs random, pp |
|---|---:|---:|---:|---:|---:|
| High entropy | 12.05% | 2.475352 | 2.474911 | 11.76% | +0.002 |
| Low maximum probability | 11.66% | 2.474618 | 2.475398 | 12.52% | +0.062 |
| Small top-two probability gap | 10.22% | 2.466151 | 2.476856 | 21.22% | +0.139 |
| Full vs pruned disagreement | 9.09% | 2.464071 | 2.477939 | 23.36% | +0.027 |
| High confidence on rare contexts | 8.20% | 2.477560 | 2.478700 | 9.49% | −0.071 |

The disagreement gate won on dev. It routes when Jensen–Shannon divergence between the full and cutoff-4 single-temperature table predictions exceeds 0.1056453 nats. The margin rule routes at a probability gap below 0.00515759. Ties follow the saved tie-break rule. These two gates beat the exact matched-random expectation on each check book. Both fixed thresholds drifted from the dev budget, so the direct comparison between them does not hold cost fixed. High confidence on rare contexts uses the maximum probability divided by one plus the training count of the deepest matched context.

## Reproduction

Use the dependencies in QTP-09's README. Build its native reader in a working copy with `bash build.sh` if needed. Run `python pilot.py /path/to/QTP-09`. The pilot reads the frozen QTP-09 artifacts and writes its JSON outputs beside pilot.py. Then run `sha256sum -c PILOT.sha256`. Numerical results can vary with CPU or library version.

pilot_summary.json includes the analytic random expectation and the central 95% of the 64 random-mask outcomes. These are conditional randomization ranges for the given predictions. They do not quantify generalization to other works. pilot_draws.json preserves each mask's aggregate results by book, with bit loss and top-1 as the two entries of each pair. PCG64 uses seed 43171 plus book index for tie keys and 76103 plus book index for the random control.
