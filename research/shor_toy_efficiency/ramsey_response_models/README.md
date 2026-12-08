# Ramsey response model study 01: single-time ambiguity and retrospective transfer checks

CPU-only analysis of the completed generic spectator calibrations. No new circuit or quantum submission. Inputs are the verified TG07 X-only and TG08 matched-duration XY receipts pinned at ff1d7e3b6e1a05f117f3ff9f2b5416c1dd7a5370; exact Git blobs in receipt.json. All TG08 schedule and quality gates pass and its two transverse flags resolve. The original TG08 magnitude-loss flags remain false. This retrospective comparison adds no confirmatory gate.

## A compact descriptive model

Let z=X+iY denote the effective measured vector for a fixed mode and command, with L and E the late and early vectors from separate circuits. Fit a common complex transfer c by least squares: c=sum(conj(L) E)/sum(|L|^2), projected onto the closed unit disk. This projection is a modeling assumption for a passive multiplicative response. It does not calibrate an individual qubit channel or preserve entangled-state information. Retain unconstrained measured quadrature vectors; their empirical magnitudes can exceed one due to finite-sample noise.

| Fit roster | Real c | Imaginary c | Magnitude | Argument (deg) |
|---|---:|---:|---:|---:|
| pooled | 0.41173 | -0.65524 | 0.77386 | -57.85578 |
| static | 0.38456 | -0.64002 | 0.74667 | -59.00039 |
| dynamic | 0.43923 | -0.67063 | 0.80167 | -56.77716 |

Compare identity, fitted radial-only, fitted unit rotation, fitted shared complex transfer, and direct average of training early vectors. For command splits also compare a separate transfer per mode. Train on command 00 across both modes and predict command 11, then reverse. Separately train on one mode across both commands and predict the other, then reverse. The test late X/Y vector is an observed explanatory input, so this is conditional prediction of the held-out early vector, not blind prediction of an unseen circuit or a new device. Fit models by component least squares (no test early inputs); clip predicted components to [-1,1]. Full observed early/late vectors and every direction are retained.

| Split dimension | Model | Test vectors | Component RMSE | Component MAE |
|---|---|---:|---:|---:|
| command | identity | 4 | 0.62357 | 0.61914 |
| command | radial_only | 4 | 0.47701 | 0.40706 |
| command | unit_rotation | 4 | 0.21225 | 0.18783 |
| command | complex_shared | 4 | 0.12911 | 0.11573 |
| command | direct_early_mean | 4 | 0.12160 | 0.10938 |
| command | complex_mode_specific | 4 | 0.12826 | 0.11459 |
| mode | identity | 4 | 0.62357 | 0.61914 |
| mode | radial_only | 4 | 0.46740 | 0.37144 |
| mode | unit_rotation | 4 | 0.17428 | 0.15352 |
| mode | complex_shared | 4 | 0.07783 | 0.06226 |
| mode | direct_early_mean | 4 | 0.06949 | 0.05859 |

Only four distinct source cells, one execution window, retrospectively chosen models. The direct empirical early-vector baseline is important. Scores are descriptive; they cannot establish an advantage of a fitted transfer for fresh data. No formal selection claim.

## Exact single-time ambiguity

For a fitted endpoint c=r exp(i theta), set s=t/T, T=1024 historical scheduler ticks (4.096 us). Define exponential phase-damping transfer r^s exp(i theta s), quasi-static Gaussian phase averaging r^(s^2) exp(i theta s), and a symmetric two-frequency ensemble cos(arccos(r) s) exp(i theta s). All match c at s=1 and the identity at s=0 exactly to numerical precision. The Gaussian and binary laws correspond to different distributions of static frequency offsets. Include exponential aliases theta +/- 2 pi and a context model with a fixed phase kick on exposure plus exponential envelope. The latter has a jump at zero and is a separate event-context assumption, not a continuous time law. All examples are passive complex phase factors with modulus <=1 on the checked grid. For the binary ensemble a negative signed factor adds a pi phase; the absolute envelope is reported separately.

All 36 endpoint checks passed. The models can disagree substantially at other exposure durations while having identical fit to the two endpoints. For the pooled endpoint, the three unaliased envelope magnitudes are:

| t/T | Exponential | Gaussian | Two-frequency |
|---:|---:|---:|---:|
| 0 | 1.00000 | 1.00000 | 1.00000 |
| 0.25 | 0.93792 | 0.98411 | 0.98533 |
| 0.5 | 0.87969 | 0.93792 | 0.94177 |
| 0.75 | 0.82508 | 0.86571 | 0.87058 |
| 1 | 0.77386 | 0.77386 | 0.77386 |
| 1.25 | 0.72582 | 0.66994 | 0.65444 |
| 1.5 | 0.68076 | 0.56168 | 0.51583 |
| 2 | 0.59886 | 0.35864 | 0.19772 |
| 3 | 0.46344 | 0.09953 | 0.46784 |

The full complex grid includes the phase aliases and event-kick alternatives. None is a fitted physical detuning. Additional information about phase variation with duration or event context would be needed to discriminate them. The endpoint magnitude is a point estimate; original simultaneous intervals did not resolve magnitude loss. The exact ambiguity is a mathematical witness conditional on an endpoint, not a confidence claim about any one fitted family.

## Retrospective TG07 X-only stress test

Use the later TG08 fit per mode (both commands 00/11) to predict the older TG07 X response at its archived unequal exposure gaps; evaluate all eight older early PUBs, including commands 01/10 omitted from TG08. Take the older observed late X as an explanatory input. As an explicit conditional proxy use late Y=0; then allow unknown Y anywhere in [-sqrt(1-X^2),sqrt(1-X^2)] for a physical vector with this exact X. For transfer c(s), the predicted early X range is X Re(c(s)) +/- |Im(c(s))| sqrt(1-X^2). Compare observed X with this range. Neither the zero-Y proxy nor the range includes sampling uncertainty in the observed means, drift, preparation differences or unknown transfer uncertainty. This is not a confidence interval or physical compatibility rejection. The earlier and later jobs have different calibrations, commands, and schedules.

| Family | Zero-Y X RMSE | Mean distance outside conditional X range | Compatible point rows / 8 |
|---|---:|---:|---:|
| exponential | 0.05592 | 0.01572 | 5/8 |
| gaussian_quasistatic | 0.05993 | 0.01339 | 4/8 |
| binary_quasistatic | 0.06092 | 0.01333 | 4/8 |
| exponential_alias_plus1 | 0.54511 | 0.36687 | 2/8 |
| exponential_alias_minus1 | 0.19516 | 0.14106 | 2/8 |
| fixed_event_phase | 0.08918 | 0.03978 | 3/8 |

The old X-only data are useful for stress-testing stationary-response assumptions. They do not uniquely determine a time law or establish a device channel. All raw and derived comparisons are archived; no parameter is fitted to the TG07 test rows.

## Disposition

Retain the positive transverse-response observation and unresolved magnitude-loss claim. The useful development result is the compact endpoint response and exact family of counterexamples to time-law identification. Further modeling must include uncertainty, preparation context and independent data before making physical claims. Last recorded account balance 66 seconds, reserve 64; preserve both. No additional QPU use, circuit export, or new hardware request.

Replay: node research/shor_toy_efficiency/ramsey_response_models/study.mjs. The source reads the existing receipts, validates their endpoints, and emits the computational payload in receipt.json (omit input_commit and input_blobs). Hosted replay compares all numeric fields to tolerance.

Replay note: the first hosted comparison (run 47990430248) failed. Maximum-pair labels were sensitive to tied separations and roundoff, so the revision uses a 1e-12 separation tie tolerance, retaining the first pair in the frozen enumeration order. A zero-within-tolerance separation has a null pair. Only this descriptive label and maximum separation bookkeeping change; the endpoint fits, predictions, error scores and controls remain unchanged. The workflow now reports paths of any differing fields.
