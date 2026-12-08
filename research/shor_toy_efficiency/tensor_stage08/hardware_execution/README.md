# TG-SHOR-08 Fez execution

IBM Fez completed job `dcbndm247qes73bn0fpg` on 8 December 2026. The user authorized a TG-SHOR-08-only timing override for one frozen 16-PUB job at 256 shots per PUB, a five-second requested limit and a 64-second reserve. Finalized billing was **3 QPU seconds**. The verified allocation went from **69 to 66 seconds**, preserving the reserve.

The [original Actions ZIP](../live_fez_gate/tg-shor-08-original.zip) contains the unmodified QPY. The provider-stored inputs exactly match the submitted inputs. The fingerprints preserve all 16 PUBs in the registered order, all 48 barriers, six native delays, conditional branches and measurement maps. The submitted and provider-stored Runtime options both contain `scheduler_timing: true`. One guarded POST created one job, with one execution chunk. The [raw counts](counts.json) contain all 4,096 shots with four-bit outcomes. [Provider fingerprints](provider-input-fingerprints.json) · [Finalized billing](billing.json)

## Frozen schedule audit

The returned schedules passed all registered checks. Every early PUB had a gap of exactly **1,024 ticks** (4.096 µs at 4 ns per tick), and every late PUB had a gap of **zero ticks** between spectator SX pulses. The maximum difference among the eight early gaps was zero ticks. All 16 ordering, branch-count and per-PUB duration checks passed within the frozen six-tick tolerance. The result verifies the implemented schedule for this job. The coordinating assistant handles analysis of the measured X/Y responses. [Per-PUB gate result](matched-schedule-gate.json) · [Provider scheduler traces](scheduler-timing.json)

The one provider chunk lasted 2.141437 wall seconds. IBM reported 1.074951168 seconds of circuit execution time and billed three seconds. The Fez calibration snapshot is from 11:01:47 UTC+08:00. [Execution summary](execution-summary.json) · [Chunk timing](execution-chunks.json) · [Calibration snapshot](fez-backend-properties.json.gz) · [Receipt hashes](artifact-sha256.json)

## Offline checks

From the candidate directory with Qiskit 2.6.2 and qiskit-ibm-runtime 0.52.0:

```sh
python verify_candidate.py live_fez_gate/tg-shor-08-original.zip
python run_fez.py selftest
python -m zipfile -e live_fez_gate/tg-shor-08-original.zip /tmp/tg-shor08-frozen
python schedule_gate.py /tmp/tg-shor08-frozen/registry.json --schedule hardware_execution/scheduler-timing.json
```
