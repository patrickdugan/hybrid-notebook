# Hosted CPU pilot result

Both workflows passed at executable commit `f9264d7de073b07c0c068d5dd8994df0125b2a8b`. [Pilot run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48055632820) and [verified artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48055632820/artifacts/16164979489). The downloaded ZIP passed SHA-256 and CRC verification; the original full receipt hash and sample outcomes are recorded in ci-verification.json.

| Synthetic private scalar | Full coherent success | Recycled-control success | Reset-work sham | Verified sampled plaintexts / 32 |
|---:|---:|---:|---:|---:|
| 1 | 76.8283% | 76.8283% | 11.9671% | 24/32 |
| 2 | 76.6435% | 76.6435% | 11.9160% | 27/32 |
| 3 | 76.6435% | 76.6435% | 11.9160% | 28/32 |
| 4 | 76.6435% | 76.6435% | 11.9160% | 20/32 |
| 5 | 76.6435% | 76.6435% | 11.9160% | 26/32 |
| 6 | 76.8241% | 76.8241% | 11.9655% | 23/32 |

Full distribution TV is at most 9.48e-17. All publicly verified candidates decrypt the synthetic ciphertext to its expected point. The seeded simulated samples recovered 148/192 plaintexts; the exact finite probability is the primary result. The ideal logical widths are 13 (two control registers), 8 (sequential coherent controls) and 4 (one recycled control); the 4 versus 8 comparison is the more conservative width comparison. No native compilation, QPU feasibility or scalable cryptographic claim. Single-control phase estimation is prior art, and the enumerated seven-point group is trivial to solve classically. Resetting the work register destroys the shared eigenphase and is a deliberately invalid sham, not an optimized competing algorithm. Preserve the historical manuscript unchanged. Next research gate is native circuit cost and comparison with standard semiclassical control.
