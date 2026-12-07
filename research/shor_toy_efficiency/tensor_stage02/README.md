# TG-SHOR-02: blockwise recycled phase readout and the tensor boundary

This finite **synthetic periodic Fourier** diagnostic follows [TG-SHOR-01](../tensor_stage01/README.md), whose adaptive two-job sampling strategy failed to beat the fixed 48-shot baseline. The goal here is register-width accounting and exact distribution agreement. It does not modify the separately prepared 17-wire modular circuit, identify a cryptographic target, or use a QPU. All widths below are illustrative logical counts, not routed widths, physical resources or billed time.

## Algebraic model and required state lifetime

For the synthetic periodic oracle model, the exponent register has work labels indexed by x mod r. The coherent counting marginal at Q=2^m is the sum of squared Fourier amplitudes over these labels. Equivalently the work shift has eigenphases j/r, j=0,...,r-1 with uniform mixture. In a *single* shot, the same latent eigenphase persists through the entire readout. Independent shots start fresh.

Read the output integer in successive low-bit blocks. After i bits are available, a b-bit block has B=2^b outcomes. Given latent eigenphase theta and observed lower-bit prefix p, the probability of block outcome z is

    |sum_(x=0)^(B-1) exp(2 pi i x [2^(m-i-b) theta - (p+2^i z)/2^(i+b)])|^2 / B^2.

This is a finite Fourier readout kernel. For b=1 it is the ordinary conditional cosine-squared/sine-squared rule. Multiplying block probabilities conditional on the same eigenphase, then averaging over its original mixture, gives the same marginal as a full inverse Fourier measurement. The feedback term is classical and depends only on bits already measured. The controlled powers and work state must remain coherent within each shot across the blocks. Starting a new independent work state after every block yields a different joint distribution, even when each individual block seems plausible. No claim is made that independent hardware jobs preserve work state.

## Executed distribution audit

The independent coherent calculation uses geometric sums grouped by the original exponent residue, rather than the blockwise eigenphase product. A second explicit complex DFT checks all small cases. Tested m=4,6 with r=2..31; m=8,11 with r=2,3,4,5,7,11,13,17,23,31. Widths 1,2,3,4,6,m where admissible. All probability vectors were normalized. 390 cases, 149,760 outcome checks, 2,400 additional explicit DFT checks. Maximum absolute error 5.2192e-13, maximum TV 5.5333e-13. The period-3, m=6 negative control with a fresh latent phase every single bit has TV 0.825713. Dyadic r=16 is a special control where the incorrect reset model happens to agree; this does not generalize.

## Resource geometry (illustrative 11 counting bits and 6 work wires)

| Block width | Peak logical wires | Internal controlled QFT rotations | Cross-block feedback terms | Reused-wire resets | Mid-circuit block readouts |
|---:|---:|---:|---:|---:|---:|
| 1 | 7 | 0 | 55 | 10 | 10 |
| 2 | 8 | 5 | 50 | 9 | 5 |
| 3 | 9 | 10 | 45 | 8 | 3 |
| 4 | 10 | 15 | 40 | 7 | 2 |
| 6 | 12 | 25 | 30 | 5 | 1 |
| 11 | 17 | 55 | 0 | 0 | 0 |

Every arm retains 11 controlled-power invocations. Internal rotation count is sum over blocks of b_i(b_i-1)/2. Cross-block terms count pairs whose phase correction is classical; terms may be aggregated to at most one conditional phase per later-block bit if the runtime can compute arbitrary angles, which is not an instruction-support claim. Swaps can be absorbed in logical bit ordering; actual routing and arithmetic ancillas are excluded. Mid-circuit resets, feedback, increased sequential depth and classical-controller latency are unmeasured. Block width 3 is a useful middle ground (9 illustrative wires) compared with a fully recycled single bit (7) or coherent register (17). None proves a saving in billed QPU seconds.

## Tensor interface

The posterior over the latent eigenphase is a classical vector; each measurement is a diagonal likelihood factor. The notebook may persist the posterior for inference, score multiple independent records using batched matrix multiplication, and compress repeated likelihood rows when justified. This classical state does not replace the retained quantum work register. The coherent probability table can have low rank (TG-SHOR-01), but the log likelihood need not. Geometry rank and arithmetic throughput are distinct. A TPU benchmark must compare synchronized cold and warm execution including table/transfer/compile cost, and use full-precision decision checks. Any later hardware study must verify dynamic measurement, reset and conditional control support, charge measured per-arm cost, and compare against coherent and reduced-precision baselines. This report requests no hardware run.

Replay: `node research/shor_toy_efficiency/tensor_stage02/pilot.mjs > /tmp/tg-shor02.json`. Compare JSON with receipt.json using numeric tolerance 1e-11. The pilot was executed in the JS tool runtime; hosted Node replay is required separately.
