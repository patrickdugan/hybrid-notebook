# APP04G hosted mapped control verification and live allocation stop

Parent PR60 exact head 8a4e7e11f416608a114d9cfd14f20fde83bf3bc4. All four workflows passed: 48226527561 (paper), 48226527550 (notebook), [48226527567](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48226527567) (mapped controls), 48226527623 (application CPU/native). Hosted job 148039494755 passed both CPU replay and historical Qiskit 2.6.2 compilation. Original artifact [16248236842](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48226527567/artifacts/16248236842) downloaded; ZIP SHA256 69e126d9b9e951a9e0d33ac3b7c67a37cd291caefd7302f6906d455d63316e1c matches GitHub digest. Archive retained losslessly as hosted.zip.b64. Planning JSON exactly matches original local bytes. Native JSON SHA256 cb98118241a2a09ba61119b5897bfc2c79c73c307e6b1ddbb82569a6fd9b6515. 4 algorithms, 16 simplified mapped controls, 8 deliberately swapped-broadcast negatives, 960 probability comparisons, 40 QPY roundtrip receipts, max error 1.6653345369377348e-15. Local readback verifies receipts and selected seed ledger, not the QPY objects or a new native compile. All selected controls use zero CZ.

## Actual selected measurement sites and limited control coverage

Bit order is c0,c1,c2,c3. Historical local target only.

| Design | Active wires | CZ | SDK depth | Measurement sites |
|---|---:|---:|---:|---|
| Full coherent |7|169|489|144,123,143,136|
| Encoded coherent |6|129|430|142,145,143,144|
| Full recycled |5|140|452|142,143,143,136|
| Encoded recycled |4|103|373|142,143,142,143|

New retrospective independent operand-coverage audit uses original immutable receipt. Compare selected algorithm reset-site sets and unique (classical condition bit, physical operand) RZ pairs with union of selected simplified controls. Full recycled resets at 142/143; controls reset 136/143, missing 142. Algorithm's four unique phase pairs are bits 0/1 on sites 136/144; controls exercise bits 0/1 on 136/143, missing both pairs on 144. Encoded recycled resets at 142/143, matched by controls. All four algorithm conditionals act on site 143 (two unique bit/site pairs); controls cover both pairs, plus pairs on 142. Thus full recycled reset-site and phase-pair coverage is 1/2 and 2/4, respectively; encoded recycled is 2/2 and 2/2. This is only operand-set coverage. Neither control family certifies branch angles, order, repeated execution on the same site, intervening work operations, physical noise, or actual schedule. The compiler can move counting roles during the circuit, so terminal measurement sites cannot be treated as the complete routing trace. Before a new device trial, add controls at missing operands and validate full contextual behavior against actual provider schedules. Do not declare a live control or hardware gate passed based on this audit.

## Live readiness

Local read-only invocation stopped at missing qiskit and qiskit_ibm_runtime; neither SDK installed, no configured IBM credential environment key or standard saved account file found, no IBM connector. No provider request. Last archived allocation remains 66 seconds/64-second reserve; current balance unknown. The previous 81,920-shot roster has 20.474s conditional serial repetition-delay-only cost at archived 250us (24 PUBs); not billed duration or a live upper/lower charge bound. Do not reduce the power gate after looking at the old counts or infer that this roster fits current allocation.

`python live_readiness.py --live --out /tmp/app04g-live.json` on the existing configured Fez machine reads usage, status and default repetition delay via the same Runtime APIs as the earlier read-only TG08 gate. It has no submission or scheduler probe path, emits no credential or raw exception text, and keeps hardware_ready=false even for sufficient observed headroom. SDK/API behavior in live mode has not been tested in this environment. Share only the resulting redacted receipt, never tokens or account configuration. Actual physical circuit validation, current scheduling, complete conservative job charge cap, and explicit authorization remain mandatory. No change to old failed hardware result or registered decision. Zero new shots/QPU seconds.

## Reproduction

`python verify_hosted.py > /tmp/coverage.json; cmp coverage.json /tmp/coverage.json` rechecks original archive, both trials of all mapped controls, roster and operand-set differences. Two local runs byte-identical. `python live_readiness.py --out /tmp/offline.json` exercises the default hold; local blocked --live receipt is live-check.json. Source and artifact hashes verified on remote readback. No applicable AGENTS.md found at checked ancestors. No claim of improved physical recovery or scalable order finding. Stop further synthetic expansion pending a genuine live allocation and qualification path.
