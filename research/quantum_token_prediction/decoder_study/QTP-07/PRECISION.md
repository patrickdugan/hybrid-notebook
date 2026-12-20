During base expert caching, Moby Dick seed 6003 had 26 probability entries
underflow to zero in float32 across the three non-base partitions. The
minimum probability from the same logits with float64 normalization was
about 5.98e-50. The cache integrity assertion stopped that export. All
QTP-07 runs use float64 softmax on the frozen float32 logits and store the
neural distribution as float64. This changes no training input or base
weight. The complete six-model rerun replaces all partial results.
