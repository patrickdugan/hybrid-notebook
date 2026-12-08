# APP03D: exact factorized spectral readout, hosted result

Frozen run head `40354b7a61af9487d25450e6532cdd3d896c9fd5`. [Workflow 48058404772](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48058404772), job 147449813585, completed successfully. Original [artifact 16165554442](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48058404772/artifacts/16165554442) downloaded and retained losslessly as hosted.zip.b64. ZIP SHA256 `64f566092f1c1eb997cc6afe54ba7492917b2f0085c47319378e26acb5a61358` matches GitHub digest. CPU JSON bytes exactly match the committed local receipt. Native JSON SHA256 `6b81f047e2c66664ba3a05d0935acfc24ff626cadcd72a0c8c207423e363467c`. Independent readback verifies the full 48 five-wire and three standalone row roster, two seeds each, selection ledger, 5184 reported probability/matrix comparisons, 102 QPY roundtrip receipts, maximum error 4.035175349007011e-15, and all three frozen resource gates. QPY bytes themselves are not in the artifact; native compilation was performed on hosted CI, not independently repeated locally. No provider calls or measured noise/schedule.

## Resource ledger

Qiskit 2.6.2, historical local topology and original frozen phase binds. Per-bind counts/depths are identical in each arm. All full circuits use five active wires.

| Circuit | Dense CZ/depth | Factor3 CZ/depth | Factor-edge CZ/depth |
|---|---:|---:|---:|
| Isolated readout |37/151|12/46|8/39|
| Reference |107/383|79/271|81/278|
| Idle |107/384|79/272|81/279|
| Uncorrected |107/384|79/272|81/279|
| Full-word correction |125/467|97/355|96/351|
| Compact correction |107/385|79/273|81/280|
| Full-word sign-reversed sham |125/467|97/355|96/351|
| Complement leakage control |107/384|79/272|81/279|
| Coherent-mix leakage control |107/384|79/272|81/279|

The six-arm sums across two binds are dense 1356 CZ/depth4940, factor3 1020/3596, factor-edge 1032/3636. Factor-edge isolated readout ratio 8/37=.216216; full six-arm ratio 1032/1356=.761062. Both pass frozen .50/.85 thresholds; active-width gate passes. Factor3 has slightly lower integrated aggregate CZ (24.78% reduction from dense), whereas factor-edge is better in isolation. The matched compilation outcomes can depend on routing and optimization; no causal decomposition or general optimality claim. Compact phase correction adds no CZ and one depth layer in either factorized path. The full-word reference remains required for validating the actual compact intervention under leakage and physical noise.

At the previously proposed 8192 shots per holdout arm, the selected six-arm CZ-shot arithmetic proxy for factor3 is 4,177,920 versus dense 5,554,176 (24.78% reduction); factor-edge 4,227,072. These are hypothetical count products only, excluding training, additional readout controls and actual schedules, not QPU usage, shot savings in Shor or hardware success. Shot power from APP03C is unchanged under exact ideal measurement equivalence; actual readout channels can differ. No actual calibration or live allocation check. Last historical balance 66 seconds with 64-second reserve. Zero QPU expenditure. Do not send synthetic phase settings or these offline templates as authorized device work.

## Next gate

Prefer factor3 for an independently matched full-circuit historical compilation and carry factor-edge as the readout-only alternative. Before any hardware test, calibrate all eight output labels (including the two fixed words and both cyclic sectors), validate the joint prefix/work readout assignment channel and bound score bias on independent calibration shots. Native output labels must be relabeled by the plan's permutation before evaluating the original score/leakage. A finite assignment-matrix correction is justified only under its measured and verified context assumptions; retain an uncorrected comparator and a direct continuation acceptance check. No synthetic controller expansion or hardware spend before these checks and the live schedule/allocation gate. Reproduce receipt verification with `python verify_hosted.py` and original CPU/native replays as in README.
