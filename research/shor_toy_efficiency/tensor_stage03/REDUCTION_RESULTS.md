# TG-SHOR-03b: matched reduction follow-up

Source commit c810399d6660407bd0b31546b91f64326f7cebca. [Hosted run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47823101050) passed. [Raw artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47823101050/artifacts/16059789987), reported ZIP SHA-256 a617f431edae0cbea514b30f9d7d7742fe988b8dee958f856b95bd050afa1dc7, 8692 bytes. The two full log receipts are archived here.

New seed 431233, two implementations in distinct processes on one pinned hosted CPU core, fixed top_k-first order. Both use the same synthetic dictionary/histogram construction, decision guard, shape grid and seven-sample warm medians. This is a development experiment after the original top_k timing result; the fixed order and hosted host conditions can confound timing. No TPU measured.

## Largest batch, 2048 histograms

| Family | Dtype | Compact top_k ms | Compact reduction ms | Reduction speedup | Full score JAX ms | Best matched NumPy ms |
|---|---|---:|---:|---:|---:|---:|
| periodic_toy | float32 | 3.912 | 0.416 | 9.40x | 0.363 | 0.214 |
| periodic_toy | bfloat16 | 3.994 | 0.447 | 8.94x | 0.389 | 0.214 |
| generic_dense | float32 | 57.183 | 6.800 | 8.41x | 2.352 | 2.034 |
| generic_dense | bfloat16 | 57.761 | 6.788 | 8.51x | 2.404 | 2.034 |

The argmax + masked max implementation removes much of the original compact reduction overhead. It retains the same 12-byte-per-histogram logical decision payload (85.33x smaller than full scores for 256 candidates). It is still slower than the best CPU baseline on the large-batch cases, so the CPU speed gate does not advance. Both implementations pass all numerical envelopes, host-guarded winner checks and forced tie controls; no unguarded errors on the matched new seed, with identical BF16 fallback counts. The previous seed's one BF16 error remains in the record.

Use the simpler reduction path as the candidate for a configured TPU timing study. Require end-to-end improvement against the fastest matched CPU baseline, with host-device transfers, compilation, dictionary setup, guard cost and repeated-batch amortization measured. No inference about actual QPU resource reduction follows. TG-SHOR-02 verified only the synthetic blockwise measurement law; native dynamic circuit support and timing remain separate requirements. No hardware job requested or consumed.
