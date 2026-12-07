# SHOR-01: 17-qubit full-residue order-finding efficiency pilot

CPU-only preparation. Expected remaining allocation after tomography: 72 s. Proposed cap: two separately authorized jobs at 12 s each, preserving at least 48 s if the provider charges remain within cap. Provider estimates are not hard billing limits.

Factor N=63 with base a=2, six residue bits. Multiplication by 2^s is cyclic rotation on every residue 0..62; unused basis 63 is fixed. Derive powers by repeated squaring; neither builder nor decoder receives the order or factors. The modulus is deliberately favorable (7 × 9), not a generic semiprime. N=21 (5 work + 12 counting qubits) remains a separate proposed semiprime fixture, not built here. The chosen 11- and 8-bit precisions trade worst-case guarantees for measured performance.

| Arm | Logical width | CSWAP | CP | Ideal factors | Uniform factors |
|---|---:|---:|---:|---:|---:|
| q17_exact | 17 | 45 | 55 | 33.2188% | 13.5742% |
| q17_band3 | 17 | 45 | 27 | 31.7148% | 13.5742% |
| q14_exact | 14 | 33 | 28 | 32.3926% | 14.0625% |
| q14_band3 | 14 | 33 | 18 | 31.5458% | 14.0625% |

Both widths use the same full-residue oracle, with reversed power assignment absorbing initial IQFT swaps. Band 3 drops rotations smaller than pi/8. Combined candidate removes 49% of unweighted controlled gates and retains 94.96% of ideal baseline success. CSWAP and CP are different cost types; native metrics decide.

## Registered analysis
Two jobs, each four PUBs × 4096 shots (32,768 total), reversed order, same frozen circuits. IBM may reorder within chunks. Use every count including zero. Decode ordinary MSB-left binary y; enumerate continued-fraction convergents of y/2^t with denominator <N, reject zero, denominator <=1, odd denominator, or pow(a,r,N)!=1. Accept only if both gcd(a^(r/2) ±1,N) are proper factors and their product is N. No multiples search, brute force fallback or postselection. Exact uniform baselines enumerate all y.

Primary fixed-width comparison q17_band3 vs q17_exact. Secondary comparisons q14_exact and q14_band3 vs q17_exact. Seven fixed two-sided Hoeffding contrasts: four means and three differences; 8192 shots per arm across two complete windows. Mean radius sqrt(log(14/.05)/(2*8192)); difference radius sqrt(2) times that. Conditional on independent bounded shot draws, no claim of stationary hardware. Efficiency gate for each candidate: both baseline and candidate lower mean bounds above their own uniform baselines, candidate lower difference bound >= -0.05, native two-qubit gate count <=90% of baseline and modeled shot cost <=100% of baseline. This is the resource-efficiency gate. A separate modeled-time gate additionally requires modeled shot cost <=90% of baseline. Record all outcomes, including negative results. Uniform is a simple control, not a comprehensive noise model.

Native cost proxy: max(350 us, serial sum of calibrated native durations + actual rep delay) per shot, plus 2 s overhead and 0.5 s contingency per job. Revalidate initialization, chunk count and actual backend estimates. Floor-limited costs can prevent a modeled-time gain despite fewer gates. Resource efficiency can still be evaluated without a modeled-time claim. Billing of mixed-arm jobs is total only; no inferred arm-level billed speedup. A later isolated comparison needs separate authorization. No quantum advantage, scalable Shor speedup or generic cryptographic claim.

## Replay
```sh
node research/shor01_fez/reference.mjs
node research/shor01_fez/power.mjs
python -m pip install 'qiskit==2.6.2'
python research/shor01_fez/build.py --out /tmp/shor01-logical
# Fez agent with compatible qiskit-ibm-runtime, fresh target and explicit 17-site connected layout:
python research/shor01_fez/native_prepare.py --logical /tmp/shor01-logical/logical.qpy --out /tmp/shor01-native --layout <17 physical indices>
node research/shor01_fez/reference.mjs /path/to/combined-counts.json > /tmp/shor01-analysis.json
node research/shor01_fez/decision.mjs /tmp/shor01-analysis.json /tmp/shor01-native/native-registry.json
```
The JS reference checks every residue mapping and exponent, direct DFT agreement, probability normalization and three count fixtures. Qiskit independently checks logical circuits and QPY. Native compiler uses fixed seed and optimization level, shared work and retained-power initial mapping, rejects routing outside 17 physical sites, checks target support, durations, compressed native distributions and roundtrip fingerprints. Actual 14-logical-qubit arms may touch up to 17 sites: report both widths. Live layout and compilation remain pending. No submission script or account data included. See AGENT_HANDOFF.md.

## Shot planning before hardware

20,000 simulated independent binomial draws per sample-size scenario at ideal circuit probabilities (not a Fez noise model). At 2048 shots/PUB the primary statistical gate passes 41.2% of trials; at 4096 it passes 88.7%. The latter is frozen, with 8192 shots/arm and the same 12 s per-job proposed cap. At the 350 us floor the one-chunk estimate is 8.2344 s/job; compilation and fresh durations determine whether the cap fits. Do not silently reduce shots; if infeasible, return CPU negative and seek a separate prospective pilot amendment. Power is conditional on ideal independent draws, and cannot predict hardware acceptance.
