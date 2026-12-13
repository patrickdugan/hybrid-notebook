# TGB-16 gauge preflight

A bounded exact finite-group experiment on coordinated local frame
selection, holonomy compatibility, and charged basis conversions.

See [THEOREM.md](THEOREM.md) and [GOAL.md](GOAL.md).
The executable source and deterministic receipts are in
[tgb16_executable.tar.gz](tgb16_executable.tar.gz).

Archive SHA-256: 3d473bbd1a3fbbff791974ab6d4dbf3f587d1cbe846d01c3047d00ada816cff8
Bytes: 4716.

From this directory:

```sh
echo '3d473bbd1a3fbbff791974ab6d4dbf3f587d1cbe846d01c3047d00ada816cff8  tgb16_executable.tar.gz' | sha256sum -c -
mkdir -p replay
tar xzf tgb16_executable.tar.gz -C replay
cd replay
sha256sum -c SHA256SUMS
python study.py -v
python study.py --verify
```

Local verification: 9 tests and receipt passed; full local archive
clean extraction also passed. TGB-14 baseline: 10 tests and receipt
passed. QPU usage zero. Hardware cost and general tensor-gauge
compiler remain open. GitHub CI is configured to run the executable
bundle checks.
