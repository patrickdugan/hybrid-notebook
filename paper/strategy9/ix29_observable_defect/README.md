# IX-29: Observable-conditioned signed defect transport

Stacked on IX-28 2939ef3c3392ba5db078f71aa1833b4d3dad0b28. CPU only. This follow-up consumes the original frozen IX-28 event family; it does not generate new events. The new specialized calculation is limited to the 32 nonstructural frequency events from the four admitted hybrid schedules. The other 160 events inherit IX-28's directed angular intervals unchanged. The binary Fourier recovery transfer tests are unchanged.

## Signed correction theorem

Let x be a unit input, y an unnormalized split, U the exact unitary schedule, P an orthogonal event projector, and phi the stored terminal proxy. Set S >= ||x-y||, r_y=||y||, r_phi=||phi||, epsilon >= ||Uy-phi||, and K >= ||U* P U-P||. Then

p = <phi,P phi> + D0 + e,
D0 = <x,Px> - <y,Py>,
|e| <= K S (1+r_y) + (r_y+r_phi) epsilon.

Proof: for Hermitian H, <x,Hx>-<y,Hy> = Re <x-y,H(x+y)>. Apply this first to H=U* P U-P and then to the endpoint bridge with H=P. Cauchy-Schwarz gives the two error terms. This transports a signed correction, including its cancellations, with no explicit terminal residual preparation.

## Commutator bound

All radial and frequency masks commute with a frequency event P. For a position phase mask W=I+(exp(i theta)-1)R, [P,W]=(exp(i theta)-1)[P,R]. Relative to the P/Q decomposition the two off-diagonal blocks of [P,R] are adjoints up to sign, so ||[P,R]||=||PRQ||<=1/2. For rank-one R=|v><v| with v a position basis state, ||PRQ||=sqrt(f(1-f)), where f=||Pv||^2=sum p^(-h) over disjoint frequency cosets (h,u). Since |exp(i theta)-1|<=|theta|, summing each local bound over the unitary product bounds K. We also cap K at 1 by the norm difference of orthogonal projections.

For projected-defect bounds, let d be the unnormalized root minus the split and n0 bound the input normalization error. Commutator transport gives ||P U d|| <= ||P d||+K||d||, and analogously for Q. Cap at ||d||, add n0 and epsilon, and use the reverse triangle in each event subspace. The implementation computes the coherent initial split Gram, its event projection, and its complement using IX-28 directed arithmetic. Intersect each new box with the original angular interval.

This is an actual additional invariant compared with the generic state ball: a nearly conserved observable and an initial signed expectation difference. No unknown Fourier recovery mask is compiled.

## Executed exploratory pilot

The pinned upstream modules were executed in the JavaScript environment. Parent archived directed scalar bounds were loaded and the initial split and endpoint were reconstructed independently in binary64. The signed and projected values of this pilot are **not outward-rounded certificates**.

| Method | Passes on 32 specialized events | Intermediate passes |
|---|---:|---:|
| Parent angular | 22 | 3 |
| Signed correction | 32 | 13 |
| Projected defect | 32 | 13 |
| Intersection | 32 | 13 |

The exploratory combined count on the full frozen family, including 160 inherited events, is 144/192 with 13/50 intermediate events. See [pilot_results.json](pilot_results.json) for all candidate intervals, per-event work, failure accounting and the original radii.

## Directed replay

`directed.py` uses the exact archived IX-28 trace and parent certificate; it verifies their recorded SHA-256 hashes. It recomputes the input and split masses, split Gram and projected defect via the existing 44-digit outward arithmetic. Parent state normalization and candidate mask/endpoint bridge are charged. It retains all 160 unsupported events with their original interval. It checks exact rational angular sharpness witnesses in the unclipped regime and a signed-transport rotation control. Hosted CPU replay is required before treating the new pass counts as directed results.

Construction is charged in projection calls, Gram diagonal and pair counts, plus the shared input/split Gram. This is an incremental multi-query certificate benchmark, with the parent admission, evolution, and validation costs inherited in the original receipt. A full runtime or bit-complexity advantage has not been demonstrated. No direct full ambient comparator is claimed. New position-domain transport, sweep-specific defect terms, full Strategy IX binary recovery predicates and formal Hilbert-space commutator verification remain open.

## Reproduce

```sh
python paper/strategy9/ix29_observable_defect/directed.py > ix29-directed.json
node paper/strategy9/ix29_observable_defect/pilot.mjs /path/to/pinned/tensor-lab > ix29-pilot.json
```

The companion Lean file states the real angular sharpness witnesses, extending IX-28's geometry; it does not formalize the operator proof or directed arithmetic. No QPU usage.
