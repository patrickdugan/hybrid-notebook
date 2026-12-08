# Final ten-wire CPU result

Hosted [CPU workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48016576797) passed at executable commit 58494e9e023ba4e2cdb13b299772b651f329ad51. All nine compact-path compiler trials agree with the ideal full-table circuit; maximum absolute marginal error 9.86e-16. Six analyzer selftests passed. Independent NumPy local simulation checked 160 basis-table entries and recovered the same ideal acceptance probability within 3e-16. All three archive member SHA-256 digests, ZIP digest and CRC were verified.

| Layout | Seed | Native CZ | Depth | Compilation ms |
|---|---:|---:|---:|---:|
| 0 | 431220 | 383 | 761 | 59.466 |
| 0 | 431221 | 372 | 746 | 17.501 |
| 0 | 431222 | 383 | 761 | 17.128 |
| 1 | 431220 | 396 | 749 | 18.975 |
| 1 | 431221 | 391 | 745 | 18.922 |
| 1 | 431222 | 409 | 781 | 19.531 |
| 2 | 431220 | 391 | 750 | 19.190 |
| 2 | 431221 | 391 | 745 | 19.829 |
| 2 | 431222 | 404 | 782 | 19.614 |

Selected: layout0_seed431221. Reduction versus fixed baseline is 2.872% CZ and 1.971% depth. The 10% paired resource gate fails. Do not run baseline; the predeclared single-arm feasibility fallback is frozen. It has 372 CZ, depth 746, ideal verified-order recovery 68.4955%, uniform reference 18.75%. The grid costs 210.157 ms total compilation vs 59.466 ms for the first baseline compilation (one hosted run, not a runtime benchmark).

The exact selected compact QPY, full native instruction registry and complete original receipt are in the [verified CPU artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48016576797/artifacts/16148435464). Download and verify the archive before using it; do not regenerate or modify the selected circuit. See [verification manifest](ci/verification.json) for SHA-256 and Git blob IDs, [exact summary](ci/summary.json) and the full nine-trial data. The artifact is retained by GitHub Actions; preserve the downloaded ZIP locally as the original frozen execution bundle.

## Hardware-only handoff

One job, three PUBs in frozen order: selected, selected_readout_zero, selected_readout_one; 1024 shots each, 3072 total. Selected compact readout map qargs per classical bit is [9,8,5,7,6]. On the fixed one-comparison independent-shot Hoeffding bound the lower endpoint exceeds uniform only if at least 236 of 1024 outcomes fall in the six registered bins; report the entire raw distribution, TV to ideal, and both controls. This is feasibility, not evidence of compiler improvement. No arm timing or speedup inference.

Proposed six-second cap and existing 64-second reserve require live balance >=70s. Last recorded 66s fails. No live provider credentials, no execution authorization, no submission. The read-only gate must be executed with a live ten-site path, full target support and the exact frozen artifact. If an operator cannot establish a conservative cost bound or obtain separate authorization, terminate with this CPU result. No change to reserve, retry, extra jobs, or alternate fixture. The final result must preserve all failed checks and completed provider usage.
