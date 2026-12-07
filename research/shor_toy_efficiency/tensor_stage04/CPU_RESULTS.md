# TG-SHOR-04 CPU preflight result

[Hosted CPU run](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47826451677) passed at source commit 7e8115f62c1cf5e3b7a8ee6307632258deb34e17. The CPU build selected the following actual routed active-site counts on the fixed seven-site topology model:

| Arm | Active sites | Native CZ | Worst-path instructions | Conditions | Resets |
|---|---:|---:|---:|---:|---:|
| block2 | 5 | 128 | 559 | 4 | 2 |
| block3 | 6 | 157 | 643 | 3 | 1 |
| coherent4 | 7 | 157 | 668 | 0 | 0 |
| feedback0 | 1 | 0 | 13 | 3 | 3 |
| feedback1 | 1 | 0 | 14 | 3 | 3 |
| recycle1 | 4 | 127 | 545 | 6 | 3 |

All four algorithm arms reproduce the independent exact 16-bin reference distribution; ideal accepted-bin recovery is 57.676775%. Six logical distributions, twelve native seed trials, twelve QPY round trips and three analyzer controls passed. The largest compiled distribution error among all selected and unselected trials is 1.66533e-15. The selected block2 circuit reduces active sites by 2/7 (28.57%) and CZ count by 29/157 (18.47%). Recycle1 uses four active sites and 127 CZs. The block3 arm saves one site and has unchanged CZ count. No assertion of reduced duration: mid-circuit measurement, reset and feedback latency are separate costs.

The complete frozen QPYs, registry and summary are in [the exact hosted artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47826451677/artifacts/16061742928). The downloaded 29,664-byte ZIP passed SHA-256, CRC, both individual QPY hashes, JSON consistency and all 12 recursive native signature rehashes. See hosted-preflight.json. The compact hosted summary is archived in Git. The provider artifact expires 2027-03-07T13:03:44Z; archive its original bytes with any returned hardware receipts. No live backend access or QPU seconds used by preflight.

The live compatibility/timing gate is unresolved. This is a tiny prime-modulus order-finding pilot, before any larger circuit consideration. The registered primary lower-difference margin is -7.5 percentage points, which is looser than the eventual -2 pp target. Mixed-arm job billing cannot establish per-arm billed time. No real hardware width or recovery claim until execution. Two authorized 6-PUB jobs at 1024 shots per PUB, each conditional max 9 seconds, no more than 18 total. Last recorded balance 92 seconds; reserve 74 if provider charges stay within cap. Do not submit if dynamic instruction support or conservative timing cannot be verified.
