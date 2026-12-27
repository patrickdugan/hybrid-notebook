# Fez matched replication · frozen before submission

Repeat the [pilot](../PILOT.md) on A (0 through n−1) and B (6 through 6+n−1), the first disjoint consecutive path. Fez calibration and connectivity were inspected before freezing. B moves logical site 1 from physical 1 to 7. Repeat A now to distinguish layout from between-job variation. Historical results motivated this design and are descriptive.

One SamplerV2 job with 2,048 shots per PUB. Follow [the schedule](plan.json) in pilot order with AB then BA pairs alternating. Require identical active QASM after relabeling, no routing, twirling, dynamical decoupling or mitigation. Reject ideal state replay error at or above 1e−10. Finish with two controls preparing all zeros and all ones on 0–11 and measuring Z. Report assignment errors descriptively. Controls include preparation and context effects. Apply no corrections or exclusions. Require all 36,864 shots. Quick estimate 14.9024 seconds. Require Fez, a single pinned free Open Plan with no outstanding jobs, 15 seconds available and a 15-second execution limit. No paid fallback, retries or layout changes.

## Primary family

Report three two-sided B minus A contrasts in [design.py](design.py). Positive means a higher expectation. Also compare against exact means.

1. Logical site 1 Z, equally pooling both one-kick sizes.
2. Four-site two-kick mean X.
3. Logical site 1 X in that four-site two-kick case.

With independent whole-shot values in [−1,1], Hoeffding on the weighted difference and a union bound over three tests give simultaneous coverage of at least 95%. Half-width is sqrt(4 log(120)/m), with m=4096 per arm for pooled Z and 2048 otherwise. Call positive or negative only when zero is excluded. Drift or correlated shots can compromise coverage. Pairing refers to circuits, not individual shots.

Separately repeat the original 12 checks for each arm with the original per-arm 95% family, radius 0.0776472021 and limit 0.12. A single outside fails that arm, all inside passes, otherwise unresolved. No joint claim across families. Report all sites. No causal diagnosis from changing whole paths.
