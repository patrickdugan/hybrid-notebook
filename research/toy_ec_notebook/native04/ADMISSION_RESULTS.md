# NATIVE04 admission software review — passed offline

[Hosted run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48066862488) at executable commit `a7c9fbed3468d3caf07fe37ff955170cd90e6117` passed the original archive audit, all fourteen recursive circuit identities, synthetic-target embedding and QPY round trips, the actual Runtime 0.52.0 serialization with mock transport, and three negative controls. The original receipt archive was downloaded, its CRC and both SHA-256 values were verified independently. The exact provider-style mock envelope was decoded back to all fourteen original mapped circuits, with 768 shots per PUB. No actual QPU submission occurred.

[Full offline admission receipt](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48066862488/artifacts/16171415105). See admission-verification.json for the source and result hashes, hosted status and independent archive audit.

The timing scenarios use deliberately synthetic target properties and nominal historical overhead. They demonstrate sensitivity to the assumed provider chunk count and additional conditional latency; these are not live timing observations.

| Assumed extra latency per condition | One chunk | Two chunks | Three chunks |
|---:|---:|---:|---:|
| 0 us | 6.2632 s | 8.2632 s | 10.2632 s |
| 1 us | 6.2791 s | 8.2791 s | 10.2791 s |
| 5 us | 6.7138 s | 8.7138 s | 10.7138 s |
| 10 us | 7.2668 s | 9.2668 s | 11.2668 s |

At two chunks and 10 microseconds of extra latency per condition, the proxy exceeds the proposed 9-second cap. Every three-chunk scenario exceeds it. Live metadata, a common supported star, actual duration review, a conservative provider bound or separately approved timing override, and explicit cap/reserve authorization are still required. Run the read-only procedure in LIVE_REVIEW.md on the credentialed machine. Do not submit a job, escalate shots, or change the frozen synthetic experiment under this handoff. No QPU seconds used.
