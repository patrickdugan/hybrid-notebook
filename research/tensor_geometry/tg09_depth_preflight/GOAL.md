# TGB-09 continuation: weighted latency and magic-state supply

## Question

At the existing logical qubit ceilings and recovery guarantee, which
arithmetic lowering and schedule minimizes expected time to a verified
result as Clifford latency and magic-state supply vary?

Use the completed CPU depth preflight as the starting implementation.
Its frozen algorithm baseline is
[69189ab7019a0b50bfebd8837238025467bd4e0a](https://github.com/patrickdugan/hybrid-notebook/tree/69189ab7019a0b50bfebd8837238025467bd4e0a).
Read AGENTS.md, the preflight theorem and results, and the TGB-08 sampler
theorem. Use CPU resources with zero QPU usage.

## Evidence to reproduce

At 120 wires the baseline has 10,000,808 T/T-dagger gates and T-depth
5,099,194. The preflight candidate keeps the T count and width, reduces
T-depth to 3,332,691, and raises unit-operation depth from 13,814,764 to
14,033,444. Barrier relaxation alone saves 0.4027% of T-depth. The
124-wire candidate reaches T-depth 3,127,262.

Run `python research/tensor_geometry/tg09_depth_preflight/verify.py --stream`.
Recorded validation is 12 inherited tests, 12 new tests, 20 resource rows,
and four direct arithmetic scans covering 83,849,132 finite gates.
Confirm the remote preflight commit and archive hash given in the handoff.

## Work

Extend the exact dependency summaries to declared integer or rational
gate durations. Recompute weighted critical paths directly; the existing
unit-depth and T-depth columns alone do not determine intermediate
weighted costs. Retain an independent expanded-DAG checker on bounded
instances, including examples where the critical path changes.

Add finite T-state supply, a charged buffer, and an explicit model of
when injection consumes a resource. State whether the model uses T-state
injections or direct CCZ supply. Give a resource-constrained feasible
schedule, a lower bound and their gap. Preserve all quantum and classical
dependencies. Treat preparation attempts, measurement/reset and adaptive
majority decisions at their actual control boundaries.

Compare the four existing compiler arms at both 120 and 124 wires.
Search mixtures of the two exact lowerings when local choice improves the
declared objective. If exploring a four-clean-ancilla one-T-layer lowering,
audit the availability, initialization and restoration of every extra
wire. Keep that experiment separately identifiable.

Sweep declared ratios for Clifford duration, T injection duration and
state-supply rate. Report where the selected schedule changes. Attach
absolute seconds only to a fully specified hardware model supported by
primary sources. Charge factory area, routing and code distance in any
physical-qubit claim. Carry the original algorithmic error guarantee and
each modeled hardware failure contribution explicitly.

For expected recovery cost, state the assumptions supporting independent
retries and public verification. Include preparation aborts and any
conditional stopping. Trace qubit lifetimes before claiming a spacetime
volume saving.

## Deliverable

Produce a proved scheduling model, tested CPU compiler and reproducible
parameter sweep with exact source pins. The result should identify which
depth savings survive the chosen resource constraints, including regimes
where the new lowering loses. Preserve the current experiments unchanged.

Commit and push shareable code and negative results on an appropriate
research branch. Publish a draft PR, verify the remote commit and bundle,
and give a commit-pinned GitHub URI, test status and exact reproduction
command in the handoff. Report the exact blocker if publication fails.
