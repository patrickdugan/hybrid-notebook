# IX-71: native symplectic coordinates

Parent: [IX-70](../ix70_direct_quotient) at 7e814f672d374ff88719c847a136c0421529705e.

Represent the Hermitian Pauli as P(p)=i^y W(p), W(x,z)=X^x Z^z, y=popcount(x&z). Let H(p)=i^(y mod 2) W(p), so P(p)=(-1)^floor(y/2) H(p). H is Hermitian and its expectation needs one signed numerator, not two Gaussian integer components. For an anticommuting rotation generator g, conjugation contributes i P(g) H(p) = i^(1+y(g)+b(p)-b(p+g)) (-1)^(z_g dot x_p) H(p+g), where b=y mod 2 and b(p+g)=b(p) XOR b(g) XOR 1. Compile the exponent sign and the symplectic/phase linear forms once. Each branch XORs a native label with a compiled gate delta, including the gauge bit. Root publication converts the gauge back to the original Hermitian sign.

The native arm uses a bijective rank-r coordinate: pack the quotient free coordinates above the r orbit coordinates and carry the quadratic gauge parity in bit 30 (n<=15). The Weyl control keeps physical keys and uses the same phase convention. Only the native block-group miss reconstructs the physical quotient tag once per group to preserve IX-69 hashing and eviction. At a leaf, native parity masks check x=0. All retained typed arrays for gate masks, segment metadata and leaf checks count in bytes; temporary columns, maps, scratch and JS overhead are excluded. Kernel setup is conservatively prepaid; partial payment cannot publish a kernel. The original logical meter counts a row visit as one regardless of the phase kernel; it cannot resolve arithmetic savings within a visit. Root transforms, sign publication, grouping and setup are charged. CPU timings are therefore necessary to assess the arithmetic tradeoff.

## Results

256 fixed sessions and 90 reserved sessions. 16270 exact comparisons including interrupted retries. 47480 independently checked signed transitions, 4264 inverse checks, 4264 leaf checks, 38 partial initialization and 26 retry checks. 540 reserve/probe checks; 381 state purchases, 159 demand purchases, 207 fallback after incomplete paid discovery. All fixed block arms preserve contraction visit counts and hit counts.

| cohort | arm | work | basis/setup | group | typed bytes |
|---|---|---:|---:|---:|---:|
| paired | fresh | 4114620 | 0 | 0 | 0 |
| paired | orbit | 2665932 | 696 | 152640 | 2096 |
| paired | orbit-weyl | 2757828 | 79056 | 165456 | 2618 |
| paired | orbit-native | 2700000 | 94236 | 92448 | 2672 |
| common | fresh | 4114620 | 0 | 0 | 0 |
| common | orbit | 1287012 | 696 | 156480 | 2096 |
| common | orbit-weyl | 1378908 | 79056 | 169296 | 2618 |
| common | orbit-native | 1321080 | 94236 | 96288 | 2672 |
| disjoint | fresh | 4114620 | 0 | 0 | 0 |
| disjoint | orbit | 4320636 | 696 | 148032 | 2096 |
| disjoint | orbit-weyl | 4412532 | 79056 | 160848 | 2618 |
| disjoint | orbit-native | 4354704 | 94236 | 87840 | 2672 |
| alternating | fresh | 4114620 | 0 | 0 | 0 |
| alternating | orbit | 3493284 | 696 | 150336 | 2096 |
| alternating | orbit-weyl | 3585180 | 79056 | 163152 | 2618 |
| alternating | orbit-native | 3527352 | 94236 | 90144 | 2672 |
| generated | fresh | 20714276 | 0 | 0 | 0 |
| generated | orbit | 20735559 | 487 | 11376 | 2096 |
| generated | orbit-weyl | 20785271 | 48103 | 13232 | 2766 |
| generated | orbit-native | 20799382 | 61655 | 13791 | 2811 |
| mixed | fresh | 102572 | 0 | 0 | 0 |
| mixed | orbit | 125266 | 476 | 13200 | 2096 |
| mixed | orbit-weyl | 142960 | 15964 | 15166 | 2282 |
| mixed | orbit-native | 144722 | 20364 | 12528 | 2300 |

Fixed synthetic cohorts reuse IX-70 schedules; generated roots 72/74/84/86 and seeded mixed-axis circuits with signed rotations, zero coefficients and identity-compatible leaves are exploratory. The reserve sweep covers n=8/10/15. No independent confirmation cohort, full process memory or accelerator measurements. Zero QPU seconds. The setup traffic quote is a conservative analytic choice, not a calibrated cycle cost.

## Replay and timing

Run `node paper/strategy9/ix71_native_symplectic/study.js > /tmp/ix71.json` then `cmp /tmp/ix71.json paper/strategy9/ix71_native_symplectic/receipt.json`. The receipt was generated from pinned parent sources in a V8 isolate. A dedicated hosted Node 22 job replays IX-70 and IX-71 and records 528 CPU timing samples (12 cases x 4 arms x 11 repetitions, rotating order after three warm-ups per arm, GC before each recorded run outside the timed interval); the job is not yet verified at initial commit. Native coordinates advance only after an exact matched CPU timing benefit, with setup and full workload cost disclosed. Timing results must be assessed per workload.
