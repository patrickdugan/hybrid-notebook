# IX-43q: exploratory laboratory-frame reanalysis
Source: [frozen IX-43q result](https://github.com/patrickdugan/semaev-index-calculus/blob/f77c07c901c336a685b9d39e56a4f3b10fffa9dd/paper/strategy9/ix43q_phase_depth/RESULTS.md), count blob from the same commit. No hardware execution; zero new QPU seconds. The registered verdict is unchanged.

## Results
- Raw anchor visibility difference: -0.171973.
- Direct laboratory-frame exploratory bound: [-0.333971, -0.009440].
- Incremental anchor angle: -1.734456 degrees; rectangle bound [-19.421710, 15.713614] degrees.
- Anchor effective complex ratio A2/A1: magnitude 0.798773, argument -1.734456 degrees.
- Offset/gain-adjusted 3pi/4 transfer ratio: magnitude 0.670678, argument -2.970405 degrees.

The raw data are consistent with loss of visibility and a small depth increment in phase in this job. The two effective ratios differ in magnitude, and their point estimates alone cannot establish a phase-dependent channel. The historical direction does not transfer to this run. A scalar complex ratio is a descriptive summary, not an identified channel.

## Derivation
Let A_k=x_k+i y_k be the antipodal anchor, and d=x2-x1. Consider five linear contrasts x1,y1,x2,y2,d, selected after observing IX-43q. For independent 512-shot Bernoulli-derived +/-1 means and fixed circuit draws, Hoeffding plus a union bound gives each coordinate radius r=sqrt(log(10/alpha)/512) and difference radius sqrt(2)*r, with alpha=0.05. Correlation among contrasts does not invalidate the union bound; correlation among shots or circuit draws can invalidate the input Hoeffding assumptions.

For x>0, x <= sqrt(x^2+y^2) <= x+y^2/(2x). Apply this inequality to each anchor and combine the direct d interval with the worst-case corrections over the coordinate intervals. If either lower x endpoint is nonpositive the bound is inapplicable. Angle endpoints follow from the corners of the positive-x rectangles. This avoids paying twice for the same radial uncertainty when bounding the difference. The bound would have nominal simultaneous coverage for the specified family if fixed before observing data; this post-selection analysis does not establish that coverage for the adaptive research process. It must not replace the registered interval or be cited as confirmed attenuation.

## Proposed next hardware diagnostic (design only)
Use 0-, 30-, 60-CZ antipodal anchors at 0 and pi, both X and Y, with identical preparation and readout and the original layout. Include two separately randomized replicate sets (24 anchor PUBs) and two Z readout PUBs per set (4 controls). At 256 shots per PUB, total 7168 shots; the old floor-based estimate is 5.0088 seconds (7168*350us + 2s + 0.5s), conditional on one subjob and live timing. Require fresh frozen compact simulation, ISA/operand checks, provider ordering and billing gates, and explicit authorization before submission. No assumption that requested PUB order equals hardware execution order. Two sets can measure repeat consistency; temporal attribution requires provider timing or separately authorized jobs.

Before observing results, freeze the laboratory axes, five-contrast family for the one-to-two block raw visibility difference, and a separate phase family for A0,A1,A2 (adjust multiplicity jointly for primary conclusions, e.g. split alpha between the two families). Use angle rectangles or a cross-product confidence bound for incremental phase; guard against undefined angles when anchors approach zero. The shallow antipodes identify the preparation/readout baseline. Report per-set estimates and pooled estimates; if execution order is unavailable, do not infer time drift. At 256 shots per set, the precision of per-set phase intervals may be insufficient; pooling requires the independence/stability assumptions. No equivalence claim without prespecified tolerances and adequate precision. The exact circuit generator and power checks remain to be built and verified. Do not spend QPU time on this design alone.

## Replay
Run `node replay.mjs` from this folder or by absolute path. The same pure JavaScript analysis was executed against the remote counts in this review: 5 assertions and 25181 feasible grid points passed. Grid checks are a sanity check, not the analytic proof. Node CLI execution and hosted CI for this addendum are pending.
