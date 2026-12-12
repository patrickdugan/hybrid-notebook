# TGB-05 clean modular multiply-accumulate goal

[GOAL_ASTRA_6_3_MAX.md](GOAL_ASTRA_6_3_MAX.md) is the focused continuation prompt.

The target is a clean modular multiply-accumulate family with at most 5n+3
scratch qubits. On the pinned order-17 fixture, the resulting point-step
budget would lower the existing schedule from 128 to 124 qubits.

The supplied [adder seed](adder_seed.py) has 2,294 passing native basis cases.
[SEED_NOTES.md](SEED_NOTES.md) gives its flag-erasure identity and the proposed
lifetime calculation. [results/adder_seed.json](results/adder_seed.json) labels
the 124-qubit result as a conditional scheduler projection. The fused MAC and
124-qubit native oracle remain to be implemented.

## Reproduce the supplied ingredient

From the repository root:

    python research/tensor_geometry/tg05_clean_mac/adder_seed.py --verify
    python research/tensor_geometry/tg04_qpeak/package_bundle.py --verify

The immutable TGB-04 baseline is
[ec2013c1d8e8026cc686412d3e676856b0e8e820](https://github.com/patrickdugan/hybrid-notebook/commit/ec2013c1d8e8026cc686412d3e676856b0e8e820).
Its 67-test suite, complete native replay and hosted checks passed.
[RESOURCE_MANIFEST.json](RESOURCE_MANIFEST.json) pins the handoff payloads and
the existing TGB-04 reproduction archive.
