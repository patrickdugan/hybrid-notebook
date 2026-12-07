# TG-SHOR-03 hosted CPU result (original top_k implementation)

Source commit bd6dd79a539ea7cc3ee597c3a4bf2b58a4c75a13, [successful hosted run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47822743859). Single logical CPU 0, JAX 0.9.0.1, NumPy 2.3.5, seven repeated synchronized timing samples. [Original complete raw receipt artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47822743859/artifacts/16061800146), ZIP SHA-256 37b91f7776b476b324aeea6c4fdaf532fefba06736a38b26acc1f6e76ec426fb, 4332 bytes. Full JSON from the hosted job log is archived alongside this report. No TPU measured.

## 2048-histogram batches (median warm reused-dictionary decision time, ms)

| Family | Input dtype | NumPy64 argmax | NumPy32 guarded | Full JAX score | Compact top_k | Logical output reduction |
|---|---|---:|---:|---:|---:|---:|
| periodic_toy | float32 | 0.200 | 0.233 | 0.370 | 3.653 | 10.00x |
| periodic_toy | bfloat16 | 0.200 | 0.233 | 0.381 | 3.788 | 10.00x |
| generic_dense | float32 | 3.227 | 1.954 | 2.345 | 50.951 | 85.33x |
| generic_dense | bfloat16 | 3.227 | 1.954 | 2.137 | 50.833 | 85.33x |

All 12 cases passed the conditional numerical error envelope, guarded full and compact winner agreement against NumPy64, and forced tie fallback. There were 4354 histogram records per dtype; the BF16 periodic 2048 case had one unguarded compact winner error and two fallbacks, and the dense BF16 2048 case had one fallback. FP32 had none. The compact interface reduces logical output payload by 10x (30 candidates) or 85.33x (256 candidates) but the original CPU top_k implementation is slow. Even full JAX loses to the strongest matched NumPy baseline on these cases. Compilation costs are separately recorded. No GPU/TPU or QPU efficiency claim.

## Post-result follow-up

The observed top_k overhead motivates an alternative compact reduction: find the argmax, extract its score, mask only the winner, then take the maximum remaining score. This preserves the same top-two values and tie fallback rule. Freeze both implementations with otherwise identical source and run a matched new-seed CPU benchmark (431233). This is a development comparison prompted by the prior result; do not reinterpret the initial benchmark as prospective evidence for the new implementation.
