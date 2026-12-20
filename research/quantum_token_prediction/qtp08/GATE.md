# Exploratory one-block shortcut

Designed after observing the four principal aggregate accuracy results. This
analysis is exploratory and reuses the same texts. It does not change the primary test.

A single-layer Transformer stores keys and values obtained directly from the
current embedding and position. An easy position can therefore skip its own
attention, feed-forward and vocabulary projections while leaving all later
states intact. Always execute the input projections and cache update.
At a hit among 4096 compiled suffixes, let confidence be the largest
temperature-calibrated table-only probability. Above a cutoff, use that
table-only distribution instead of the hybrid. Always compute the full
hybrid on misses. Fit the table-only scalar on the same fixed calibration
sample as before. Use the lowest threshold among 0.00, 0.05, ... 1.00
that raises equally weighted calibration loss by at most 0.005 bits per byte
vs the residual model for that seed. Use all calibration blocks for this
decision. Measure loss, accuracy and fraction skipped on test with fixed
thresholds, and time the incremental implementation against the full
residual model. No additional training. Charge extra cache space and gate fit.
