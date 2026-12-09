# NATIVE04 read-only Fez review

Run the exact frozen CPU artifact, not a rebuilt circuit. The default synthetic-target path tests the software locally; live mode reads IBM metadata only. The program does not emit a physical QPY, send a real POST or call a quantum primitive. It checks composition, recursive control-flow identity, target/fault compatibility, round-trip QPY in memory and the actual Runtime serializer using a mock session. Physical QPY hash is a review receipt, not an execution file.

```sh
cd research/toy_ec_notebook/native04
python -m pip install qiskit==2.6.2 numpy==2.3.5 qiskit-ibm-runtime==0.52.0
python audit_archive.py /path/to/toy-ec-native04-cpu.zip
python prepare_review.py --archive /path/to/toy-ec-native04-cpu.zip --out /tmp/native04-offline
python prepare_review.py --archive /path/to/toy-ec-native04-cpu.zip --out /tmp/native04-live --live-read-only
```

The final command requires a configured IBM account. Preserve admission.json and the public calibration archive. Stop after this read-only step, whether it succeeds or fails. In live mode the ordered star is chosen solely from the current target and aggregate counts of the 12 synthetic arms; no outcomes inform selection. Every required operand including controls must be supported. The ranking score is a heuristic sum of calibrated operation errors, not a physical success probability.

The timing grid charges both possible branches by summing their actual bodies, adds the default repetition delay and initialization, and examines hypothetical feedforward latency and one/two/three provider chunks. The historical 350-us floor and nominal overhead are not a conservative provider bound. Do not treat a favorable scenario, a mock serializer pass, or an available star as admission. Last documented allocation 59s, proposed cap 9s and reserve 50s. No new authorization. Separate user approval of the live plan and any timing override is required before any job. Do not change shots, arms, mapping after freeze, phase precision or statistical gate. No retries or exploratory jobs. No external keys or practical cryptographic targets.

The software review can be rerun without credentials using its default mode. The GitHub workflow obtains the original artifact by ID and uses a read-only GitHub token, never IBM credentials. If any package, archive or synthetic target test fails, preserve the failure and resolve it before live use.

The underlying research is the fixed seven-point synthetic state-retention experiment only.
